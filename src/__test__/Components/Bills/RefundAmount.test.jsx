/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, within } from "@testing-library/react";
import dayjs from "dayjs";
import RefundAmount from "../../../Pages/Bills/RefundAmount";
import { renderWithStore } from "../../testUtils";

const { picker } = vi.hoisted(() => ({ picker: { props: null } }));

// react-select -> a native <select>; values compared as strings.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, placeholder }) => (
    <select
      aria-label={placeholder}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}|{o.subLabel}|{o.type}
        </option>
      ))}
    </select>
  ),
}));

// antd DatePicker -> a plain input; the last props are kept to test disabledDate.
vi.mock("antd", () => ({
  DatePicker: (props) => {
    picker.props = props;
    return (
      <input
        data-testid={props["data-testid"]}
        onChange={(e) => props.onChange(e.target.value ? dayjs(`${e.target.value}T12:00:00`) : null)}
      />
    );
  },
}));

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

const refundInit = {
  floorName: "First",
  roomName: "R1",
  bedName: "B1",
  pendingRefund: -500,
  listBanks: [
    { bankId: 1, accountHolderName: "Owner", isBank: true, bankName: "HDFC", displayName: "Main", accountType: "BANK" },
    { bankId: 2, accountHolderName: "Petty", type: "CASH", displayName: "Drawer" },
    { bankId: 3, accountHolderName: null, type: "UPI", isUpi: true, upiIcon: "https://x/upi.png" },
  ],
};

const details = {
  invoiceId: "inv1",
  invoiceNumber: "INV-9",
  fullName: "Priya S",
  initials: "PS",
};

