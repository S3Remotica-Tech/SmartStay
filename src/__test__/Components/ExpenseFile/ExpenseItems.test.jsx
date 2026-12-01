/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import ExpenseItems from "../../../Pages/ExpenseFile/ExpenseItems";
import { renderWithStore } from "../../testUtils";

const setup = (expenseOverview) =>
  renderWithStore(<ExpenseItems />, {
    preloadedState: { ExpenseList: { expenseOverview } },
  });

describe("ExpenseItems", () => {
  it("shows the empty message without items", () => {
    setup({ expenseItems: [] });
    expect(screen.getByText(/No Expense History/i)).toBeInTheDocument();
  });

  it("renders items and summary", () => {
    setup({
      totalExpenseAmount: 1000,
      tax: 5,
      discount: 50,
      actualTotalPrice: 1000,
      expenseItems: [
        { item: "Cement", quantity: 2, unit: "bag", unitPrice: 300, totalAmount: 600 },
        { quantity: 1, totalAmount: 400 },
      ],
    });
    expect(screen.getByText("Cement")).toBeInTheDocument();
    expect(screen.getByText("bag")).toBeInTheDocument();
    expect(screen.getByText("₹ 300")).toBeInTheDocument();
    expect(screen.getByText("₹ 600")).toBeInTheDocument();
    // fallbacks for missing item/unit and unit price
    expect(screen.getAllByText("-")).toHaveLength(2);
    expect(screen.getByText("₹ 0")).toBeInTheDocument();
    expect(screen.getByText("5 %")).toBeInTheDocument();
    expect(screen.getByText("- ₹ 50")).toBeInTheDocument();
  });

  it("falls back to 0.00 for missing summary values", () => {
    setup({ expenseItems: [{ item: "X", quantity: 1, totalAmount: 1 }] });
    expect(screen.getByText("0.00 %")).toBeInTheDocument();
    expect(screen.getByText("- ₹ 0.00")).toBeInTheDocument();
  });
});
