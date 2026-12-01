/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import {
  planKeyOf,
  isRecurringUnit,
  unitLabel,
  estimateFirstCharge,
  toAmenityPayload,
  fromAmenityPayload,
  useHostelAmenities,
} from "../../../Pages/PayingGuestFile/tenantAmenityUtils";

describe("planKeyOf", () => {
  it("uses planId when present, else the index", () => {
    expect(planKeyOf({ planId: 7 }, 0)).toBe("7");
    expect(planKeyOf({ planId: 0 }, 3)).toBe("0");
    expect(planKeyOf({}, 2)).toBe("idx-2");
    expect(planKeyOf(null, 1)).toBe("idx-1");
  });
});

describe("units", () => {
  it("isRecurringUnit", () => {
    expect(isRecurringUnit("MONTHLY")).toBe(true);
    expect(isRecurringUnit("WEEKLY")).toBe(true);
    expect(isRecurringUnit("ONE_TIME")).toBe(false);
  });
  it("unitLabel falls back to Monthly", () => {
    expect(unitLabel("WEEKLY")).toBe("Weekly");
    expect(unitLabel("ONE_TIME")).toBe("One-time");
    expect(unitLabel("X")).toBe("Monthly");
  });
});

describe("estimateFirstCharge", () => {
  const plan = { amount: 3100, billingUnit: "MONTHLY" };
  it("pro-rates a monthly plan for the rest of the month", () => {
    // July has 31 days, joining 16th -> 16 days remaining
    expect(estimateFirstCharge(plan, new Date(2025, 6, 16), true, false)).toBe(1600);
  });
  it("returns full amount when proration is off or joining-date based", () => {
    expect(estimateFirstCharge(plan, new Date(2025, 6, 16), false, false)).toBe(3100);
    expect(estimateFirstCharge(plan, new Date(2025, 6, 16), true, true)).toBe(3100);
  });
  it("never pro-rates non-monthly plans", () => {
    expect(estimateFirstCharge({ amount: 500, billingUnit: "WEEKLY" }, new Date(2025, 6, 16), true, false)).toBe(500);
    expect(estimateFirstCharge({ amount: 500, billingUnit: "ONE_TIME" }, new Date(2025, 6, 16), true, false)).toBe(500);
  });
  it("handles missing or invalid dates and amounts", () => {
    expect(estimateFirstCharge(plan, null, true, false)).toBe(3100);
    expect(estimateFirstCharge(plan, "garbage", true, false)).toBe(3100);
    expect(estimateFirstCharge({ billingUnit: "MONTHLY" }, null, true, false)).toBe(0);
  });
  it("supports dayjs-like dates", () => {
    expect(estimateFirstCharge(plan, { toDate: () => new Date(2025, 6, 1) }, true, false)).toBe(3100);
  });
});

describe("amenity payload mapping", () => {
  const amenities = [
    { amenityId: 1, plans: [{ key: "10", planId: 10 }, { key: "11", planId: 11 }] },
    { amenityId: 2, plans: [{ key: "idx-0" }] },
  ];
  it("toAmenityPayload maps selections to ids and drops unknown ones", () => {
    expect(toAmenityPayload({ 1: "11", 2: "idx-0", 3: "x", 1.5: "q" }, amenities)).toEqual([
      { amenityId: 1, planId: 11 },
      { amenityId: 2, planId: null },
    ]);
  });
  it("drops selections whose plan is not chosen", () => {
    expect(toAmenityPayload({ 1: "" }, amenities)).toEqual([]);
    expect(toAmenityPayload(undefined, amenities)).toEqual([]);
  });
  it("fromAmenityPayload maps back to plan keys", () => {
    expect(fromAmenityPayload([{ amenityId: 1, planId: 10 }, { amenityId: 2, planId: null }])).toEqual({
      1: "10",
      2: "idx-0",
    });
    expect(fromAmenityPayload(null)).toEqual({});
  });
});

describe("useHostelAmenities", () => {
  let result;
  const Probe = () => {
    result = useHostelAmenities();
    return null;
  };
  const mount = (list) =>
    render(
      <Provider store={createStore((s) => s, { InvoiceList: { AmenitiesList: list } })}>
        <Probe />
      </Provider>,
    );

  it("returns only active amenities that have plans", () => {
    mount({
      amenities: [
        { amenityId: 1, amenityName: "WiFi", plans: [{ planId: 5, planName: "Gold", amount: 100, billingUnit: "MONTHLY" }] },
        { amenityId: 2, amenityName: "Gym", isActive: false, plans: [{ planId: 6, planName: "x", amount: 1 }] },
        { amenityId: 3, amenityName: "Empty" },
        { amenityId: 4, amenityName: "Legacy", amenityAmount: 300 },
      ],
    });
    expect(result.map((a) => a.name)).toEqual(["WiFi", "Legacy"]);
    expect(result[0].plans[0].key).toBe("5");
    expect(result[1].plans[0].key).toBe("idx-0");
    expect(result[1].plans[0].planName).toBe("Base price");
  });

  it("accepts a bare array and returns [] for garbage", () => {
    mount([{ amenityId: 1, amenityName: "A", amenityAmount: 10 }]);
    expect(result).toHaveLength(1);
    mount(undefined);
    expect(result).toEqual([]);
  });
});
