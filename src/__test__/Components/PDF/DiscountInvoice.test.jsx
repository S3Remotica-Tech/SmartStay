/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import DiscountInvoice from "../../../Pages/PDF/DiscountInvoice";

// react-select replaced by a native select exposing the same options/onChange contract.
vi.mock("react-select", () => ({
  default: ({ options, value, onChange, placeholder }) => (
    <select
      data-testid="reason-select"
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value))}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

const baseState = () => ({
  login: { selectedHostel_Id: 5 },
  createAccount: {},
  InvoiceList: {
    initializeDiscount: {
      invoiceNumber: "TOP-1",
      overDueOn: "12/06/2025",
      customerInfo: { fullName: "John Doe", initials: "JD", profilePic: "" },
      stayInfo: { floorName: "Floor1", roomName: "R101", bedName: "B2" },
      invoiceInfo: {
        invoiceId: 77,
        invoiceNumber: "INV-9",
        invoiceDate: "01/06/2025",
        invoiceAmount: 2000,
        overDueOn: "10/06/2025",
      },
    },
    particularBillsDetails: { invoiceId: 11, invoiceInfo: { invoiceId: 22 } },
  },
});

// Store whose server answers via TEST_PATCH {slice, patch}; records every other action.
const setup = (props = {}, state = baseState()) => {
  const dispatched = [];
  const store = createStore((s = state, a) => {
    if (a?.type === "TEST_PATCH") {
      return { ...s, [a.slice]: { ...s[a.slice], ...a.patch } };
    }
    if (a?.type && !String(a.type).startsWith("@@redux")) dispatched.push(a);
    return s;
  }, state);
  const handleClose = vi.fn();
  const baseProps = { show: true, handleClose, isEdit: false, ...props };
  const ui = (p) => (
    <Provider store={store}>
      <DiscountInvoice {...baseProps} {...p} />
    </Provider>
  );
  const utils = render(ui());
  const patch = (slice, p) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: p });
    });
  return {
    ...utils,
    store,
    dispatched,
    handleClose,
    patch,
    rerenderWith: (p) => utils.rerender(ui(p)),
    types: () => dispatched.map((a) => a.type),
    find: (type) => dispatched.filter((a) => a.type === type),
  };
};

const amountInput = () => screen.getByTestId("discount-invoice-discount-change-input");
const apply = () => fireEvent.click(screen.getByTestId("discount-invoice-apply-invoices-btn"));
const selectReason = (value) =>
  fireEvent.change(screen.getByTestId("reason-select"), { target: { value } });
const type = (v) => fireEvent.change(amountInput(), { target: { value: v } });
const pickPercent = () => fireEvent.click(screen.getByTestId("discount-invoice-type-change-percent-btn"));
const pickAmount = () => fireEvent.click(screen.getByTestId("discount-invoice-type-change-amount-btn"));

