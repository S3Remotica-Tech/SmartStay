/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("react-datepicker/dist/react-datepicker.css", () => ({}));

// react-select -> native <select> (forwardRef: validate() focuses the vendor /
// payment-method refs). Values compared as strings; isDisabled -> disabled.
vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange }, ref) {
    return (
      <select
        ref={ref}
        value={value?.value ?? ""}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
      >
        <option value="">--</option>
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={!!o.isDisabled}>
            {o.label}
          </option>
        ))}
      </select>
    );
  });
  return { default: Select };
});

// react-datepicker -> text input taking "YYYY-MM-DD" (local date, no TZ drift).
vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange }) => (
    <input
      data-testid="purchase-date-input"
      type="text"
      value={
        selected
          ? `${selected.getFullYear()}-${selected.getMonth() + 1}-${selected.getDate()}`
          : ""
      }
      onChange={(e) => {
        const [y, m, d] = e.target.value.split("-").map(Number);
        onChange(new Date(y, m - 1, d));
      }}
    />
  ),
}));

import { toast } from "react-toastify";
import AddExpenseNew from "../../../Pages/ExpenseFile/AddExpenseNew";

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  URL.createObjectURL = vi.fn(() => "blob:preview");
});

const init = {
  listExpenses: [
    {
      categoryId: 1,
      categoryName: "Food",
      subCategories: [{ subCategoryId: 11, subCategoryName: "Veg" }],
    },
    { categoryId: 2, categoryName: "Rent", subCategories: [] },
  ],
  vendor: [
    { id: 7, vendorName: "Acme" },
    { id: 8, vendorName: "Beta" },
  ],
  banks: [
    { bankId: 3, accountHolderName: "Owner", accountType: "BANK", bankName: "SBI", isBank: true },
    { bankId: 4, accountHolderName: "Petty", accountType: "CASH" },
  ],
};

const buildState = ({ ExpenseList = {}, login = {}, createAccount = {}, UsersList = {}, bankingDetails = {} } = {}) => ({
  login: { selectedHostel_Id: 5, ...login },
  ExpenseList: { getInitializeExpenseList: init, ...ExpenseList },
  createAccount,
  UsersList,
  bankingDetails,
});

const setup = ({ routeState, ...stateOpts } = {}) =>
  renderWithStore(<AddExpenseNew />, {
    preloadedState: buildState(stateOpts),
    route: routeState ? { pathname: "/add-expense", state: routeState } : "/add-expense",
  });

// Swap the store state in place (the page reads status codes from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const tid = (id) => screen.getByTestId(id);
const selectIn = (id) => tid(id).querySelector("select");
const pick = (id, value) => fireEvent.change(selectIn(id), { target: { value: String(value) } });
const type = (id, value) => fireEvent.change(tid(id), { target: { value } });
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const save = () => fireEvent.click(tid("add-expense-new-submit-btn"));

const fillBasics = ({ category = 2, amount = "500", date = "2026-11-05" } = {}) => {
  pick("add-expense-new-category-select", category);
  type("add-expense-new-total-amount-inr-input", amount);
  type("purchase-date-input", date);
};

const fillItem = (index, { name = "Rice", qty = "2", unit = "Kg", price = "250" } = {}) => {
  type(`add-expense-new-item-name-input-${index}`, name);
  type(`add-expense-new-item-change-quantity-input-${index}`, qty);
  pick(`add-expense-new-item-change-unit-select-${index}`, unit);
  type(`add-expense-new-item-change-price-input-${index}`, price);
};

beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  toast.error.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("AddExpenseNew", () => {
  describe("initial load", () => {
    it("dispatches INITIALIZEEXPENSESLIST with the selected hostel id", () => {
      const { store } = setup();
      expect(ofType(store, "INITIALIZEEXPENSESLIST")).toEqual([
        { type: "INITIALIZEEXPENSESLIST", payload: 5 },
      ]);
    });

    it("does not initialise without a hostel", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      expect(ofType(store, "INITIALIZEEXPENSESLIST")).toHaveLength(0);
    });

    it("clears the initialise status 2s after a 200", () => {
      const { store } = setup({ ExpenseList: { getInitializeExpenseStatusCode: 200 } });
      act(() => vi.advanceTimersByTime(1999));
      expect(ofType(store, "REMOVE_INITIALIZE_EXPENSES_LIST")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "REMOVE_INITIALIZE_EXPENSES_LIST")).toHaveLength(1);
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("toasts when there are no categories", () => {
      setup({
        ExpenseList: {
          getInitializeExpenseStatusCode: 200,
          getInitializeExpenseList: { ...init, listExpenses: [] },
        },
      });
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a Category option in Settings, accessible after adding an expense",
        { style: { fontFamily: "Gilroy, sans-serif" } },
      );
    });
  });

  describe("rendering", () => {
    it("shows the Add heading, labels and defaults", () => {
      setup();
      expect(screen.getByText("Add Expense")).toBeInTheDocument();
      [
        "Expense Title",
        "Category",
        "Sub Category",
        "Total Amount (INR)",
        "Purchase Date",
        "Link this Expense to a Vendor?",
        "Vendor",
        "Payment Status",
        "Payment Method",
        "Transaction ID",
        "Attachments/Proofs (If any)",
        "Description",
        "Expense Items",
      ].forEach((label) => expect(screen.getAllByText(label).length).toBeGreaterThan(0));
      expect(screen.getByText("Save")).toBeInTheDocument();
      // vendor linking defaults to Yes
      expect(tid("add-expense-new-yes-btn").className).toContain("bg-[#1E45E1]");
      expect(tid("add-expense-new-errors-input")).toHaveValue(0); // tax
      expect(tid("add-expense-new-errors-input-2")).toHaveValue(0); // discount
      expect(tid("add-expense-new-item-name-input-0")).toBeInTheDocument();
    });

    it("lists categories, vendors and payment methods from the initialise data", () => {
      setup();
      const labels = (id) => [...selectIn(id).options].map((o) => o.textContent);
      expect(labels("add-expense-new-category-select")).toEqual(["--", "Food", "Rent"]);
      expect(labels("add-expense-new-vendor-select")).toEqual(["--", "Acme", "Beta"]);
      expect(labels("add-expense-new-payment-method-select")).toEqual(["--", "Owner", "Petty"]);
    });

    it("fills sub categories for the chosen category", () => {
      setup();
      pick("add-expense-new-category-select", 1);
      const opts = [...selectIn("add-expense-new-sub-category-select").options].map((o) => o.textContent);
      expect(opts).toEqual(["--", "Veg"]);
    });

    it("No hides the vendor fields, Yes shows them", () => {
      setup();
      fireEvent.click(tid("add-expense-new-no-btn"));
      expect(screen.queryByTestId("add-expense-new-vendor-select")).not.toBeInTheDocument();
      expect(screen.queryByText("Payment Status")).not.toBeInTheDocument();
      fireEvent.click(tid("add-expense-new-yes-btn"));
      expect(tid("add-expense-new-vendor-select")).toBeInTheDocument();
    });

    it("Full/Partial show paid + balance, Pending shows credit period and hides payment method", () => {
      setup();
      type("add-expense-new-total-amount-inr-input", "500");
      fireEvent.click(tid("add-expense-new-payment-status-radio-Partial"));
      type("add-expense-new-paid-amount-inr-input", "200");
      expect(tid("add-expense-new-balance-amount-outstanding-input")).toHaveValue(300);

      fireEvent.click(tid("add-expense-new-payment-status-radio-Pending"));
      expect(screen.queryByTestId("add-expense-new-paid-amount-inr-input")).not.toBeInTheDocument();
      expect(tid("add-expense-new-credit-period-for-this-expense-input")).toBeInTheDocument();
      expect(screen.queryByTestId("add-expense-new-payment-method-select")).not.toBeInTheDocument();
      expect(screen.queryByTestId("add-expense-new-transaction-id-input")).not.toBeInTheDocument();
    });

    it("item amount, sub total and total amount update", () => {
      setup();
      type("add-expense-new-total-amount-inr-input", "500");
      fillItem(0);
      expect(screen.getAllByText("₹ 500").length).toBe(3); // row, sub total, total
    });

    it("adds and removes item rows", () => {
      setup();
      fireEvent.click(tid("add-expense-new-add-new-row-btn"));
      expect(tid("add-expense-new-item-name-input-1")).toBeInTheDocument();
      fireEvent.click(tid("add-expense-new-remove-row-btn-1"));
      fireEvent.click(tid("add-expense-new-remove-row-btn-0"));
      expect(screen.getByText("No Data Found!")).toBeInTheDocument();
      expect(screen.getByText("No expense items added yet")).toBeInTheDocument();
    });

    it("discount buttons switch the discount placeholder", () => {
      setup();
      expect(tid("add-expense-new-errors-input-2")).toHaveAttribute("placeholder", "Amount");
      fireEvent.click(tid("add-expense-new-discount-type-percent-btn"));
      expect(tid("add-expense-new-errors-input-2")).toHaveAttribute("placeholder", "Percentage");
      fireEvent.click(tid("add-expense-new-discount-type-amount-btn"));
      expect(tid("add-expense-new-errors-input-2")).toHaveAttribute("placeholder", "Amount");
    });

    it("typing clears the insufficient-fund error", () => {
      const { store } = setup();
      type("add-expense-new-expense-title-input", "Wifi");
      type("add-expense-new-description-textarea", "May bill");
      expect(ofType(store, "REMOVE_BANK_INSUFFICIANT_FUND_ERROR")).toHaveLength(2);
    });
  });

  describe("attachments", () => {
    it("adds a picked image and shows its preview", () => {
      setup();
      const file = new File(["x"], "bill.png", { type: "image/png" });
      fireEvent.change(tid("add-expense-new-file-change-file"), { target: { files: [file] } });
      expect(tid("add-expense-new-preview-img-0")).toHaveAttribute("src", "blob:preview");
      expect(screen.getByText("+ Add more Files")).toBeInTheDocument();
      expect(screen.queryByText("Attachments/Proofs (If any)")).not.toBeInTheDocument();
    });

    it("clicking a thumbnail shows no large preview / remove button", () => {
      // Suspicious: the large preview + remove button sit inside the
      // `attachments.length === 0` block, so they can never be seen.
      setup();
      const file = new File(["x"], "bill.png", { type: "image/png" });
      fireEvent.change(tid("add-expense-new-file-change-file"), { target: { files: [file] } });
      fireEvent.click(tid("add-expense-new-preview-img-0"));
      expect(screen.queryByTestId("add-expense-new-btn")).not.toBeInTheDocument();
    });
  });

  describe("validation", () => {
    it("empty submit shows every required message and does not dispatch", () => {
      const { store } = setup();
      save();
      [
        "Please Select Category",
        "Please Enter Amount",
        "Please Select Purchase Date",
        "Please Select Vendor",
        "Please Select Payment Status",
        "Please Select Payment Method",
      ].forEach((m) => expect(screen.getByText(m)).toBeInTheDocument());
      expect(ofType(store, "ADDEXPENSE")).toHaveLength(0);
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    });

    it("without a vendor link, vendor and status are not required", () => {
      setup();
      fireEvent.click(tid("add-expense-new-no-btn"));
      save();
      expect(screen.queryByText("Please Select Vendor")).not.toBeInTheDocument();
      expect(screen.queryByText("Please Select Payment Status")).not.toBeInTheDocument();
      expect(screen.getByText("Please Select Payment Method")).toBeInTheDocument();
    });

    it("picking a category with sub categories shows the sub category error immediately", () => {
      // Current behaviour: the error appears before any submit.
      setup();
      pick("add-expense-new-category-select", 1);
      expect(screen.getByText("Please Select Sub Category")).toBeInTheDocument();
      pick("add-expense-new-sub-category-select", 11);
      expect(screen.queryByText("Please Select Sub Category")).not.toBeInTheDocument();
    });

    it("requires a sub category on submit", () => {
      const { store } = setup();
      fireEvent.click(tid("add-expense-new-no-btn"));
      fillBasics({ category: 1 });
      pick("add-expense-new-payment-method-select", 3);
      save();
      expect(screen.getByText("Please Select Sub Category")).toBeInTheDocument();
      expect(ofType(store, "ADDEXPENSE")).toHaveLength(0);
    });

    it("errors clear when the field is filled", () => {
      setup();
      save();
      fillBasics();
      pick("add-expense-new-vendor-select", 7);
      pick("add-expense-new-payment-method-select", 3);
      fireEvent.click(tid("add-expense-new-payment-status-radio-Pending"));
      expect(screen.queryByText("Please Select Category")).not.toBeInTheDocument();
      expect(screen.queryByText("Please Enter Amount")).not.toBeInTheDocument();
      expect(screen.queryByText("Please Select Purchase Date")).not.toBeInTheDocument();
      expect(screen.queryByText("Please Select Vendor")).not.toBeInTheDocument();
      expect(screen.queryByText("Please Select Payment Status")).not.toBeInTheDocument();
      expect(screen.queryByText("Please Select Payment Method")).not.toBeInTheDocument();
    });

    const paidSetup = (status, paid) => {
      const utils = setup();
      fillBasics();
      pick("add-expense-new-vendor-select", 7);
      pick("add-expense-new-payment-method-select", 3);
      fireEvent.click(tid(`add-expense-new-payment-status-radio-${status}`));
      if (paid !== undefined) type("add-expense-new-paid-amount-inr-input", paid);
      save();
      return utils;
    };

    it("Full without a paid amount", () => {
      const { store } = paidSetup("Full");
      expect(screen.getByText("Please Enter Paid Amount")).toBeInTheDocument();
      expect(ofType(store, "ADDEXPENSE")).toHaveLength(0);
    });

    it("Full with a smaller paid amount", () => {
      paidSetup("Full", "200");
      expect(screen.getByText("Paid Amount must be equal to Total Amount")).toBeInTheDocument();
    });

    it("Full with a larger paid amount shows the greater-than message", () => {
      paidSetup("Full", "600");
      expect(screen.getByText("Paid Amount cannot be greater than Total Amount")).toBeInTheDocument();
    });

    it("Partial paying the whole amount", () => {
      paidSetup("Partial", "500");
      expect(
        screen.getByText("Paid Amount must be less than Total Amount for Partial payment"),
      ).toBeInTheDocument();
    });

    it("clearing the paid amount shows the inline required message", () => {
      setup();
      fireEvent.click(tid("add-expense-new-payment-status-radio-Full"));
      type("add-expense-new-paid-amount-inr-input", "10");
      type("add-expense-new-paid-amount-inr-input", "");
      expect(screen.getByText("Paid amount is required")).toBeInTheDocument();
    });

    const itemSetup = () => {
      const utils = setup();
      fireEvent.click(tid("add-expense-new-no-btn"));
      fillBasics();
      pick("add-expense-new-payment-method-select", 3);
      return utils;
    };

    it("items less than the total amount", () => {
      const { store } = itemSetup();
      fillItem(0, { price: "100" });
      save();
      expect(screen.getByText("Expense Items cannot be less than the Total Amount")).toBeInTheDocument();
      expect(ofType(store, "ADDEXPENSE")).toHaveLength(0);
    });

    it("items more than the total amount (tax included)", () => {
      itemSetup();
      fillItem(0);
      type("add-expense-new-errors-input", "10");
      save();
      expect(screen.getByText("Expense Items cannot exceed the Total Amount")).toBeInTheDocument();
    });

    it("editing a discount clears the items error", () => {
      itemSetup();
      fillItem(0, { price: "100" });
      save();
      type("add-expense-new-errors-input-2", "5");
      expect(
        screen.queryByText("Expense Items cannot be less than the Total Amount"),
      ).not.toBeInTheDocument();
    });

    it("negative tax with items", () => {
      itemSetup();
      fillItem(0);
      type("add-expense-new-errors-input", "-10");
      save();
      expect(screen.getByText("Tax cannot be negative.")).toBeInTheDocument();
    });

    it("negative discount", () => {
      itemSetup();
      type("add-expense-new-errors-input-2", "-10");
      save();
      expect(screen.getByText("Discount cannot be negative.")).toBeInTheDocument();
    });

    it("discount above the total", () => {
      const { store } = itemSetup();
      type("add-expense-new-errors-input-2", "600");
      save();
      expect(screen.getByText("Discount cannot exceed total amount.")).toBeInTheDocument();
      expect(ofType(store, "ADDEXPENSE")).toHaveLength(0);
    });

    it("negative tax is accepted when there are no items", () => {
      // tax only applies to the item sub total; with no items it is never checked.
      const { store } = itemSetup();
      type("add-expense-new-errors-input", "-10");
      save();
      expect(ofType(store, "ADDEXPENSE")).toHaveLength(1);
      expect(ofType(store, "ADDEXPENSE")[0].payload.expense.tax).toBe(-10);
    });
  });

  describe("submit", () => {
    it("without vendor dispatches ADDEXPENSE with the exact payload", () => {
      const { store } = setup();
      fireEvent.click(tid("add-expense-new-no-btn"));
      fillBasics();
      pick("add-expense-new-payment-method-select", 3);
      save();
      expect(ofType(store, "ADDEXPENSE")).toEqual([
        {
          type: "ADDEXPENSE",
          payload: {
            hostelId: 5,
            images: [],
            expense: {
              categoryId: 2,
              subCategory: 0,
              purchaseDate: "05-11-2026",
              count: 1,
              totalAmount: 500,
              bankId: 3,
              description: "",
              title: "",
              isVendorExpense: false,
              vendorId: 0,
              paymentStatus: "",
              paidAmount: 0,
              // no status picked: balance = total - 0
              balanceAmount: 500,
              paymentMethod: 3,
              note: "",
              transactionId: "",
              tax: 0,
              discount: 0,
              creditPeriod: 0,
              expenseItems: [{ item: "", quantity: 0, unit: "", unitPrice: 0, totalAmount: 0 }],
            },
          },
        },
      ]);
      expect(screen.getByText("Saving...")).toBeInTheDocument();
      expect(tid("add-expense-new-submit-btn")).toBeDisabled();
    });

    it("vendor + partial payment + items + attachment", () => {
      const { store } = setup();
      fillBasics({ category: 1 });
      pick("add-expense-new-sub-category-select", 11);
      type("add-expense-new-expense-title-input", "  Groceries ");
      type("add-expense-new-description-textarea", " weekly ");
      pick("add-expense-new-vendor-select", 7);
      fireEvent.click(tid("add-expense-new-payment-status-radio-Partial"));
      type("add-expense-new-paid-amount-inr-input", "200");
      pick("add-expense-new-payment-method-select", 4);
      type("add-expense-new-transaction-id-input", "TX1");
      fillItem(0, { name: " Rice " });
      const file = new File(["x"], "bill.png", { type: "image/png" });
      fireEvent.change(tid("add-expense-new-file-change-file"), { target: { files: [file] } });
      save();

      const [action] = ofType(store, "ADDEXPENSE");
      expect(action.payload.images).toEqual([file]);
      expect(action.payload.expense).toEqual({
        categoryId: 1,
        subCategory: 11,
        purchaseDate: "05-11-2026",
        count: 1,
        totalAmount: 500,
        bankId: 4,
        description: "weekly",
        title: "Groceries",
        isVendorExpense: true,
        vendorId: 7,
        paymentStatus: "Partial",
        paidAmount: 200,
        balanceAmount: 300,
        paymentMethod: 4,
        note: "",
        transactionId: "TX1",
        tax: 0,
        discount: 0,
        creditPeriod: 0,
        expenseItems: [{ item: "Rice", quantity: 2, unit: "Kg", unitPrice: 250, totalAmount: 500 }],
      });
    });

    it("pending payment drops payment fields and sends the credit period", () => {
      const { store } = setup();
      fillBasics();
      pick("add-expense-new-vendor-select", 8);
      fireEvent.click(tid("add-expense-new-payment-status-radio-Pending"));
      type("add-expense-new-credit-period-for-this-expense-input", "30");
      save();
      const { expense } = ofType(store, "ADDEXPENSE")[0].payload;
      expect(expense).toMatchObject({
        vendorId: 8,
        paymentStatus: "Pending",
        bankId: "",
        paymentMethod: "",
        paidAmount: 0,
        balanceAmount: 0,
        transactionId: "",
        // sent as the raw string, not a number
        creditPeriod: "30",
      });
    });

    it("percent discount matching the items is accepted", () => {
      const { store } = setup();
      fireEvent.click(tid("add-expense-new-no-btn"));
      fillBasics({ amount: "450" });
      pick("add-expense-new-payment-method-select", 3);
      fillItem(0); // 500
      fireEvent.click(tid("add-expense-new-discount-type-percent-btn"));
      type("add-expense-new-errors-input-2", "10");
      save();
      expect(ofType(store, "ADDEXPENSE")[0].payload.expense).toMatchObject({
        totalAmount: 450,
        discount: 10,
      });
    });
  });

  describe("edit mode", () => {
    it("shows the Edit heading but neither prefills nor sends an update", () => {
      // Suspicious: currentItem only changes the heading; there is no prefill
      // and Save still dispatches ADDEXPENSE (no update action exists here).
      const { store } = setup({
        routeState: { currentItem: { id: 99, totalAmount: 800, categoryId: 2 } },
      });
      expect(screen.getByText("Edit Expense")).toBeInTheDocument();
      expect(tid("add-expense-new-total-amount-inr-input")).toHaveValue(null);
      fireEvent.click(tid("add-expense-new-no-btn"));
      fillBasics();
      pick("add-expense-new-payment-method-select", 3);
      save();
      expect(ofType(store, "ADDEXPENSE")).toHaveLength(1);
      expect(store.dispatched.some((a) => /UPDATE/i.test(a.type))).toBe(false);
    });
  });

  describe("route state presets", () => {
    it("vendor overview preselects and locks the vendor", () => {
      setup({
        routeState: { isVendorOverViewWay: true, selectedVendorId: "7" },
        ExpenseList: { getInitializeExpenseStatusCode: 200 },
      });
      const select = selectIn("add-expense-new-vendor-select");
      expect(select.value).toBe("7");
      const beta = [...select.options].find((o) => o.textContent === "Beta");
      expect(beta.disabled).toBe(true);
      expect(tid("add-expense-new-no-btn")).toBeDisabled();
    });

    it("banking trigger preselects the overview bank as payment method", () => {
      setup({
        routeState: { isBankingWayTrigger: true },
        bankingDetails: { OverviewBankDetails: { bankId: 4 } },
      });
      expect(selectIn("add-expense-new-payment-method-select").value).toBe("4");
    });
  });

  describe("close / cancel", () => {
    it("Close goes back to the expense list", () => {
      const { store } = setup();
      fireEvent.click(tid("add-expense-new-close-btn"));
      expect(ofType(store, "REMOVE_BANK_INSUFFICIANT_FUND_ERROR")).toHaveLength(1);
      expect(navigate).toHaveBeenCalledWith("/expense/5");
    });

    it("Cancel from banking reopens the bank overview", () => {
      const { store } = setup({ routeState: { isBankingWayTrigger: true } });
      fireEvent.click(tid("add-expense-new-cancel-btn"));
      expect(ofType(store, "OPEN_BANK_OVERVIEW")).toHaveLength(1);
      expect(navigate).toHaveBeenCalledWith("/banking/5");
    });

    it("Cancel from vendor overview returns to that vendor", () => {
      setup({ routeState: { isVendorOverViewWay: true, selectedVendorId: "7" } });
      fireEvent.click(tid("add-expense-new-cancel-btn"));
      expect(navigate).toHaveBeenCalledWith("/vendor/5", {
        state: { navigateToVendorOverviewSelectedVendorId: "7" },
      });
    });
  });

  describe("server responses", () => {
    const submitValid = () => {
      fireEvent.click(tid("add-expense-new-no-btn"));
      fillBasics();
      pick("add-expense-new-payment-method-select", 3);
      save();
    };

    it("add success (201) stops loading and navigates to the list", () => {
      const { store } = setup();
      submitValid();
      expect(navigate).not.toHaveBeenCalled();
      updateState(store, buildState({ ExpenseList: { StatusCodeForAddExpenseSuccess: 201 } }));
      expect(navigate).toHaveBeenCalledWith("/expense/5");
      expect(screen.getByText("Save")).toBeInTheDocument();
      // No reset action for the status code is dispatched from this screen.
      expect(store.dispatched.some((a) => /REMOVE.*ADD|CLEAR.*EXPENSE/i.test(a.type))).toBe(false);
    });

    it("update success (200) from banking navigates to banking without reopening the overview", () => {
      const { store } = setup({ routeState: { isBankingWayTrigger: true } });
      updateState(
        store,
        buildState({ ExpenseList: { StatusCodeForUpdateExpenseSuccess: 200 } }),
      );
      expect(navigate).toHaveBeenCalledWith("/banking/5");
      expect(ofType(store, "OPEN_BANK_OVERVIEW")).toHaveLength(0);
    });

    it("success from vendor overview returns to the vendor", () => {
      setup({
        routeState: { isVendorOverViewWay: true, selectedVendorId: "8" },
        ExpenseList: { StatusCodeForAddExpenseSuccess: 201 },
      });
      expect(navigate).toHaveBeenCalledWith("/vendor/5", {
        state: { navigateToVendorOverviewSelectedVendorId: "8" },
      });
    });

    it("insufficient-fund error is shown and re-enables Save", () => {
      const { store } = setup();
      submitValid();
      expect(tid("add-expense-new-submit-btn")).toBeDisabled();
      updateState(store, buildState({ ExpenseList: { insufficiantFundError: "Insufficient balance" } }));
      expect(screen.getByText("Insufficient balance")).toBeInTheDocument();
      expect(tid("add-expense-new-submit-btn")).not.toBeDisabled();
    });

    it("network error re-enables Save and clears after 3s", () => {
      const { store } = setup();
      submitValid();
      updateState(store, buildState({ createAccount: { networkError: "Network down" } }));
      expect(tid("add-expense-new-submit-btn")).not.toBeDisabled();
      act(() => vi.advanceTimersByTime(2999));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });

    it("access restriction re-enables Save and clears after 100ms", () => {
      const { store } = setup();
      submitValid();
      updateState(store, buildState({ UsersList: { accessRestrictionError: "No access" } }));
      expect(tid("add-expense-new-submit-btn")).not.toBeDisabled();
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(1);
    });
  });
});
