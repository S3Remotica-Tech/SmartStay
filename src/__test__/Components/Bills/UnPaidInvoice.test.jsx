/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import UnPaidInvoice from "../../../Pages/Bills/UnPaidInvoice";
import { renderWithStore } from "../../testUtils";

const baseState = { login: { selectedHostel_Id: "h1" }, InvoiceList: {} };

const setup = (props = {}, state = baseState) =>
  renderWithStore(
    <UnPaidInvoice show handleClose={vi.fn()} selectedInvoice={{ invoiceId: "i9" }} {...props} />,
    { preloadedState: state },
  );

describe("UnPaidInvoice", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Mark Invoice as Unpaid ?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Mark Invoice as Unpaid ?")).toBeInTheDocument();
    expect(
      screen.getByText("Are you sure you want to mark this invoice as unpaid?"),
    ).toBeInTheDocument();
  });

  it("closes on Cancel", () => {
    const handleClose = vi.fn();
    setup({ handleClose });
    fireEvent.click(screen.getByTestId("un-paid-invoice-cancel-btn"));
    expect(handleClose).toHaveBeenCalled();
  });

  it("dispatches the unpaid saga with the store hostel id and disables Confirm", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("un-paid-invoice-confirm-btn"));
    expect(store.dispatched).toContainEqual({
      type: "MANUAL_BILL_UPDATE_UNPAID_SAGA",
      payload: { hostelId: "h1", invoiceId: "i9" },
    });
    expect(screen.getByTestId("un-paid-invoice-confirm-btn")).toBeDisabled();
  });

  it("prefers the invoice's own hostel id", () => {
    const { store } = setup({ selectedInvoice: { invoiceId: "i9", hostelId: "h7" } });
    fireEvent.click(screen.getByTestId("un-paid-invoice-confirm-btn"));
    expect(store.dispatched[0].payload.hostelId).toBe("h7");
  });

  it("closes when the store reports status 200", () => {
    const handleClose = vi.fn();
    setup({ handleClose }, { ...baseState, InvoiceList: { manualInvoiceUnpaidStatusCode: 200 } });
    expect(handleClose).toHaveBeenCalled();
  });
});
