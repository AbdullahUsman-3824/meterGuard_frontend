import { z } from "zod";

export const BILLING_CYCLE_DAY_HINT =
  "Day of the month your billing cycle starts (1-31). Days past a month's end, such as 31 in February, fall back to the last day of that month.";

export const HOUSEHOLD_SIZE_HINT =
  "Number of people living in your home (1-50). The forecast model uses this to estimate your usage.";

/** Keeps the cycle-day field to at most two digits. */
export function sanitizeBillingCycleDayInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 2);
}

export function sanitizeHouseholdSizeInput(value: string): string {
  return value.replace(/\D/g, "").slice(0, 2);
}

export const meterDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Meter name is required")
    .max(80, "Meter name must be 80 characters or fewer"),
  meterNumber: z
    .string()
    .trim()
    .max(40, "Meter number must be 40 characters or fewer"),
  safeLimit: z
    .string()
    .min(1, "Safe limit is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) > 0 && Number(v) <= 100000,
      "Must be a number between 1 and 100000",
    ),
  billingCycleStartDate: z
    .string()
    .min(1, "Billing cycle start day is required")
    .refine((v) => {
      if (!/^\d{1,2}$/.test(v)) return false;
      const n = Number(v);
      return Number.isInteger(n) && n >= 1 && n <= 31;
    }, "Billing cycle start day must be between 1 and 31"),
});

export type MeterDetailsValues = z.infer<typeof meterDetailsSchema>;
