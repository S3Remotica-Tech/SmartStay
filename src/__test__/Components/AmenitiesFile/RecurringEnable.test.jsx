/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import RecurringEnable from "../../../Pages/AmenitiesFile/RecurringEnable";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", () => ({
  default: ({ options, value, onChange, placeholder }) => (
    <select
      aria-label={placeholder}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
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

const setup = (props = {}) =>
  renderWithStore(
    <RecurringEnable show handleCloseRecurring={vi.fn()} amenityDetails={{ id: 77 }} {...props} />,
    { preloadedState: { login: { selectedHostel_Id: "h1" } } },
  );

describe("RecurringEnable", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Recurring Enable")).not.toBeInTheDocument();
  });

  it("renders the form", () => {
    setup();
    expect(screen.getByText("Recurring Enable")).toBeInTheDocument();
    expect(screen.getByLabelText("Start Day")).toBeInTheDocument();
    expect(screen.getByLabelText("End Day")).toBeInTheDocument();
  });

  it("requires start and end day", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("recurring-enable-add-amenities-btn"));
    expect(screen.getByText("Please Select Start Date")).toBeInTheDocument();
    expect(screen.getByText("Please Select End Date")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "RECURRINGROLE")).toBe(false);
  });

  it("dispatches RECURRINGROLE with the chosen days", () => {
    const { store } = setup();
    fireEvent.change(screen.getByLabelText("Start Day"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("End Day"), { target: { value: "20" } });
    fireEvent.click(screen.getByTestId("recurring-enable-add-amenities-btn"));
    expect(store.dispatched).toContainEqual({
      type: "RECURRINGROLE",
      payload: {
        type: "amenities",
        recure: 1,
        hostel_id: "h1",
        start_date: 5,
        end_date: 20,
        am_id: 77,
      },
    });
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleCloseRecurring: close });
    fireEvent.click(screen.getByTestId("recurring-enable-close-recurring-icon"));
    expect(close).toHaveBeenCalled();
  });
});
