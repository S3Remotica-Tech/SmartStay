/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import ElectricityRule from "../../../Pages/Settings/ElectricityRule/ElectricityRule";
import { renderWithStore } from "../../testUtils";

function Probe() {
  const location = useLocation();
  return <div data-testid="probe">{location.pathname}</div>;
}

const setup = ({ hostel = "h1", settings = {} } = {}) =>
  renderWithStore(
    <>
      <ElectricityRule />
      <Probe />
    </>,
    { preloadedState: { login: { selectedHostel_Id: hostel }, Settings: settings } },
  );

const pick = (id) => fireEvent.click(screen.getByTestId(`electricity-rule-selected-action-${id}`));
const save = () => fireEvent.click(screen.getByTestId("electricity-rule-save-changes-btn"));
const cost = () => screen.getByTestId("electricity-rule-cost-per-unit-input");

describe("ElectricityRule", () => {
  it("renders the three calculation types with room based selected", () => {
    setup();
    expect(screen.getByText("Hostel Based")).toBeInTheDocument();
    expect(screen.getByText("Room Based")).toBeInTheDocument();
    expect(screen.getByText("Flat Rate (Included in Rent)")).toBeInTheDocument();
    expect(screen.getByTestId("electricity-rule-how-electricity-charges-should-radio-room")).toBeChecked();
    expect(cost()).toBeInTheDocument();
  });

  it("closes to the electricity page under the hostel", () => {
    setup();
    fireEvent.click(screen.getByTestId("electricity-rule-cancel-btn"));
    expect(screen.getByTestId("probe")).toHaveTextContent("/settings/h1/electricity");
    expect(screen.getByTestId("probe").textContent).toBe("/settings/h1/electricity");
  });

  it("closes without a hostel id", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("electricity-rule-close-electricity-icon"));
    expect(screen.getByTestId("probe").textContent).toBe("/settings/electricity");
  });

  it("requires a cost per unit", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("Please Enter Cost per unit")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EB-BILLING-UNIT-ADD")).toBeUndefined();
  });

  it("rejects a zero cost per unit", () => {
    setup();
    fireEvent.change(cost(), { target: { value: "0" } });
    save();
    expect(screen.getByText("Must be greater than 0")).toBeInTheDocument();
  });

  it("filters non numeric input and updates the preview", () => {
    setup();
    fireEvent.change(cost(), { target: { value: "a8b" } });
    expect(cost()).toHaveValue("8");
    expect(screen.getByText("₹5008.00")).toBeInTheDocument();
  });

  it("dispatches EB-BILLING-UNIT-ADD for room based", () => {
    const { store } = setup();
    fireEvent.change(cost(), { target: { value: "9" } });
    save();
    expect(store.dispatched).toContainEqual({
      type: "EB-BILLING-UNIT-ADD",
      payload: { hostelId: "h1", ebConfigs: { typeofReading: "room", charge: 9, shouldIncludeInRent: true } },
    });
    expect(screen.getByTestId("electricity-rule-save-changes-btn")).toBeDisabled();
  });

  it("hostel based also needs a cost and sends hostel reading", () => {
    const { store } = setup();
    pick("hostel");
    fireEvent.change(cost(), { target: { value: "7" } });
    save();
    const action = store.dispatched.find((a) => a.type === "EB-BILLING-UNIT-ADD");
    expect(action.payload.ebConfigs).toEqual({ typeofReading: "hostel", charge: 7, shouldIncludeInRent: true });
  });

  it("flat rate included in rent sends a null charge", () => {
    const { store } = setup();
    pick("flat");
    expect(screen.getByText("No Charge")).toBeInTheDocument();
    save();
    const action = store.dispatched.find((a) => a.type === "EB-BILLING-UNIT-ADD");
    expect(action.payload.ebConfigs).toEqual({ typeofReading: "flat", charge: null, shouldIncludeInRent: true });
  });

  it("flat rate with fixed charge validates and sends the amount", () => {
    const { store } = setup();
    pick("flat");
    fireEvent.click(screen.getByTestId("electricity-rule-fixed-monthly-charge-apply-action"));
    expect(screen.getByText("Fixed Charge")).toBeInTheDocument();
    save();
    expect(screen.getByText("Please Enter Monthly charge")).toBeInTheDocument();
    fireEvent.change(screen.getByTestId("electricity-rule-monthly-electricity-charge-input"), { target: { value: "500" } });
    save();
    const action = store.dispatched.find((a) => a.type === "EB-BILLING-UNIT-ADD");
    expect(action.payload.ebConfigs).toEqual({ typeofReading: "flat", charge: 500, shouldIncludeInRent: false });
  });

  it("prefills from the saved billing unit", () => {
    setup({
      settings: {
        getebStatuscode: 200,
        EBBillingUnitlist: { typeOfReading: "HOSTEL_READING", chargerPerUnit: 12, shouldIncludeInRent: true },
      },
    });
    expect(screen.getByTestId("electricity-rule-how-electricity-charges-should-radio-hostel")).toBeChecked();
    expect(cost()).toHaveValue("12");
  });

  it("shows the API error and refetches after a successful save", () => {
    const { store } = setup({ settings: { ebRuleError: "Cannot update", addEbbillingUnitStatuscode: 200 } });
    expect(screen.getByText("Cannot update")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "EB-BILLING-UNIT-LIST", payload: "h1" });
  });
});