describe("DiscountInvoice", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("rendering", () => {
    it("shows title, customer, stay info, invoice row and summary", () => {
      setup();
      expect(screen.getByText("Discount Invoice")).toBeInTheDocument();
      expect(screen.getByText("John Doe")).toBeInTheDocument();
      expect(screen.getByText("JD")).toBeInTheDocument();
      expect(screen.getByText("Floor1")).toBeInTheDocument();
      expect(screen.getByText(/R101-/)).toHaveTextContent("R101- B2");
      expect(screen.getByText("INV-9")).toBeInTheDocument();
      expect(screen.getByText("01/06/2025")).toBeInTheDocument();
      expect(screen.getByText("10/06/2025")).toBeInTheDocument();
      expect(screen.getAllByText("₹ 2000").length).toBeGreaterThanOrEqual(3);
      expect(screen.getByText("AMOUNT TO APPLY (DISCOUNT)")).toBeInTheDocument();
      expect(screen.getByText("Invoice Amount (TOP-1)")).toBeInTheDocument();
      expect(screen.getByText("Save Changes")).toBeInTheDocument();
      expect(screen.getByTestId("reason-select")).toBeInTheDocument();
    });

    it("renders the profile picture instead of initials when present", () => {
      const s = baseState();
      s.InvoiceList.initializeDiscount.customerInfo.profilePic = "https://img/p.png";
      setup({}, s);
      expect(screen.getByAltText("image")).toHaveAttribute("src", "https://img/p.png");
      expect(screen.queryByText("JD")).not.toBeInTheDocument();
    });

    it("shows the edit title when editData is supplied", () => {
      setup({ editData: { discountAmount: 0, discountPercentage: 0, discountReason: "" }, isEdit: true });
      expect(screen.getByText("Edit Discount Invoice")).toBeInTheDocument();
    });

    it("renders with no initialize data at all", () => {
      setup({}, { login: { selectedHostel_Id: null }, createAccount: {}, InvoiceList: {} });
      expect(screen.getByText("Discount Invoice")).toBeInTheDocument();
      expect(screen.getByText("Total Payable")).toBeInTheDocument();
    });

    it("close and cancel buttons call handleClose", () => {
      const { handleClose } = setup();
      fireEvent.click(screen.getByTestId("discount-invoice-close-btn"));
      fireEvent.click(screen.getByTestId("discount-invoice-cancel-btn"));
      expect(handleClose).toHaveBeenCalledTimes(2);
    });
  });

  describe("overdue indicator", () => {
    // pinned: overdue days are computed from initializeDiscount.overDueOn (top level), while the
    // table displays initializeDiscount.invoiceInfo.overDueOn.
    const withOverdue = (date) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2025, 5, 15, 12, 0, 0));
      const s = baseState();
      s.InvoiceList.initializeDiscount.overDueOn = date;
      return setup({}, s);
    };

    it("pluralises days", () => {
      withOverdue("12/06/2025");
      expect(screen.getByText("Overdue by 3 days")).toBeInTheDocument();
    });

    it("uses singular for one day", () => {
      withOverdue("14/06/2025");
      expect(screen.getByText("Overdue by 1 day")).toBeInTheDocument();
    });

    it("hides the note when not yet overdue", () => {
      withOverdue("20/06/2025");
      expect(screen.queryByText(/Overdue by/)).not.toBeInTheDocument();
    });

    it("hides the note for missing or malformed dates", () => {
      const first = withOverdue("2025-06-12");
      expect(screen.queryByText(/Overdue by/)).not.toBeInTheDocument();
      first.unmount();
      withOverdue(undefined);
      expect(screen.queryByText(/Overdue by/)).not.toBeInTheDocument();
    });
  });

  describe("initialisation dispatches", () => {
    it("fetches initial discount data using discountDetails.invoiceId first", () => {
      const { find } = setup({ discountDetails: { invoiceId: 99 } });
      expect(find("GET_INITIALIZE_DICOUNT_SAGA")).toEqual([
        { type: "GET_INITIALIZE_DICOUNT_SAGA", payload: { hostelId: 5, invoiceId: 99 } },
      ]);
    });

    it("falls back to pdfDetails.invoiceId, then pdfDetails.invoiceInfo.invoiceId", () => {
      const first = setup();
      expect(first.find("GET_INITIALIZE_DICOUNT_SAGA")[0].payload.invoiceId).toBe(11);
      first.unmount();

      const s = baseState();
      delete s.InvoiceList.particularBillsDetails.invoiceId;
      const second = setup({}, s);
      expect(second.find("GET_INITIALIZE_DICOUNT_SAGA")[0].payload.invoiceId).toBe(22);
    });

    it("does not fetch without a selected hostel", () => {
      const s = baseState();
      s.login.selectedHostel_Id = null;
      const { find } = setup({}, s);
      expect(find("GET_INITIALIZE_DICOUNT_SAGA")).toHaveLength(0);
    });

    it("re-fetches when discountDetails changes", () => {
      const { rerenderWith, find } = setup({ discountDetails: { invoiceId: 1 } });
      rerenderWith({ discountDetails: { invoiceId: 2 } });
      const calls = find("GET_INITIALIZE_DICOUNT_SAGA");
      expect(calls).toHaveLength(2);
      expect(calls[1].payload.invoiceId).toBe(2);
    });

    it("clears errors on unmount", () => {
      const { unmount, dispatched } = setup();
      dispatched.length = 0;
      unmount();
      expect(dispatched.map((a) => a.type)).toEqual([
        "CLEAR_NETWORK_ERROR",
        "REMOVE_EDIT_INVOICE_DISCOUNT_REDUCER_ERROR",
        "RMOVE_INVOICE_DISCOUNT_REDUCER_ERROR",
      ]);
    });
  });

  describe("discount input", () => {
    it("amount mode: updates summary and clears server errors on change", () => {
      const { find } = setup();
      type("500");
      expect(amountInput()).toHaveValue(500);
      expect(find("CLEAR_NETWORK_ERROR")).toHaveLength(1);
      expect(find("RMOVE_INVOICE_DISCOUNT_REDUCER_ERROR")).toHaveLength(1);
      expect(screen.getByText("₹ 500")).toBeInTheDocument();
      expect(screen.getByText("₹ 1500")).toBeInTheDocument(); // payable
    });

    it("clearing the field resets discount to zero", () => {
      setup();
      type("500");
      type("");
      expect(amountInput()).toHaveValue(null);
      expect(screen.getByText("₹ 0")).toBeInTheDocument();
      expect(screen.getAllByText("₹ 2000")).toHaveLength(4); // header, table, summary, payable
    });

    it("percent mode: computes amount from percentage and shows (n%)", () => {
      setup();
      pickPercent();
      expect(screen.getByText("PERCENTAGE TO APPLY (DISCOUNT)")).toBeInTheDocument();
      expect(amountInput()).toHaveAttribute("placeholder", "Enter %");
      type("10");
      expect(screen.getByText("200(10%)")).toBeInTheDocument();
      expect(screen.getByText("₹ 1800")).toBeInTheDocument();
    });

    it("percent below one shows two decimals", () => {
      setup();
      pickPercent();
      type("0.5");
      expect(screen.getByText("10(0.50%)")).toBeInTheDocument();
    });

    it("switching amount -> percent converts the shown value", () => {
      setup();
      type("500");
      pickPercent();
      expect(amountInput()).toHaveValue(25);
    });

    it("switching percent -> amount converts back, rounded to 2 decimals", () => {
      setup({}, (() => {
        const s = baseState();
        s.InvoiceList.initializeDiscount.invoiceInfo.invoiceAmount = 300;
        return s;
      })());
      type("100");
      pickPercent();
      expect(amountInput()).toHaveValue(33.33);
      pickAmount();
      expect(amountInput()).toHaveValue(100);
    });

    it("selecting the already active type is a no-op", () => {
      setup();
      type("500");
      pickAmount();
      expect(amountInput()).toHaveValue(500);
    });

    it("amount type shows the amount placeholder", () => {
      setup();
      expect(amountInput()).toHaveAttribute("placeholder", "₹ 0.00");
    });

    it("zero invoice amount stores the input but skips the calculation", () => {
      const s = baseState();
      s.InvoiceList.initializeDiscount.invoiceInfo.invoiceAmount = 0;
      setup({}, s);
      type("50");
      expect(amountInput()).toHaveValue(50);
      expect(screen.queryByText("₹ 50")).not.toBeInTheDocument();
      selectReason("loyalty");
      apply();
      expect(screen.getByText("Discount cannot exceed invoice amount")).toBeInTheDocument();
    });

    it("changing the value clears previous validation messages", () => {
      setup();
      apply();
      expect(screen.getByText("Please Enter Discount")).toBeInTheDocument();
      type("10");
      expect(screen.queryByText("Please Enter Discount")).not.toBeInTheDocument();
    });
  });

  describe("reason selection", () => {
    it("offers all reason options", () => {
      setup();
      const labels = [...screen.getByTestId("reason-select").querySelectorAll("option")].map((o) => o.textContent);
      expect(labels).toEqual([
        "Select Reason",
        "Loyalty Discount",
        "Promotional Offer",
        "Service Issue",
        "Partial Stay",
        "Special Approval",
        "Other",
      ]);
    });

    it("choosing Other swaps to a free-text input accepting letters and spaces only", () => {
      setup();
      selectReason("other");
      const input = screen.getByTestId("discount-invoice-reason-for-discount-input");
      expect(screen.queryByTestId("reason-select")).not.toBeInTheDocument();
      fireEvent.change(input, { target: { value: "Good tenant" } });
      expect(input).toHaveValue("Good tenant");
      fireEvent.change(input, { target: { value: "Good tenant 123" } });
      expect(input).toHaveValue("Good tenant");
    });

    it("the clear button returns to the select and empties the custom reason", () => {
      setup();
      selectReason("other");
      fireEvent.change(screen.getByTestId("discount-invoice-reason-for-discount-input"), {
        target: { value: "abc" },
      });
      fireEvent.click(screen.getByTestId("discount-invoice-selected-reason-btn"));
      expect(screen.getByTestId("reason-select")).toHaveValue("");
    });

    it("moving from Other to a preset reason clears the custom text", () => {
      setup();
      selectReason("other");
      fireEvent.click(screen.getByTestId("discount-invoice-selected-reason-btn"));
      selectReason("promo");
      expect(screen.getByTestId("reason-select")).toHaveValue("promo");
    });
  });

  describe("validation", () => {
    it("requires discount and reason", () => {
      const { types } = setup();
      apply();
      expect(screen.getByText("Please Enter Discount")).toBeInTheDocument();
      expect(screen.getByText("Please select or enter reason")).toBeInTheDocument();
      expect(types()).not.toContain("INVOICE_DISCOUNT_SAGA");
      expect(screen.getByText("Save Changes")).toBeEnabled();
    });

    it("treats a typed zero as missing", () => {
      setup();
      type("0");
      selectReason("promo");
      apply();
      expect(screen.getByText("Please Enter Discount")).toBeInTheDocument();
    });

    it("requires custom text when Other is chosen", () => {
      setup();
      type("10");
      selectReason("other");
      apply();
      expect(screen.getByText("Please select or enter reason")).toBeInTheDocument();
    });

    it("clears the reason error once a reason is chosen", () => {
      setup();
      apply();
      selectReason("promo");
      expect(screen.queryByText("Please select or enter reason")).not.toBeInTheDocument();
    });

    it("clears the reason error when typing a custom reason", () => {
      setup();
      apply();
      selectReason("other");
      fireEvent.change(screen.getByTestId("discount-invoice-reason-for-discount-input"), {
        target: { value: "x" },
      });
      expect(screen.queryByText("Please select or enter reason")).not.toBeInTheDocument();
    });

    it("rejects percentages over 100", () => {
      const { types } = setup();
      pickPercent();
      type("150");
      selectReason("promo");
      apply();
      expect(screen.getByText("Percentage cannot exceed 100")).toBeInTheDocument();
      expect(types()).not.toContain("INVOICE_DISCOUNT_SAGA");
    });

    it("rejects amounts above the invoice amount", () => {
      const { types } = setup();
      type("2500");
      selectReason("promo");
      apply();
      expect(screen.getByText("Discount cannot exceed invoice amount")).toBeInTheDocument();
      expect(types()).not.toContain("INVOICE_DISCOUNT_SAGA");
    });

    it("clears server-error reducers each time Save is pressed", () => {
      const { find } = setup();
      apply();
      expect(find("CLEAR_NETWORK_ERROR")).toHaveLength(1);
      expect(find("REMOVE_EDIT_INVOICE_DISCOUNT_REDUCER_ERROR")).toHaveLength(1);
      expect(find("RMOVE_INVOICE_DISCOUNT_REDUCER_ERROR")).toHaveLength(1);
    });
  });

  describe("submit", () => {
    it("dispatches INVOICE_DISCOUNT_SAGA with an amount payload and shows saving state", () => {
      const { find } = setup();
      type("500");
      selectReason("loyalty");
      apply();
      expect(find("INVOICE_DISCOUNT_SAGA")).toEqual([
        {
          type: "INVOICE_DISCOUNT_SAGA",
          payload: { hostelId: 5, invoiceId: 77, reason: "Loyalty Discount", discountAmount: 500 },
        },
      ]);
      const btn = screen.getByTestId("discount-invoice-apply-invoices-btn");
      expect(btn).toBeDisabled();
      expect(btn).toHaveTextContent("Saving...");
    });

    it("dispatches a percentage payload in percent mode", () => {
      const { find } = setup();
      pickPercent();
      type("12.5");
      selectReason("service");
      apply();
      expect(find("INVOICE_DISCOUNT_SAGA")[0].payload).toEqual({
        hostelId: 5,
        invoiceId: 77,
        reason: "Service Issue",
        discountPercentage: 12.5,
      });
    });

    it("uses the custom text as reason for Other", () => {
      const { find } = setup();
      type("100");
      selectReason("other");
      fireEvent.change(screen.getByTestId("discount-invoice-reason-for-discount-input"), {
        target: { value: "Friend of owner" },
      });
      apply();
      expect(find("INVOICE_DISCOUNT_SAGA")[0].payload.reason).toBe("Friend of owner");
    });

    it("dispatches EDIT_INVOICE_DISCOUNT when isEdit is true", () => {
      const { find, types } = setup({ isEdit: true });
      type("100");
      selectReason("partial");
      apply();
      expect(find("EDIT_INVOICE_DISCOUNT")).toEqual([
        {
          type: "EDIT_INVOICE_DISCOUNT",
          payload: { hostelId: 5, invoiceId: 77, reason: "Partial Stay", discountAmount: 100 },
        },
      ]);
      expect(types()).not.toContain("INVOICE_DISCOUNT_SAGA");
    });

    it("allows a discount equal to the invoice amount", () => {
      const { find } = setup();
      type("2000");
      selectReason("approval");
      apply();
      expect(find("INVOICE_DISCOUNT_SAGA")).toHaveLength(1);
    });
  });

  describe("server responses", () => {
    const submit = () => {
      type("500");
      selectReason("loyalty");
      apply();
    };

    it("shows the create error and stops the saving state", () => {
      const { patch } = setup();
      submit();
      expect(screen.getByText("Saving...")).toBeInTheDocument();
      patch("InvoiceList", { makeDiscountError: "Already discounted" });
      expect(screen.getByText("Already discounted")).toBeInTheDocument();
      expect(screen.getByTestId("discount-invoice-apply-invoices-btn")).toHaveTextContent("Save Changes");
      expect(screen.getByTestId("discount-invoice-apply-invoices-btn")).toBeEnabled();
    });

    it("shows the edit error (not the create error) when editing", () => {
      const { patch } = setup({
        isEdit: true,
        editData: { discountAmount: 100, discountPercentage: 5, discountReason: "Loyalty Discount" },
      });
      patch("InvoiceList", { makeDiscountError: "create err", editDiscountError: "edit err" });
      expect(screen.getByText("edit err")).toBeInTheDocument();
      expect(screen.queryByText("create err")).not.toBeInTheDocument();
    });

    it("on success refreshes the list, closes and resets reducers", () => {
      const { patch, find, handleClose, types } = setup();
      submit();
      patch("InvoiceList", { makeInvoiceDiscountStatus: 200 });
      expect(find("INVOICESLISTFILTER")).toEqual([
        { type: "INVOICESLISTFILTER", payload: { hostelId: 5 } },
      ]);
      expect(handleClose).toHaveBeenCalledTimes(1);
      expect(types()).toContain("REMOVE_INVOICE_DISCOUNT_REDUCER");
      expect(types()).toContain("REMOVE_EDIT_INVOICE_DISCOUNT_REDUCER");
      expect(screen.getByTestId("discount-invoice-apply-invoices-btn")).toHaveTextContent("Save Changes");
    });

    it("ignores non-200 statuses", () => {
      const { patch, find, handleClose } = setup();
      patch("InvoiceList", { makeInvoiceDiscountStatus: 500 });
      expect(find("INVOICESLISTFILTER")).toHaveLength(0);
      expect(handleClose).not.toHaveBeenCalled();
    });

    it("in edit mode only the edit status closes the drawer", () => {
      const { patch, handleClose } = setup({
        isEdit: true,
        editData: { discountAmount: 100, discountPercentage: 5, discountReason: "Loyalty Discount" },
      });
      patch("InvoiceList", { makeInvoiceDiscountStatus: 200 });
      expect(handleClose).not.toHaveBeenCalled();
      patch("InvoiceList", { editInvoiceDiscountStatus: 200 });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("network error stops saving and clears the error after 3 seconds", () => {
      vi.useFakeTimers();
      const { patch, find } = setup();
      submit();
      const before = find("CLEAR_NETWORK_ERROR").length;
      patch("createAccount", { networkError: "offline" });
      expect(screen.getByTestId("discount-invoice-apply-invoices-btn")).toHaveTextContent("Save Changes");
      expect(find("CLEAR_NETWORK_ERROR")).toHaveLength(before);
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(find("CLEAR_NETWORK_ERROR")).toHaveLength(before + 1);
    });
  });

  describe("edit mode prefill", () => {
    it("prefills amount and a matching preset reason", () => {
      setup({
        isEdit: true,
        editData: { discountAmount: 300, discountPercentage: 15, discountReason: "Loyalty Discount" },
      });
      expect(amountInput()).toHaveValue(300);
      expect(screen.getByTestId("reason-select")).toHaveValue("loyalty");
      expect(screen.getByText("₹ 300")).toBeInTheDocument();
      expect(screen.getByText("₹ 1700")).toBeInTheDocument();
    });

    it("shows an unmatched reason as custom Other text", () => {
      setup({
        isEdit: true,
        editData: { discountAmount: 300, discountPercentage: 15, discountReason: "Neighbour" },
      });
      expect(screen.getByTestId("discount-invoice-reason-for-discount-input")).toHaveValue("Neighbour");
    });

    it("handles an empty reason on the edit record", () => {
      setup({
        isEdit: true,
        editData: { discountAmount: 300, discountPercentage: 15, discountReason: undefined },
      });
      expect(screen.getByTestId("discount-invoice-reason-for-discount-input")).toHaveValue("");
    });

    it("saving an edited discount sends the prefilled values", () => {
      const { find } = setup({
        isEdit: true,
        editData: { discountAmount: 300, discountPercentage: 15, discountReason: "Neighbour" },
      });
      apply();
      expect(find("EDIT_INVOICE_DISCOUNT")[0].payload).toEqual({
        hostelId: 5,
        invoiceId: 77,
        reason: "Neighbour",
        discountAmount: 300,
      });
    });
  });

  describe("closing", () => {
    it("resets the form when show turns false", () => {
      const { rerenderWith } = setup();
      type("500");
      selectReason("other");
      rerenderWith({ show: false });
      expect(amountInput()).toHaveValue(null);
      expect(screen.getByTestId("reason-select")).toHaveValue("");
    });
  });
});
