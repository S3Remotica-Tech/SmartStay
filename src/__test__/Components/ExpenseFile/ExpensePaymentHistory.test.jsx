/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import ExpensePaymentHistory from "../../../Pages/ExpenseFile/ExpensePaymentHistory";
import { renderWithStore } from "../../testUtils";

const setup = (expenseOverview) =>
  renderWithStore(<ExpensePaymentHistory />, {
    preloadedState: { ExpenseList: { expenseOverview } },
  });

describe("ExpensePaymentHistory", () => {
  it("shows the empty message without payments", () => {
    setup({ expensePayments: [] });
    expect(screen.getByText(/No Payment History/i)).toBeInTheDocument();
  });

  it("shows the empty message when there is no overview", () => {
    setup(undefined);
    expect(screen.getByText(/No Payment History/i)).toBeInTheDocument();
  });

  it("lists payments with fallbacks and totals", () => {
    setup({
      totalExpensePaidAmount: 1500,
      balanceAmount: 500,
      expensePayments: [
        { id: 1, paymentDate: "01/01/2025", transactionId: "TX1", bankName: "HDFC", paidAmount: 1000 },
        { id: 2, paymentDate: "02/01/2025", paymentMethod: "Cash", paidAmount: 500 },
      ],
    });
    expect(screen.getByText("TX1")).toBeInTheDocument();
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    expect(screen.getByText("Cash")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
    expect(screen.getAllByText("Paid")).toHaveLength(2);
    expect(screen.getByText("₹1500")).toBeInTheDocument();
    expect(screen.getByText("- ₹500")).toBeInTheDocument();
  });
});
