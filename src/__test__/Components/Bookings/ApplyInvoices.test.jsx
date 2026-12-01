/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ApplyInvoices from "../../../Pages/Bookings/ApplyInvoices";
import { renderWithStore } from "../../testUtils";

const initializeRedeem = {
  customerInfo: { fullName: "Asha K", floorName: "Floor 1", roomName: "R1", bedName: "B2", initials: "AK" },
  advanceInfo: { advanceBalanceAmount: 1000, invoiceType: "Advance" },
  listInvoices: [
    { invoiceId: "i1", invoiceType: "Rent", invoiceNumber: "INV-1", dueDate: "01/03/2025", invoiceAmount: 800, pendingAmount: 600 },
    { invoiceId: "i2", invoiceType: "EB", invoiceNumber: "INV-2", dueDate: "02/03/2025", invoiceAmount: 700, pendingAmount: 700 },
  ],
};

const setup = (props = {}, booking = { initializeRedeem }, extra = {}) =>
  renderWithStore(
    <ApplyInvoices show handleClose={vi.fn()} advanceDetails={{ invoiceId: "adv1" }} label="Advance" {...props} />,
    { preloadedState: { login: { selectedHostel_Id: "h1" }, Booking: booking, createAccount: {}, ...extra } },
  );

const amount = (i, v) =>
  fireEvent.change(screen.getByTestId(`apply-invoices-apply-amount-change-input-${i}`), { target: { value: v } });

describe("ApplyInvoices", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Apply to Invoice")).not.toBeInTheDocument();
  });

  it("initialises the redeem details on open", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "REDEEM_ADVANCE_INITIALIZE_SAGA",
      payload: { hostelId: "h1", advanceInvoiceId: "adv1" },
    });
  });

  it("shows customer, balance and invoices", () => {
    setup();
    expect(screen.getByText("Asha K")).toBeInTheDocument();
    expect(screen.getByText("₹ 1000")).toBeInTheDocument();
    expect(screen.getByText("INV-1")).toBeInTheDocument();
    expect(screen.getByText("INV-2")).toBeInTheDocument();
    expect(screen.getByText("₹ 0.00")).toBeInTheDocument();
    expect(screen.getByText("₹ 1000.00")).toBeInTheDocument();
  });

  it("shows empty state when no invoices", () => {
    setup({}, { initializeRedeem: { ...initializeRedeem, listInvoices: [] } });
    expect(screen.getByText("No pending invoices found")).toBeInTheDocument();
  });

  it("requires at least one amount", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("apply-invoices-apply-submit-btn"));
    expect(screen.getByText("Please enter at least one amount")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "APPLY_INVOICE_SAGA")).toBeUndefined();
  });

  it("caps the amount at the invoice balance", () => {
    setup();
    amount(0, "900");
    expect(screen.getByText("Cannot exceed invoice balance")).toBeInTheDocument();
    expect(screen.getByTestId("apply-invoices-apply-amount-change-input-0")).toHaveValue(600);
  });

  it("caps the total at the booking amount", () => {
    setup({}, { initializeRedeem: { ...initializeRedeem, advanceInfo: { advanceBalanceAmount: 800 } } });
    amount(0, "600");
    amount(1, "500");
    expect(screen.getByText("Total exceeds booking amount")).toBeInTheDocument();
    expect(screen.getByTestId("apply-invoices-apply-amount-change-input-1")).toHaveValue(200);
  });

  it("rejects non numeric amounts", () => {
    setup();
    amount(0, "1.5");
    expect(screen.getByText("Only numbers are allowed")).toBeInTheDocument();
  });

  it("dispatches APPLY_INVOICE_SAGA and shows Applying", () => {
    const { store } = setup();
    amount(0, "300");
    amount(1, "200");
    // applied and remaining are both 500
    expect(screen.getAllByText("₹ 500.00")).toHaveLength(2);
    fireEvent.click(screen.getByTestId("apply-invoices-apply-submit-btn"));
    expect(store.dispatched).toContainEqual({
      type: "APPLY_INVOICE_SAGA",
      payload: {
        hostelId: "h1",
        invoiceId: "adv1",
        listItems: [
          { invoiceId: "i1", amount: 300 },
          { invoiceId: "i2", amount: 200 },
        ],
      },
    });
    expect(screen.getByText("Applying...")).toBeInTheDocument();
    expect(screen.getByTestId("apply-invoices-apply-submit-btn")).toBeDisabled();
  });

  it("closes automatically on success", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { initializeRedeem, applyinvoiceSuccessCode: 201 });
    expect(close).toHaveBeenCalled();
  });

  it("shows the API error and clears the network error", () => {
    const { store } = setup({}, { initializeRedeem, applyRedeemError: "Apply failed" });
    expect(screen.getByText("Apply failed")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("closes from the X and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("apply-invoices-close-btn"));
    fireEvent.click(screen.getByTestId("apply-invoices-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });
});
