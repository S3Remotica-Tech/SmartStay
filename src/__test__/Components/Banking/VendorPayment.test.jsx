/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import VendorPayment from "../../../Pages/Banking/VendorPayment";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect(
    { options = [], value, onChange },
    ref,
  ) {
    return (
      <select
        ref={ref}
        value={value?.value ?? value ?? ""}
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
  });
  return { default: Select };
});

vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange }) => (
    <input
      type="text"
      value={selected ? `${selected.getFullYear()}-${selected.getMonth() + 1}-${selected.getDate()}` : ""}
      onChange={(e) => {
        const [y, m, d] = e.target.value.split("-").map(Number);
        onChange(new Date(y, m - 1, d));
      }}
    />
  ),
}));

const initialize = {
  vendorId: 7,
  totalDueAmount: 1000,
  banks: [
    { bankId: "b1", accountHolderName: "Owner One", accountType: "BANK", bankName: "SBI", isBank: true },
  ],
  expenses: [
    { expenseId: 1, expenseNo: "EXP-1", referenceNo: "R1", totalAmount: 600, totalBalance: 600 },
    { expenseId: 2, expenseNo: "EXP-2", totalAmount: 400, totalBalance: 400 },
  ],
};

const setup = (props = {}, extra = {}) =>
  renderWithStore(<VendorPayment show handleClose={vi.fn()} isBanking {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      UsersList: {},
      AssetList: { allVendorList: { vendors: [{ vendorId: 7, vendorName: "Acme" }] } },
      ComplianceList: { vendorSettlementInitialize: initialize },
      ...extra,
    },
  });

const combo = (id) => within(screen.getByTestId(id)).getByRole("combobox");
const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const submit = () => fireEvent.click(screen.getByTestId("vendor-payment-submit-btn"));
const settle = (store) => store.dispatched.find((a) => a.type === "SETTLEMENT_PAYMENT_SAGA");

const fillValid = () => {
  fireEvent.change(combo("vendor-payment-payment-method-select"), { target: { value: "b1" } });
  fireEvent.change(within(screen.getByTestId("vendor-payment-paid-date")).getByRole("textbox"), {
    target: { value: "2026-11-05" },
  });
};

