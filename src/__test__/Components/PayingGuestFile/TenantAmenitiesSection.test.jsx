/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import TenantAmenitiesSection from "../../../Pages/PayingGuestFile/TenantAmenitiesSection";
import { renderWithStore } from "../../testUtils";

const amenitiesList = {
  amenities: [
    {
      amenityId: 1,
      amenityName: "WiFi",
      plans: [
        { planId: 10, planName: "Basic", amount: 300, billingUnit: "MONTHLY" },
        { planId: 11, planName: "Pro", amount: 600, billingUnit: "MONTHLY" },
      ],
    },
    {
      amenityId: 2,
      amenityName: "Laundry",
      plans: [{ planId: 20, planName: "Once", amount: 100, billingUnit: "ONE_TIME" }],
    },
  ],
};

const stateWith = (InvoiceList = {}, hostel = "h1") => ({
  login: { selectedHostel_Id: hostel },
  InvoiceList,
});

const setup = (props = {}, state = stateWith({ AmenitiesList: amenitiesList, StatusCodeAmenitiesGet: 200 })) => {
  const onChange = vi.fn();
  const onProRateChange = vi.fn();
  const r = renderWithStore(
    <TenantAmenitiesSection selected={{}} onChange={onChange} proRate={false} onProRateChange={onProRateChange} {...props} />,
    { preloadedState: state },
  );
  return { ...r, onChange, onProRateChange };
};

afterEach(() => vi.useRealTimers());

describe("TenantAmenitiesSection", () => {
  it("requests the amenities list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "AMENITIESLIST", payload: "h1" });
  });

  it("does not request without a hostel", () => {
    const { store } = setup({}, stateWith({}, null));
    expect(store.dispatched.some((a) => a.type === "AMENITIESLIST")).toBe(false);
  });

  it("lists amenities with a starting price", () => {
    setup();
    expect(screen.getByText("WiFi")).toBeInTheDocument();
    expect(screen.getByText("Starts ₹300/month")).toBeInTheDocument();
    expect(screen.getByText("Laundry")).toBeInTheDocument();
  });

  it("shows loading while waiting, then the empty state after the timeout", () => {
    vi.useFakeTimers();
    setup({}, stateWith({}));
    expect(screen.getByText("Loading amenities...")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(6100);
    });
    expect(screen.getByText(/No amenities are configured/)).toBeInTheDocument();
  });

  it("shows an error message when loading failed", () => {
    vi.useFakeTimers();
    setup({}, stateWith({ errorAmenities: "boom" }));
    act(() => {
      vi.advanceTimersByTime(6100);
    });
    expect(screen.getByText(/Amenities could not be loaded/)).toBeInTheDocument();
  });

  it("ticking an amenity with several plans selects no plan", () => {
    const { onChange } = setup();
    fireEvent.click(screen.getByTestId("tenant-amenities-section-toggle-amenity-checkbox-1"));
    expect(onChange).toHaveBeenCalledWith({ 1: "" });
  });

  it("ticking an amenity with a single plan preselects it", () => {
    const { onChange } = setup();
    fireEvent.click(screen.getByTestId("tenant-amenities-section-toggle-amenity-checkbox-2"));
    expect(onChange).toHaveBeenCalledWith({ 2: "20" });
  });

  it("unticking removes the amenity", () => {
    const { onChange } = setup({ selected: { 1: "10", 2: "20" } });
    fireEvent.click(screen.getByTestId("tenant-amenities-section-toggle-amenity-checkbox-1"));
    expect(onChange).toHaveBeenCalledWith({ 2: "20" });
  });

  it("shows plans and a validation hint for a ticked amenity without a plan", () => {
    setup({ selected: { 1: "" } });
    expect(screen.getByText("Select Plan")).toBeInTheDocument();
    expect(screen.getByText("Select a plan for WiFi")).toBeInTheDocument();
    expect(screen.getByText("₹600/month")).toBeInTheDocument();
  });

  it("choosing a plan reports the selection", () => {
    const { onChange } = setup({ selected: { 1: "" } });
    fireEvent.click(screen.getByTestId("tenant-amenities-section-choose-plan-btn-11"));
    expect(onChange).toHaveBeenCalledWith({ 1: "11" });
  });

  it("shows the prorate checkbox only for recurring plans", () => {
    const { onProRateChange } = setup({ selected: { 1: "10" } });
    const box = screen.getByTestId("tenant-amenities-section-pro-rate-change-checkbox");
    fireEvent.click(box);
    expect(onProRateChange).toHaveBeenCalledWith(true);
  });

  it("hides prorate for one-time plans", () => {
    setup({ selected: { 2: "20" } });
    expect(screen.queryByTestId("tenant-amenities-section-pro-rate-change-checkbox")).not.toBeInTheDocument();
  });
});
