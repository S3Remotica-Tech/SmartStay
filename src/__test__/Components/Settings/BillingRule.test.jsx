/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import BillingRule from "../../../Pages/Settings/BillingRule/BillingRule";
import { renderWithStore, permissionState } from "../../testUtils";

function Probe() {
  const location = useLocation();
  return <div data-testid="probe">{location.pathname}</div>;
}

const setup = ({ perms, hostel = "h1", settings = {} } = {}) =>
  renderWithStore(
    <>
      <BillingRule />
      <Probe />
    </>,
    {
      preloadedState: {
        ...permissionState("Paying Guests", perms),
        login: { selectedHostel_Id: hostel },
        Settings: settings,
      },
    },
  );

describe("BillingRule", () => {
  it("loads the recurring bill setting for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "SETTINGS_GET_RECURRING", payload: { hostelId: "h1" } });
  });

  it("renders both billing rule cards", () => {
    setup();
    expect(screen.getByText("Billing Rule")).toBeInTheDocument();
    expect(screen.getByText("Long Stay Recurring")).toBeInTheDocument();
    expect(screen.getByText("Short Stay Recurring")).toBeInTheDocument();
    expect(screen.getByTestId("billing-rule-coming-soon-btn")).toBeDisabled();
    expect(screen.getByTestId("billing-rule-checked-checkbox")).toBeChecked();
    expect(screen.getByText("On")).toBeInTheDocument();
  });

  it("navigates to long stay recurring under the hostel", () => {
    setup();
    fireEvent.click(screen.getByTestId("billing-rule-action"));
    expect(screen.getByTestId("probe")).toHaveTextContent("/settings/h1/long-stay-recurring");
  });

  it("navigates without a hostel id", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("billing-rule-action"));
    expect(screen.getByTestId("probe")).toHaveTextContent("/settings/long-stay-recurring");
  });

  it("does not navigate without update permission", () => {
    setup({ perms: { canRead: true, canWrite: true, canUpdate: false, canDelete: true } });
    fireEvent.click(screen.getByTestId("billing-rule-action"));
    expect(screen.getByTestId("probe")).toHaveTextContent("/");
    expect(screen.getByTestId("probe").textContent).toBe("/");
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("Long Stay Recurring")).not.toBeInTheDocument();
  });

  it("refetches after a recurring add succeeds", () => {
    const { store } = setup({ settings: { SettingsRecurringAddSuccess: 200 } });
    const calls = store.dispatched.filter((a) => a.type === "SETTINGS_GET_RECURRING");
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });
});
