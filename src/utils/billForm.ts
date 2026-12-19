import { z } from "zod";
import { ApiError } from "../services/api";
import { isFutureMonth, isMonthTooOld, isValidMonth } from "./format";

export const billFormSchema = z.object({
  billingMonth: z
    .string()
    .trim()
    .refine(
      (v) => isValidMonth(v),
      "Use the format YYYY-MM, for example 2026-11",
    )
    .refine((v) => !isFutureMonth(v), "Billing month cannot be in the future")
    .refine(
      (v) => !isMonthTooOld(v),
      "Billing month cannot be before 2000-01",
    ),
  units: z
    .string()
    .refine(
      (v) =>
        v.trim() !== "" &&
        !isNaN(Number(v)) &&
        Number(v) >= 0 &&
        Number(v) <= 100000,
      "Enter a valid non-negative number of units",
    ),
  amountPaid: z
    .string()
    .refine(
      (v) => v.trim() === "" || (!isNaN(Number(v)) && Number(v) >= 0),
      "Amount must be a non-negative number or left blank",
    ),
});

export type BillFormValues = z.infer<typeof billFormSchema>;

export function billErrorMessage(err: ApiError): string {
  if (err.code === "duplicate_month") {
    return "You already recorded a bill for that month.";
  }
  if (err.code === "future_month") {
    return "Billing month cannot be in the future.";
  }
  if (err.code === "month_too_old") {
    return "Billing month is too old. Use 2000-01 or later.";
  }
  return err.message;
}
