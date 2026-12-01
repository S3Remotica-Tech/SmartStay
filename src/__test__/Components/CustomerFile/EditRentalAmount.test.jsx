/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

vi.mock("react-select", () => ({
  default: ({ options, value, onChange, placeholder }) => (
    <select
      aria-label={placeholder}
      value={value?.value || ""}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value))}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("antd", async () => {
  const React = await import("react");
  const DatePicker = React.forwardRef(function DatePicker({ onChange, "data-testid": testId }, ref) {
    return <input ref={ref} data-testid={testId} onChange={(e) => onChange(null, e.target.value)} />;
  });
  return { DatePicker };
});

import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import EditRentalAmount from "../../../Pages/CustomerFile/EditRentalAmount";
import { renderWithStore } from "../../testUtils";

// the app registers this plugin elsewhere; the component itself does not
dayjs.extend(customParseFormat);

const setup = (props = {}, users = {}) =>
  renderWithStore(<EditRentalAmount show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      UsersList: {
        customerdetails: { bookingId: "b1", hostelInfo: { monthlyRent: 5000 }, effectiveFromMonth: [{ type: "03-2030" }] },
        ...users,
      },
    },
  });

const chooseType = (v) => fireEvent.change(screen.getByLabelText("Select Type"), { target: { value: v } });
const rent = (v) => fireEvent.change(screen.getByTestId("edit-rental-amount-new-monthly-rent-input"), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByTestId("edit-rental-amount-update-btn"));

describe("EditRentalAmount", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Edit Rental Amount")).not.toBeInTheDocument();
  });

  it("loads recurring bill settings on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "SETTINGS_GET_RECURRING", payload: { hostelId: "h1" } });
  });

  it("closes from icon and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("edit-rental-amount-close-icon"));
    fireEvent.click(screen.getByTestId("edit-rental-amount-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("validates rent and type when empty", () => {
    const { store } = setup();
    expect(screen.queryByTestId("edit-rental-amount-new-monthly-rent-input")).not.toBeInTheDocument();
    submit();
    // the rent field only appears after a type is chosen, so only the type error is visible
    expect(screen.getByText("Please Select an Type")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EDITAMOUNTDETAILS")).toBeUndefined();
  });

  it("detects an unchanged rent", () => {
    setup();
    chooseType("Edit-Rent");
    rent("5000");
    submit();
    expect(screen.getByText("No changes detected in Rent Amount")).toBeInTheDocument();
  });

  it("dispatches an Edit Rent update without a date", () => {
    const { store } = setup();
    chooseType("Edit-Rent");
    expect(screen.queryByTestId("edit-rental-amount-effective-from-date")).not.toBeInTheDocument();
    rent("6000");
    fireEvent.change(screen.getByTestId("edit-rental-amount-reason-input"), { target: { value: "Hike" } });
    submit();
    expect(store.dispatched).toContainEqual({
      type: "EDITAMOUNTDETAILS",
      payload: { hostelId: "h1", bookingId: "b1", updateInfo: { effectiveDate: "", reason: "Hike", newRent: "6000" } },
    });
    expect(screen.getByTestId("edit-rental-amount-update-btn")).toBeDisabled();
  });

  it("requires an effective month for Rent Revision", () => {
    setup();
    chooseType("Rent-Revision");
    expect(screen.getByText(/Rent changes will apply from next billing cycle/)).toBeInTheDocument();
    rent("6000");
    submit();
    expect(screen.getByText("Please Select Date")).toBeInTheDocument();
  });

  it("dispatches a Rent Revision with the month", () => {
    const { store } = setup();
    chooseType("Rent-Revision");
    rent("6000");
    fireEvent.change(screen.getByTestId("edit-rental-amount-effective-from-date"), { target: { value: "03/2030" } });
    submit();
    expect(store.dispatched).toContainEqual({
      type: "EDITAMOUNTDETAILS",
      payload: { hostelId: "h1", bookingId: "b1", updateInfo: { effectiveDate: "03-2030", reason: "", newRent: "6000" } },
    });
  });

  it("shows the API error from the store", () => {
    setup({}, { updateTenantError: "Rent locked" });
    expect(screen.getByText("Rent locked")).toBeInTheDocument();
  });
});
