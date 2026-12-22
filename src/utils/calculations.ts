import { Meter, Reading } from "../types";

const DAY_MS = 1000 * 60 * 60 * 24;

/**
 * Sort order for readings: oldest first. Readings from the form are all
 * stored at local midnight, so two on the same day tie; a meter only counts
 * up, so the higher reading is the later one.
 */
export function compareReadingsOldestFirst(a: Reading, b: Reading): number {
  const byTime =
    new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime();
  return byTime !== 0 ? byTime : a.reading - b.reading;
}

function getBillingCycleDay(billingCycleStartDate: string): number {
  const parsed = Number(billingCycleStartDate);
  if (!Number.isInteger(parsed)) {
    return 1;
  }
  return Math.min(31, Math.max(1, parsed));
}

/** Cycle start in a given month, clamped to that month's last day. */
function getCycleStartInMonth(
  year: number,
  month: number,
  cycleDay: number,
): Date {
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(cycleDay, lastDay));
}

export function getCurrentCycleStartDate(
  billingCycleStartDate: string,
  referenceDate = new Date(),
): Date {
  const cycleDay = getBillingCycleDay(billingCycleStartDate);
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  const startThisMonth = getCycleStartInMonth(year, month, cycleDay);
  // Compare with the clamped date so day 31 works in shorter months.
  if (referenceDate.getTime() >= startThisMonth.getTime()) {
    return startThisMonth;
  }

  return getCycleStartInMonth(year, month - 1, cycleDay);
}

