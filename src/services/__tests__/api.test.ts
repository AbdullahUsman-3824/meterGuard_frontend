import {
  API_BASE_URL,
  ApiError,
  api,
  isSessionExpiredError,
  mapApiMeter,
  mapApiReading,
  toApiError,
} from "../api";
import { setUnauthorizedHandler } from "../authEvents";

describe("toApiError", () => {
  it("reads structured detail objects", () => {
    const err = toApiError(422, {
      detail: { code: "insufficient_history", message: "Need more bills", required: 6, available: 2 },
    });
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(422);
    expect(err.code).toBe("insufficient_history");
    expect(err.message).toBe("Need more bills");
    expect(err.isNetworkError).toBe(false);
  });

  it("reads top-level validation error shapes", () => {
    const err = toApiError(422, {
      code: "validation_error",
      message: "Invalid request",
      details: [{ field: "units", message: "must be positive" }],
    });
    expect(err.code).toBe("validation_error");
    expect(err.message).toBe("Invalid request");
    expect(err.details).toEqual([{ field: "units", message: "must be positive" }]);
  });

  it("reads plain string detail", () => {
    const err = toApiError(404, { detail: "Not found" });
    expect(err.code).toBe("error");
    expect(err.message).toBe("Not found");
  });

  it("falls back when the payload is not an object", () => {
    const err = toApiError(500, null);
    expect(err.message).toBe("Request failed (500)");
    expect(err.code).toBe("error");
  });
});

describe("isSessionExpiredError", () => {
  it("only matches token problems, not a wrong password", () => {
    expect(isSessionExpiredError(new ApiError("x", 401, "invalid_token"))).toBe(true);
    expect(isSessionExpiredError(new ApiError("x", 401, "unauthenticated"))).toBe(true);
    expect(isSessionExpiredError(new ApiError("x", 401, "invalid_credentials"))).toBe(false);
    expect(isSessionExpiredError(new ApiError("x", 403, "invalid_token"))).toBe(false);
  });
});

describe("mapApiMeter", () => {
  it("converts a server meter into the app meter shape", () => {
    const meter = mapApiMeter({
      id: 7,
      name: "Main House Meter",
      meter_number: "12345678",
      safe_limit: 250,
      billing_cycle_start_day: 5,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-02T00:00:00Z",
    });
    expect(meter).toEqual({
      id: "7",
      name: "Main House Meter",
      meterNumber: "12345678",
      safeLimit: 250,
      billingCycleStartDate: "5",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
    });
  });

  it("turns a missing meter number into undefined", () => {
    const meter = mapApiMeter({
      id: 3,
      name: "Backup",
      meter_number: null,
      safe_limit: 200,
      billing_cycle_start_day: 1,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    });
    expect(meter.meterNumber).toBeUndefined();
    expect(meter.id).toBe("3");
  });

  it("keeps the server id as a numeric string so it can be sent back", () => {
    const meter = mapApiMeter({
      id: 42,
      name: "Shop",
      meter_number: null,
      safe_limit: 100,
      billing_cycle_start_day: 10,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    });
    expect(Number(meter.id)).toBe(42);
    expect(meter.billingCycleStartDate).toBe("10");
  });
});

describe("mapApiReading", () => {
  it("converts a server reading into the app reading shape", () => {
    const reading = mapApiReading({
      id: 15,
      meter_id: 7,
      reading: 4523,
      recorded_at: "2026-02-01T00:00:00Z",
      created_at: "2026-02-01T01:00:00Z",
    });
    expect(reading).toEqual({
      id: "15",
      meterId: "7",
      reading: 4523,
      recordedAt: "2026-02-01T00:00:00Z",
      createdAt: "2026-02-01T01:00:00Z",
    });
  });
});

function mockResponse(status: number, body?: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: () =>
      Promise.resolve(body === undefined ? "" : JSON.stringify(body)),
  } as unknown as Response;
}

const serverMeter = {
  id: 7,
  name: "Main House",
  meter_number: null,
  safe_limit: 300,
  billing_cycle_start_day: 3,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-02T00:00:00Z",
};

const serverReading = {
  id: 15,
  meter_id: 7,
  reading: 4523,
  recorded_at: "2026-02-01T00:00:00Z",
  created_at: "2026-02-01T01:00:00Z",
};

describe("bill API calls", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("updateBill sends PATCH with the changed fields", async () => {
    const updated = { id: 9, billing_month: "2026-11", units: 250, amount_paid: null };
    fetchMock.mockResolvedValue(mockResponse(200, updated));

    const bill = await api.updateBill("tok", 9, {
      billing_month: "2026-11",
      units: 250,
      amount_paid: null,
    });

    expect(bill).toEqual(updated);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/bills/9`);
    expect(init.method).toBe("PATCH");
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(JSON.parse(init.body)).toEqual({
      billing_month: "2026-11",
      units: 250,
      amount_paid: null,
    });
  });

  it("updateBill surfaces server errors as ApiError", async () => {
    fetchMock.mockResolvedValue(
      mockResponse(409, {
        detail: { code: "duplicate_month", message: "Bill already exists for 2026-11" },
      }),
    );

    await expect(api.updateBill("tok", 9, { billing_month: "2026-11" })).rejects.toMatchObject({
      status: 409,
      code: "duplicate_month",
      message: "Bill already exists for 2026-11",
    });
  });

  it("deleteBill sends DELETE and accepts an empty 204 response", async () => {
    fetchMock.mockResolvedValue(mockResponse(204));

    await expect(api.deleteBill("tok", 9)).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/bills/9`);
    expect(init.method).toBe("DELETE");
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(init.body).toBeUndefined();
  });
});

