/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

vi.mock("react-select/creatable", () => ({
  default: ({ options, onChange, onCreateOption, placeholder }) => (
    <div>
      <select
        data-testid="reason-native"
        defaultValue=""
        onChange={(e) => onChange(options.find((o) => o.value === e.target.value))}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <button data-testid="reason-create" onClick={() => onCreateOption("Burnt out")}>
        create
      </button>
    </div>
  ),
}));

vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange }) => (
    <input
      data-testid="date-native"
      value={selected ? selected.toISOString().slice(0, 10) : ""}
      onChange={(e) => onChange(e.target.value ? new Date(`${e.target.value}T12:00:00`) : null)}
    />
  ),
}));

import ResetReading from "../../../Pages/ElectrictyFile/ResetReading";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, usersList = {}) =>
  renderWithStore(<ResetReading show handleClose={vi.fn()} resetDetails={{ roomId: "r7" }} {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, UsersList: usersList },
  });

describe("ResetReading", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2025-03-10T10:00:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Reset EB Meter Reading")).not.toBeInTheDocument();
  });

  it("renders the form", () => {
    setup();
    expect(screen.getByText("Reset EB Meter Reading")).toBeInTheDocument();
    expect(screen.getByTestId("reset-reading-submit-btn")).toHaveTextContent("Reset Meter");
  });

  it("dispatches the reset actions with a selected reason", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("reason-native"), { target: { value: "meter_replaced" } });
    fireEvent.change(screen.getByTestId("date-native"), { target: { value: "2025-03-05" } });
    fireEvent.change(screen.getByTestId("reset-reading-00000-input"), { target: { value: "15" } });
    fireEvent.click(screen.getByTestId("reset-reading-submit-btn"));
    expect(store.dispatched).toContainEqual({
      type: "RESET_EB",
      payload: { resetOn: "05-03-2025", startReading: 15 },
    });
    expect(store.dispatched).toContainEqual({
      type: "RESET_EB_METER_READING_SAGA",
      payload: { hostelId: "h1", roomId: "r7", resetOn: "05-03-2025", startReading: 15, resetReason: "Meter Replaced" },
    });
    expect(screen.getByTestId("reset-reading-submit-btn")).toBeDisabled();
    expect(screen.getByText("Resetting...")).toBeInTheDocument();
  });

  it("uses a custom created reason", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("reason-create"));
    fireEvent.click(screen.getByTestId("reset-reading-submit-btn"));
    const saga = store.dispatched.find((a) => a.type === "RESET_EB_METER_READING_SAGA");
    expect(saga.payload.resetReason).toBe("Burnt out");
  });

  it("closes on success", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { resetReadingSuccess: 200 });
    expect(close).toHaveBeenCalled();
  });

  it("shows the API error", () => {
    setup({}, { resetEbError: "Reset failed" });
    expect(screen.getByText("Reset failed")).toBeInTheDocument();
  });

  it("closes from X and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("reset-reading-close-btn"));
    fireEvent.click(screen.getByTestId("reset-reading-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });
});
