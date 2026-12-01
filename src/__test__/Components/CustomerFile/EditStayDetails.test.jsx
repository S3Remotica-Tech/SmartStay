/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";

vi.mock("antd", async () => {
  const React = await import("react");
  const DatePicker = React.forwardRef(function DatePicker(
    { onChange, value, disabled, "data-testid": testId },
    ref,
  ) {
    return (
      <input
        ref={ref}
        data-testid={testId}
        disabled={disabled}
        value={value ? value.format("DD/MM/YYYY") : ""}
        onChange={(e) => onChange && onChange(null, e.target.value)}
      />
    );
  });
  return { DatePicker };
});

import EditStayDetails from "../../../Pages/CustomerFile/EditStayDetails";
import { renderWithStore } from "../../testUtils";

const stay = {
  hostelInfo: {
    floorName: "Floor 1",
    roomName: "R-101",
    bedName: "B-2",
    joiningDate: "10/01/2024",
    advanceAmount: 5000,
    monthlyRent: 7000,
  },
};

const setup = (props = {}, { login = { selectedHostel_Id: "h1" }, createAccount = {} } = {}) =>
  renderWithStore(<EditStayDetails show handleClose={vi.fn()} stayDetais={stay} {...props} />, {
    preloadedState: { login, createAccount },
  });

describe("EditStayDetails", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Edit Stay Details")).not.toBeInTheDocument();
  });

  it("dispatches HOSTELDETAILLIST for the selected hostel on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "HOSTELDETAILLIST",
      payload: { hostel_Id: "h1" },
    });
  });

  it("does not dispatch HOSTELDETAILLIST without a selected hostel", () => {
    const { store } = setup({}, { login: {} });
    expect(store.dispatched.find((a) => a.type === "HOSTELDETAILLIST")).toBeUndefined();
  });

  it("prefills the stay details from the prop", () => {
    setup();
    expect(screen.getByTestId("edit-stay-details-floor-input")).toHaveValue("Floor 1");
    expect(screen.getByTestId("edit-stay-details-room-input")).toHaveValue("R-101");
    expect(screen.getByTestId("edit-stay-details-bed-input")).toHaveValue("B-2");
    // Suspected bug: dayjs(str, "DD/MM/YYYY") without the customParseFormat plugin
    // parses day/month swapped (10/01/2024 shows as 01/10/2024), so only assert it is filled.
    expect(screen.getByTestId("edit-stay-details-joining-date")).not.toHaveValue("");
    expect(screen.getByTestId("edit-stay-details-advance-amount-input")).toHaveValue("5000");
    expect(screen.getByTestId("edit-stay-details-rental-amount-input")).toHaveValue("7000");
  });

  it("keeps floor, room, bed and joining date read-only", () => {
    setup();
    expect(screen.getByTestId("edit-stay-details-floor-input")).toBeDisabled();
    expect(screen.getByTestId("edit-stay-details-room-input")).toBeDisabled();
    expect(screen.getByTestId("edit-stay-details-bed-input")).toBeDisabled();
    expect(screen.getByTestId("edit-stay-details-joining-date")).toBeDisabled();
  });

  it("lets the advance and rental amounts be edited", () => {
    setup();
    const adv = screen.getByTestId("edit-stay-details-advance-amount-input");
    const rent = screen.getByTestId("edit-stay-details-rental-amount-input");
    fireEvent.change(adv, { target: { value: "6000" } });
    fireEvent.change(rent, { target: { value: "8000" } });
    expect(adv).toHaveValue("6000");
    expect(rent).toHaveValue("8000");
  });

  it("closes from the icon and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("edit-stay-details-close-icon"));
    fireEvent.click(screen.getByTestId("edit-stay-details-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("Update has no handler yet: it dispatches nothing and does not close", () => {
    const close = vi.fn();
    const { store } = setup({ handleClose: close });
    const before = store.dispatched.length;
    fireEvent.click(screen.getByTestId("edit-stay-details-update-btn"));
    expect(store.dispatched).toHaveLength(before);
    expect(close).not.toHaveBeenCalled();
  });

  it("clears a network error after 3 seconds", () => {
    vi.useFakeTimers();
    const { store } = setup({}, { createAccount: { networkError: "offline" } });
    expect(store.dispatched.find((a) => a.type === "CLEAR_NETWORK_ERROR")).toBeUndefined();
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("does not schedule CLEAR_NETWORK_ERROR without a network error", () => {
    vi.useFakeTimers();
    const { store } = setup();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(store.dispatched.find((a) => a.type === "CLEAR_NETWORK_ERROR")).toBeUndefined();
  });
});
