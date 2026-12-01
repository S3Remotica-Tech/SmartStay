/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

// react-select -> a native <select>; values compared as strings.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled, id }) => (
    <select
      id={id}
      disabled={isDisabled}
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

vi.mock("../../../Pages/VendorFIle/VendorExpenseFilter", () => ({
  default: ({ show, handleClose, size, selectedVendorId }) =>
    show ? (
      <div data-testid="filter-stub">
        filter size {size} vendor {selectedVendorId}
        <button onClick={handleClose}>close-filter</button>
      </div>
    ) : null,
}));

vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ currentPage, totalPages, totalRecords, size, onPageChange, onSizeChange }) => (
    <div data-testid="pagination">
      <span>
        page {currentPage}/{totalPages} of {totalRecords} size {size}
      </span>
      <button onClick={() => onPageChange(2)}>next</button>
      <button onClick={() => onSizeChange(50)}>size</button>
    </div>
  ),
}));

import VendorExpenseHistory, {
  EMPTY_VENDOR_EXPENSE_FILTERS,
} from "../../../Pages/VendorFIle/VendorExpenseHistory";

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

const expenses = [
  {
    expenseId: 1,
    referenceNumber: "EXP-001",
    transactionDate: "01 Nov 2026",
    title: "Rice bags",
    categoryName: "Food",
    totalAmount: 1200,
    balanceAmount: 200,
    paymentStatus: "Partially Paid",
    expenseItems: [
      { id: 11, item: "Rice", quantity: 2, unitPrice: 25.5, totalAmount: 51 },
      { id: 12, quantity: 1, unit: "kg", unitPrice: null, totalAmount: null },
    ],
  },
  { expenseId: 2, referenceNumber: "EXP-002", transactionDate: "02 Nov 2026", totalAmount: 900, balanceAmount: 0, paymentStatus: "Full", expenseItems: [] },
  { expenseId: 3, referenceNumber: "EXP-003", transactionDate: "03 Nov 2026", title: "Gas", totalAmount: 450, balanceAmount: 450, paymentStatus: "pending" },
  { expenseId: 4, referenceNumber: "EXP-004", transactionDate: "04 Nov 2026", title: "Odd", totalAmount: 10, balanceAmount: 10, paymentStatus: "Overdue" },
  { expenseId: 5, referenceNumber: "EXP-005", transactionDate: "05 Nov 2026", title: "None", totalAmount: 20, balanceAmount: 20 },
  { expenseId: 6, referenceNumber: "EXP-006", transactionDate: "06 Nov 2026", title: "Paid one", totalAmount: 30, balanceAmount: 0, paymentStatus: "paid" },
];

const filterOptions = {
  status: [
    { type: "PAID", name: "Paid" },
    { type: "PENDING", name: "Pending" },
  ],
  category: [{ type: 5, name: "Groceries" }],
};

