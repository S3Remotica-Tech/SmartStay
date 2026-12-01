/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, within } from "@testing-library/react";
import dayjs from "dayjs";
import { renderWithStore } from "../../testUtils";

// react-select -> a native <select>; values compared as strings (customer ids are numbers).
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled, placeholder }) => (
    <select
      aria-label={placeholder}
      disabled={!!isDisabled}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("antd", () => ({
  DatePicker: ({ onChange, value, "data-testid": testId }) => (
    <input
      data-testid={testId}
      value={value ? value.format("YYYY-MM-DD") : ""}
      onChange={(e) => onChange(e.target.value ? dayjs(e.target.value) : null)}
    />
  ),
}));

import AddReceiptForm from "../../../Pages/Receipt/AddReceipt";

const invoices = [
  { hos_user_id: 1, Name: "Ravi", Invoices: "INV-1", BalanceDue: 500, Date: "2026-01-10" },
  { hos_user_id: 1, Name: "Ravi", Invoices: "INV-2", BalanceDue: 0, Date: "2026-01-10" },
  { hos_user_id: 2, Name: "Meena", Invoices: "INV-3", BalanceDue: 300, Date: "2025-12-01" },
];

const banks = [
  { id: 7, benificiary_name: "HDFC", type: "bank" },
  { id: 8, benificiary_name: "Petty", type: "cash" },
  { id: 9, benificiary_name: "Wallet", type: "wallet" },
];

const buildState = ({ InvoiceList = {}, bankingDetails = {}, createAccount = {}, reference = true } = {}) => ({
  login: { selectedHostel_Id: "h1" },
  InvoiceList: {
    ManualInvoices: invoices,
    ...(reference ? { Reference_Id: "REF-9", ReferenceIdgetsuccessStatuscode: 200 } : {}),
    ...InvoiceList,
  },
  bankingDetails: { statusCodeForGetBanking: 200, bankingList: { banks }, ...bankingDetails },
  UsersList: {
    Users: {
      listCustomers: [
        { ID: 1, user_join_date: "2026-01-05" },
        { ID: 2, user_join_date: "2026-01-05" },
      ],
    },
  },
  createAccount,
});

// Swap the store state in place (the form reads status codes from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

// Invoice.jsx passes editvalue="" and receiptedit=false when adding.
const setup = (props = {}, stateOpts = {}) => {
  const onhandleback = vi.fn();
  const utils = renderWithStore(
    <AddReceiptForm editvalue="" receiptedit={false} onhandleback={onhandleback} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, onhandleback };
};

const combo = (testId) => within(screen.getByTestId(testId)).getByRole("combobox");
const pick = (testId, value) => fireEvent.change(combo(testId), { target: { value } });
const type = (testId, value) => fireEvent.change(screen.getByTestId(testId), { target: { value } });
const submit = () => fireEvent.click(screen.getByTestId("add-receipt-create-receipt-btn"));
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const spinner = (container) => container.querySelector('div[style*="spin"]');

const fillValid = () => {
  pick("add-receipt-customer-select", "1");
  pick("add-receipt-invoice-number-select", "INV-1");
  type("add-receipt-amount-received-input", "200");
  type("add-receipt-payment-date", "2026-01-15");
  pick("add-receipt-mode-of-transaction-select", "7");
};

const editvalue = {
  id: 55,
  user_id: 1,
  invoice_number: "INV-1",
  payment_date: "2026-01-15",
  reference_id: "REF-1",
  BalanceDue: 100,
  amount_received: 400,
  bank_id: 7,
  payment_mode: "7",
  notes: "old",
};
const setupEdit = (ev = {}, stateOpts = {}) =>
  setup({ editvalue: { ...editvalue, ...ev }, receiptedit: true }, { reference: false, ...stateOpts });

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {}); // propTypes declare every prop as func
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("AddReceiptForm", () => {
  describe("initial load", () => {
    it("loads the customer list for the hostel", () => {
      const { store } = setup();
      expect(store.dispatched).toContainEqual({ type: "USERLIST", payload: { hostel_id: "h1" } });
      // BANKINGLIST is commented out in the source: banks are only shown if another screen loaded them.
      expect(ofType(store, "BANKINGLIST")).toHaveLength(0);
    });

    it("shows the New Receipt heading and fields", () => {
      setup();
      expect(screen.getByText("New Receipt")).toBeInTheDocument();
      expect(screen.getByTestId("add-receipt-create-receipt-btn")).toHaveTextContent("Create Receipt");
      expect(screen.getByTestId("add-receipt-due-amount-input")).toHaveAttribute("readonly");
      expect(screen.getByTestId("add-receipt-reference-id-input")).toHaveAttribute("readonly");
    });

    it("fills the reference id from the store and clears its status later", () => {
      const { store } = setup();
      expect(screen.getByTestId("add-receipt-reference-id-input")).toHaveValue("REF-9");
      expect(ofType(store, "REMOVE_STATUS_CODE_REFERENCEID_GET")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "REMOVE_STATUS_CODE_REFERENCEID_GET")).toHaveLength(1);
    });

    it("leaves the reference id empty without a 200 status", () => {
      setup({}, { reference: false });
      expect(screen.getByTestId("add-receipt-reference-id-input")).toHaveValue("");
    });

    it("lists unique customers from the manual invoices", () => {
      setup();
      const opts = within(combo("add-receipt-customer-select")).getAllByRole("option");
      expect(opts.map((o) => o.textContent)).toEqual(["--", "Ravi", "Meena"]);
    });

    it("builds payment options from the banks and clears the banking status later", () => {
      const { store } = setup();
      const opts = within(combo("add-receipt-mode-of-transaction-select")).getAllByRole("option");
      // Unknown types get an empty suffix.
      expect(opts.map((o) => o.textContent)).toEqual(["--", "HDFC - Bank", "Petty - Cash", "Wallet - "]);
      act(() => vi.advanceTimersByTime(200));
      expect(ofType(store, "CLEAR_BANKING_LIST")).toHaveLength(1);
    });

    it("has no payment options when banks are not loaded", () => {
      setup({}, { bankingDetails: { statusCodeForGetBanking: 0 } });
      expect(within(combo("add-receipt-mode-of-transaction-select")).getAllByRole("option")).toHaveLength(1);
    });
  });

  describe("customer and invoice selection", () => {
    it("lists only the customer's invoices with a balance and resets the due amount", () => {
      setup();
      pick("add-receipt-customer-select", "1");
      const opts = within(combo("add-receipt-invoice-number-select")).getAllByRole("option");
      expect(opts.map((o) => o.textContent)).toEqual(["--", "INV-1"]);
      expect(screen.getByTestId("add-receipt-due-amount-input")).toHaveValue("0");
    });

    it("shows the due amount of the selected invoice", () => {
      setup();
      pick("add-receipt-customer-select", "1");
      pick("add-receipt-invoice-number-select", "INV-1");
      expect(combo("add-receipt-invoice-number-select")).toHaveValue("INV-1");
      expect(screen.getByTestId("add-receipt-due-amount-input")).toHaveValue("500");
    });

    it("errors when the customer is cleared", () => {
      setup();
      pick("add-receipt-customer-select", "1");
      pick("add-receipt-customer-select", "");
      expect(screen.getByText("Please Select Name")).toBeInTheDocument();
    });

    it("errors when the invoice is cleared", () => {
      setup();
      pick("add-receipt-customer-select", "1");
      pick("add-receipt-invoice-number-select", "INV-1");
      pick("add-receipt-invoice-number-select", "");
      expect(screen.getByText("Please Enter Invoice")).toBeInTheDocument();
    });
  });

  describe("amount received", () => {
    const withInvoice = () => {
      setup();
      pick("add-receipt-customer-select", "1");
      pick("add-receipt-invoice-number-select", "INV-1");
    };
    const amount = () => screen.getByTestId("add-receipt-amount-received-input");
    const due = () => screen.getByTestId("add-receipt-due-amount-input");

    it("reduces the due amount as the amount is typed", () => {
      withInvoice();
      type("add-receipt-amount-received-input", "12.5");
      expect(amount()).toHaveValue("12.5");
      expect(due()).toHaveValue("487.5");
    });

    it("restores the due amount when the amount is cleared", () => {
      withInvoice();
      type("add-receipt-amount-received-input", "200");
      type("add-receipt-amount-received-input", "");
      expect(due()).toHaveValue("500");
    });

    it("ignores non-numeric input", () => {
      withInvoice();
      type("add-receipt-amount-received-input", "20");
      type("add-receipt-amount-received-input", "2a");
      expect(amount()).toHaveValue("20");
    });

    it("ignores amounts above the invoice balance", () => {
      withInvoice();
      type("add-receipt-amount-received-input", "500");
      type("add-receipt-amount-received-input", "501");
      expect(amount()).toHaveValue("500");
      expect(due()).toHaveValue("0");
    });

    it("rejects any amount before an invoice is chosen", () => {
      // initial_due_amount is '' so `5 > ''` (=0) blocks typing.
      setup();
      type("add-receipt-amount-received-input", "5");
      expect(amount()).toHaveValue("");
    });

    it("blocks pasting invalid or too-large amounts", () => {
      withInvoice();
      const paste = (text) =>
        fireEvent.paste(amount(), { clipboardData: { getData: () => text } });
      expect(paste("abc")).toBe(false);
      expect(paste("600")).toBe(false);
      expect(paste("100")).toBe(true);
    });
  });

  describe("validation", () => {
    it("shows every field error when submitting an empty form", () => {
      const { store } = setup();
      submit();
      expect(screen.getByText("Please Select Customer")).toBeInTheDocument();
      expect(screen.getByText("Please Select Date")).toBeInTheDocument();
      expect(screen.getByText("Please Select Invoice")).toBeInTheDocument();
      expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
      expect(screen.getByText("Please Select Payment Method")).toBeInTheDocument();
      // "Please Enter All Field" is unreachable: the payment check returns first.
      expect(screen.queryByText("Please Enter All Field")).not.toBeInTheDocument();
      expect(ofType(store, "ADD_RECEIPT")).toHaveLength(0);
    });

    it("clears the payment error when a payment mode is chosen", () => {
      setup();
      submit();
      pick("add-receipt-mode-of-transaction-select", "8");
      expect(screen.queryByText("Please Select Payment Method")).not.toBeInTheDocument();
    });

    it("does not dispatch with only a payment mode chosen", () => {
      const { store } = setup();
      pick("add-receipt-mode-of-transaction-select", "7");
      submit();
      expect(screen.getByText("Please Select Customer")).toBeInTheDocument();
      expect(ofType(store, "ADD_RECEIPT")).toHaveLength(0);
    });

    it("errors when the date is cleared", () => {
      setup();
      type("add-receipt-payment-date", "2026-01-15");
      type("add-receipt-payment-date", "");
      expect(screen.getByText("Please select Date")).toBeInTheDocument();
    });

    it("rejects a payment date before the invoice date", () => {
      const { store } = setup();
      fillValid();
      type("add-receipt-payment-date", "2026-01-08");
      submit();
      expect(screen.getByText("Before invoice date not allowed")).toBeInTheDocument();
      expect(ofType(store, "ADD_RECEIPT")).toHaveLength(0);
    });

    it("rejects a payment date before the customer's join date", () => {
      const { store } = setup();
      pick("add-receipt-customer-select", "2");
      pick("add-receipt-invoice-number-select", "INV-3");
      type("add-receipt-amount-received-input", "100");
      type("add-receipt-payment-date", "2026-01-01");
      pick("add-receipt-mode-of-transaction-select", "7");
      submit();
      expect(screen.getByText("Before join date not allowed")).toBeInTheDocument();
      expect(ofType(store, "ADD_RECEIPT")).toHaveLength(0);
    });

    it("silently does nothing without a reference id", () => {
      const { store, container } = setup({}, { reference: false });
      fillValid();
      submit();
      expect(ofType(store, "ADD_RECEIPT")).toHaveLength(0);
      expect(spinner(container)).toBeNull();
    });

    it("shows and clears the notes error", () => {
      setup();
      type("add-receipt-notes-input", "x");
      type("add-receipt-notes-input", "");
      expect(screen.getByText("Please Enter Notes")).toBeInTheDocument();
      type("add-receipt-notes-input", "paid");
      expect(screen.queryByText("Please Enter Notes")).not.toBeInTheDocument();
    });
  });

  describe("submit", () => {
    it("dispatches ADD_RECEIPT with the form values and shows a spinner", () => {
      const { store, container } = setup();
      fillValid();
      type("add-receipt-notes-input", "cash at desk");
      submit();
      expect(ofType(store, "ADD_RECEIPT")).toEqual([
        {
          type: "ADD_RECEIPT",
          payload: {
            user_id: 1,
            payment_date: "2026-01-15",
            reference_id: "REF-9",
            amount: "200",
            invoice_number: "INV-1",
            // The chosen bank id goes in payment_mode; bank_id stays '' when adding.
            payment_mode: "7",
            notes: "cash at desk",
            bank_id: "",
          },
        },
      ]);
      expect(spinner(container)).not.toBeNull();
    });

    it("keeps the form values and spinner after a successful add (parent closes it)", () => {
      const { store, container } = setup();
      fillValid();
      submit();
      act(() => vi.advanceTimersByTime(1000));
      expect(screen.getByTestId("add-receipt-amount-received-input")).toHaveValue("200");
      expect(spinner(container)).not.toBeNull();
      expect(store.dispatched.some((a) => /^CLEAR_|^REMOVE_STATUS_ERROR/.test(a.type) && a.type !== "CLEAR_BANKING_LIST")).toBe(false);
    });

    it("shows the server error, hides the spinner and clears the error status", () => {
      const { store, container } = setup();
      fillValid();
      submit();
      updateState(
        store,
        buildState({ InvoiceList: { ReceiptAddErrorStatuscode: 201, ReceiptErrmsg: "Receipt already exists" } }),
      );
      expect(screen.getByText("Receipt already exists")).toBeInTheDocument();
      expect(spinner(container)).toBeNull();
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "REMOVE_STATUS_ERROR_RECEIPTS_ADD")).toHaveLength(1);
    });

    it("hides the spinner on a network error and clears it after 3s", () => {
      const { store, container } = setup();
      fillValid();
      submit();
      updateState(store, buildState({ createAccount: { networkError: "Network Error" } }));
      expect(spinner(container)).toBeNull();
      act(() => vi.advanceTimersByTime(2999));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });

  describe("back", () => {
    it("calls onhandleback from the back arrow", () => {
      const { onhandleback } = setup();
      fireEvent.click(screen.getByTestId("add-receipt-back-bill-action"));
      expect(onhandleback).toHaveBeenCalledTimes(1);
    });
  });

  describe("edit mode", () => {
    it("prefills the form from editvalue", () => {
      setupEdit();
      expect(screen.getByText("Edit Receipt")).toBeInTheDocument();
      expect(screen.getByTestId("add-receipt-create-receipt-btn")).toHaveTextContent("Update Receipt");
      expect(screen.getByTestId("add-receipt-reference-id-input")).toHaveValue("REF-1");
      expect(screen.getByTestId("add-receipt-invoice-number-input")).toHaveValue("INV-1");
      expect(screen.getByTestId("add-receipt-due-amount-input")).toHaveValue("100");
      expect(screen.getByTestId("add-receipt-amount-received-input")).toHaveValue("400");
      expect(screen.getByTestId("add-receipt-payment-date")).toHaveValue("2026-01-15");
      expect(screen.getByTestId("add-receipt-notes-input")).toHaveValue("old");
      expect(combo("add-receipt-customer-select")).toHaveValue("1");
      expect(combo("add-receipt-customer-select")).toBeDisabled();
      expect(combo("add-receipt-mode-of-transaction-select")).toHaveValue("7");
      expect(combo("add-receipt-mode-of-transaction-select")).toBeDisabled();
    });

    it("hides the invoice and due fields when the receipt has no invoice", () => {
      setupEdit({ invoice_number: "0" });
      expect(screen.queryByTestId("add-receipt-invoice-number-input")).not.toBeInTheDocument();
      expect(screen.queryByTestId("add-receipt-due-amount-input")).not.toBeInTheDocument();
    });

    it("reports when nothing changed", () => {
      const { store } = setupEdit();
      submit();
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      expect(ofType(store, "EDIT_RECEIPTS")).toHaveLength(0);
    });

    it("caps the amount at the previously received amount, not the balance", () => {
      // baseAmount is editvalue.amount_received (400) and due = 400 - typed, ignoring BalanceDue (100).
      setupEdit();
      type("add-receipt-amount-received-input", "450");
      expect(screen.getByTestId("add-receipt-amount-received-input")).toHaveValue("400");
      type("add-receipt-amount-received-input", "250");
      expect(screen.getByTestId("add-receipt-due-amount-input")).toHaveValue("150");
    });

    it("dispatches EDIT_RECEIPTS with the changes and clears the form", () => {
      const { store, container } = setupEdit();
      type("add-receipt-notes-input", "new note");
      submit();
      expect(ofType(store, "EDIT_RECEIPTS")).toEqual([
        {
          type: "EDIT_RECEIPTS",
          payload: {
            id: 55,
            user_id: 1,
            payment_date: "2026-01-15",
            reference_id: "REF-1",
            amount: 400,
            invoice_number: "INV-1",
            payment_mode: "7",
            notes: "new note",
            bank_id: 7,
          },
        },
      ]);
      expect(ofType(store, "ADD_RECEIPT")).toHaveLength(0);
      expect(spinner(container)).not.toBeNull();
      expect(screen.getByTestId("add-receipt-notes-input")).toHaveValue("");
      expect(screen.getByTestId("add-receipt-amount-received-input")).toHaveValue("");
    });

    it("does not dispatch when the receipt has no bank", () => {
      const { store } = setupEdit({ bank_id: "" });
      type("add-receipt-notes-input", "new note");
      submit();
      expect(ofType(store, "EDIT_RECEIPTS")).toHaveLength(0);
    });

    it("cannot update a checkout receipt without an invoice number", () => {
      // The invoice error is skipped for checkout, but the EDIT branch still requires invoicenumber.
      const { store } = setupEdit({ invoice_number: null, type: "checkout" });
      type("add-receipt-notes-input", "new note");
      submit();
      expect(screen.queryByText("Please Select Invoice")).not.toBeInTheDocument();
      expect(ofType(store, "EDIT_RECEIPTS")).toHaveLength(0);
    });

    it("blocks non-checkout receipts without an invoice but hides the error", () => {
      // The invoice error is set, but its <ErrorMessage> lives inside the invoice column that
      // edit mode hides when there is no invoice number, so the user sees nothing.
      const { store } = setupEdit({ invoice_number: null });
      type("add-receipt-notes-input", "new note");
      submit();
      expect(screen.queryByText("Please Select Invoice")).not.toBeInTheDocument();
      expect(ofType(store, "EDIT_RECEIPTS")).toHaveLength(0);
    });
  });
});
