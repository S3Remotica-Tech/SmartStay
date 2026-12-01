/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { renderWithStore } from "../../testUtils";

// react-select -> a native <select> (forwardRef: the page passes a ref); values compared as strings.
vi.mock("react-select", async () => {
  const { forwardRef } = await import("react");
  return {
    components: {},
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

vi.mock("../../../Utils/CustomSelectComponents", () => ({
  Option: () => null,
  SingleValue: () => null,
  DropdownIndicator: () => null,
  GroupHeading: () => null,
}));

// react-datepicker -> a text input taking/showing YYYY-MM-DD; maxDate exposed as a data attribute.
vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange, maxDate }) => (
    <input
      type="text"
      data-max={maxDate ? maxDate.toDateString() : ""}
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
vi.mock("react-datepicker/dist/react-datepicker.css", () => ({}));

import SettlementPayment from "../../../Pages/VendorFIle/SettlementPayment";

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
  { bankId: 4, accountHolderName: "Misc" },
];

const expenses = [
  { expenseId: "x1", expenseNo: "EXP-1", referenceNo: "R1", totalAmount: 600, totalBalance: 400 },
  { expenseId: "x2", expenseNo: "EXP-2", totalAmount: 350, totalBalance: 300 },
];

const overview = { fullName: "Acme Supplies", summary: { outstanding: 700 } };

const buildState = ({
  vendorOverview = overview,
  init = { vendorId: 99, banks, expenses },
  users = {},
  hostel = "h1",
} = {}) => ({
  login: { selectedHostel_Id: hostel },
  ComplianceList: { vendorOverview, vendorSettlementInitialize: init },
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
    <SettlementPayment show handleClose={handleClose} selectedVendorId={12} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const amountInput = () => screen.getByTestId("settlement-payment-paid-amount-inr-due-amount-input");
const outstandingInput = () => screen.getByTestId("settlement-payment-balance-payable-if-outstanding-input");
const dateInput = () => within(screen.getByTestId("settlement-payment-paid-date")).getByRole("textbox");
const methodSelect = () =>
  within(screen.getByTestId("settlement-payment-payment-method-select")).getByRole("combobox");
const applyInput = (id) => screen.getByTestId(`settlement-payment-amount-apply-change-input-${id}`);
const setAmount = (v) => fireEvent.change(amountInput(), { target: { value: v } });
const setDate = (v) => fireEvent.change(dateInput(), { target: { value: v } });
const setMethod = (v) => fireEvent.change(methodSelect(), { target: { value: v } });
const setApply = (id, v) => fireEvent.change(applyInput(id), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByTestId("settlement-payment-submit-btn"));
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);

const fillValid = () => {
  setAmount("400");
  setDate("2026-11-20");
  setMethod("b1");
  setApply("x1", "400");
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

describe("SettlementPayment - initial load", () => {
  it("renders nothing when hidden but still initialises the settlement", () => {
    const { store } = setup({ show: false });
    expect(screen.queryByText("Settle Payment")).not.toBeInTheDocument();
    expect(store.dispatched).toEqual([
      { type: "VENDOR_SETTLE_INITIALIZE_SAGA", payload: { hostelId: "h1", vendorId: 12 } },
    ]);
  });

  it("converts a string vendor id to a number", () => {
    const { store } = setup({ selectedVendorId: "34" });
    expect(ofType(store, "VENDOR_SETTLE_INITIALIZE_SAGA")).toEqual([
      { type: "VENDOR_SETTLE_INITIALIZE_SAGA", payload: { hostelId: "h1", vendorId: 34 } },
    ]);
  });

  it("skips the initial load without a hostel or a vendor", () => {
    expect(ofType(setup({}, { hostel: "" }).store, "VENDOR_SETTLE_INITIALIZE_SAGA")).toHaveLength(0);
  });

  it("skips the initial load without a vendor id", () => {
    const { store } = setup({ selectedVendorId: undefined });
    expect(ofType(store, "VENDOR_SETTLE_INITIALIZE_SAGA")).toHaveLength(0);
  });

  it("does not re-initialise for the same vendor, but does for a new one", () => {
    const handleClose = vi.fn();
    const { store, rerender } = setup({ handleClose });
    const wrap = (ui) => (
      <Provider store={store}>
        <MemoryRouter>{ui}</MemoryRouter>
      </Provider>
    );
    rerender(wrap(<SettlementPayment show handleClose={handleClose} selectedVendorId={12} />));
    expect(ofType(store, "VENDOR_SETTLE_INITIALIZE_SAGA")).toHaveLength(1);
    rerender(wrap(<SettlementPayment show handleClose={handleClose} selectedVendorId={13} />));
    expect(ofType(store, "VENDOR_SETTLE_INITIALIZE_SAGA").map((a) => a.payload.vendorId)).toEqual([12, 13]);
  });
});

describe("SettlementPayment - fields", () => {
  it("shows the Settle Payment title, or Vendor Payment from banking", () => {
    setup();
    expect(screen.getByText("Settle Payment")).toBeInTheDocument();
  });

  it("shows the Vendor Payment title when opened from banking", () => {
    setup({ isBanking: true });
    expect(screen.getByText("Vendor Payment")).toBeInTheDocument();
  });

  it("prefills the vendor name (read-only) and due/outstanding from the overview", () => {
    setup();
    const vendor = screen.getByTestId("settlement-payment-vendor-input");
    expect(vendor).toHaveValue("Acme Supplies");
    expect(vendor).toBeDisabled();
    expect(screen.getByText(/Due Amount/, { selector: "p" }).querySelector("span")).toHaveTextContent("₹ 700");
    expect(outstandingInput()).toHaveValue("700");
  });

  it("builds payment method options from the initialised banks", () => {
    setup();
    const labels = within(screen.getByTestId("settlement-payment-payment-method-select"))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(labels).toEqual(["--", "Owner", "Petty Cash", "GPay", "Misc"]);
  });

  it("has no payment options without initialise data", () => {
    setup({}, { init: null });
    expect(within(screen.getByTestId("settlement-payment-payment-method-select")).getAllByRole("option")).toHaveLength(1);
    expect(screen.getByText("No expenses found.")).toBeInTheDocument();
  });

  it("limits the paid date to today", () => {
    setup();
    expect(dateInput()).toHaveAttribute("data-max", new Date(2026, 10, 30).toDateString());
  });

  it("lists the unpaid expenses with a '-' fallback for the ref no", () => {
    setup();
    expect(screen.getByText("EXP-1")).toBeInTheDocument();
    expect(screen.getByText("R1")).toBeInTheDocument();
    expect(screen.getByText("₹ 600")).toBeInTheDocument();
    expect(screen.getByText("₹ 400")).toBeInTheDocument();
    expect(screen.getByText("EXP-2")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
    expect(applyInput("x2")).toHaveAttribute("max", "300");
  });

  it("updates outstanding and summary as the paid and applied amounts change", () => {
    setup();
    setAmount("250");
    expect(outstandingInput()).toHaveValue("450");
    expect(screen.getByText("₹ 250.00")).toBeInTheDocument();
    setApply("x1", "100");
    setApply("x2", "50.5");
    expect(screen.getByText("₹ 150.50")).toBeInTheDocument();
    expect(screen.getByText("₹ 450.00")).toHaveClass("text-yellow-300");
  });

  it("Set fills the full due amount and the balance becomes 0", () => {
    setup();
    fireEvent.click(screen.getByTestId("settlement-payment-set-btn"));
    expect(amountInput()).toHaveValue(700);
    expect(outstandingInput()).toHaveValue("0");
    expect(screen.getByText("₹ 0.00", { selector: "span.text-green-300" })).toBeInTheDocument();
  });

  it("shows NaN balances when the overview has no summary", () => {
    setup({}, { vendorOverview: { fullName: "X" } });
    // undefined outstanding - "" = NaN, rendered as-is.
    expect(outstandingInput()).toHaveValue("NaN");
    expect(screen.getByText("₹ NaN")).toBeInTheDocument();
  });

  it("resets typed apply amounts when the initialise data refreshes", () => {
    const { store } = setup();
    setApply("x1", "100");
    updateState(store, buildState({ init: { vendorId: 99, banks, expenses: [...expenses] } }));
    // the useEffect on vendorInitialize copies the fresh list over the typed values
    expect(applyInput("x1")).toHaveValue(null);
  });
});

describe("SettlementPayment - validation", () => {
  it("requires amount, date and payment method", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please enter Paid Amount")).toBeInTheDocument();
    expect(screen.getByText("Please select Paid Date")).toBeInTheDocument();
    expect(screen.getByText("Please select Payment Method")).toBeInTheDocument();
    expect(store.dispatched.at(-1)).toEqual({ type: "REMOVE_VENDOR_SETTLEMENT_ERROR" });
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it.each(["0", "-50"])("rejects a non-positive amount (%s)", (v) => {
    const { store } = setup();
    setDate("2026-11-20");
    setMethod("b1");
    setAmount(v);
    submit();
    expect(screen.getByText("Please enter Paid Amount")).toBeInTheDocument();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it("focuses the amount field when it is missing", () => {
    setup();
    setDate("2026-11-20");
    setMethod("b1");
    submit();
    expect(amountInput()).toHaveFocus();
  });

  it("rejects an amount above the outstanding balance", () => {
    const { store } = setup();
    setDate("2026-11-20");
    setMethod("b1");
    setAmount("700.01");
    submit();
    expect(screen.getByText("Paid Amount cannot exceed Outstanding Amount.")).toBeInTheDocument();
    expect(screen.queryByText("Please enter Paid Amount")).not.toBeInTheDocument();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it("does not cap the amount when the overview has no outstanding", () => {
    const { store } = setup({}, { vendorOverview: { fullName: "X" } });
    setAmount("5000");
    setDate("2026-11-20");
    setMethod("b1");
    setApply("x1", "5000");
    submit();
    // Number(undefined) is NaN so the "exceed" check never fires.
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(1);
  });

  it("each field clears its own error when edited, Set clears the amount error", () => {
    setup();
    submit();
    fireEvent.click(screen.getByTestId("settlement-payment-set-btn"));
    expect(screen.queryByText("Please enter Paid Amount")).not.toBeInTheDocument();
    setDate("2026-11-20");
    expect(screen.queryByText("Please select Paid Date")).not.toBeInTheDocument();
    setMethod("b2");
    expect(screen.queryByText("Please select Payment Method")).not.toBeInTheDocument();
  });

  it("checks expenses only after the fields are valid", () => {
    setup();
    submit();
    expect(screen.queryByText("Please apply amount to at least one expense.")).not.toBeInTheDocument();
  });

  it("requires an amount applied to at least one expense", () => {
    const { store } = setup();
    setAmount("400");
    setDate("2026-11-20");
    setMethod("b1");
    setApply("x1", "0");
    submit();
    expect(screen.getByText("Please apply amount to at least one expense.")).toBeInTheDocument();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it("requires the applied total to equal the paid amount, and editing clears it", () => {
    const { store } = setup();
    setAmount("400");
    setDate("2026-11-20");
    setMethod("b1");
    setApply("x1", "100");
    submit();
    expect(screen.getByText("Applied amount must equal the Paid Amount.")).toBeInTheDocument();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
    setApply("x2", "300");
    expect(screen.queryByText("Applied amount must equal the Paid Amount.")).not.toBeInTheDocument();
  });

  it("compares the applied total with exact float equality", () => {
    const { store } = setup();
    setAmount("0.3");
    setDate("2026-11-20");
    setMethod("b1");
    setApply("x1", "0.1");
    setApply("x2", "0.2");
    submit();
    // 0.1 + 0.2 !== 0.3 -> a correct split is rejected.
    expect(screen.getByText("Applied amount must equal the Paid Amount.")).toBeInTheDocument();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });

  it("does not cap an applied amount at the expense's due", () => {
    const { store } = setup();
    setAmount("500");
    setDate("2026-11-20");
    setMethod("b1");
    setApply("x2", "500"); // x2 due is 300
    submit();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")[0].payload.payLoads.expenses).toEqual([
      { expenseId: "x2", paidAmount: 500 },
    ]);
  });
});

describe("SettlementPayment - submit", () => {
  it("dispatches SETTLEMENT_PAYMENT_SAGA with the exact payload", () => {
    const { store } = setup();
    setAmount("400");
    setDate("2026-11-20");
    setMethod("b1");
    setApply("x1", "250");
    setApply("x2", "150");
    fireEvent.change(screen.getByTestId("settlement-payment-transaction-id-input"), { target: { value: "TX9" } });
    fireEvent.change(screen.getByTestId("settlement-payment-description-textarea"), { target: { value: "Part" } });
    submit();
    expect(store.dispatched.slice(-2)).toEqual([
      { type: "REMOVE_VENDOR_SETTLEMENT_ERROR" },
      {
        type: "SETTLEMENT_PAYMENT_SAGA",
        payload: {
          // vendor id comes from the initialise response, not the selectedVendorId prop (12)
          vendorId: 99,
          hostelId: "h1",
          images: [],
          payLoads: {
            paymentDate: "20-11-2026",
            bankId: "b1",
            paymentMethod: "BANK",
            transactionId: "TX9",
            notes: "Part",
            expenses: [
              { expenseId: "x1", paidAmount: 250 },
              { expenseId: "x2", paidAmount: 150 },
            ],
          },
        },
      },
    ]);
  });

  it("drops expenses with no applied amount", () => {
    const { store } = setup();
    fillValid();
    submit();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")[0].payload.payLoads.expenses).toEqual([
      { expenseId: "x1", paidAmount: 400 },
    ]);
  });

  it.each([
    ["b2", "b2", "CASH"],
    ["3", 3, "UPI Bank"],
    ["4", 4, "Misc"],
  ])("payment method %s -> bankId/paymentMethod", (opt, bankId, method) => {
    const { store } = setup();
    setAmount("400");
    setDate("2026-11-20");
    setMethod(opt);
    setApply("x1", "400");
    submit();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")[0].payload.payLoads).toMatchObject({ bankId, paymentMethod: method });
  });

  it("sends the attached image files", () => {
    const { store } = setup();
    const a = new File(["a"], "a.png", { type: "image/png" });
    const b = new File(["b"], "b.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByTestId("settlement-payment-file-change-file"), { target: { files: [a, b] } });
    fillValid();
    submit();
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")[0].payload.images).toEqual([a, b]);
  });

  it("disables Save and shows Saving... while submitting", () => {
    setup();
    fillValid();
    submit();
    const btn = screen.getByTestId("settlement-payment-submit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving...");
  });
});

describe("SettlementPayment - attachments", () => {
  it("shows thumbnails and an Add more Files link after choosing images", () => {
    setup();
    expect(screen.getByText("Attachments/Proofs (If any)")).toBeInTheDocument();
    fireEvent.change(screen.getByTestId("settlement-payment-file-change-file"), {
      target: { files: [new File(["a"], "a.png")] },
    });
    expect(screen.getByTestId("settlement-payment-preview-img-0")).toHaveAttribute("src", "blob:a.png");
    expect(screen.queryByText("Attachments/Proofs (If any)")).not.toBeInTheDocument();
    expect(screen.getByTestId("settlement-payment-add-more-files-action")).toBeInTheDocument();
  });

  it("appends further files", () => {
    setup();
    const input = screen.getByTestId("settlement-payment-file-change-file");
    fireEvent.change(input, { target: { files: [new File(["a"], "a.png")] } });
    fireEvent.change(input, { target: { files: [new File(["b"], "b.png")] } });
    expect(screen.getByTestId("settlement-payment-preview-img-1")).toHaveAttribute("src", "blob:b.png");
  });

  it("opens the file picker from the upload area and Add more Files", () => {
    setup();
    const input = screen.getByTestId("settlement-payment-file-change-file");
    const click = vi.spyOn(input, "click");
    fireEvent.click(screen.getByTestId("settlement-payment-image-to-upload-jpg-action"));
    fireEvent.change(input, { target: { files: [new File(["a"], "a.png")] } });
    fireEvent.click(screen.getByTestId("settlement-payment-add-more-files-action"));
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("clicking a thumbnail shows no large preview while attachments exist", () => {
    setup();
    fireEvent.change(screen.getByTestId("settlement-payment-file-change-file"), {
      target: { files: [new File(["a"], "a.png")] },
    });
    fireEvent.click(screen.getByTestId("settlement-payment-preview-img-0"));
    // The large preview + remove button sit inside the `attachments.length === 0`
    // block (SettlementPayment.jsx:596/622), so they never render and files can't be removed.
    expect(screen.getAllByAltText("preview")).toHaveLength(1);
    expect(screen.queryByTestId("settlement-payment-btn")).not.toBeInTheDocument();
  });
});

describe("SettlementPayment - server response", () => {
  it("on success: reloads the vendor data, closes and clears the status after 2s", () => {
    const { store, handleClose } = setup();
    fillValid();
    submit();
    updateState(store, buildState({ users: { settlementPaymentSuccessCode: 200 } }));
    expect(store.dispatched.slice(-3)).toEqual([
      { type: "VENDOR_OVERVIEW_EXPENSE_SAGA", payload: { vendorId: 12 } },
      { type: "VENDOR_OVERVIEW_EXPENSE_PAYMENTLIST_SAGA", payload: { vendorId: 12 } },
      { type: "PARTICULAR_VENDOR_OVERVIEW_SAGA", payload: { vendorId: 12, period: "" } },
    ]);
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("settlement-payment-submit-btn")).not.toBeDisabled();
    act(() => vi.advanceTimersByTime(1999));
    expect(ofType(store, "REMOVE_SETTLEMENT_PAYMENT_REDUCER")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1));
    expect(ofType(store, "REMOVE_SETTLEMENT_PAYMENT_REDUCER")).toHaveLength(1);
  });

  it("reacts to a stale success code on mount even when hidden", () => {
    const { store, handleClose } = setup({ show: false }, { users: { settlementPaymentSuccessCode: 200 } });
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(ofType(store, "PARTICULAR_VENDOR_OVERVIEW_SAGA")).toHaveLength(1);
  });

  it("on error: re-enables Save but never shows the server message", () => {
    const { store } = setup();
    fillValid();
    submit();
    expect(screen.getByTestId("settlement-payment-submit-btn")).toBeDisabled();
    updateState(store, buildState({ users: { vendorSettleError: "Payment exceeds balance" } }));
    expect(screen.getByTestId("settlement-payment-submit-btn")).not.toBeDisabled();
    // vendorSettleError only resets the loader (SettlementPayment.jsx:382-386); it is not rendered.
    expect(screen.queryByText("Payment exceeds balance")).not.toBeInTheDocument();
  });
});

describe("SettlementPayment - cancel", () => {
  it("Cancel and the close icon call handleClose without submitting", () => {
    const { store, handleClose } = setup();
    fireEvent.click(screen.getByTestId("settlement-payment-cancel-btn"));
    fireEvent.click(screen.getByTestId("settlement-payment-close-icon"));
    expect(handleClose).toHaveBeenCalledTimes(2);
    expect(ofType(store, "SETTLEMENT_PAYMENT_SAGA")).toHaveLength(0);
  });
});
