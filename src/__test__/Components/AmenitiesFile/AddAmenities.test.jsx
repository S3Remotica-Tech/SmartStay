/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AddAmenities from "../../../Pages/AmenitiesFile/AddAmenities";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", () => ({
  default: ({ options, value, onChange, "aria-label": label }) => (
    <select
      aria-label={label}
      value={value?.value || ""}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value))}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

const setup = (props = {}, invoice = {}, createAccount = {}) =>
  renderWithStore(<AddAmenities handleClose={vi.fn()} hostelid="h1" {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      InvoiceList: invoice,
      createAccount,
    },
  });

const nameInput = () => screen.getByTestId("add-amenities-amenity-name-input");
const fillName = (v) => fireEvent.change(nameInput(), { target: { value: v } });
const fillPlan = (n, name, price) => {
  if (name !== undefined)
    fireEvent.change(screen.getByLabelText(`Plan name ${n}`), { target: { value: name } });
  if (price !== undefined)
    fireEvent.change(screen.getByLabelText(`Price ${n}`), { target: { value: price } });
};
const submit = () => fireEvent.click(screen.getByTestId("add-amenities-submit-btn"));
const added = (store) => store.dispatched.find((a) => a.type === "ADD_AMENITIY");

// The form only validates two things: "Please Enter Amenity" and "Enter price"
// (on every plan row). Plan names, duplicates and amounts of 0 are not checked.