const buildState = ({ InvoiceList = {}, createAccount = {}, UsersList = {}, hostelId = "h1" } = {}) => ({
  login: { selectedHostel_Id: hostelId },
  createAccount,
  UsersList,
  InvoiceList: { refundDetails: refundInit, ...InvoiceList },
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
    <RefundAmount show handleClose={handleClose} refundDetails={details} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const amountInput = () => screen.getByTestId("refund-amount-refund-amount-input");
const amount = (v) => fireEvent.change(amountInput(), { target: { value: v } });
const date = (v) => fireEvent.change(screen.getByTestId("refund-amount-refund-date"), { target: { value: v } });
const source = (v) =>
  fireEvent.change(within(screen.getByTestId("refund-amount-refund-from-select")).getByRole("combobox"), {
    target: { value: v },
  });
const save = () => fireEvent.click(screen.getByTestId("refund-amount-save-invoice-list-btn"));
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);

beforeEach(() => {
  vi.useFakeTimers();
  picker.props = null;
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("RefundAmount", () => {
  describe("loading and rendering", () => {
    it("loads the refund details on mount", () => {
      const { store } = setup();
      expect(store.dispatched).toContainEqual({
        type: "GETINITIALIZEREFUNDDETAILS",
        payload: { hostelId: "h1", invoiceId: "inv1" },
      });
    });

    it("uses invoiceInfo.invoiceId when there is no invoiceId (PDF view shape)", () => {
      const { store } = setup({
        refundDetails: { invoiceInfo: { invoiceId: "inv7" }, customerInfo: { fullName: "Ravi K", initials: "RK" } },
      });
      expect(ofType(store, "GETINITIALIZEREFUNDDETAILS")[0].payload.invoiceId).toBe("inv7");
      expect(screen.getAllByText("Ravi K").length).toBeGreaterThan(0);
      expect(screen.getByText("RK")).toBeInTheDocument();
    });

    it("does not load without an invoice id or hostel", () => {
      const a = setup({ refundDetails: {} });
      expect(ofType(a.store, "GETINITIALIZEREFUNDDETAILS")).toHaveLength(0);
      a.unmount();
      const b = setup({}, { hostelId: "" });
      expect(ofType(b.store, "GETINITIALIZEREFUNDDETAILS")).toHaveLength(0);
    });

    // Current behaviour: the fetch is dispatched even while hidden.
    it("renders nothing when hidden but still loads", () => {
      const { store } = setup({ show: false });
      expect(screen.queryByTestId("refund-amount-save-invoice-list-btn")).not.toBeInTheDocument();
      expect(ofType(store, "GETINITIALIZEREFUNDDETAILS")).toHaveLength(1);
    });

    it("shows the tenant, invoice number, stay and pending refund", () => {
      setup();
      expect(screen.getAllByText("Priya S")).toHaveLength(2); // header + card
      expect(screen.getByText("INV-9")).toBeInTheDocument();
      expect(screen.getByText("PS")).toBeInTheDocument();
      expect(screen.getByText("First")).toBeInTheDocument();
      expect(screen.getByText("R1")).toBeInTheDocument();
      expect(screen.getByText("B1")).toBeInTheDocument();
      expect(screen.getByText("-500")).toBeInTheDocument();
    });

    it("falls back to the customer details in the store for the name and initials", () => {
      setup(
        { refundDetails: { invoiceId: "inv1" } },
        { UsersList: { customerdetails: { fullName: "Store Name", initials: "SN" } } },
      );
      expect(screen.getAllByText("Store Name")).toHaveLength(2);
      expect(screen.getByText("SN")).toBeInTheDocument();
    });

    it("shows the profile picture when set", () => {
      const { container } = setup({ refundDetails: { ...details, profilePic: "https://x/p.png" } });
      expect(container.querySelector('img[src="https://x/p.png"]')).not.toBeNull();
    });

    // Current behaviour: two stray template backticks in the JSX render as text.
    it("renders stray backtick characters", () => {
      const { container } = setup();
      expect(container.textContent).toContain("`");
    });

    it("builds refund-from options from listBanks", () => {
      setup();
      const options = within(screen.getByTestId("refund-amount-refund-from-select"))
        .getAllByRole("option")
        .map((o) => o.textContent);
      expect(options).toEqual(["--", "Owner|HDFC - Main|BANK", "Petty|CASH - Drawer|CASH", "|UPI|UPI"]);
    });

    it("the balance due starts at the absolute pending refund", () => {
      setup();
      expect(screen.getByTestId("refund-amount-balance-due-input")).toHaveValue(500);
      expect(screen.getByTestId("refund-amount-balance-due-input")).toBeDisabled();
    });
  });

  describe("amount", () => {
    it("accepts a decimal and reduces the balance due", () => {
      setup();
      amount("120.5");
      expect(amountInput()).toHaveValue(120.5);
      expect(screen.getByTestId("refund-amount-balance-due-input")).toHaveValue(379.5);
    });

    it("rejects more than the pending refund and keeps the previous value", () => {
      setup();
      amount("100");
      amount("600");
      expect(screen.getByText("Amount cannot exceed ₹500")).toBeInTheDocument();
      expect(amountInput()).toHaveValue(100);
    });

    it("clearing shows 'Please enter amount'", () => {
      setup();
      amount("100");
      amount("");
      expect(screen.getByText("Please enter amount")).toBeInTheDocument();
      expect(screen.getByTestId("refund-amount-balance-due-input")).toHaveValue(500);
    });

    it("ignores a leading '.' and exponent input", () => {
      setup();
      amount("50");
      amount(".5");
      expect(amountInput()).toHaveValue(50);
      amount("1e2");
      expect(amountInput()).toHaveValue(50);
    });

    it("blocks the '-' key", () => {
      setup();
      expect(fireEvent.keyDown(amountInput(), { key: "-" })).toBe(false);
      expect(fireEvent.keyDown(amountInput(), { key: "1" })).toBe(true);
    });

    // Current behaviour: any max uses |pendingRefund|, so a missing value means nothing can be refunded.
    it("with no pending refund every amount is rejected", () => {
      setup({}, { InvoiceList: { refundDetails: { ...refundInit, pendingRefund: undefined } } });
      amount("1");
      expect(screen.getByText("Amount cannot exceed ₹0")).toBeInTheDocument();
    });
  });

  describe("date and source", () => {
    it("clearing the date shows 'Please select a date'", () => {
      setup();
      date("2025-02-10");
      date("");
      expect(screen.getByText("Please select a date")).toBeInTheDocument();
    });

    it("clearing the source shows 'Please select a refund source'", () => {
      setup();
      source("1");
      source("");
      expect(screen.getByText("Please select a refund source")).toBeInTheDocument();
    });

    // Current behaviour: changing date / source / transaction id wipes the amount error.
    it("changing other fields clears the amount error", () => {
      setup();
      amount("900");
      expect(screen.getByText("Amount cannot exceed ₹500")).toBeInTheDocument();
      fireEvent.change(screen.getByTestId("refund-amount-transaction-id-input"), { target: { value: "T" } });
      expect(screen.queryByText("Amount cannot exceed ₹500")).not.toBeInTheDocument();
    });

    it("without an invoice date only future dates are disabled", () => {
      setup();
      const { disabledDate } = picker.props;
      expect(disabledDate(dayjs().add(1, "day"))).toBe(true);
      expect(disabledDate(dayjs())).toBe(false);
      expect(disabledDate(dayjs("2020-01-01"))).toBe(false);
    });

    it("with an invoice date, earlier dates are disabled too", () => {
      setup({ refundDetails: { ...details, invoiceDate: "05/01/2025" } });
      const { disabledDate } = picker.props;
      expect(disabledDate(dayjs().add(1, "day"))).toBe(true);
      expect(disabledDate(dayjs("2024-12-01"))).toBe(true);
      expect(disabledDate(dayjs("2025-06-01"))).toBe(false);
    });

    // Current behaviour: dayjs(date, "DD/MM/YYYY") ignores the format without the
    // customParseFormat plugin, so "05/01/2025" is read as 1 May 2025 (MM/DD) and a
    // day-first date past the 12th is an Invalid Date that disables nothing in the past.
    it("parses the invoice date month-first", () => {
      setup({ refundDetails: { ...details, invoiceDate: "05/01/2025" } });
      expect(picker.props.disabledDate(dayjs("2025-03-01"))).toBe(true);
      setup({ refundDetails: { ...details, invoiceDate: "20/01/2025" } });
      expect(picker.props.disabledDate(dayjs("2020-01-01"))).toBe(false);
    });
  });

  describe("submit", () => {
    it("validates an empty form", () => {
      const { store } = setup();
      save();
      expect(screen.getByText("Please enter refund amount")).toBeInTheDocument();
      // Source strings contain a double space ("Please select  refund date").
      expect(screen.getByText("Please select refund date")).toBeInTheDocument();
      expect(screen.getByText("Please select refund account")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "REMOVE_REFUNDABLE_ERROR" });
      expect(ofType(store, "CREATEREFUND")).toHaveLength(0);
    });

    it("a zero amount is rejected", () => {
      const { store } = setup();
      amount("0");
      date("2025-02-10");
      source("1");
      save();
      expect(screen.getByText("Please enter refund amount")).toBeInTheDocument();
      expect(ofType(store, "CREATEREFUND")).toHaveLength(0);
    });

    it("dispatches CREATEREFUND and shows Refunding...", () => {
      const { store } = setup();
      amount("300");
      date("2025-02-10");
      source("2");
      fireEvent.change(screen.getByTestId("refund-amount-transaction-id-input"), { target: { value: "TXN1" } });
      save();
      // Current behaviour: refundAmount is sent as the typed string.
      expect(store.dispatched).toContainEqual({
        type: "CREATEREFUND",
        payload: {
          refundAmount: "300",
          refundDate: "10-02-2025",
          bankId: 2,
          referenceNumber: "TXN1",
          invoiceId: "inv1",
          hostelId: "h1",
        },
      });
      const btn = screen.getByTestId("refund-amount-save-invoice-list-btn");
      expect(btn).toHaveTextContent("Refunding...");
      expect(btn).toBeDisabled();
    });

    // Current behaviour: success reloads the list (hostelId only, no filters) but
    // does not close the drawer itself; the parent closes it on the same 200.
    it("on a 200 reloads the invoice list and re-enables the button", () => {
      const { store, handleClose } = setup();
      amount("300");
      date("2025-02-10");
      source("1");
      save();
      updateState(store, buildState({ InvoiceList: { createRefundStatusCode: 200 } }));
      expect(store.dispatched).toContainEqual({ type: "INVOICESLISTFILTER", payload: { hostelId: "h1" } });
      expect(screen.getByTestId("refund-amount-save-invoice-list-btn")).toBeEnabled();
      expect(handleClose).not.toHaveBeenCalled();
    });

    it("shows the server error, re-enables the button and clears it after 3s", () => {
      const { store } = setup();
      amount("300");
      date("2025-02-10");
      source("1");
      save();
      updateState(store, buildState({ InvoiceList: { refundableError: "Refund failed" } }));
      expect(screen.getByText("Refund failed")).toBeInTheDocument();
      expect(screen.getByTestId("refund-amount-save-invoice-list-btn")).toBeEnabled();
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(3000));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
      expect(ofType(store, "REMOVE_REFUNDABLE_ERROR").length).toBeGreaterThan(1);
    });

    it("a network error re-enables the button and is cleared after 3s", () => {
      const { store } = setup();
      amount("300");
      date("2025-02-10");
      source("1");
      save();
      updateState(store, buildState({ createAccount: { networkError: "Network Error" } }));
      expect(screen.getByTestId("refund-amount-save-invoice-list-btn")).toBeEnabled();
      act(() => vi.advanceTimersByTime(3000));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    });
  });

  describe("closing", () => {
    it("the close icon and Cancel call handleClose", () => {
      const { handleClose } = setup();
      fireEvent.click(screen.getByTestId("refund-amount-close-icon"));
      fireEvent.click(screen.getByTestId("refund-amount-cancel-btn"));
      expect(handleClose).toHaveBeenCalledTimes(2);
    });
  });
});
