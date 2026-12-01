/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

// react-select -> a native <select> (forwardRef: the page passes a ref); values compared as strings.
vi.mock("react-select", async () => {
  const { forwardRef } = await import("react");
  return {
    default: forwardRef(function MockSelect({ options = [], value, onChange, placeholder }, ref) {
      return (
        <select
          ref={ref}
          aria-label={placeholder}
          value={value?.value ?? ""}
          onChange={(e) =>
            onChange(options.find((o) => String(o.value) === e.target.value) || null)
          }
        >
          <option value="">--</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    }),
  };
});

// react-datepicker -> a text input taking/showing YYYY-MM-DD; min/max exposed as data attributes.
vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange, minDate, maxDate }) => (
    <input
      type="text"
      data-min={minDate ? minDate.toDateString() : ""}
      data-max={maxDate ? "set" : ""}
      value={
        selected
          ? `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, "0")}-${String(selected.getDate()).padStart(2, "0")}`
          : ""
      }
      onChange={(e) => {
        const [y, m, d] = e.target.value.split("-").map(Number);
        onChange(e.target.value ? new Date(y, m - 1, d) : null);
      }}
    />
  ),
}));

import ExpenseSettlement from "../../../Pages/ExpenseFile/ExpenseSettlement";

beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
});

const banks = [
  { bankId: "b1", accountHolderName: "Owner", isBank: true, bankName: "HDFC", accountType: "BANK", displayName: "Savings" },
  { bankId: "b2", accountHolderName: "Petty Cash", isBank: false, accountType: "CASH", displayName: "Office" },
  { bankId: 3, accountHolderName: "GPay", isBank: false, bankName: "UPI Bank", upiIcons: "gpay.png" },
];

const overview = {
  title: "Plumbing repair",
  categoryName: "Maintenance",
  balanceAmount: 1000,
  transactionDate: "05/11/2026",
};

const buildState = ({ expenseOverview = overview, users = {}, hostel = "h1" } = {}) => ({
  login: { selectedHostel_Id: hostel },
  ExpenseList: { expenseOverview, getInitializeExpenseList: { banks } },
  UsersList: users,
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (props = {}, stateOpts = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <ExpenseSettlement show handleClose={handleClose} selectedExpenseId="e1" {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const amountInput = () => screen.getByTestId("expense-settlement-paid-amount-inr-due-amount-input");
const outstandingInput = () => screen.getByTestId("expense-settlement-balance-payable-if-outstanding-input");
const dateInput = () => within(screen.getByTestId("expense-settlement-paid-date")).getByRole("textbox");
const methodSelect = () =>
  within(screen.getByTestId("expense-settlement-payment-method-select")).getByRole("combobox");
const setAmount = (v) => fireEvent.change(amountInput(), { target: { value: v } });
const setDate = (v) => fireEvent.change(dateInput(), { target: { value: v } });
const setMethod = (v) => fireEvent.change(methodSelect(), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByTestId("expense-settlement-submit-btn"));
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);

const fillValid = () => {
  setAmount("400");
  setDate("2026-11-20");
  setMethod("b1");
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 30, 10, 0, 0));
  URL.createObjectURL = vi.fn((f) => `blob:${f.name}`);
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ExpenseSettlement - initial load", () => {
  it("renders nothing when hidden but still initialises the payment methods", () => {
    const { store } = setup({ show: false });
    expect(screen.queryByText("Expense Settle Payment")).not.toBeInTheDocument();
    expect(store.dispatched).toEqual([{ type: "INITIALIZEEXPENSESLIST", payload: "h1" }]);
  });

  it("dispatches INITIALIZEEXPENSESLIST once with the hostel id", () => {
    const { store } = setup();
    expect(ofType(store, "INITIALIZEEXPENSESLIST")).toEqual([
      { type: "INITIALIZEEXPENSESLIST", payload: "h1" },
    ]);
  });

  it("skips the initial load without a hostel", () => {
    const { store } = setup({}, { hostel: "" });
    expect(ofType(store, "INITIALIZEEXPENSESLIST")).toHaveLength(0);
  });

  it("clears the settlement error on unmount", () => {
    const { store, unmount } = setup();
    unmount();
    expect(ofType(store, "REMOVE_EXPENSE_SETTLEMENT_ERROR")).toHaveLength(1);
  });
});

