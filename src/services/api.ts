import { Platform } from "react-native";
import type {
  Anomaly,
  ApiMeter,
  ApiReading,
  AuthResponse,
  AuthUser,
  Bill,
  BillActualResult,
  BillInput,
  BillUpdate,
  Meter,
  MeterInput,
  Prediction,
  Reading,
} from "../types";
import { notifyUnauthorized } from "./authEvents";

function defaultBaseUrl(): string {
  if (Platform.OS === "android") {
    // Android emulator reachable host machine loopback
    return "http://10.0.2.2:8000";
  }
  return "http://localhost:8000";
}

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || defaultBaseUrl()
).replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 12000;

export class ApiError extends Error {
  status: number | null;
  code: string;
  details: unknown;

  constructor(message: string, status: number | null, code: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isNetworkError(): boolean {
    return this.status === null;
  }
}

type RequestOptions = {
  method?: string;
  token?: string | null;
  body?: unknown;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    throw new ApiError(
      "Cannot reach the MeterGuard service. Check your connection and try again.",
      null,
      "network_error",
    );
  }
  clearTimeout(timer);

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const apiError = toApiError(response.status, payload);
    if (isSessionExpiredError(apiError)) {
      notifyUnauthorized();
    }
    throw apiError;
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return payload as T;
}

/** True when the server rejected the saved login token (not a wrong password). */
export function isSessionExpiredError(error: ApiError): boolean {
  return (
    error.status === 401 &&
    (error.code === "invalid_token" || error.code === "unauthenticated")
  );
}

export function mapApiMeter(meter: ApiMeter): Meter {
  return {
    id: String(meter.id),
    name: meter.name,
    meterNumber: meter.meter_number ?? undefined,
    safeLimit: meter.safe_limit,
    billingCycleStartDate: String(meter.billing_cycle_start_day),
    createdAt: meter.created_at,
    updatedAt: meter.updated_at,
  };
}

export function mapApiReading(reading: ApiReading): Reading {
  return {
    id: String(reading.id),
    meterId: String(reading.meter_id),
    reading: reading.reading,
    recordedAt: reading.recorded_at,
    createdAt: reading.created_at,
  };
}

export function toApiError(status: number, payload: unknown): ApiError {
  const data = (payload ?? {}) as Record<string, unknown>;
  const detail = data.detail as Record<string, unknown> | string | undefined;

  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    const code = typeof detail.code === "string" ? detail.code : "error";
    const message =
      typeof detail.message === "string" ? detail.message : "Request failed";
    return new ApiError(message, status, code, detail);
  }
  if (typeof detail === "string") {
    return new ApiError(detail, status, "error");
  }
  if (typeof data.code === "string") {
    const message =
      typeof data.message === "string" ? data.message : "Request failed";
    return new ApiError(message, status, data.code, data.details);
  }
  return new ApiError(`Request failed (${status})`, status, "error");
}

export const api = {
  register(payload: {
    email: string;
    password: string;
    name: string;
    household_size?: number;
  }): Promise<AuthResponse> {
    return request<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: payload,
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: payload,
    });
  },

  me(token: string): Promise<AuthUser> {
    return request<AuthUser>("/api/v1/auth/me", { token });
  },

  listBills(token: string): Promise<Bill[]> {
    return request<Bill[]>("/api/v1/bills", { token });
  },

  createBill(token: string, payload: BillInput): Promise<Bill> {
    return request<Bill>("/api/v1/bills", {
      method: "POST",
      token,
      body: payload,
    });
  },

  confirmBillActual(
    token: string,
    billId: number,
    payload: { actual_units: number; actual_amount?: number },
  ): Promise<BillActualResult> {
    return request<BillActualResult>(`/api/v1/bills/${billId}/actual`, {
      method: "POST",
      token,
      body: payload,
    });
  },

  updateBill(token: string, billId: number, payload: BillUpdate): Promise<Bill> {
    return request<Bill>(`/api/v1/bills/${billId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },

  deleteBill(token: string, billId: number): Promise<void> {
    return request<void>(`/api/v1/bills/${billId}`, {
      method: "DELETE",
      token,
    });
  },

  getPrediction(token: string): Promise<Prediction> {
    return request<Prediction>("/api/v1/predictions/next-month", { token });
  },

  listAnomalies(token: string): Promise<Anomaly[]> {
    return request<Anomaly[]>("/api/v1/anomalies", { token });
  },

  updateAnomalyStatus(
    token: string,
    anomalyId: number,
    status: "explained" | "unexplained",
  ): Promise<Anomaly> {
    return request<Anomaly>(`/api/v1/anomalies/${anomalyId}`, {
      method: "PATCH",
      token,
      body: { status },
    });
  },

  async listMeters(token: string): Promise<Meter[]> {
    const rows = await request<ApiMeter[]>("/api/v1/meters", { token });
    return rows.map(mapApiMeter);
  },

  async createMeter(token: string, payload: MeterInput): Promise<Meter> {
    const row = await request<ApiMeter>("/api/v1/meters", {
      method: "POST",
      token,
      body: payload,
    });
    return mapApiMeter(row);
  },

  async getMeter(token: string, meterId: number): Promise<Meter> {
    const row = await request<ApiMeter>(`/api/v1/meters/${meterId}`, { token });
    return mapApiMeter(row);
  },

  async updateMeter(
    token: string,
    meterId: number,
    payload: Partial<MeterInput>,
  ): Promise<Meter> {
    const row = await request<ApiMeter>(`/api/v1/meters/${meterId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
    return mapApiMeter(row);
  },

  deleteMeter(token: string, meterId: number): Promise<void> {
    return request<void>(`/api/v1/meters/${meterId}`, {
      method: "DELETE",
      token,
    });
  },

  async listReadings(token: string, meterId: number): Promise<Reading[]> {
    const rows = await request<ApiReading[]>(
      `/api/v1/meters/${meterId}/readings`,
      { token },
    );
    return rows.map(mapApiReading);
  },

  async createReading(
    token: string,
    meterId: number,
    payload: { reading: number; recorded_at: string },
  ): Promise<Reading> {
    const row = await request<ApiReading>(
      `/api/v1/meters/${meterId}/readings`,
      {
        method: "POST",
        token,
        body: payload,
      },
    );
    return mapApiReading(row);
  },

  deleteReading(
    token: string,
    meterId: number,
    readingId: number,
  ): Promise<void> {
    return request<void>(`/api/v1/meters/${meterId}/readings/${readingId}`, {
      method: "DELETE",
      token,
    });
  },
};
