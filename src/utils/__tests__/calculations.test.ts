import {
  getConsumedUnits,
  getCurrentCycleEndDate,
  getCurrentCycleLengthDays,
  getCurrentCycleStartDate,
  getDailyAverage,
  getDaysRemainingInCycle,
  getDaysSinceCycleStart,
  getProgressPercent,
  getProgressStatus,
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

  it("returns zero with fewer than two readings", () => {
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
