/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import EditAdvanceAmount from "../../../Pages/CustomerFile/EditAdvanceAmount";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, users = {}) =>
  renderWithStore(<EditAdvanceAmount show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      UsersList: { customerdetails: { bookingId: "b1", advanceInfo: { advanceAmount: 3000 } }, ...users },
    },
  });

const type = (v) =>
  fireEvent.change(screen.getByTestId("edit-advance-amount-new-advance-amount-input"), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByTestId("edit-advance-amount-update-btn"));

describe("EditAdvanceAmount", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Edit Advance Amount")).not.toBeInTheDocument();
  });

  it("closes from icon and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("edit-advance-amount-close-icon"));
    fireEvent.click(screen.getByTestId("edit-advance-amount-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("requires an amount", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please Enter New Advance Amount")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EDITADVANCE")).toBeUndefined();
  });

  it("accepts digits only", () => {
    setup();
    type("12ab");
    expect(screen.getByTestId("edit-advance-amount-new-advance-amount-input")).toHaveValue("");
    type("1200");
    expect(screen.getByTestId("edit-advance-amount-new-advance-amount-input")).toHaveValue("1200");
  });

  it("detects an unchanged amount", () => {
    setup();
    type("3000");
    submit();
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
  });

  it("dispatches EDITADVANCE on valid submit", () => {
    const { store } = setup();
    type("4500");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "EDITADVANCE",
      payload: { hostelId: "h1", bookingId: "b1", advanceAmount: "4500" },
    });
  });

  it("shows the API error from the store", () => {
    setup({}, { advanceError: "Advance locked" });
    expect(screen.getByText("Advance locked")).toBeInTheDocument();
  });
});
