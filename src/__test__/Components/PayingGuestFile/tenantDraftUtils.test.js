/* eslint-env vitest */
import { describe, it, expect } from "vitest";
import {
  withDraftExtras,
  DRAFT_EXTRA_FIELDS_ENABLED,
  getResumeStep,
  getTenantSteps,
  getNextStep,
  getPreviousStep,
  sanitizeAmountInput,
  validateAmount,
  formatDisplayDate,
  formatMoney,
  MAX_RENT_AMOUNT,
  MAX_DEPOSIT_AMOUNT,
  STEP_BASIC,
  STEP_ONBOARD,
  STEP_DOCUMENTS,
  STEP_PREVIEW,
} from "../../../Pages/PayingGuestFile/tenantDraftUtils";

describe("withDraftExtras", () => {
  it("only adds extras when the env flag is enabled", () => {
    const req = { a: 1 };
    const out = withDraftExtras(req, { addressLater: 1, currentStep: 2 });
    if (DRAFT_EXTRA_FIELDS_ENABLED) {
      expect(out).toEqual({ a: 1, addressLater: true, currentStep: 2 });
    } else {
      expect(out).toBe(req);
    }
  });
});

describe("getResumeStep", () => {
  it("uses the saved currentStep when valid", () => {
    expect(getResumeStep({ currentStep: 3 })).toBe(3);
    expect(getResumeStep({ currentStep: "4" })).toBe(4);
  });
  it("ignores out of range steps", () => {
    expect(getResumeStep({ currentStep: 9, firstName: "A", mobileNo: "1" })).toBe(2);
  });
  it("returns step 2 when personal details exist, else 1", () => {
    expect(getResumeStep({ firstName: "A", mobileNo: "9" })).toBe(2);
    expect(getResumeStep({ firstName: "A" })).toBe(1);
    expect(getResumeStep(undefined)).toBe(1);
  });
});

describe("steps", () => {
  it("check-in flow has four steps", () => {
    const steps = getTenantSteps(false, false);
    expect(steps.map((s) => s.id)).toEqual([1, 2, 3, 4]);
    expect(steps[1].title).toBe("On-board Process");
  });
  it("booking flow skips documents", () => {
    const steps = getTenantSteps(true, true);
    expect(steps.map((s) => s.id)).toEqual([1, 2, 4]);
    expect(steps[1].title).toBe("Booking");
  });
  it("getNextStep follows the flow", () => {
    expect(getNextStep(STEP_BASIC, false)).toBe(STEP_ONBOARD);
    expect(getNextStep(STEP_ONBOARD, false)).toBe(STEP_DOCUMENTS);
    expect(getNextStep(STEP_ONBOARD, true)).toBe(STEP_PREVIEW);
    expect(getNextStep(STEP_DOCUMENTS, false)).toBe(STEP_PREVIEW);
  });
  it("getPreviousStep follows the flow", () => {
    expect(getPreviousStep(STEP_PREVIEW, false)).toBe(STEP_DOCUMENTS);
    expect(getPreviousStep(STEP_PREVIEW, true)).toBe(STEP_ONBOARD);
    expect(getPreviousStep(STEP_DOCUMENTS, false)).toBe(STEP_ONBOARD);
    expect(getPreviousStep(STEP_ONBOARD, false)).toBe(STEP_BASIC);
  });
});

describe("sanitizeAmountInput", () => {
  it("accepts digits and up to two decimals", () => {
    expect(sanitizeAmountInput("")).toBe("");
    expect(sanitizeAmountInput("123.45")).toBe("123.45");
    expect(sanitizeAmountInput("0.5")).toBe("0.5");
    expect(sanitizeAmountInput("5.")).toBe("5.");
  });
  it("strips leading zeros", () => {
    expect(sanitizeAmountInput("007")).toBe("7");
  });
  it("rejects invalid input with null", () => {
    expect(sanitizeAmountInput("abc")).toBeNull();
    expect(sanitizeAmountInput("1.234")).toBeNull();
    expect(sanitizeAmountInput("-5")).toBeNull();
    expect(sanitizeAmountInput("1234567890")).toBeNull();
  });
  it("treats null/undefined as empty", () => {
    expect(sanitizeAmountInput(null)).toBe("");
    expect(sanitizeAmountInput(undefined)).toBe("");
  });
});

describe("validateAmount", () => {
  const opts = { requiredMessage: "Please Enter Rent", label: "Rent" };
  it("returns the required message when empty", () => {
    expect(validateAmount("", opts)).toBe("Please Enter Rent");
    expect(validateAmount("  ", opts)).toBe("Please Enter Rent");
    expect(validateAmount(undefined, opts)).toBe("Please Enter Rent");
  });
  it("rejects non-numeric and non-positive values", () => {
    expect(validateAmount("abc", opts)).toBe("Enter a valid Rent");
    expect(validateAmount("0", opts)).toBe("Rent must be greater than 0");
  });
  it("flags amounts above the limit", () => {
    const msg = validateAmount(String(MAX_RENT_AMOUNT + 1), opts);
    expect(msg).toContain("seems higher than usual");
    expect(msg).toContain("limit");
  });
  it("honours a custom max and accepts valid values", () => {
    expect(validateAmount("500", { ...opts, max: 100 })).toContain("seems higher");
    expect(validateAmount("5000", opts)).toBe("");
    expect(validateAmount(String(MAX_RENT_AMOUNT), opts)).toBe("");
  });
  it("has a larger default deposit limit than rent limit", () => {
    expect(MAX_DEPOSIT_AMOUNT).toBeGreaterThanOrEqual(MAX_RENT_AMOUNT);
  });
});

describe("formatDisplayDate", () => {
  it("formats Date objects and strings as DD/MM/YYYY", () => {
    expect(formatDisplayDate(new Date(2025, 6, 31))).toBe("31/07/2025");
    expect(formatDisplayDate(new Date(2025, 0, 5))).toBe("05/01/2025");
  });
  it("supports dayjs-like objects with toDate", () => {
    expect(formatDisplayDate({ toDate: () => new Date(2024, 11, 1) })).toBe("01/12/2024");
  });
  it("returns empty for falsy or invalid input", () => {
    expect(formatDisplayDate("")).toBe("");
    expect(formatDisplayDate(null)).toBe("");
    expect(formatDisplayDate("not a date")).toBe("");
  });
});

describe("formatMoney", () => {
  it("formats rupees with Indian grouping", () => {
    expect(formatMoney(100000)).toBe("₹1,00,000");
    expect(formatMoney("2500")).toBe("₹2,500");
    expect(formatMoney(0)).toBe("₹0");
  });
  it("returns a dash for empty values", () => {
    expect(formatMoney("")).toBe("-");
    expect(formatMoney(null)).toBe("-");
    expect(formatMoney(undefined)).toBe("-");
    expect(formatMoney("abc")).toBe("-");
  });
});