// Description, Plan Name, Billing Unit, remove and Add New Row are dev-only.
describe("AddAmenities (development build)", () => {
  beforeEach(() => vi.stubEnv("MODE", "development"));
  afterEach(() => vi.unstubAllEnvs());

  it("renders the add form with a required Pricing Plans section", () => {
    setup();
    expect(screen.getByText("Add Amenity", { selector: "h2" })).toBeInTheDocument();
    expect(screen.getByText("Create a new amenity with its pricing plans")).toBeInTheDocument();
    expect(screen.getByText("Enter a price for each plan.")).toBeInTheDocument();
    expect(screen.queryByText("(Optional)")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Plan name 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Billing unit 1")).toHaveValue("MONTHLY");
    expect(screen.getByTestId("add-amenities-submit-btn")).toHaveTextContent("Add Amenity");
  });

  it("shows both errors on an empty submit and focuses the amenity name", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please Enter Amenity")).toBeInTheDocument();
    expect(screen.getByText("Enter price")).toBeInTheDocument();
    expect(nameInput()).toHaveFocus();
    expect(added(store)).toBeUndefined();
  });

  it("requires a price and focuses the price field", () => {
    const { store } = setup();
    fillName("Wifi");
    fillPlan(1, "Std");
    submit();
    expect(screen.getByText("Enter price")).toBeInTheDocument();
    expect(screen.queryByText("Please Enter Amenity")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Price 1")).toHaveFocus();
    expect(added(store)).toBeUndefined();
  });

  it("flags only the rows that have no price", () => {
    setup();
    fillName("Gym");
    fillPlan(1, "Std", "100");
    fireEvent.click(screen.getByTestId("amenity-plan-rows-add-new-row-btn"));
    submit();
    expect(screen.getAllByText("Enter price")).toHaveLength(1);
    expect(screen.getByLabelText("Price 2")).toHaveFocus();
  });

  it("clears the errors once the fields are edited", () => {
    setup();
    submit();
    fillName("Gym");
    expect(screen.queryByText("Please Enter Amenity")).not.toBeInTheDocument();
    fillPlan(1, undefined, "5");
    expect(screen.queryByText("Enter price")).not.toBeInTheDocument();
  });

  it("does not check plan names: a price-only row saves as 'Base price'", () => {
    const { store } = setup();
    fillName("Wifi");
    fillPlan(1, undefined, "200");
    submit();
    expect(screen.queryByText("Enter plan name")).not.toBeInTheDocument();
    expect(added(store).payload.data.plans).toEqual([
      { planName: "Base price", amount: 200, billingUnit: "MONTHLY" },
    ]);
  });

  it("does not flag duplicate plan names or a price of 0", () => {
    const { store } = setup();
    fillName("Gym");
    fillPlan(1, "Std", "0");
    fireEvent.click(screen.getByTestId("amenity-plan-rows-add-new-row-btn"));
    fillPlan(2, "std", "200");
    submit();
    expect(screen.queryByText("Plan name already used")).not.toBeInTheDocument();
    expect(screen.queryByText("Must be above 0")).not.toBeInTheDocument();
    expect(added(store).payload.data.plans).toHaveLength(2);
  });

  it("only accepts letters and spaces in the name", () => {
    setup();
    fillName("Gym1");
    expect(nameInput()).toHaveValue("");
    fillName("  Gym   Access");
    expect(nameInput()).toHaveValue("Gym Access");
  });

  it("normalises plan name whitespace and accepts digits only in the price", () => {
    setup();
    fillPlan(1, "  New   name");
    expect(screen.getByLabelText("Plan name 1")).toHaveValue("New name");
    fillPlan(1, undefined, "12a");
    expect(screen.getByLabelText("Price 1")).toHaveValue("");
    fillPlan(1, undefined, "150");
    expect(screen.getByLabelText("Price 1")).toHaveValue("150");
  });

  it("adds, edits and removes plan rows", () => {
    setup();
    fireEvent.click(screen.getByTestId("amenity-plan-rows-add-new-row-btn"));
    expect(screen.getByLabelText("Plan name 2")).toHaveValue("");
    fireEvent.change(screen.getByLabelText("Billing unit 2"), { target: { value: "ONE_TIME" } });
    expect(screen.getByLabelText("Billing unit 2")).toHaveValue("ONE_TIME");
    fireEvent.click(screen.getByLabelText("Remove plan 1"));
    expect(screen.queryByLabelText("Plan name 2")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Billing unit 1")).toHaveValue("ONE_TIME");
  });

  it("clears the last row instead of removing it", () => {
    setup();
    fillPlan(1, "Std", "100");
    fireEvent.click(screen.getByLabelText("Remove plan 1"));
    expect(screen.getByLabelText("Plan name 1")).toHaveValue("");
    expect(screen.getByLabelText("Price 1")).toHaveValue("");
  });

  it("dispatches ADD_AMENITIY with a plan and shows Saving...", () => {
    const { store } = setup();
    fillName("Gym");
    fireEvent.change(screen.getByTestId("add-amenities-description-textarea"), { target: { value: " Nice " } });
    fillPlan(1, "Std", "300");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "ADD_AMENITIY",
      payload: {
        hostelId: "h1",
        data: {
          amenityName: "Gym",
          amount: 300,
          proRate: false,
          description: "Nice",
          plans: [{ planName: "Std", amount: 300, billingUnit: "MONTHLY" }],
        },
      },
    });
    expect(screen.getByTestId("add-amenities-submit-btn")).toBeDisabled();
    expect(screen.getByText("Saving...")).toBeInTheDocument();
  });

  it("prefills the edit form and detects no changes", () => {
    const { store } = setup({
      editDetails: { amenityId: 5, amenityName: "Gym", description: "d", amenityAmount: 100, proRate: true },
    });
    expect(screen.getByText("Edit Amenity", { selector: "h2" })).toBeInTheDocument();
    expect(nameInput()).toHaveValue("Gym");
    expect(screen.getByLabelText("Plan name 1")).toHaveValue("Base price");
    expect(screen.getByTestId("add-amenities-submit-btn")).toHaveTextContent("Save Changes");
    submit();
    expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "AMENITIESUPDATE")).toBe(false);
  });

  it("dispatches AMENITIESUPDATE after an edit", () => {
    const { store } = setup({
      editDetails: { amenityId: 5, amenityName: "Gym", amenityAmount: 100 },
    });
    fillName("Gym Plus");
    submit();
    const action = store.dispatched.find((a) => a.type === "AMENITIESUPDATE");
    expect(action.payload).toMatchObject({ hostelId: "h1", amenityId: 5 });
    expect(action.payload.data.amenityName).toBe("Gym Plus");
  });

  it("an edit that clears the price is blocked", () => {
    const { store } = setup({
      editDetails: { amenityId: 5, amenityName: "Gym", amenityAmount: 100 },
    });
    fireEvent.click(screen.getByLabelText("Remove plan 1"));
    submit();
    expect(screen.getByText("Enter price")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "AMENITIESUPDATE")).toBe(false);
  });

  it("shows the API error and re-enables the form", () => {
    setup({}, { amnitiessAddError: "Amenity already exists" });
    expect(screen.getByText("Amenity already exists")).toBeInTheDocument();
    expect(screen.getByTestId("add-amenities-submit-btn")).toBeEnabled();
  });

  it("closes from Cancel and the close icon, clearing the error", () => {
    const close = vi.fn();
    const { store } = setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("add-amenities-cancel-btn"));
    fireEvent.click(screen.getByTestId("add-amenities-close-icon"));
    expect(close).toHaveBeenCalledTimes(2);
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ERROR_AMENITIES_SETTINGS" });
  });

  it("warns when no hostel is selected", () => {
    setup({ hostelid: undefined });
    submit();
    expect(screen.getByText("Pleae Select a Hostel")).toBeInTheDocument();
  });
});

// QA / production builds: only the Price field is shown.
describe("AddAmenities (non-dev build)", () => {
  beforeEach(() => vi.stubEnv("MODE", "production"));
  afterEach(() => vi.unstubAllEnvs());

  it("shows only the price field", () => {
    setup();
    expect(screen.queryByTestId("add-amenities-description-textarea")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Plan name 1")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Billing unit 1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("amenity-plan-rows-add-new-row-btn")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Price 1")).toBeInTheDocument();
  });

  it("requires a price", () => {
    const { store } = setup();
    fillName("Wifi");
    submit();
    expect(screen.getByText("Enter price")).toBeInTheDocument();
    expect(screen.getByLabelText("Price 1")).toHaveFocus();
    expect(added(store)).toBeUndefined();
  });

  it("saves the price as a 'Base price' plan", () => {
    const { store } = setup();
    fillName("Wifi");
    fillPlan(1, undefined, "200");
    submit();
    expect(added(store).payload.data).toMatchObject({
      amenityName: "Wifi",
      amount: 200,
      plans: [{ planName: "Base price", amount: 200, billingUnit: "MONTHLY" }],
    });
  });
});