describe("VendorPayment", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Vendor Payment")).not.toBeInTheDocument();
  });

  it("titles the drawer by origin", () => {
    setup();
    expect(screen.getByText("Vendor Payment")).toBeInTheDocument();
  });

  it("uses the Settle Payment title outside banking", () => {
    setup({ isBanking: false });
    expect(screen.getByText("Settle Payment")).toBeInTheDocument();
  });

  it("loads the vendor list for the hostel once", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "ALL_VENDOR_LIST_SAGA",
      payload: { hostelId: "h1" },
    });
  });

  it("initializes the settlement when a vendor is chosen", () => {
    const { store } = setup();
    fireEvent.change(combo("vendor-payment-vendor-select"), { target: { value: "7" } });
    expect(store.dispatched).toContainEqual({
      type: "VENDOR_SETTLE_INITIALIZE_SAGA",
      payload: { hostelId: "h1", vendorId: 7 },
    });
  });

  it("lists unpaid expenses and the due amount", () => {
    setup();
    expect(screen.getByText("EXP-1")).toBeInTheDocument();
    expect(screen.getByText("EXP-2")).toBeInTheDocument();
    expect(screen.getByText("₹ 1000")).toBeInTheDocument();
  });

  it("shows the empty state when there are no expenses", () => {
    setup({}, { ComplianceList: { vendorSettlementInitialize: { ...initialize, expenses: [] } } });
    expect(screen.getByText("No expenses found.")).toBeInTheDocument();
  });

  it("fills the paid amount with the due amount via Set", () => {
    setup();
    fireEvent.click(screen.getByTestId("vendor-payment-set-btn"));
    expect(screen.getByTestId("vendor-payment-paid-amount-inr-due-amount-input")).toHaveValue(1000);
    expect(screen.getByTestId("vendor-payment-balance-payable-if-outstanding-input")).toHaveValue("0");
  });

  it("validates required fields and does not save", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please enter Paid Amount")).toBeInTheDocument();
    expect(screen.getByText("Please select Paid Date")).toBeInTheDocument();
    expect(screen.getByText("Please select Payment Method")).toBeInTheDocument();
    expect(settle(store)).toBeUndefined();
  });

  it("rejects a paid amount above the outstanding amount", () => {
    setup();
    change("vendor-payment-paid-amount-inr-due-amount-input", "5000");
    submit();
    expect(screen.getByText("Paid Amount cannot exceed Outstanding Amount.")).toBeInTheDocument();
  });

  it("requires an amount to be applied to an expense", () => {
    const { store } = setup();
    change("vendor-payment-paid-amount-inr-due-amount-input", "500");
    fillValid();
    submit();
    expect(screen.getByText("Please apply amount to at least one expense.")).toBeInTheDocument();
    expect(settle(store)).toBeUndefined();
  });

  it("requires the applied amount to equal the paid amount", () => {
    setup();
    change("vendor-payment-paid-amount-inr-due-amount-input", "500");
    change("vendor-payment-amount-apply-change-input-1", "300");
    fillValid();
    submit();
    expect(screen.getByText("Applied amount must equal the Paid Amount.")).toBeInTheDocument();
  });

  it("updates the applied total in the summary", () => {
    setup();
    change("vendor-payment-amount-apply-change-input-1", "250");
    expect(screen.getByText("Applied Amount").nextSibling).toHaveTextContent("₹ 250.00");
  });

  it("saves the settlement and shows Saving...", () => {
    const { store } = setup();
    change("vendor-payment-paid-amount-inr-due-amount-input", "500");
    change("vendor-payment-amount-apply-change-input-1", "300");
    change("vendor-payment-amount-apply-change-input-2", "200");
    fillValid();
    change("vendor-payment-transaction-id-input", "TXN9");
    change("vendor-payment-description-textarea", "paid");
    submit();

    expect(store.dispatched).toContainEqual({ type: "REMOVE_VENDOR_SETTLEMENT_ERROR" });
    expect(settle(store)).toEqual({
      type: "SETTLEMENT_PAYMENT_SAGA",
      payload: {
        vendorId: 7,
        hostelId: "h1",
        images: [],
        payLoads: {
          paymentDate: "05-11-2026",
          bankId: "b1",
          paymentMethod: "BANK",
          transactionId: "TXN9",
          notes: "paid",
          expenses: [
            { expenseId: 1, paidAmount: 300 },
            { expenseId: 2, paidAmount: 200 },
          ],
        },
      },
    });
    const btn = screen.getByTestId("vendor-payment-submit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving...");
  });

  it("disables Save when nothing is due", () => {
    setup({}, { ComplianceList: { vendorSettlementInitialize: { ...initialize, totalDueAmount: 0 } } });
    expect(screen.getByTestId("vendor-payment-submit-btn")).toBeDisabled();
  });

  it("shows attachment previews after choosing files", () => {
    URL.createObjectURL = vi.fn(() => "blob:x");
    setup();
    const file = new File(["a"], "proof.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("vendor-payment-file-change-file"), { target: { files: [file] } });
    expect(screen.getByTestId("vendor-payment-preview-img-0")).toBeInTheDocument();
    expect(screen.getByTestId("vendor-payment-add-more-files-action")).toBeInTheDocument();
  });

  it("closes from Cancel and the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("vendor-payment-cancel-btn"));
    fireEvent.click(screen.getByTestId("vendor-payment-close-icon"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("closes when the store reports success", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { UsersList: { settlementPaymentSuccessCode: 200 } });
    expect(close).toHaveBeenCalled();
  });

  it("clears a network error", () => {
    const { store } = setup({}, { createAccount: { networkError: "offline" } });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("resets the initialize reducer on unmount", () => {
    const { store, unmount } = setup();
    unmount();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_VENDOR_SETTLE_INITIALIZE_REDUCER" });
  });
});
