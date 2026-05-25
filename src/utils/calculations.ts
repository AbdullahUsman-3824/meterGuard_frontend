import { Meter, Reading } from "../types";

function getBillingCycleDay(billingCycleStartDate: string): number {
  const parsed = Number(billingCycleStartDate);
  if (!Number.isInteger(parsed)) {
    return 1;
  }
  return Math.min(31, Math.max(1, parsed));
}

export function getCurrentCycleStartDate(
  billingCycleStartDate: string,
  referenceDate = new Date(),
): Date {
  const cycleDay = getBillingCycleDay(billingCycleStartDate);
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth();
  const currentDay = referenceDate.getDate();

  const startThisMonth = new Date(
    currentYear,
    currentMonth,
    Math.min(cycleDay, new Date(currentYear, currentMonth + 1, 0).getDate()),
  );

  if (currentDay >= cycleDay) {
    return startThisMonth;
  }

  const previousMonthDate = new Date(currentYear, currentMonth - 1, 1);
  const previousMonthYear = previousMonthDate.getFullYear();
  const previousMonth = previousMonthDate.getMonth();
  const previousMonthLastDay = new Date(
    previousMonthYear,
    previousMonth + 1,
    0,
  ).getDate();

  return new Date(
    previousMonthYear,
    previousMonth,
    Math.min(cycleDay, previousMonthLastDay),
  );
}

export function getCurrentCycleLengthDays(
  billingCycleStartDate: string,
  referenceDate = new Date(),
): number {
  const cycleStart = getCurrentCycleStartDate(
    billingCycleStartDate,
    referenceDate,
  );
  const cycleDay = getBillingCycleDay(billingCycleStartDate);
  const nextMonthDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    1,
  );
  const nextMonthLastDay = new Date(
    nextMonthDate.getFullYear(),
    nextMonthDate.getMonth() + 1,
    0,
  ).getDate();
  const nextCycleStart = new Date(
    nextMonthDate.getFullYear(),
    nextMonthDate.getMonth(),
    Math.min(cycleDay, nextMonthLastDay),
  );
  const diff = nextCycleStart.getTime() - cycleStart.getTime();
  return Math.max(1, Math.round(diff / (1000 * 60 * 60 * 24)));
}

/**
 * Returns readings for a meter that fall within its current billing cycle.
 */
export function getReadingsInCycle(
  readings: Reading[],
  meter: Meter,
): Reading[] {
  const cycleStart = getCurrentCycleStartDate(
    meter.billingCycleStartDate,
  ).getTime();
  return readings
    .filter(
      (r) =>
        r.meterId === meter.id &&
        new Date(r.recordedAt).getTime() >= cycleStart,
    )
    .sort(
      (a, b) =>
        new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
    );
}

/**
 * Units consumed since billing cycle start.
 * Requires at least 2 readings. Returns 0 if not enough data.
 */
export function getConsumedUnits(readings: Reading[], meter: Meter): number {
  const cycleReadings = getReadingsInCycle(readings, meter);
  if (cycleReadings.length < 2) {
    // If only 1 reading in cycle, consumed = 0 (need a reference point)
    return 0;
  }
  const first = cycleReadings[0].reading;
  const latest = cycleReadings[cycleReadings.length - 1].reading;
  return Math.max(0, latest - first);
}

/**
 * Remaining safe units before hitting the threshold.
 */
export function getRemainingUnits(consumed: number, safeLimit: number): number {
  return Math.max(0, safeLimit - consumed);
}

/**
 * Days elapsed since the billing cycle start date.
 */
export function getDaysSinceCycleStart(billingCycleStartDate: string): number {
  const start = getCurrentCycleStartDate(billingCycleStartDate).getTime();
  const now = Date.now();
  const diff = now - start;
  return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

/**
 * Average daily consumption since billing cycle start.
 */
export function getDailyAverage(consumed: number, daysPassed: number): number {
  if (daysPassed <= 0) return 0;
  return parseFloat((consumed / daysPassed).toFixed(2));
}

/**
 * Progress percentage toward safe limit. Capped at 100.
 */
export function getProgressPercent(
  consumed: number,
  safeLimit: number,
): number {
  if (safeLimit <= 0) return 0;
  return Math.min(100, Math.round((consumed / safeLimit) * 100));
}

/**
 * Returns status based on progress percentage.
 */
export function getProgressStatus(
  percent: number,
): "safe" | "warning" | "danger" {
  if (percent >= 90) return "danger";
  if (percent >= 75) return "warning";
  return "safe";
}

/**
 * Build monthly chart data: last N months of consumption.
 * Returns array of { label, units } sorted oldest first.
 */
export function getMonthlyHistory(
  readings: Reading[],
  meter: Meter,
  months: number = 6,
): { label: string; units: number }[] {
  const now = new Date();
  const result: { label: string; units: number }[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = date.getFullYear();
    const month = date.getMonth();

    const monthReadings = readings
      .filter((r) => {
        if (r.meterId !== meter.id) return false;
        const d = new Date(r.recordedAt);
        return d.getFullYear() === year && d.getMonth() === month;
      })
      .sort(
        (a, b) =>
          new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
      );

    let units = 0;
    if (monthReadings.length >= 2) {
      units = Math.max(
        0,
        monthReadings[monthReadings.length - 1].reading -
          monthReadings[0].reading,
      );
    }

    result.push({
      label: date.toLocaleString("default", { month: "short" }),
      units,
    });
  }

  return result;
}
