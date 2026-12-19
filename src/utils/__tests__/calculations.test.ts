import {
  getConsumedUnits,
  getDailyAverage,
  getProgressPercent,
  getProgressStatus,
  getRemainingUnits,
} from "../calculations";
import type { Meter, Reading } from "../../types";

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
