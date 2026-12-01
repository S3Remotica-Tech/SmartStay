/* eslint-env vitest */
import { describe, it, expect } from "vitest";
import {
  getAmenityPlans,
  toFormPlans,
  isAmenityActive,
  formatPlanPrice,
  buildAmenityPayload,
  getFormSnapshot,
  createEmptyPlan,
} from "../../../Pages/AmenitiesFile/amenityPlanUtils";

describe("amenityPlanUtils", () => {
  it("getAmenityPlans maps API plans", () => {
    const plans = getAmenityPlans({ plans: [{ planId: 1, planName: "A", amount: 5 }] });
    expect(plans).toEqual([{ planId: 1, planName: "A", amount: 5, billingUnit: "MONTHLY" }]);
  });

  it("getAmenityPlans falls back to a legacy base price plan", () => {
    expect(getAmenityPlans({ amenityAmount: 250 })).toEqual([
      { planId: undefined, planName: "Base price", amount: 250, billingUnit: "MONTHLY" },
    ]);
    expect(getAmenityPlans({ amenityAmount: 0 })).toEqual([]);
    expect(getAmenityPlans(undefined)).toEqual([]);
  });

  it("toFormPlans always yields at least one row with string amounts", () => {
    expect(toFormPlans({})).toHaveLength(1);
    expect(toFormPlans({ amenityAmount: 99 })[0]).toMatchObject({ amount: "99", planName: "Base price" });
  });

  it("isAmenityActive is true unless explicitly false", () => {
    expect(isAmenityActive({})).toBe(true);
    expect(isAmenityActive({ isActive: false })).toBe(false);
  });

  it("formatPlanPrice formats amount and unit suffix", () => {
    expect(formatPlanPrice({ amount: 1500, billingUnit: "WEEKLY" })).toBe("₹1,500/week");
    expect(formatPlanPrice({ amount: 10, billingUnit: "ONE_TIME" })).toBe("₹10/one-time");
    expect(formatPlanPrice({ amount: 10, billingUnit: "X" })).toBe("₹10/month");
  });

  it("buildAmenityPayload names a price-only plan 'Base price'", () => {
    const payload = buildAmenityPayload({
      amenityName: "Wifi",
      plans: [{ ...createEmptyPlan(), amount: "200" }],
      proRate: false,
    });
    expect(payload.plans).toEqual([
      { planName: "Base price", amount: 200, billingUnit: "MONTHLY" },
    ]);
  });

  it("buildAmenityPayload uses first plan price, trims and keeps planId", () => {
    const payload = buildAmenityPayload({
      amenityName: "Gym",
      description: " d ",
      proRate: true,
      plans: [
        { ...createEmptyPlan(), planId: 9, planName: " P ", amount: "40" },
        createEmptyPlan(),
      ],
    });
    expect(payload).toEqual({
      amenityName: "Gym",
      amount: 40,
      proRate: true,
      description: "d",
      plans: [{ planId: 9, planName: "P", amount: 40, billingUnit: "MONTHLY" }],
    });
  });

  it("buildAmenityPayload falls back to the legacy amount and omits undefined description", () => {
    const payload = buildAmenityPayload({ amenityName: "X", proRate: false, legacyAmount: 70 });
    expect(payload).toEqual({ amenityName: "X", amount: 70, proRate: false, plans: [] });
  });

  it("getFormSnapshot is stable for equal content", () => {
    const base = { amenity: " A ", description: undefined, isChecked: 0, plans: [createEmptyPlan()] };
    expect(getFormSnapshot(base)).toBe(getFormSnapshot({ ...base, amenity: "A", description: "" }));
    expect(getFormSnapshot(base)).not.toBe(getFormSnapshot({ ...base, isChecked: true }));
  });
});
