import {
  meterDetailsSchema,
  sanitizeBillingCycleDayInput,
  sanitizeHouseholdSizeInput,
} from "../meterForm";

describe("meterDetailsSchema", () => {
  const valid = {
    name: "Main House Meter",
    meterNumber: "",
    safeLimit: "200",
    billingCycleStartDate: "15",
  };

  it("accepts cycle start days from 1 to 31", () => {
    expect(meterDetailsSchema.safeParse(valid).success).toBe(true);
    expect(
      meterDetailsSchema.safeParse({ ...valid, billingCycleStartDate: "1" })
        .success,
    ).toBe(true);
    expect(
      meterDetailsSchema.safeParse({ ...valid, billingCycleStartDate: "31" })
        .success,
    ).toBe(true);
  });

  it("rejects a cycle start day above 31 with a clear message", () => {
    const result = meterDetailsSchema.safeParse({
      ...valid,
      billingCycleStartDate: "99",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe(
        "Billing cycle start day must be between 1 and 31",
      );
    }
  });

  it("rejects zero, empty and non-numeric cycle start days", () => {
    for (const value of ["0", "", "3.5", "abc", "001"]) {
      expect(
        meterDetailsSchema.safeParse({
          ...valid,
          billingCycleStartDate: value,
        }).success,
      ).toBe(false);
    }
  });
});

describe("numeric input sanitizers", () => {
  it("keeps the billing cycle day to one or two digits", () => {
    expect(sanitizeBillingCycleDayInput("9a9")).toBe("99");
    expect(sanitizeBillingCycleDayInput("31.5")).toBe("31");
    expect(sanitizeBillingCycleDayInput("123")).toBe("12");
    expect(sanitizeBillingCycleDayInput("abc")).toBe("");
  });

  it("keeps household size to at most two digits", () => {
    expect(sanitizeHouseholdSizeInput("4 people")).toBe("4");
    expect(sanitizeHouseholdSizeInput("100")).toBe("10");
    expect(sanitizeHouseholdSizeInput("x")).toBe("");
  });
});
