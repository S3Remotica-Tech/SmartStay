/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteStaff from "../../../Pages/Settings/DeleteStaff";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, invoice = {}) =>
  renderWithStore(<DeleteStaff show handleClose={vi.fn()} deleteId="u1" {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, InvoiceList: invoice },
  });

describe("DeleteStaff", () => {
  it("renders the confirmation", () => {
    setup();
    expect(screen.getByText("Delete Staff ?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete the Staff ?")).toBeInTheDocument();
  });

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Delete Staff ?")).not.toBeInTheDocument();
  });

  it("calls handleClose on cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("delete-staff-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("dispatches DELETEUSER and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-staff-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETEUSER",
      payload: { userId: "u1", hostelId: "h1" },
    });
    expect(screen.getByTestId("delete-staff-delete-btn")).toBeDisabled();
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("does not dispatch without a deleteId", () => {
    const { store } = setup({ deleteId: "" });
    fireEvent.click(screen.getByTestId("delete-staff-delete-btn"));
    expect(store.dispatched.find((a) => a.type === "DELETEUSER")).toBeUndefined();
  });
});
