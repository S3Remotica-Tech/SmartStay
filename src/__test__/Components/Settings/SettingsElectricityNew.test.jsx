/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import SettingsElectricityNew from "../../../Pages/Settings/ElectricityRule/SettingsElectricityNew";
import { renderWithStore, permissionState } from "../../testUtils";

function Probe() {
  const location = useLocation();
  return <div data-testid="probe">{location.pathname}</div>;
}

const setup = ({ perms, hostel = "h1", settings = { getebStatuscode: 200, EBBillingUnitlist: { typeOfReading: "ROOM_READING" } } } = {}) =>
  renderWithStore(
    <>
      <SettingsElectricityNew />
      <Probe />
    </>,
    {
      preloadedState: {
        ...permissionState("Electricity", perms),
        login: { selectedHostel_Id: hostel },
        Settings: settings,
      },
    },
  );

describe("SettingsElectricityNew", () => {
  it("requests the billing unit list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "EB-BILLING-UNIT-LIST", payload: "h1" });
  });

  it("does not request without a hostel", () => {
    const { store } = setup({ hostel: "" });
    expect(store.dispatched.find((a) => a.type === "EB-BILLING-UNIT-LIST")).toBeUndefined();
  });

  it.each([
    ["ROOM_READING", "Room"],
    ["HOSTEL_READING", "Hostel"],
    ["FLAT_RATE", "Flat"],
  ])("labels the calculation type %s as %s", (typeOfReading, label) => {
    setup({ settings: { getebStatuscode: 200, EBBillingUnitlist: { typeOfReading } } });
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("navigates to the electricity rule page under the hostel", () => {
    setup();
    fireEvent.click(screen.getByTestId("settings-electricity-new-navigate-eb-rule-electricity-btn"));
    expect(screen.getByTestId("probe")).toHaveTextContent("/settings/h1/electricity-rule");
  });

  it("disables Edit without update permission", () => {
    setup({ perms: { canRead: true, canWrite: true, canUpdate: false, canDelete: true } });
    expect(screen.getByTestId("settings-electricity-new-navigate-eb-rule-electricity-btn")).toBeDisabled();
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("Electricity Calculation Type")).not.toBeInTheDocument();
  });
});
