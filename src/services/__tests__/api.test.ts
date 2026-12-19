import { ApiError, toApiError } from "../api";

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
