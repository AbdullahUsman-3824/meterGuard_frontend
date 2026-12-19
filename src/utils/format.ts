const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12" -> "December 2026" */
export function formatMonthLabel(month: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (!match) return month;
  const year = match[1];
  const index = Number(match[2]) - 1;
  return `${MONTH_NAMES[index]} ${year}`;
}

/** Current month formatted as YYYY-MM */
export function currentMonth(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function isValidMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** Oldest billing month the backend accepts. */
export const OLDEST_BILL_MONTH = "2000-01";

/** True when a valid YYYY-MM month is earlier than the oldest allowed month. */
export function isMonthTooOld(value: string): boolean {
  return isValidMonth(value) && value < OLDEST_BILL_MONTH;
}

/** True when a valid YYYY-MM month is later than the current month. */
export function isFutureMonth(
  value: string,
  referenceDate: Date = new Date(),
): boolean {
  if (!isValidMonth(value)) return false;
  return value > currentMonth(referenceDate);
}

export function formatNumber(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return "-";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

export function formatMoney(amount: number, currency = "PKR"): string {
  if (!Number.isFinite(amount)) return "-";
  return `${currency} ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}
