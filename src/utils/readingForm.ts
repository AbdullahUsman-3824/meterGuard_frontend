import { z } from "zod";

/** Server error codes about the reading value: shown under the reading field. */
export const READING_FIELD_ERRORS = [
  "reading_decreased",
  "reading_exceeds_later",
];

/** Server error codes about the date: shown under the date field. */
export const READING_DATE_ERRORS = ["reading_in_future"];

export const FUTURE_DATE_MESSAGE = "The reading date cannot be in the future";

/** True when a YYYY-MM-DD date is after today (local time). */
export function isFutureDate(value: string): boolean {
  // Both sides are YYYY-MM-DD, so comparing the strings compares the dates.
  return value > toDateInputValue(new Date());
}

export const readingFormSchema = z.object({
  reading: z
    .string()
    .min(1, "Reading value is required")
    .refine(
      (v) => !isNaN(Number(v)) && Number(v) >= 0,
      "Must be a valid non-negative number",
    ),
  recordedAt: z
    .string()
    .min(1, "Date is required")
    .refine((v) => !isNaN(Date.parse(v)), "Enter a valid date (YYYY-MM-DD)")
    .refine((v) => !isFutureDate(v), FUTURE_DATE_MESSAGE),
});

export type ReadingFormValues = z.infer<typeof readingFormSchema>;

/** ISO timestamp or Date -> local YYYY-MM-DD for the date input. */
export function toDateInputValue(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Local YYYY-MM-DD from the date input -> ISO timestamp for the API. */
export function toRecordedAt(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(value).toISOString();
  // Build the date in local time so the calendar day does not shift.
  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  ).toISOString();
}
