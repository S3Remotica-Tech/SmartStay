/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

vi.mock("antd", async () => {
  const React = await import("react");
  const DatePicker = React.forwardRef(function DatePicker({ onChange, "data-testid": testId }, ref) {
    return <input ref={ref} data-testid={testId} onChange={(e) => onChange(null, e.target.value)} />;
  });
  return { DatePicker };
});

import EditJoiningDate from "../../../Pages/CustomerFile/EditJoiningDate";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, users = {}) =>
  renderWithStore(<EditJoiningDate show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      UsersList: {
        customerdetails: {
          bookingId: "b1",
          hostelInfo: { joiningDate: "10/01/2024" },
          bookingInfo: { bookingDate: "01/01/2024" },
        },
        ...users,
      },
    },
  });

const pick = (v) => fireEvent.change(screen.getByTestId("edit-joining-date-edit-joining-date"), { target: { value: v } });

describe("EditJoiningDate", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Edit Joining Date", { selector: "div" })).not.toBeInTheDocument();
  });

  it("closes from icon and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("edit-joining-date-close-icon"));
    fireEvent.click(screen.getByTestId("edit-joining-date-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("requires a joining date", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("edit-joining-date-update-btn"));
    expect(screen.getByText("Please select Joining date")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EDITAMOUNTDETAILS")).toBeUndefined();
  });

  it("detects an unchanged joining date", () => {
    setup();
    pick("10/01/2024");
    fireEvent.click(screen.getByTestId("edit-joining-date-update-btn"));
    expect(screen.getByText("No changes detected in Joining Date")).toBeInTheDocument();
  });

  it("dispatches the update and shows the loader", () => {
    const { store } = setup();
    pick("15/01/2024");
    fireEvent.change(screen.getByTestId("edit-joining-date-reason-input"), { target: { value: "Late" } });
    fireEvent.click(screen.getByTestId("edit-joining-date-update-btn"));
    expect(store.dispatched).toContainEqual({
      type: "EDITAMOUNTDETAILS",
      payload: { hostelId: "h1", bookingId: "b1", updateInfo: { joiningDate: "15-01-2024", reason: "Late" } },
    });
    expect(screen.getByTestId("edit-joining-date-update-btn")).toBeDisabled();
  });

  it("shows the API error from the store", () => {
    setup({}, { updateTenantError: "Not allowed" });
    expect(screen.getByText("Not allowed")).toBeInTheDocument();
  });
});
