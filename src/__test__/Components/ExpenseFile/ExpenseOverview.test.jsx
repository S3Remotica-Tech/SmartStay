/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ExpenseOverview from "../../../Pages/ExpenseFile/ExpenseOverview";
import { renderWithStore } from "../../testUtils";

const overview = {
  referenceNumber: "EXP-001",
  title: "plumbing",
  categoryName: "Maintenance",
  vendorAddress: "Chennai",
  paymentStatus: "Partial",
  actualTotalPrice: 2000,
  description: "Fix pipes",
  balanceAmount: 500,
  totalExpensePaidAmount: 1500,
  expensePayments: [{ id: 1, paymentDate: "01/01/2025", transactionId: "TX9", paidAmount: 1500 }],
  expenseItems: [{ item: "Pipe", quantity: 2, unit: "pc", unitPrice: 100, totalAmount: 200 }],
};

const setup = (props = {}, expenseOverview = overview, login = { selectedHostel_Id: "h1" }) =>
  renderWithStore(
    <ExpenseOverview
      show
      onClose={vi.fn()}
      handleShowSettlement={vi.fn()}
      selectedExpenseId="e1"
      {...props}
    />,
    { preloadedState: { login, ExpenseList: { expenseOverview } } },
  );

describe("ExpenseOverview", () => {
  it("requests the overview for the selected expense", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "EXPENSE_OVERVIEW_SAGA",
      payload: { hostelId: "h1", expenseId: "e1" },
    });
  });

  it("does not request when no expense is selected or no hostel", () => {
    const a = setup({ selectedExpenseId: undefined });
    expect(a.store.dispatched.some((x) => x.type === "EXPENSE_OVERVIEW_SAGA")).toBe(false);
    a.unmount();
    const b = setup({}, overview, {});
    expect(b.store.dispatched.some((x) => x.type === "EXPENSE_OVERVIEW_SAGA")).toBe(false);
  });

  it("shows the header details and payments tab by default", () => {
    setup();
    expect(screen.getByText("EXP-001")).toBeInTheDocument();
    expect(screen.getByText("plumbing")).toBeInTheDocument();
    expect(screen.getByText("Maintenance")).toBeInTheDocument();
    expect(screen.getByText("Partial")).toBeInTheDocument();
    expect(screen.getByText("₹2000")).toBeInTheDocument();
    expect(screen.getByText("Fix pipes")).toBeInTheDocument();
    expect(screen.getByText("TX9")).toBeInTheDocument();
  });

  it("switches to the Expense Items tab and hides Settle Payment", () => {
    setup();
    fireEvent.click(screen.getByTestId("expense-overview-expense-items-btn"));
    expect(screen.getByText("Pipe")).toBeInTheDocument();
    expect(screen.queryByTestId("expense-overview-settle-payment-btn")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("expense-overview-payments-btn"));
    expect(screen.getByTestId("expense-overview-settle-payment-btn")).toBeInTheDocument();
  });

  it("opens the settlement from Settle Payment", () => {
    const handleShowSettlement = vi.fn();
    setup({ handleShowSettlement });
    fireEvent.click(screen.getByTestId("expense-overview-settle-payment-btn"));
    expect(handleShowSettlement).toHaveBeenCalledWith(true);
  });

  it("disables Settle Payment when nothing is due", () => {
    setup({}, { ...overview, balanceAmount: 0 });
    expect(screen.getByTestId("expense-overview-settle-payment-btn")).toBeDisabled();
  });

  it("closes from the close button", () => {
    const onClose = vi.fn();
    setup({ onClose });
    fireEvent.click(screen.getByTestId("expense-overview-close-btn"));
    expect(onClose).toHaveBeenCalled();
  });

  it("hides the description block when there is none", () => {
    setup({}, { ...overview, description: "" });
    expect(screen.queryByText("Description/Notes")).not.toBeInTheDocument();
  });
});
