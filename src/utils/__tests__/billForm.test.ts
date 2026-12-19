import { ApiError } from "../../services/api";
import { billErrorMessage, billFormSchema } from "../billForm";
import { readingFormSchema, toDateInputValue, toRecordedAt } from "../readingForm";

describe("billFormSchema", () => {
  const valid = { billingMonth: "2026-11", units: "250", amountPaid: "" };

  it("accepts a normal bill and the oldest allowed month", () => {
    expect(billFormSchema.safeParse(valid).success).toBe(true);
    expect(
      billFormSchema.safeParse({ ...valid, billingMonth: "2000-01" }).success,
    ).toBe(true);
  });

  it("rejects a month before 2000-01", () => {
    const result = billFormSchema.safeParse({ ...valid, billingMonth: "1999-12" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        "Billing month cannot be before 2000-01",
      );
    }
  });

  it("rejects a future month and a malformed month", () => {
    const future = billFormSchema.safeParse({ ...valid, billingMonth: "2999-01" });
    expect(future.success).toBe(false);
    const malformed = billFormSchema.safeParse({ ...valid, billingMonth: "2026-13" });
    expect(malformed.success).toBe(false);
  });
});

describe("billErrorMessage", () => {
  it("maps the month rule codes to plain messages", () => {
    expect(
      billErrorMessage(new ApiError("x", 409, "duplicate_month")),
    ).toBe("You already recorded a bill for that month.");
    expect(billErrorMessage(new ApiError("x", 422, "future_month"))).toBe(
      "Billing month cannot be in the future.",
    );
    expect(billErrorMessage(new ApiError("x", 422, "month_too_old"))).toBe(
      "Billing month is too old. Use 2000-01 or later.",
    );
  });

  it("keeps the server message for other errors", () => {
    expect(
      billErrorMessage(new ApiError("Units are too high", 422, "validation_error")),
    ).toBe("Units are too high");
  });
});

describe("readingFormSchema", () => {
  it("accepts a numeric reading and a valid date", () => {
    expect(
      readingFormSchema.safeParse({ reading: "4523", recordedAt: "2026-02-01" })
        .success,
    ).toBe(true);
  });

  it("rejects empty, negative or non-numeric readings", () => {
    expect(
      readingFormSchema.safeParse({ reading: "", recordedAt: "2026-02-01" }).success,
    ).toBe(false);
    expect(
      readingFormSchema.safeParse({ reading: "-5", recordedAt: "2026-02-01" }).success,
    ).toBe(false);
    expect(
      readingFormSchema.safeParse({ reading: "abc", recordedAt: "2026-02-01" })
        .success,
    ).toBe(false);
  });

  it("rejects an unparseable date", () => {
    expect(
      readingFormSchema.safeParse({ reading: "100", recordedAt: "not-a-date" }).success,
    ).toBe(false);
  });

  it("formats date inputs in local time without shifting the day", () => {
    expect(toDateInputValue(new Date(2026, 10, 15))).toBe("2026-11-15");
    expect(toDateInputValue("not a date")).toBe("");
    expect(toDateInputValue(toRecordedAt("2026-11-15"))).toBe("2026-11-15");
  });
});
