/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ApplyAdvance from "../../../Pages/Bills/ApplyAdvance";
import { renderWithStore } from "../../testUtils";

const initialize = {
  customerInfo: { fullName: "Priya S", floorName: "First", roomName: "R1", bedName: "B1" },
  advanceInfo: { availableBalance: 1000, invoiceId: "adv1", invoiceType: "BOOKING", invoiceNumber: "INV-9" },
  currentInvoiceInfo: {
    invoiceId: "inv1",
    invoiceType: "Rent",
    invoiceNumber: "INV-1",
    dueDate: "01/01/2025",
    totalAmount: 800,
    pendingAmount: 500,
  },
};

const baseState = (booking = { advanceInitialize: initialize }) => ({
  login: { selectedHostel_Id: "h1" },
  createAccount: {},
  Booking: booking,
});

const setup = (props = {}, booking) =>
  renderWithStore(
    <ApplyAdvance
      show
      handleClose={vi.fn()}
      advanceDetails={{ invoiceId: "adv1" }}
      label="booking"
      {...props}
    />,
    { preloadedState: baseState(booking) },
  );

const input = () => screen.getByTestId("apply-advance-apply-amount-change-input-inv1");

describe("ApplyAdvance", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Apply booking to Invoice")).not.toBeInTheDocument();
  });

  it("loads the advance details on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "APPLY_ADVANCE_INVOICE_SAGA",
      payload: { hostelId: "h1", invoiceId: "adv1", type: "Credit" },
    });
  });

  it("uses an empty type for non-booking labels", () => {
    const { store } = setup({ label: "advance" });
    expect(store.dispatched.find((a) => a.type === "APPLY_ADVANCE_INVOICE_SAGA").payload.type).toBe("");
  });

  it("shows customer, invoice and balance", () => {
    setup();
    expect(screen.getByText("Priya S")).toBeInTheDocument();
    expect(screen.getByText("INV-1")).toBeInTheDocument();
    expect(screen.getByText("₹ 1000")).toBeInTheDocument();
    expect(screen.getByText("₹ 1000.00")).toBeInTheDocument();
  });

  it("shows the empty state without a pending invoice", () => {
    setup({}, { advanceInitialize: { ...initialize, currentInvoiceInfo: null } });
    expect(screen.getByText("No pending invoices found")).toBeInTheDocument();
  });

  it("closes from the close icon and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("apply-advance-close-btn"));
    fireEvent.click(screen.getByTestId("apply-advance-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("requires at least one amount", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("apply-advance-apply-submit-btn"));
    expect(screen.getByText("Please enter at least one amount")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "APPLY_INVOICE_SAGA")).toBe(false);
  });

  it("caps the amount at the invoice balance", () => {
    setup();
    fireEvent.change(input(), { target: { value: "900" } });
    expect(screen.getByText("Cannot exceed invoice balance")).toBeInTheDocument();
    expect(input()).toHaveValue(500);
  });

  it("updates applied and available balance as the amount changes", () => {
    setup();
    fireEvent.change(input(), { target: { value: "300" } });
    expect(screen.getByText("₹ 300.00")).toBeInTheDocument();
    expect(screen.getByText("₹ 700.00")).toBeInTheDocument();
  });

  it("dispatches the apply saga and shows Applying", () => {
    const { store } = setup();
    fireEvent.change(input(), { target: { value: "300" } });
    fireEvent.click(screen.getByTestId("apply-advance-apply-submit-btn"));
    expect(store.dispatched).toContainEqual({
      type: "APPLY_INVOICE_SAGA",
      payload: { hostelId: "h1", invoiceId: "adv1", listItems: [{ invoiceId: "inv1", amount: 300 }] },
    });
    expect(screen.getByTestId("apply-advance-apply-submit-btn")).toBeDisabled();
    expect(screen.getByTestId("apply-advance-apply-submit-btn")).toHaveTextContent("Applying...");
  });

  it("closes when the store reports 201", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { advanceInitialize: initialize, applyinvoiceSuccessCode: 201 });
    expect(close).toHaveBeenCalled();
  });

  it("shows the API error from the store", () => {
    setup({}, { advanceInitialize: initialize, applyRedeemError: "Apply failed" });
    expect(screen.getByText("Apply failed")).toBeInTheDocument();
  });
});
