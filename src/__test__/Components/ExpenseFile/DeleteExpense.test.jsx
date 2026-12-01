/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteExpense from "../../../Pages/ExpenseFile/DeleteExpense";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, expense = {}) =>
  renderWithStore(
    <DeleteExpense show handleClose={vi.fn()} deleteExpenseRowData="e1" {...props} />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        ExpenseList: expense,
      },
    },
  );

describe("DeleteExpense", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Delete expense?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Delete expense?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete this expense?")).toBeInTheDocument();
  });

  it("calls handleClose from Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("delete-expense-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("dispatches the delete action and shows Deleting...", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-expense-confirm-delete-expense-btn"));
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_EXPENSE_ERROR" });
    expect(store.dispatched).toContainEqual({
      type: "DELETEEXPENSE",
      payload: { expenseId: "e1", hostelId: "h1" },
    });
    expect(screen.getByTestId("delete-expense-confirm-delete-expense-btn")).toBeDisabled();
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("does not dispatch the delete when there is no expense", () => {
    const { store } = setup({ deleteExpenseRowData: null });
    fireEvent.click(screen.getByTestId("delete-expense-confirm-delete-expense-btn"));
    expect(store.dispatched.some((a) => a.type === "DELETEEXPENSE")).toBe(false);
  });
});