const buildState = ({
  list = { expenses, filterOptions, currentPage: 1, totalPages: 3, totalExpenses: 25 },
  filters = { ...EMPTY_VENDOR_EXPENSE_FILTERS },
  status,
  flags,
} = {}) => ({
  ...permissionState("Expense", flags),
  ComplianceList: {
    vendorOverviewExpenseList: list,
    vendorExpenseFilters: filters,
    vendorOverviewExpenseListStatus: status,
  },
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (stateOpts = {}, vendorId = "v1") =>
  renderWithStore(<VendorExpenseHistory selectedVendorId={vendorId} />, {
    preloadedState: buildState(stateOpts),
  });

const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const loads = (store) => ofType(store, "VENDOR_OVERVIEW_EXPENSE_SAGA");
const tick = (ms = 500) => act(() => vi.advanceTimersByTime(ms));
const statusSelect = () => within(screen.getByTestId("vendor-expense-history-statusselect-select")).getByRole("combobox");
const categorySelect = () =>
  within(screen.getByTestId("vendor-expense-history-categoryselect-select")).getByRole("combobox");
const searchInput = () => screen.getByTestId("vendor-expense-history-search-by-title-input");
const filterButton = () => screen.getByTestId("vendor-expense-history-action");

const basePayload = {
  vendorId: "v1",
  page: 1,
  size: 10,
  search: "",
  paymentStatus: "",
  categoryId: "",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
};

let innerWidth;
beforeEach(() => {
  innerWidth = window.innerWidth;
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = innerWidth;
});

describe("VendorExpenseHistory - initial load", () => {
  it("requests the vendor's expenses after the 500ms debounce", () => {
    const { store } = setup();
    expect(loads(store)).toHaveLength(0);
    tick(499);
    expect(loads(store)).toHaveLength(0);
    tick(1);
    expect(loads(store)).toEqual([{ type: "VENDOR_OVERVIEW_EXPENSE_SAGA", payload: basePayload }]);
  });

  it("uses page size 20 on wide screens", () => {
    window.innerWidth = 1440;
    const { store } = setup();
    tick();
    expect(loads(store)[0].payload.size).toBe(20);
  });

  it("includes date/amount/search filters already in the store", () => {
    const { store } = setup({
      filters: { ...EMPTY_VENDOR_EXPENSE_FILTERS, search: "abc", startDate: "2026-11-01", endDate: "2026-11-30", minAmount: 100, maxAmount: 500 },
    });
    tick();
    expect(loads(store)[0].payload).toEqual({
      ...basePayload,
      search: "abc",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      minAmount: 100,
      maxAmount: 500,
    });
  });

  it("does not request without a vendor id", () => {
    const { store } = setup({}, null);
    tick(1000);
    expect(loads(store)).toHaveLength(0);
  });

  it("does not repeat an identical request", () => {
    const { store } = setup();
    tick();
    fireEvent.change(searchInput(), { target: { value: "x" } });
    fireEvent.change(searchInput(), { target: { value: "" } });
    tick();
    expect(loads(store)).toHaveLength(1);
  });

  it("does not reload when only the store filters change", () => {
    const { store } = setup();
    tick();
    updateState(store, buildState({ filters: { ...EMPTY_VENDOR_EXPENSE_FILTERS, minAmount: 10 } }));
    tick();
    // the request effect does not depend on expenseFilters (VendorExpenseHistory.jsx:305)
    expect(loads(store)).toHaveLength(1);
  });

  it("clears the shared filters on unmount", () => {
    const { store, unmount } = setup();
    unmount();
    expect(store.dispatched.at(-1)).toEqual({
      type: "SET_VENDOR_EXPENSE_FILTERS",
      payload: { ...EMPTY_VENDOR_EXPENSE_FILTERS },
    });
  });
});

describe("VendorExpenseHistory - search and selects", () => {
  it("search updates the filters immediately and reloads once after the debounce", () => {
    const { store } = setup();
    tick();
    fireEvent.change(searchInput(), { target: { value: "r" } });
    tick(200);
    fireEvent.change(searchInput(), { target: { value: "ri" } });
    expect(ofType(store, "SET_VENDOR_EXPENSE_FILTERS").map((a) => a.payload)).toEqual([{ search: "r" }, { search: "ri" }]);
    tick(499);
    expect(loads(store)).toHaveLength(1);
    tick(1);
    expect(loads(store)).toHaveLength(2);
    expect(loads(store)[1].payload).toEqual({ ...basePayload, search: "ri" });
  });

  it("builds status and category options from the response", () => {
    setup();
    const labels = (el) => within(el).getAllByRole("option").map((o) => o.textContent);
    expect(labels(statusSelect())).toEqual(["--", "All", "Paid", "Pending"]);
    expect(labels(categorySelect())).toEqual(["--", "All", "Groceries"]);
    expect(statusSelect()).toHaveValue("ALL");
    expect(categorySelect()).toHaveValue("ALL");
  });

  it("status select stores the label and reloads page 1 with the status", () => {
    const { store } = setup();
    tick();
    fireEvent.click(screen.getByText("next"));
    tick();
    fireEvent.change(statusSelect(), { target: { value: "PAID" } });
    expect(store.dispatched.at(-1)).toEqual({
      type: "SET_VENDOR_EXPENSE_FILTERS",
      payload: { paymentStatus: "PAID", paymentStatusLabel: "Paid" },
    });
    tick();
    expect(loads(store).at(-1).payload).toEqual({ ...basePayload, paymentStatus: "PAID" });
  });

  it.each([["ALL"], [""]])("status '%s' clears the status filter", (v) => {
    const { store } = setup();
    fireEvent.change(statusSelect(), { target: { value: "PENDING" } });
    fireEvent.change(statusSelect(), { target: { value: v } });
    expect(store.dispatched.at(-1)).toEqual({
      type: "SET_VENDOR_EXPENSE_FILTERS",
      payload: { paymentStatus: "", paymentStatusLabel: "" },
    });
    expect(statusSelect()).toHaveValue("ALL");
  });

  it("category select stores the name and reloads with the category id", () => {
    const { store } = setup();
    tick();
    fireEvent.change(categorySelect(), { target: { value: "5" } });
    expect(store.dispatched.at(-1)).toEqual({
      type: "SET_VENDOR_EXPENSE_FILTERS",
      payload: { categoryId: 5, categoryName: "Groceries" },
    });
    tick();
    expect(loads(store).at(-1).payload).toEqual({ ...basePayload, categoryId: 5 });
    fireEvent.change(categorySelect(), { target: { value: "ALL" } });
    expect(store.dispatched.at(-1).payload).toEqual({ categoryId: "", categoryName: "" });
  });
});

describe("VendorExpenseHistory - filter drawer and chips", () => {
  it("opens the filter drawer with the size and vendor", () => {
    setup();
    expect(screen.queryByTestId("filter-stub")).not.toBeInTheDocument();
    fireEvent.click(filterButton());
    expect(screen.getByTestId("filter-stub")).toHaveTextContent("filter size 10 vendor v1");
  });

  it("closing the drawer from inside re-opens it (click bubbles to the opener)", () => {
    setup();
    fireEvent.click(filterButton());
    fireEvent.click(screen.getByText("close-filter"));
    // VendorExpenseFilter is rendered inside the opener div (VendorExpenseHistory.jsx:346-367),
    // so its handleClose is immediately undone by the parent's onClick.
    expect(screen.getByTestId("filter-stub")).toBeInTheDocument();
  });

  it("closes the drawer and clears the status after a 200 list response", () => {
    const { store } = setup();
    fireEvent.click(filterButton());
    updateState(store, buildState({ status: 200 }));
    expect(screen.queryByTestId("filter-stub")).not.toBeInTheDocument();
    expect(ofType(store, "REMOVE_VENDOR_OVERVIEW_EXPENSE_LIST")).toHaveLength(0);
    tick(100);
    expect(ofType(store, "REMOVE_VENDOR_OVERVIEW_EXPENSE_LIST")).toHaveLength(1);
  });

  it("shows no chips or Reset with empty filters", () => {
    setup();
    expect(screen.queryByTestId("vendor-expense-history-reset-action")).not.toBeInTheDocument();
  });

  it("shows a chip for each active filter", () => {
    setup({
      filters: {
        search: "rice",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        paymentStatus: "PAID",
        paymentStatusLabel: "Paid",
        categoryId: 5,
        categoryName: "Groceries",
        minAmount: 0,
        maxAmount: 900,
      },
    });
    expect(screen.getByText("Search :")).toBeInTheDocument();
    expect(screen.getByText("rice")).toBeInTheDocument();
    expect(screen.getByText("Date :")).toBeInTheDocument();
    expect(screen.getByText("2026-11-01 to 2026-11-30")).toBeInTheDocument();
    expect(screen.getByText("Payment Status :")).toBeInTheDocument();
    expect(screen.getByText("Category :")).toBeInTheDocument();
    expect(screen.getByText("Groceries", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Min :").querySelector("span")).toHaveTextContent("0");
    expect(screen.getByText("Max :").querySelector("span")).toHaveTextContent("900");
  });

  it("needs both dates for the date chip", () => {
    setup({ filters: { ...EMPTY_VENDOR_EXPENSE_FILTERS, startDate: "2026-11-01" } });
    expect(screen.queryByText("Date :")).not.toBeInTheDocument();
  });

  it("crashes when the store has no filters object", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // f?.minAmount is undefined, which passes `!== "" && !== null`, then `f.minAmount` throws
    // (VendorExpenseHistory.jsx:235-236). Latent: the reducer seeds vendorExpenseFilters.
    expect(() => setup({ filters: null })).toThrow(/minAmount/);
  });

  it("chips follow store updates", () => {
    const { store } = setup();
    updateState(store, buildState({ filters: { ...EMPTY_VENDOR_EXPENSE_FILTERS, search: "gas" } }));
    expect(screen.getByText("Search :")).toBeInTheDocument();
  });

  it("Reset clears the filters, reloads page 1 and the debounce then fires a second load", () => {
    const { store } = setup({ filters: { ...EMPTY_VENDOR_EXPENSE_FILTERS, search: "gas" } });
    tick();
    fireEvent.change(statusSelect(), { target: { value: "PAID" } });
    fireEvent.change(searchInput(), { target: { value: "gas2" } });
    tick();
    const before = loads(store).length;
    fireEvent.click(screen.getByTestId("vendor-expense-history-reset-action"));
    expect(store.dispatched.slice(-2)).toEqual([
      { type: "SET_VENDOR_EXPENSE_FILTERS", payload: { ...EMPTY_VENDOR_EXPENSE_FILTERS } },
      {
        type: "VENDOR_OVERVIEW_EXPENSE_SAGA",
        payload: { vendorId: "v1", ...EMPTY_VENDOR_EXPENSE_FILTERS, page: 1, size: 10 },
      },
    ]);
    expect(searchInput()).toHaveValue("");
    expect(statusSelect()).toHaveValue("ALL");
    tick();
    // Reset sets status/category to "" -> the debounced effect also fires (duplicate request),
    // and it still reads the stale store search "gas" since the static store wasn't cleared.
    expect(loads(store)).toHaveLength(before + 2);
    expect(loads(store).at(-1).payload).toEqual({ ...basePayload, search: "gas" });
  });
});

describe("VendorExpenseHistory - rows", () => {
  it("renders the rows with fallbacks and amounts", () => {
    setup();
    expect(screen.getByText("EXP-001")).toBeInTheDocument();
    expect(screen.getByText("01 Nov 2026")).toBeInTheDocument();
    expect(screen.getByText("Rice bags")).toBeInTheDocument();
    expect(screen.getByText("Food")).toBeInTheDocument();
    expect(screen.getByText("₹ 1200")).toBeInTheDocument();
    expect(screen.getByText("₹ 200")).toBeInTheDocument();
    const row2 = screen.getByText("EXP-002").closest("tr");
    expect(within(row2).getAllByText("-")).toHaveLength(2); // title + category
  });

  it("maps payment statuses to pills", () => {
    setup();
    const pill = (ref) => within(screen.getByText(ref).closest("tr")).getAllByRole("cell")[6];
    expect(pill("EXP-001")).toHaveTextContent("Partially Paid");
    expect(pill("EXP-002")).toHaveTextContent("Paid"); // "Full"
    expect(pill("EXP-003")).toHaveTextContent("Pending");
    expect(pill("EXP-004")).toHaveTextContent("Overdue"); // unknown -> raw
    expect(pill("EXP-005")).toHaveTextContent("-");
    expect(pill("EXP-006")).toHaveTextContent("Paid");
  });

  it("expands one expense at a time to show its items", () => {
    setup();
    fireEvent.click(screen.getByTestId("vendor-expense-history-toggle-expense-btn-1"));
    expect(screen.getByText("ITEM DETAILS")).toBeInTheDocument();
    expect(screen.getByText("Rice")).toBeInTheDocument();
    expect(screen.getByText("₹ 25.50")).toBeInTheDocument();
    expect(screen.getByText("₹ 51.00")).toBeInTheDocument();
    const item2 = screen.getByText("kg").closest("tr");
    expect(within(item2).getByText("-")).toBeInTheDocument();
    expect(within(item2).getAllByText("₹ 0.00")).toHaveLength(2);

    fireEvent.click(screen.getByTestId("vendor-expense-history-toggle-expense-btn-2"));
    expect(screen.queryByText("Rice")).not.toBeInTheDocument();
    expect(screen.getByText("No item details available")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("vendor-expense-history-toggle-expense-btn-2"));
    expect(screen.queryByText("No item details available")).not.toBeInTheDocument();
  });

  it("shows 'No item details' when items are missing", () => {
    setup();
    fireEvent.click(screen.getByTestId("vendor-expense-history-toggle-expense-btn-3"));
    expect(screen.getByText("No item details available")).toBeInTheDocument();
  });

  it("shows the empty state without pagination", () => {
    setup({ list: { expenses: [], filterOptions } });
    expect(screen.getByText("No Vendor Expense History found yet")).toBeInTheDocument();
    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    expect(screen.queryByText("DATE")).not.toBeInTheDocument();
  });

  it("shows the empty state with no list at all", () => {
    setup({ list: null });
    expect(screen.getByText("No Vendor Expense History found yet")).toBeInTheDocument();
    expect(within(statusSelect()).getAllByRole("option")).toHaveLength(2);
  });
});

describe("VendorExpenseHistory - pagination", () => {
  it("passes the paging info from the response", () => {
    setup();
    expect(screen.getByTestId("pagination")).toHaveTextContent("page 1/3 of 25 size 10");
  });

  it("defaults the paging info", () => {
    setup({ list: { expenses } });
    expect(screen.getByTestId("pagination")).toHaveTextContent("page 1/1 of 0 size 10");
  });

  it("page and size changes reload after the debounce", () => {
    const { store } = setup();
    tick();
    fireEvent.click(screen.getByText("next"));
    tick();
    expect(loads(store).at(-1).payload).toEqual({ ...basePayload, page: 2 });
    fireEvent.click(screen.getByText("size"));
    tick();
    // a size change keeps the current page
    expect(loads(store).at(-1).payload).toEqual({ ...basePayload, page: 2, size: 50 });
  });

  it("typing a search goes back to page 1", () => {
    const { store } = setup();
    tick();
    fireEvent.click(screen.getByText("next"));
    tick();
    fireEvent.change(searchInput(), { target: { value: "gas" } });
    tick();
    expect(loads(store).at(-1).payload).toEqual({ ...basePayload, search: "gas", page: 1 });
  });
});

describe("VendorExpenseHistory - permissions", () => {
  it("without Expense read permission the controls are disabled and the drawer won't open", () => {
    const { store } = setup({ flags: { canRead: false } });
    expect(statusSelect()).toBeDisabled();
    expect(categorySelect()).toBeDisabled();
    expect(searchInput()).toBeDisabled();
    fireEvent.click(filterButton());
    expect(screen.queryByTestId("filter-stub")).not.toBeInTheDocument();
    tick();
    // the list is still requested and shown regardless of permission
    expect(loads(store)).toHaveLength(1);
    expect(screen.getByText("EXP-001")).toBeInTheDocument();
  });

  it("with read permission the controls are enabled", () => {
    setup();
    expect(statusSelect()).not.toBeDisabled();
    expect(searchInput()).not.toBeDisabled();
  });
});