describe("expired-session handling", () => {
  const fetchMock = jest.fn();
  const unauthorized = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    unauthorized.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
    setUnauthorizedHandler(unauthorized);
  });

  afterAll(() => {
    setUnauthorizedHandler(() => {});
  });

  it("notifies when the token is invalid", async () => {
    fetchMock.mockResolvedValue(
      mockResponse(401, { detail: { code: "invalid_token", message: "Token is invalid" } }),
    );

    await expect(api.listBills("stale")).rejects.toBeInstanceOf(ApiError);
    expect(unauthorized).toHaveBeenCalledTimes(1);
  });

  it("notifies when the request is unauthenticated", async () => {
    fetchMock.mockResolvedValue(
      mockResponse(401, { detail: { code: "unauthenticated", message: "Login required" } }),
    );

    await expect(api.listBills("")).rejects.toMatchObject({ code: "unauthenticated" });
    expect(unauthorized).toHaveBeenCalledTimes(1);
  });

  it("does not log out for a wrong password", async () => {
    fetchMock.mockResolvedValue(
      mockResponse(401, {
        detail: { code: "invalid_credentials", message: "Invalid email or password" },
      }),
    );

    await expect(
      api.login({ email: "a@b.com", password: "wrong" }),
    ).rejects.toMatchObject({ code: "invalid_credentials" });
    expect(unauthorized).not.toHaveBeenCalled();
  });
});

describe("meter API calls", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("listMeters maps every row", async () => {
    fetchMock.mockResolvedValue(mockResponse(200, [serverMeter]));

    const meters = await api.listMeters("tok");

    expect(meters).toHaveLength(1);
    expect(meters[0].id).toBe("7");
    expect(meters[0].safeLimit).toBe(300);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/meters`);
    expect(init.method).toBe("GET");
  });

  it("createMeter posts the server field names and maps the result", async () => {
    fetchMock.mockResolvedValue(mockResponse(201, serverMeter));

    const meter = await api.createMeter("tok", {
      name: "Main House",
      meter_number: null,
      safe_limit: 300,
      billing_cycle_start_day: 3,
    });

    expect(meter.id).toBe("7");
    expect(meter.billingCycleStartDate).toBe("3");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/meters`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      name: "Main House",
      meter_number: null,
      safe_limit: 300,
      billing_cycle_start_day: 3,
    });
  });

  it("updateMeter sends PATCH to the numeric id", async () => {
    fetchMock.mockResolvedValue(mockResponse(200, serverMeter));

    const meter = await api.updateMeter("tok", 7, { name: "Renamed" });

    expect(meter.name).toBe("Main House");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/meters/7`);
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(init.body)).toEqual({ name: "Renamed" });
  });

  it("deleteMeter sends DELETE", async () => {
    fetchMock.mockResolvedValue(mockResponse(204));

    await expect(api.deleteMeter("tok", 7)).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/meters/7`);
    expect(init.method).toBe("DELETE");
  });
});

describe("reading API calls", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("listReadings maps rows for a meter", async () => {
    fetchMock.mockResolvedValue(mockResponse(200, [serverReading]));

    const readings = await api.listReadings("tok", 7);

    expect(readings).toEqual([
      {
        id: "15",
        meterId: "7",
        reading: 4523,
        recordedAt: "2026-02-01T00:00:00Z",
        createdAt: "2026-02-01T01:00:00Z",
      },
    ]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE_URL}/api/v1/meters/7/readings`);
  });

  it("createReading posts reading and recorded_at and maps the result", async () => {
    fetchMock.mockResolvedValue(mockResponse(201, serverReading));

    const reading = await api.createReading("tok", 7, {
      reading: 4523,
      recorded_at: "2026-02-01T00:00:00Z",
    });

    expect(reading.id).toBe("15");
    expect(reading.meterId).toBe("7");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/meters/7/readings`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      reading: 4523,
      recorded_at: "2026-02-01T00:00:00Z",
    });
  });

  it("createReading surfaces the 422 reading rule codes", async () => {
    fetchMock.mockResolvedValue(
      mockResponse(422, {
        detail: {
          code: "reading_decreased",
          message: "Reading 4000 is lower than the previous reading 4523",
        },
      }),
    );

    await expect(
      api.createReading("tok", 7, { reading: 4000, recorded_at: "2026-03-01T00:00:00Z" }),
    ).rejects.toMatchObject({
      status: 422,
      code: "reading_decreased",
      message: "Reading 4000 is lower than the previous reading 4523",
    });
  });

  it("deleteReading sends DELETE to the nested path", async () => {
    fetchMock.mockResolvedValue(mockResponse(204));

    await expect(api.deleteReading("tok", 7, 15)).resolves.toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_BASE_URL}/api/v1/meters/7/readings/15`);
    expect(init.method).toBe("DELETE");
  });
});
