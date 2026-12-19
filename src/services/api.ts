import { Platform } from "react-native";
import type {
  Anomaly,
  AuthResponse,
  AuthUser,
  Bill,
  BillActualResult,
  BillInput,
  Prediction,
} from "../types";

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
    throw toApiError(response.status, payload);
  }
  return payload as T;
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
};
