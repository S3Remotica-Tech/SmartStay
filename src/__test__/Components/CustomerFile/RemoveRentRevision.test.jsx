/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import RemoveRentRevision from "../../../Pages/CustomerFile/RemoveRentRevision";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, users = {}, createAccount = {}) =>
  renderWithStore(<RemoveRentRevision open onClose={vi.fn()} {...props} />, {
    preloadedState: {
      UsersList: { customerdetails: { hostelId: "h1", customerId: "c1" }, ...users },
      createAccount,
    },
  });

describe("RemoveRentRevision", () => {
  it("renders nothing when closed", () => {
    setup({ open: false });
    expect(screen.queryByText("Delete New Monthly Rent")).not.toBeInTheDocument();
  });

  it("shows the confirmation and cancels", () => {
    const onClose = vi.fn();
    setup({ onClose });
    expect(screen.getByText("Delete New Monthly Rent")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("remove-rent-revision-cancel-btn"));
    expect(onClose).toHaveBeenCalled();
  });

  it("dispatches the saga and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("remove-rent-revision-confirm-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "REMOVE_RENT_REVISION_UPDATE_SAGA",
      payload: { hostelId: "h1", customerId: "c1" },
    });
    expect(screen.getByTestId("remove-rent-revision-confirm-delete-btn")).toHaveTextContent("Deleting...");
  });

  it("does not dispatch without customer details", () => {
    const { store } = setup({}, { customerdetails: {} });
    fireEvent.click(screen.getByTestId("remove-rent-revision-confirm-delete-btn"));
    expect(store.dispatched).toHaveLength(0);
  });

  it("closes on success from the store", () => {
    const onClose = vi.fn();
    setup({ onClose }, { removeRentRevisionSuccess: true });
    expect(onClose).toHaveBeenCalled();
  });
});
