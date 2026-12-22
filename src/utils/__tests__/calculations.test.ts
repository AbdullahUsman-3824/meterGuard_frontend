import {
  getConsumedUnits,
  getCurrentCycleEndDate,
  getCurrentCycleLengthDays,
  getCurrentCycleStartDate,
  getDailyAverage,
  getDaysRemainingInCycle,
  getDaysSinceCycleStart,
  getLatestReading,
  getMonthlyHistory,
  getProgressPercent,
  getProgressStatus,
  getReadingsWithUsage,
  getRemainingUnits,
} from "../calculations";
import type { Meter, Reading } from "../../types";

function localDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const meter = {
  id: "m1",
  name: "Home",
  safeLimit: 300,
  billingCycleStartDate: "1",
  createdAt: new Date().toISOString(),
} as Meter;

function reading(id: string, value: number, daysAgo: number): Reading {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    id,
    meterId: "m1",
    reading: value,
    recordedAt: d.toISOString(),
  } as Reading;
}

describe("consumption calculations", () => {
  it("computes consumed units from the first and latest reading in the cycle", () => {
    const readings = [reading("a", 1000, 2), reading("b", 1245, 0)];
    expect(getConsumedUnits(readings, meter)).toBe(245);
  });

  it("returns zero for a new meter with a single reading", () => {
    expect(getConsumedUnits([reading("a", 1000, 0)], meter)).toBe(0);
  });

  it("clamps remaining units at zero", () => {
    expect(getRemainingUnits(245, 300)).toBe(55);
    expect(getRemainingUnits(400, 300)).toBe(0);
  });

  it("computes daily average and guards against zero days", () => {
    expect(getDailyAverage(245, 7)).toBe(35);
    expect(getDailyAverage(245, 0)).toBe(0);
  });

  it("maps progress percent to a status threshold", () => {
    expect(getProgressPercent(150, 300)).toBe(50);
    expect(getProgressPercent(900, 300)).toBe(100);
    expect(getProgressStatus(50)).toBe("safe");
    expect(getProgressStatus(80)).toBe("warning");
    expect(getProgressStatus(95)).toBe("danger");
  });
});

describe("usage counted from the last reading before the period", () => {
  // Cycle starts on the 22nd; "today" is 25 Dec 2026, so the cycle is
  // 22 Dec - 22 Jan and the 3 Dec reading belongs to the previous cycle.
  const cycleMeter = { ...meter, billingCycleStartDate: "22" } as Meter;
  const today = new Date(2026, 11, 25);

  function readingOn(id: string, value: number, date: Date): Reading {
    return {
      id,
      meterId: "m1",
      reading: value,
      recordedAt: date.toISOString(),
    } as Reading;
  }

  it("counts one new reading against the reading before the cycle", () => {
    const readings = [
      readingOn("a", 4523, new Date(2026, 11, 1)),
      readingOn("b", 4530, new Date(2026, 11, 3)),
      readingOn("c", 4560, new Date(2026, 11, 23)),
    ];
    expect(getConsumedUnits(readings, cycleMeter, today)).toBe(30);
  });

  it("is zero while the new cycle has no readings yet", () => {
    const readings = [
      readingOn("a", 4523, new Date(2026, 11, 1)),
      readingOn("b", 4530, new Date(2026, 11, 3)),
    ];
    expect(getConsumedUnits(readings, cycleMeter, today)).toBe(0);
  });

  it("falls back to the first reading in the cycle when none came before", () => {
    const readings = [
      readingOn("a", 100, new Date(2026, 11, 22)),
      readingOn("b", 140, new Date(2026, 11, 24)),
    ];
    expect(getConsumedUnits(readings, cycleMeter, today)).toBe(40);
  });

  it("treats the higher of two same-day readings as the latest", () => {
    const sameDay = new Date(2026, 11, 22);
    const readings = [
      readingOn("hi", 4560, sameDay),
      readingOn("lo", 4523, sameDay),
    ];
    expect(getLatestReading(readings, "m1")?.reading).toBe(4560);
    expect(getConsumedUnits(readings, cycleMeter, today)).toBe(37);
  });

  it("lists readings newest first with units since the previous one", () => {
    const readings = [
      readingOn("b", 4530, new Date(2026, 11, 3)),
      readingOn("a", 4523, new Date(2026, 11, 1)),
      { ...readingOn("x", 9, new Date(2026, 11, 2)), meterId: "other" },
    ];
    const rows = getReadingsWithUsage(readings, "m1");
    expect(rows.map((r) => [r.reading.id, r.unitsSincePrevious])).toEqual([
      ["b", 7],
      ["a", null],
    ]);
  });

  it("ignores other meters' readings", () => {
    const readings = [
      { ...readingOn("x", 1, new Date(2026, 11, 2)), meterId: "other" },
      readingOn("a", 100, new Date(2026, 11, 22)),
      readingOn("b", 140, new Date(2026, 11, 24)),
    ];
    expect(getConsumedUnits(readings, cycleMeter, today)).toBe(40);
  });

  it("counts monthly usage across the month boundary", () => {
    const readings = [
      readingOn("a", 100, new Date(2026, 10, 28)),
      readingOn("b", 130, new Date(2026, 11, 5)),
    ];
    const history = getMonthlyHistory(readings, meter, 2, today);
    expect(history.map((m) => m.units)).toEqual([0, 30]);
  });
});

describe("billing cycle calculations", () => {
  it("starts the cycle in the current month once the cycle day is reached", () => {
    const reference = new Date(2026, 2, 20, 12); // 20 Mar 2026
    expect(localDateString(getCurrentCycleStartDate("15", reference))).toBe(
      "2026-03-15",
    );
    expect(localDateString(getCurrentCycleEndDate("15", reference))).toBe(
      "2026-04-15",
    );
    expect(getCurrentCycleLengthDays("15", reference)).toBe(31);
  });

  it("uses the previous month's cycle start before the cycle day", () => {
    const reference = new Date(2026, 2, 10, 12); // 10 Mar 2026
    expect(localDateString(getCurrentCycleStartDate("15", reference))).toBe(
      "2026-02-15",
    );
    expect(getCurrentCycleLengthDays("15", reference)).toBe(28);
  });

  it("clamps day 31 to the last day of shorter months", () => {
    const reference = new Date(2026, 1, 28, 12); // 28 Feb 2026
    expect(localDateString(getCurrentCycleStartDate("31", reference))).toBe(
      "2026-02-28",
    );
    expect(localDateString(getCurrentCycleEndDate("31", reference))).toBe(
      "2026-03-31",
    );
    expect(getCurrentCycleLengthDays("31", reference)).toBe(31);
  });

  it("counts cycle days inclusively and returns days left in the cycle", () => {
    const reference = new Date(2026, 11, 21, 15); // 21 Dec 2026
    expect(getDaysSinceCycleStart("1", reference)).toBe(21);
    expect(getCurrentCycleLengthDays("1", reference)).toBe(31);
    expect(getDaysRemainingInCycle("1", reference)).toBe(10);
    expect(
      getDaysSinceCycleStart("1", new Date(2026, 11, 1, 8)),
    ).toBe(1);

    const midCycle = new Date(2026, 2, 10, 12); // 10 Mar 2026
    expect(getDaysSinceCycleStart("15", midCycle)).toBe(24);
    expect(getDaysRemainingInCycle("15", midCycle)).toBe(4);
  });
});