export function getCurrentCycleEndDate(
  billingCycleStartDate: string,
  referenceDate = new Date(),
): Date {
  const cycleStart = getCurrentCycleStartDate(
    billingCycleStartDate,
    referenceDate,
  );
  const cycleDay = getBillingCycleDay(billingCycleStartDate);
  return getCycleStartInMonth(
    cycleStart.getFullYear(),
    cycleStart.getMonth() + 1,
    cycleDay,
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
  const cycleEnd = getCurrentCycleEndDate(
    billingCycleStartDate,
    referenceDate,
  );
  const diff = cycleEnd.getTime() - cycleStart.getTime();
  return Math.max(1, Math.round(diff / DAY_MS));
}

/**
 * Returns readings for a meter that fall within its current billing cycle.
 */
export function getReadingsInCycle(
  readings: Reading[],
  meter: Meter,
  referenceDate = new Date(),
): Reading[] {
  const cycleStart = getCurrentCycleStartDate(
    meter.billingCycleStartDate,
    referenceDate,
  ).getTime();
  const cycleEnd = getCurrentCycleEndDate(
    meter.billingCycleStartDate,
    referenceDate,
  ).getTime();
  return readings
    .filter((r) => {
      if (r.meterId !== meter.id) return false;
      const time = new Date(r.recordedAt).getTime();
      return time >= cycleStart && time < cycleEnd;
    })
    .sort(compareReadingsOldestFirst);
}

/**
 * The meter's most recent reading, from any billing cycle, or undefined
 * when it has none.
 */
export function getLatestReading(
  readings: Reading[],
  meterId: string,
): Reading | undefined {
  let latest: Reading | undefined;
  for (const reading of readings) {
    if (reading.meterId !== meterId) continue;
    if (!latest || compareReadingsOldestFirst(reading, latest) > 0) {
      latest = reading;
    }
  }
  return latest;
}

/**
 * Units used between `start` (inclusive) and `end` (exclusive), in ms.
 *
 * Usage = newest reading in the period minus the starting point. The
 * starting point is the last reading taken before the period began
 * (usually the bill reading), so usage that crosses the boundary is
 * counted and one new reading is enough. With no earlier reading, the
 * first reading inside the period is the starting point.
 * Returns 0 while the period has no readings.
 */
function getUnitsUsedBetween(
  readings: Reading[],
  meterId: string,
  start: number,
  end: number,
): number {
  const meterReadings = readings
    .filter((r) => r.meterId === meterId)
    .sort(compareReadingsOldestFirst);
  const timeOf = (r: Reading) => new Date(r.recordedAt).getTime();
  const inPeriod = meterReadings.filter(
    (r) => timeOf(r) >= start && timeOf(r) < end,
  );
  if (inPeriod.length === 0) return 0;

  const before = meterReadings.filter((r) => timeOf(r) < start);
  const startingPoint =
    before.length > 0 ? before[before.length - 1] : inPeriod[0];
  const latest = inPeriod[inPeriod.length - 1];
  return Math.max(0, latest.reading - startingPoint.reading);
}

/** A reading plus the units used since the reading before it. */
export type ReadingWithUsage = {
  reading: Reading;
  /** null for the meter's first reading. */
  unitsSincePrevious: number | null;
  /** The reading before this one, if any. */
  previous: Reading | null;
};

/**
 * A meter's readings, newest first, each with the units used since the
 * reading before it.
 */
export function getReadingsWithUsage(
  readings: Reading[],
  meterId: string,
): ReadingWithUsage[] {
  const oldestFirst = readings
    .filter((r) => r.meterId === meterId)
    .sort(compareReadingsOldestFirst);
  return oldestFirst
    .map((reading, index) => {
      const previous = index > 0 ? oldestFirst[index - 1] : null;
      return {
        reading,
        previous,
        unitsSincePrevious: previous
          ? Math.max(0, reading.reading - previous.reading)
          : null,
      };
    })
    .reverse();
}

/**
 * Units consumed in the current billing cycle, counted from the last
 * reading before the cycle started (see getUnitsUsedBetween).
 */
export function getConsumedUnits(
  readings: Reading[],
  meter: Meter,
  referenceDate = new Date(),
): number {
  const cycleStart = getCurrentCycleStartDate(
    meter.billingCycleStartDate,
    referenceDate,
  ).getTime();
  const cycleEnd = getCurrentCycleEndDate(
    meter.billingCycleStartDate,
    referenceDate,
  ).getTime();
  return getUnitsUsedBetween(readings, meter.id, cycleStart, cycleEnd);
}

/**
 * Remaining safe units before hitting the threshold.
 */
export function getRemainingUnits(consumed: number, safeLimit: number): number {
  return Math.max(0, safeLimit - consumed);
}

/**
 * Days elapsed since the billing cycle start date (cycle start day = day 1).
 */
export function getDaysSinceCycleStart(
  billingCycleStartDate: string,
  referenceDate = new Date(),
): number {
  const start = getCurrentCycleStartDate(
    billingCycleStartDate,
    referenceDate,
  );
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const diffDays = Math.round((today.getTime() - start.getTime()) / DAY_MS);
  return Math.max(1, diffDays + 1);
}

/**
 * Days left in the current billing cycle after today.
 */
export function getDaysRemainingInCycle(
  billingCycleStartDate: string,
  referenceDate = new Date(),
): number {
  const cycleLength = getCurrentCycleLengthDays(
    billingCycleStartDate,
    referenceDate,
  );
  const daysPassed = getDaysSinceCycleStart(
    billingCycleStartDate,
    referenceDate,
  );
  return Math.max(0, cycleLength - daysPassed);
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
  referenceDate = new Date(),
): { label: string; units: number }[] {
  const now = referenceDate;
  const result: { label: string; units: number }[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = date.getFullYear();
    const month = date.getMonth();

    // Same rule as the billing cycle: count from the last reading before
    // the month started, so usage across the month boundary isn't lost.
    const units = getUnitsUsedBetween(
      readings,
      meter.id,
      new Date(year, month, 1).getTime(),
      new Date(year, month + 1, 1).getTime(),
    );

    result.push({
      label: date.toLocaleString("default", { month: "short" }),
      units,
    });
  }

  return result;
}