describe("ExpenseSettlement - fields", () => {
  it("shows the title, due amount and outstanding from the overview", () => {
    setup();
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByTestId("expense-settlement-input")).toHaveValue("Plumbing repair");
    expect(screen.getByTestId("expense-settlement-input")).toBeDisabled();
    expect(screen.getByText(/Due Amount/, { selector: "p" }).querySelector("span")).toHaveTextContent("₹ 1000");
    expect(outstandingInput()).toHaveValue("1000");
  });

  it("falls back to the category when the expense has no title", () => {
    setup({}, { expenseOverview: { ...overview, title: "" } });
    expect(screen.getByText("Category")).toBeInTheDocument();
    expect(screen.getByTestId("expense-settlement-input")).toHaveValue("Maintenance");
  });

  it("builds payment method options from the initialised banks", () => {
    setup();
    const labels = within(screen.getByTestId("expense-settlement-payment-method-select"))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(labels).toEqual(["--", "Owner", "Petty Cash", "GPay"]);
  });

  it("limits the paid date between the transaction date and today", () => {
    setup();
    expect(dateInput()).toHaveAttribute("data-min", new Date(2026, 10, 5).toDateString());
    expect(dateInput()).toHaveAttribute("data-max", "set");
  });

  it("updates the outstanding and summary as the amount changes", () => {
    setup();
    setAmount("250");
    expect(outstandingInput()).toHaveValue("750");
    expect(screen.getByText("₹ 250", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("₹ 250", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("₹ 750")).toHaveClass("text-yellow-300");
  });

  it("Set fills the full due amount and the outstanding becomes 0", () => {
    setup();
    fireEvent.click(screen.getByTestId("expense-settlement-set-btn"));
    expect(amountInput()).toHaveValue(1000);
    expect(outstandingInput()).toHaveValue("0");
    expect(screen.getByText("₹ 0", { selector: "span" })).toHaveClass("text-green-300");
  });

  it("Set uses 0 when there is no balance", () => {
    setup({}, { expenseOverview: { title: "X" } });
    fireEvent.click(screen.getByTestId("expense-settlement-set-btn"));
    expect(amountInput()).toHaveValue(0);
    // balanceAmount undefined -> undefined - 0 = NaN shown in the read-only field.
    expect(outstandingInput()).toHaveValue("NaN");
  });
});

describe("ExpenseSettlement - validation", () => {
  it("requires amount, date and payment method", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please enter Paid Amount")).toBeInTheDocument();
    expect(screen.getByText("Please select Paid Date")).toBeInTheDocument();
    expect(screen.getByText("Please select Payment Method")).toBeInTheDocument();
    expect(ofType(store, "REMOVE_EXPENSE_SETTLEMENT_ERROR")).toHaveLength(1);
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it.each(["0", "-50"])("rejects a non-positive amount (%s)", (v) => {
    const { store } = setup();
    setDate("2026-11-20");
    setMethod("b1");
    setAmount(v);
    submit();
    expect(screen.getByText("Please enter Paid Amount")).toBeInTheDocument();
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it("rejects an amount above the outstanding balance", () => {
    const { store } = setup();
    setDate("2026-11-20");
    setMethod("b1");
    setAmount("1000.01");
    submit();
    expect(screen.getByText("Paid Amount cannot exceed Outstanding Amount.")).toBeInTheDocument();
    expect(screen.queryByText("Please enter Paid Amount")).not.toBeInTheDocument();
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it("does not cap the amount when the overview has no balance", () => {
    const { store } = setup({}, { expenseOverview: { title: "X" } });
    setAmount("999999");
    setDate("2026-11-20");
    setMethod("b1");
    submit();
    // Number(undefined) is NaN, so the "exceed" check never fires.
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")).toHaveLength(1);
  });

  it("each field clears its own error when edited", () => {
    setup();
    submit();
    setAmount("10");
    expect(screen.queryByText("Please enter Paid Amount")).not.toBeInTheDocument();
    setDate("2026-11-20");
    expect(screen.queryByText("Please select Paid Date")).not.toBeInTheDocument();
    setMethod("b2");
    expect(screen.queryByText("Please select Payment Method")).not.toBeInTheDocument();
  });

  it("Set clears the amount error", () => {
    setup();
    submit();
    fireEvent.click(screen.getByTestId("expense-settlement-set-btn"));
    expect(screen.queryByText("Please enter Paid Amount")).not.toBeInTheDocument();
  });

  it("focuses the amount field when it is missing", () => {
    setup();
    setDate("2026-11-20");
    setMethod("b1");
    submit();
    expect(amountInput()).toHaveFocus();
  });
});

describe("ExpenseSettlement - submit", () => {
  it("dispatches EXPENSE_SETTLEMENT_PAYMENT_SAGA with the exact payload", () => {
    const { store } = setup();
    fillValid();
    fireEvent.change(screen.getByTestId("expense-settlement-transaction-id-input"), { target: { value: "TX9" } });
    fireEvent.change(screen.getByTestId("expense-settlement-description-textarea"), { target: { value: "Part payment" } });
    submit();
    expect(store.dispatched.slice(-2)).toEqual([
      { type: "REMOVE_EXPENSE_SETTLEMENT_ERROR" },
      {
        type: "EXPENSE_SETTLEMENT_PAYMENT_SAGA",
        payload: {
          expenseId: "e1",
          images: [],
          payLoads: {
            paymentDate: "20-11-2026",
            bankId: "b1",
            paymentMethod: "BANK",
            transactionId: "TX9",
            notes: "Part payment",
            // sent as the raw input string
            paidAmount: "400",
          },
        },
      },
    ]);
  });

  it("sends the full due amount as a number after Set", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("expense-settlement-set-btn"));
    setDate("2026-11-20");
    setMethod("b2");
    submit();
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")[0].payload.payLoads).toMatchObject({
      paidAmount: 1000,
      bankId: "b2",
      paymentMethod: "CASH",
    });
  });

  it("uses the bank name as the payment method when there is no account type", () => {
    const { store } = setup();
    setAmount("100");
    setDate("2026-11-20");
    setMethod("3");
    submit();
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")[0].payload.payLoads).toMatchObject({
      bankId: 3,
      paymentMethod: "UPI Bank",
    });
  });

  it("sends the attached image files", () => {
    const { store } = setup();
    const a = new File(["a"], "a.png", { type: "image/png" });
    const b = new File(["b"], "b.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByTestId("expense-settlement-file-change-file"), { target: { files: [a, b] } });
    fillValid();
    submit();
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")[0].payload.images).toEqual([a, b]);
  });

  it("disables Save and shows Saving... while submitting", () => {
    setup();
    fillValid();
    submit();
    const btn = screen.getByTestId("expense-settlement-submit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving...");
  });
});

describe("ExpenseSettlement - attachments", () => {
  it("shows thumbnails and an Add more Files link after choosing images", () => {
    setup();
    expect(screen.getByText("Attachments/Proofs (If any)")).toBeInTheDocument();
    const file = new File(["a"], "a.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("expense-settlement-file-change-file"), { target: { files: [file] } });
    expect(screen.getByTestId("expense-settlement-preview-img-0")).toHaveAttribute("src", "blob:a.png");
    expect(screen.queryByText("Attachments/Proofs (If any)")).not.toBeInTheDocument();
    expect(screen.getByTestId("expense-settlement-add-more-files-action")).toBeInTheDocument();
  });

  it("appends further files", () => {
    setup();
    const input = screen.getByTestId("expense-settlement-file-change-file");
    fireEvent.change(input, { target: { files: [new File(["a"], "a.png")] } });
    fireEvent.change(input, { target: { files: [new File(["b"], "b.png")] } });
    expect(screen.getByTestId("expense-settlement-preview-img-1")).toHaveAttribute("src", "blob:b.png");
  });

  it("opens the file picker from the upload area", () => {
    setup();
    const input = screen.getByTestId("expense-settlement-file-change-file");
    const click = vi.spyOn(input, "click");
    fireEvent.click(screen.getByTestId("expense-settlement-image-to-upload-jpg-action"));
    expect(click).toHaveBeenCalled();
  });

  it("clicking a thumbnail shows no large preview while attachments exist", () => {
    setup();
    fireEvent.change(screen.getByTestId("expense-settlement-file-change-file"), {
      target: { files: [new File(["a"], "a.png")] },
    });
    fireEvent.click(screen.getByTestId("expense-settlement-preview-img-0"));
    // The large preview + remove button live inside the `attachments.length === 0`
    // block (ExpenseSettlement.jsx:468/494), so they never render and files can't be removed.
    expect(screen.getAllByAltText("preview")).toHaveLength(1); // only the thumbnail
    expect(screen.queryByTestId("expense-settlement-btn")).not.toBeInTheDocument();
  });
});

describe("ExpenseSettlement - server response", () => {
  it("on success: refreshes the overview, closes and clears the status after 100ms", () => {
    const { store, handleClose } = setup();
    fillValid();
    submit();
    updateState(store, buildState({ users: { settlementExpensePaymentSuccessCode: 200 } }));
    expect(ofType(store, "EXPENSE_OVERVIEW_SAGA")).toEqual([
      { type: "EXPENSE_OVERVIEW_SAGA", payload: { hostelId: "h1", expenseId: "e1" } },
    ]);
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("expense-settlement-submit-btn")).not.toBeDisabled();
    expect(ofType(store, "REMOVE_EXPENSE_SETTLEMENT_PAYMENT_REDUCER")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(100));
    expect(ofType(store, "REMOVE_EXPENSE_SETTLEMENT_PAYMENT_REDUCER")).toHaveLength(1);
  });

  it("reacts to a stale success code on mount even when hidden", () => {
    const handleClose = vi.fn();
    const { store } = renderWithStore(
      <ExpenseSettlement show={false} handleClose={handleClose} selectedExpenseId="e1" />,
      { preloadedState: buildState({ users: { settlementExpensePaymentSuccessCode: 200 } }) },
    );
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(ofType(store, "EXPENSE_OVERVIEW_SAGA")).toHaveLength(1);
  });

  it("on error: shows the message and re-enables Save", () => {
    const { store } = setup();
    fillValid();
    submit();
    expect(screen.getByTestId("expense-settlement-submit-btn")).toBeDisabled();
    updateState(store, buildState({ users: { expenseSettleError: "Payment exceeds balance" } }));
    expect(screen.getByText("Payment exceeds balance")).toBeInTheDocument();
    expect(screen.getByTestId("expense-settlement-submit-btn")).not.toBeDisabled();
  });

  it("clears the server error before resubmitting", () => {
    const { store } = setup({}, { users: { expenseSettleError: "Old error" } });
    expect(screen.getByText("Old error")).toBeInTheDocument();
    submit();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_EXPENSE_SETTLEMENT_ERROR" });
  });
});

describe("ExpenseSettlement - cancel", () => {
  it("Cancel and the close icon call handleClose without submitting", () => {
    const { store, handleClose } = setup();
    fireEvent.click(screen.getByTestId("expense-settlement-cancel-btn"));
    fireEvent.click(screen.getByTestId("expense-settlement-close-icon"));
    expect(handleClose).toHaveBeenCalledTimes(2);
    expect(ofType(store, "EXPENSE_SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });
});
