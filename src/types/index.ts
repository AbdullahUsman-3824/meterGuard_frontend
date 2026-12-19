export type Meter = {
  id: string;
  name: string;
  meterNumber?: string;
  safeLimit: number;
  billingCycleStartDate: string; // Day of month as string (1-31)
  createdAt: string;
  updatedAt: string;
};

export type Reading = {
  id: string;
  meterId: string;
  reading: number;
  recordedAt: string; // ISO date string
  createdAt: string;
};

// --- Cloud API types ---

export type AuthUser = {
  id: number;
  email: string;
  name: string;
  household_size: number;
};

export type AuthResponse = {
  access_token: string;
  token_type: string;
  user: AuthUser;
};

export type UserUpdate = {
  name?: string;
  household_size?: number;
};

export type PasswordChange = {
  current_password: string;
  new_password: string;
};

export type Bill = {
  id: number;
  billing_month: string; // YYYY-MM
  units: number;
  amount_paid: number | null;
  is_confirmed: boolean;
  confirmed_at: string | null;
  created_at: string;
};

export type BillInput = {
  billing_month: string;
  units: number;
  amount_paid?: number;
};

export type BillUpdate = {
  billing_month?: string;
  units?: number;
  amount_paid?: number | null;
};

export type BillActualResult = {
  bill: Bill;
  prediction: {
    id: number;
    target_month: string;
    predicted_units: number;
    actual_units: number;
    prediction_error: number;
  } | null;
};

export type TariffBreakdownItem = {
  units: number;
  rate_per_unit: number;
  cost: number;
};

export type EstimatedBill = {
  currency: string;
  provider: string;
  effective_date?: string | null;
  energy_charge: number;
  fixed_monthly_charge: number;
  estimated_bill: number;
  breakdown: TariffBreakdownItem[];
  note: string;
};

export type BillEstimate = EstimatedBill & {
  units: number;
};

export type LastYearComparison = {
  month: string;
  units: number;
  change_percent: number;
};

export type Prediction = {
  target_month: string;
  predicted_units: number;
  estimated_bill: EstimatedBill;
  model_version: string;
  baseline_units: number;
  last_month_units: number;
  last_year_same_month: LastYearComparison | null;
  history_months_used: number;
};

export type PredictionHistoryItem = {
  month: string;
  actual_units: number | null;
  predicted_units: number | null;
  difference: number | null; // actual minus predicted
  actual_bill: number | null;
  estimated_bill: number | null;
  is_confirmed: boolean;
  model_version: string | null;
  is_backfilled: boolean;
};

export type Anomaly = {
  id: number;
  billing_month: string;
  units: number;
  anomaly_score: number;
  status: "explained" | "unexplained";
  explanation: string;
  model_version: string;
  detected_at: string;
};

export type AnomalyHistoryItem = Anomaly & {
  resolved_at: string | null; // null while the alert is still active
};

// --- Cloud meter/reading shapes (see app/schemas.py in the backend repo) ---

export type ApiMeter = {
  id: number;
  name: string;
  meter_number: string | null;
  safe_limit: number;
  billing_cycle_start_day: number;
  created_at: string;
  updated_at: string;
};

export type MeterInput = {
  name: string;
  meter_number?: string | null;
  safe_limit?: number;
  billing_cycle_start_day?: number;
};

export type ApiReading = {
  id: number;
  meter_id: number;
  reading: number;
  recorded_at: string;
  created_at: string;
};
