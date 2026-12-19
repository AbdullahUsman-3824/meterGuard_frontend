import {
  OLDEST_BILL_MONTH,
  currentMonth,
  formatMoney,
  formatMonthLabel,
  formatNumber,
  isFutureMonth,
  isMonthTooOld,
  isValidMonth,
} from "../format";

describe("formatMonthLabel", () => {
  it("formats a valid YYYY-MM month", () => {
    expect(formatMonthLabel("2026-12")).toBe("December 2026");
    expect(formatMonthLabel("2025-01")).toBe("January 2025");
  });

  it("returns the input unchanged when invalid", () => {
    expect(formatMonthLabel("2026-13")).toBe("2026-13");
    expect(formatMonthLabel("nope")).toBe("nope");
  });
});

describe("currentMonth", () => {
  it("zero-pads the month", () => {
    expect(currentMonth(new Date(2026, 0, 15))).toBe("2026-01");
    expect(currentMonth(new Date(2026, 11, 1))).toBe("2026-12");
  });
});

describe("isValidMonth", () => {
  it("accepts 01-12 and rejects other months", () => {
    expect(isValidMonth("2026-06")).toBe(true);
    expect(isValidMonth("2026-00")).toBe(false);
    expect(isValidMonth("2026-13")).toBe(false);
    expect(isValidMonth("2026-6")).toBe(false);
  });
});

describe("isFutureMonth", () => {
  const reference = new Date(2026, 11, 19); // December 2026

  it("is true only for months after the reference month", () => {
    expect(isFutureMonth("2027-01", reference)).toBe(true);
    expect(isFutureMonth("2026-12", reference)).toBe(false);
    expect(isFutureMonth("2026-11", reference)).toBe(false);
  });

  it("ignores invalid month strings", () => {
    expect(isFutureMonth("2026-13", reference)).toBe(false);
    expect(isFutureMonth("nope", reference)).toBe(false);
  });
});

describe("isMonthTooOld", () => {
  it("matches the backend oldest allowed month", () => {
    expect(OLDEST_BILL_MONTH).toBe("2000-01");
  });

  it("is true only for valid months before 2000-01", () => {
    expect(isMonthTooOld("1999-12")).toBe(true);
    expect(isMonthTooOld("1990-05")).toBe(true);
    expect(isMonthTooOld("2000-01")).toBe(false);
    expect(isMonthTooOld("2026-12")).toBe(false);
  });

  it("ignores invalid month strings", () => {
    expect(isMonthTooOld("1999-13")).toBe(false);
    expect(isMonthTooOld("nope")).toBe(false);
  });
});

describe("formatNumber", () => {
  it("rounds to at most one decimal and handles non-finite values", () => {
    expect(formatNumber(245.67)).toBe("245.7");
    expect(formatNumber(1200)).toBe("1,200");
    expect(formatNumber(Number.NaN)).toBe("-");
  });
});

describe("formatMoney", () => {
  it("prefixes currency and removes decimals", () => {
    expect(formatMoney(5200.4)).toBe("PKR 5,200");
    expect(formatMoney(Number.POSITIVE_INFINITY)).toBe("-");
  });
});
