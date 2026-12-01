/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteBill from "../../../Pages/Bills/DeleteBill";
import { renderWithStore } from "../../testUtils";

const baseState = { login: { selectedHostel_Id: "h1" }, InvoiceList: {} };

const setup = (props = {}, state = baseState) =>
  renderWithStore(<DeleteBill show onCancel={vi.fn()} billId="inv1" {...props} />, {
    preloadedState: state,
  });

describe("DeleteBill", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Delete Billing?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Delete Billing?")).toBeInTheDocument();
    expect(screen.getByTestId("delete-bill-confirm-btn")).toHaveTextContent("Delete");
  });

  it("calls onCancel from Cancel and the backdrop", () => {
    const onCancel = vi.fn();
    setup({ onCancel });
    fireEvent.click(screen.getByTestId("delete-bill-cancel-btn"));
    fireEvent.click(screen.getByTestId("delete-bill-action"));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("dispatches the delete saga and shows the loading state", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-bill-confirm-btn"));
    expect(store.dispatched).toEqual([
      { type: "REMOVE_DELETE_BILLS_REDUCER_ERROR" },
      { type: "DELETE_BILLS_SAGA", payload: { hostelId: "h1", invoiceId: "inv1" } },
    ]);
    expect(screen.getByTestId("delete-bill-confirm-btn")).toBeDisabled();
    expect(screen.getByTestId("delete-bill-confirm-btn")).toHaveTextContent("Deleting...");
  });

  it("ignores backdrop clicks while loading", () => {
    const onCancel = vi.fn();
    setup({ onCancel });
    fireEvent.click(screen.getByTestId("delete-bill-confirm-btn"));
    fireEvent.click(screen.getByTestId("delete-bill-action"));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("closes on a 204 success", () => {
    const onCancel = vi.fn();
    setup({ onCancel }, { ...baseState, InvoiceList: { deleteBillsSuccess: 204 } });
    expect(onCancel).toHaveBeenCalled();
  });

  it("clears the error reducer when the store reports an error", () => {
    const { store } = setup({}, { ...baseState, InvoiceList: { deleteBillsError: "x" } });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_BILLS_REDUCER_ERROR" });
  });
});
