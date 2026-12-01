/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, within } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("react-datepicker/dist/react-datepicker.css", () => ({}));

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
        <option key={`${o.value}-${o.label}`} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

// Children are tested in their own files; each stub shows its plain props as
// JSON and turns every function prop into a button.
const { stub } = vi.hoisted(() => ({
  stub: (id) => ({
    default: (props) => {
      const plain = {};
      const fns = [];
      Object.entries(props).forEach(([k, v]) => (typeof v === "function" ? fns.push(k) : (plain[k] = v)));
      return (
        <div data-testid={id} data-props={JSON.stringify(plain)}>
          {fns.map((k) => (
            <button key={k} data-testid={`${id}-${k}`} onClick={() => props[k]()}>
              {k}
            </button>
          ))}
        </div>
      );
    },
  }),
}));
vi.mock("../../../Pages/ExpenseFile/ExpenseFilter", () => stub("expense-filter"));
vi.mock("../../../Pages/ExpenseFile/ExpenseSettlement", () => stub("expense-settlement"));
vi.mock("../../../Pages/ExpenseFile/ExpenseOverview", () => stub("expense-overview"));
vi.mock("../../../Pages/ExpenseFile/DeleteExpense", () => stub("delete-expense"));
vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ currentPage, totalPages, totalRecords, size, onPageChange, onSizeChange }) => (
    <div data-testid="api-pagination">
      {`page ${currentPage}/${totalPages} of ${totalRecords} size ${size}`}
      <button data-testid="api-pagination-page-2" onClick={() => onPageChange(2)}>
        p2
      </button>
      <button data-testid="api-pagination-size-50" onClick={() => onSizeChange(50)}>
        s50
      </button>
    </div>
  ),
}));

import { toast } from "react-toastify";
import Expenses from "../../../Pages/ExpenseFile/ExpenseNew";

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
  Element.prototype.scrollIntoView = vi.fn();
});

const expenseList = {
  totalExpenses: 2,
  currentPage: 1,
  totalPages: 3,
  expenseSummary: {
    totalExpenseAmount: 125000,
    totalPaidAmount: 2500,
    totalUnPaidAmount: 500,
    totalPartialPaidAmount: 0,
  },
  filterOptions: {
    category: [{ type: "c1", name: "Maintenance" }],
    status: [
      { type: "Full", name: "Paid" },
      { type: "Pending", name: "Unpaid" },
    ],
  },
  tableHeaders: [
    "Expense No",
    "Title",
    "Date",
    "Category",
    "Vendor",
    "Status",
    "Total Amount",
    "Paid Amount",
    "Balance Amount",
    "Payment Mode",
  ],
  expenses: [
    ["EXP-1", "Plumbing", "01/11/2026", "Maintenance", "Ravi Traders", "Partial", 2000, 1500, 500, "Cash", { expenseId: 11, status: "active" }],
    ["EXP-2", "Power", "02/11/2026", "Utilities", null, "Full", 1000, 1000, 0, "UPI", { expenseId: 12 }],
  ],
  columnList: [
    { fieldName: "Expense No", selected: true },
    { fieldName: "Title", selected: true },
    { fieldName: "Date", selected: true },
    { fieldName: "Category", selected: true },
    { fieldName: "Vendor", selected: true },
    { fieldName: "Status", selected: true },
    { fieldName: "Total Amount", selected: true },
    { fieldName: "Paid Amount", selected: true },
    { fieldName: "Balance Amount", selected: true },
    { fieldName: "Created By", selected: true },
    { fieldName: "Payment Mode", selected: false },
  ],
};

const withData = { getExpenseStatusCode: 200, expenseList };

const buildState = ({
  perms = {},
  subscriptionActive = true,
  hostelId = "h1",
  ExpenseList: el = {},
  UsersList: ul = {},
  createAccount = {},
} = {}) => {
  const p = permissionState(
    "Expense",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscriptionActive,
  );
  return {
    login: { selectedHostel_Id: hostelId },
    ExpenseList: { expenseFilters: {}, ...el },
    UsersList: { ...p.UsersList, ...ul },
    AssetList: p.AssetList,
    createAccount,
  };
};

// Swap the store state in place (the page reads status codes from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (stateOpts = {}) => renderWithStore(<Expenses />, { preloadedState: buildState(stateOpts) });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const lastOf = (store, type) => ofType(store, type).at(-1);
const propsOf = (id) => JSON.parse(screen.getByTestId(id).getAttribute("data-props"));
const categorySelect = () => within(screen.getByTestId("expense-new-statusselect-select")).getByRole("combobox");
const statusSelect = () =>
  within(screen.getByTestId("expense-new-payment-status-filter-select")).getByRole("combobox");
const openDots = (i = 0) => fireEvent.click(screen.getByTestId(`expense-new-action-3-${i}`));

const blankFilters = {
  search: "",
  categoryId: "",
  categoryLabel: "",
  subCategoryId: "",
  subCategoryLabel: "",
  paymentMode: "",
  paymentModeLabel: "",
  createdBy: "",
  createdByLabel: "",
  period: "",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
  vendorId: "",
  vendorName: "",
  paymentStatus: "",
};

const originalWidth = window.innerWidth;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {}); // the page logs chips/filters on every render
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = originalWidth;
});

describe("Expenses list page (ExpenseNew)", () => {
  describe("initial load", () => {
    it("dispatches EXPENSELIST once with hostel, page 1, size 10 and empty search", () => {
      const { store } = setup();
      expect(ofType(store, "EXPENSELIST")).toHaveLength(1);
      expect(ofType(store, "EXPENSELIST")[0].payload).toEqual({
        hostelId: "h1",
        page: 1,
        size: 10,
        name: "",
        search: "",
        paymentStatus: undefined,
        categoryId: "",
      });
      expect(store.dispatched).toContainEqual({
        type: "SET_EXPENSE_FILTERS",
        payload: { search: "", paymentStatus: undefined, categoryId: "" },
      });
    });

    it("uses page size 20 on wide screens (>= 1440px)", () => {
      window.innerWidth = 1440;
      const { store } = setup();
      expect(lastOf(store, "EXPENSELIST").payload.size).toBe(20);
    });

    it("spreads the stored filters into the request", () => {
      const { store } = setup({
        ExpenseList: { expenseFilters: { vendorId: "v9", paymentStatus: "Pending", categoryId: "c7" } },
      });
      expect(lastOf(store, "EXPENSELIST").payload).toEqual({
        vendorId: "v9",
        hostelId: "h1",
        page: 1,
        size: 10,
        name: "",
        search: "",
        paymentStatus: "Pending",
        categoryId: "c7",
      });
    });

    // Current behaviour: a stored search is overwritten by the (empty) search box,
    // so the request and the stored filters lose it even though its chip is shown.
    it("a stored search is replaced by the empty search box", () => {
      const { store } = setup({ ExpenseList: { expenseFilters: { search: "pipe" } } });
      expect(lastOf(store, "EXPENSELIST").payload.search).toBe("");
      expect(lastOf(store, "SET_EXPENSE_FILTERS").payload.search).toBe("");
      expect(screen.getByText("pipe")).toBeInTheDocument();
    });

    it("does not load without a selected hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(ofType(store, "EXPENSELIST")).toHaveLength(0);
    });

    it("clears the stored filters on unmount", () => {
      const { store, unmount } = setup();
      unmount();
      expect(lastOf(store, "SET_EXPENSE_FILTERS")).toEqual({ type: "SET_EXPENSE_FILTERS", payload: blankFilters });
    });

    it("reloads (page 1) for a new hostel", () => {
      const { store } = setup();
      updateState(store, buildState({ hostelId: "h2" }));
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ hostelId: "h2", page: 1, size: 10 });
    });

    // Current behaviour: the page reset runs in an effect, so switching hostel
    // while on page 2 first sends a page-2 request for the new hostel.
    it("switching hostel on page 2 sends a page-2 request before the page-1 one", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      updateState(store, buildState({ hostelId: "h2", ExpenseList: withData }));
      const h2 = ofType(store, "EXPENSELIST").filter((a) => a.payload.hostelId === "h2");
      expect(h2.map((a) => a.payload.page)).toEqual([2, 1]);
    });
  });

  describe("rendering", () => {
    it("shows the title, search box and Add Expense", () => {
      setup();
      expect(screen.getByText("Expenses")).toBeInTheDocument();
      expect(screen.getByTestId("expense-new-search-by-title-input")).toBeEnabled();
      expect(screen.getByTestId("expense-new-add-expense-btn")).toBeEnabled();
    });

    it("shows zeroed stat cards before data arrives", () => {
      setup();
      ["Total Expenses", "Total Expense Amount", "Paid", "Unpaid (Credit)", "Partially Paid"].forEach((l) =>
        expect(screen.getByText(l)).toBeInTheDocument(),
      );
      expect(screen.getByText("0")).toBeInTheDocument();
      expect(screen.getAllByText("₹0")).toHaveLength(4);
    });

    it("shows the stat cards from the response (en-IN grouping)", () => {
      setup({ ExpenseList: withData });
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("₹1,25,000")).toBeInTheDocument();
      expect(screen.getByText("₹2,500")).toBeInTheDocument();
      expect(screen.getAllByText("₹500")).toHaveLength(2); // Unpaid card + row 0 balance
      expect(screen.getAllByText("₹0")).toHaveLength(2); // Partially Paid card + row 1 balance
    });

    it("renders the selected columns only, plus Action", () => {
      setup({ ExpenseList: withData });
      [
        "Expense No",
        "Title",
        "Date",
        "Category",
        "Vendor",
        "Status",
        "Total Amount",
        "Paid Amount",
        "Balance Amount",
        "Created By",
        "Action",
      ].forEach((h) => expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument());
      expect(screen.queryByRole("columnheader", { name: "Payment Mode" })).not.toBeInTheDocument();
    });

    it("maps each row's values by header and formats amounts", () => {
      setup({ ExpenseList: withData });
      const row = screen.getByTestId("expense-new-action-2-0");
      expect(within(row).getAllByText("EXP-1")).toHaveLength(2); // cell + hover tooltip
      expect(within(row).getByText("Plumbing")).toBeInTheDocument();
      expect(within(row).getByText("01/11/2026")).toBeInTheDocument();
      expect(within(row).getByText("Maintenance")).toBeInTheDocument();
      expect(within(row).getByText("Ravi Traders")).toBeInTheDocument();
      expect(within(row).getByText("₹2000")).toBeInTheDocument();
      expect(within(row).getByText("₹1500")).toBeInTheDocument();
      expect(within(row).getByText("₹500")).toBeInTheDocument();
      expect(within(row).queryByText("Cash")).not.toBeInTheDocument(); // Payment Mode hidden
    });

    it("shows '-' for null values and for columns with no mapped key", () => {
      setup({ ExpenseList: withData });
      const row = screen.getByTestId("expense-new-action-2-1");
      // Vendor is null, "Created By" is not in headerKeyMap.
      expect(within(row).getAllByText("-")).toHaveLength(2);
    });

    it("colours the status pill", () => {
      setup({ ExpenseList: withData });
      expect(within(screen.getByTestId("expense-new-action-2-0")).getByText("Partial")).toHaveStyle({
        backgroundColor: "#FFF4E5",
      });
      expect(within(screen.getByTestId("expense-new-action-2-1")).getByText("Full")).toHaveStyle({
        backgroundColor: "#EFFFF2",
      });
    });

    it("passes the pagination figures to ApiPagination", () => {
      setup({ ExpenseList: withData });
      expect(screen.getByTestId("api-pagination")).toHaveTextContent("page 1/3 of 2 size 10");
    });

    it("clears the list status code after 1s", () => {
      const { store } = setup({ ExpenseList: withData });
      act(() => vi.advanceTimersByTime(999));
      expect(ofType(store, "CLEAR_EXPENSE_SATUS_CODE")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_EXPENSE_SATUS_CODE")).toHaveLength(1);
    });

    it("ignores the expense list until the status code is 200", () => {
      setup({ ExpenseList: { expenseList } });
      expect(screen.queryByTestId("expense-new-action-2-0")).not.toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    it("shows 'No Data Found' without pagination when there are no rows", () => {
      setup();
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Expense found yet")).toBeInTheDocument();
      expect(screen.queryByTestId("api-pagination")).not.toBeInTheDocument();
    });

    it("no-data status (201) empties the table and clears the code after 1s", () => {
      const { store } = setup({ ExpenseList: withData });
      updateState(store, buildState({ ExpenseList: { nodataGetExpenseStatusCode: 201 } }));
      expect(screen.queryByTestId("expense-new-action-2-0")).not.toBeInTheDocument();
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1000));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NOEXPENSEdATA" });
    });

    it("while searching shows 'No Search Results Found' with Clear Search", () => {
      setup();
      fireEvent.change(screen.getByTestId("expense-new-search-by-title-input"), { target: { value: "zz" } });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    });

    it("Clear Search empties the box and resets filters", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("expense-new-search-by-title-input"), { target: { value: "zz" } });
      fireEvent.click(screen.getByTestId("no-data-message-clear-search-btn"));
      expect(screen.getByTestId("expense-new-search-by-title-input")).toHaveValue("");
      expect(store.dispatched).toContainEqual({ type: "SET_EXPENSE_FILTERS", payload: blankFilters });
      expect(lastOf(store, "EXPENSELIST")).toEqual({
        type: "EXPENSELIST",
        payload: { hostelId: "h1", page: 1, size: 10 },
      });
    });
  });

  describe("permissions (module 'Expense')", () => {
    it("without read access shows Permission Restricted and disables search", () => {
      setup({ perms: { canRead: false }, ExpenseList: withData });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByTestId("expense-new-action-2-0")).not.toBeInTheDocument();
      expect(screen.getByTestId("expense-new-search-by-title-input")).toBeDisabled();
    });

    // Current behaviour: the list request is sent even without read access.
    it("still requests the list without read access", () => {
      const { store } = setup({ perms: { canRead: false } });
      expect(ofType(store, "EXPENSELIST")).toHaveLength(1);
    });

    it("without write access disables Add Expense", () => {
      setup({ perms: { canWrite: false } });
      expect(screen.getByTestId("expense-new-add-expense-btn")).toBeDisabled();
    });

    it("an inactive subscription disables Add Expense but keeps the list readable", () => {
      setup({ subscriptionActive: false, ExpenseList: withData });
      expect(screen.getByTestId("expense-new-add-expense-btn")).toBeDisabled();
      expect(screen.getByTestId("expense-new-action-2-0")).toBeInTheDocument();
    });
  });

  describe("Add Expense", () => {
    it("navigates to the add-expense route for the hostel", () => {
      setup();
      fireEvent.click(screen.getByTestId("expense-new-add-expense-btn"));
      expect(navigate).toHaveBeenCalledWith("/add-expense/h1", { state: { currentItem: "" } });
    });

    it("without a hostel shows an error toast instead", () => {
      setup({ hostelId: "" });
      fireEvent.click(screen.getByTestId("expense-new-add-expense-btn"));
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a hostel before adding expense information.",
        expect.any(Object),
      );
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe("search", () => {
    it("debounces the search by 1.5s, then reloads with name/search", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("expense-new-search-by-title-input"), { target: { value: "rent" } });
      act(() => vi.advanceTimersByTime(1499));
      expect(ofType(store, "EXPENSELIST")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "EXPENSELIST")).toHaveLength(2);
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ page: 1, name: "rent", search: "rent" });
      expect(lastOf(store, "SET_EXPENSE_FILTERS").payload).toMatchObject({ search: "rent" });
    });

    it("only the last value typed within the window is sent", () => {
      const { store } = setup();
      const input = screen.getByTestId("expense-new-search-by-title-input");
      fireEvent.change(input, { target: { value: "re" } });
      act(() => vi.advanceTimersByTime(1000));
      fireEvent.change(input, { target: { value: "rent" } });
      act(() => vi.advanceTimersByTime(1500));
      expect(ofType(store, "EXPENSELIST").map((a) => a.payload.search)).toEqual(["", "rent"]);
    });

    // Current behaviour: the page only resets to 1 when the store holds filters,
    // so searching from page 2 keeps requesting page 2.
    it("searching from page 2 keeps page 2", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      fireEvent.change(screen.getByTestId("expense-new-search-by-title-input"), { target: { value: "rent" } });
      act(() => vi.advanceTimersByTime(1500));
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ page: 2, search: "rent" });
    });

    it("searching from page 2 resets to page 1 when the store has filters", () => {
      const { store } = setup({ ExpenseList: { ...withData, expenseFilters: { vendorId: "v1" } } });
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      fireEvent.change(screen.getByTestId("expense-new-search-by-title-input"), { target: { value: "rent" } });
      act(() => vi.advanceTimersByTime(1500));
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ page: 1, search: "rent", vendorId: "v1" });
    });
  });

  describe("quick filters", () => {
    it("lists 'All' plus the response's categories and statuses", () => {
      setup({ ExpenseList: withData });
      expect(within(categorySelect()).getByRole("option", { name: "Maintenance" })).toBeInTheDocument();
      expect(within(categorySelect()).getByRole("option", { name: "All" })).toBeInTheDocument();
      expect(within(statusSelect()).getByRole("option", { name: "Unpaid" })).toBeInTheDocument();
    });

    it("category: stores the label and reloads with categoryId", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.change(categorySelect(), { target: { value: "c1" } });
      expect(store.dispatched).toContainEqual({
        type: "SET_EXPENSE_FILTERS",
        payload: { categoryLabel: "Maintenance" },
      });
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ categoryId: "c1", page: 1 });
      expect(lastOf(store, "SET_EXPENSE_FILTERS").payload).toMatchObject({ categoryId: "c1" });
      expect(String(categorySelect().value)).toBe("c1");
    });

    it("payment status: stores and reloads with paymentStatus", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.change(statusSelect(), { target: { value: "Pending" } });
      expect(store.dispatched).toContainEqual({
        type: "SET_EXPENSE_FILTERS",
        payload: { paymentStatus: "Pending" },
      });
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ paymentStatus: "Pending" });
      expect(String(statusSelect().value)).toBe("Pending");
    });

    it("a stat card's filter icon reloads with its payment status", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("expense-new-selected-bill-status-icon-2")); // Paid
      expect(lastOf(store, "EXPENSELIST").payload.paymentStatus).toBe("Full");
      fireEvent.click(screen.getByTestId("expense-new-selected-bill-status-icon-3")); // Unpaid
      expect(lastOf(store, "EXPENSELIST").payload.paymentStatus).toBe("Pending");
      fireEvent.click(screen.getByTestId("expense-new-selected-bill-status-icon-4")); // Partial
      expect(lastOf(store, "EXPENSELIST").payload.paymentStatus).toBe("Partial");
    });

    it("'Total Expenses' icon falls back to the stored payment status", () => {
      const { store } = setup({ ExpenseList: { ...withData, expenseFilters: { paymentStatus: "Pending" } } });
      fireEvent.click(screen.getByTestId("expense-new-selected-bill-status-icon-2"));
      fireEvent.click(screen.getByTestId("expense-new-selected-bill-status-icon-0"));
      expect(lastOf(store, "EXPENSELIST").payload.paymentStatus).toBe("Pending");
    });
  });

  describe("advanced filter drawer", () => {
    it("the filter icon opens ExpenseFilter with page and size", () => {
      setup();
      fireEvent.click(screen.getByTestId("expense-new-icon"));
      expect(propsOf("expense-filter")).toEqual({ show: true, size: 10, page: 1 });
      fireEvent.click(screen.getByTestId("expense-filter-handleClose"));
      expect(screen.queryByTestId("expense-filter")).not.toBeInTheDocument();
    });

    it("closes when a new list arrives (status 200)", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("expense-new-icon"));
      updateState(store, buildState({ ExpenseList: { expenseList } }));
      expect(screen.getByTestId("expense-filter")).toBeInTheDocument();
      updateState(store, buildState({ ExpenseList: withData }));
      expect(screen.queryByTestId("expense-filter")).not.toBeInTheDocument();
    });
  });

  describe("filter chips", () => {
    const filters = {
      search: "pipe",
      categoryLabel: ["A", "B"],
      subCategoryLabel: "Tap",
      vendorName: "Ravi",
      paymentModeLabel: "Cash",
      createdByLabel: "Admin",
      paymentStatus: "Full",
      period: "This Month",
      startDate: "01/11/2026",
      endDate: "30/11/2026",
      minAmount: 0,
      maxAmount: 500,
    };

    it("shows one chip per stored filter", () => {
      setup({ ExpenseList: { expenseFilters: filters } });
      [
        "Expense Title :",
        "Category :",
        "Sub Category :",
        "Vendor :",
        "Payment Mode :",
        "Created By :",
        "Payment Status :",
        "Period :",
        "Date :",
        "Min Amount :",
        "Max Amount :",
      ].forEach((l) => expect(screen.getByText(l)).toBeInTheDocument());
      expect(screen.getByText("A, B")).toBeInTheDocument();
      expect(screen.getByText("01/11/2026 - 30/11/2026")).toBeInTheDocument();
      expect(screen.getByText("₹ 0")).toBeInTheDocument(); // 0 still counts
      expect(screen.getByText("₹ 500")).toBeInTheDocument();
    });

    it("no Date chip unless both dates are set", () => {
      setup({ ExpenseList: { expenseFilters: { startDate: "01/11/2026" } } });
      expect(screen.queryByText("Date :")).not.toBeInTheDocument();
      expect(screen.queryByTestId("expense-new-reset-action")).not.toBeInTheDocument();
    });

    it("Reset clears the filters and reloads without filters", () => {
      const { store } = setup({ ExpenseList: { expenseFilters: filters } });
      fireEvent.click(screen.getByTestId("expense-new-reset-action"));
      expect(store.dispatched).toContainEqual({ type: "SET_EXPENSE_FILTERS", payload: blankFilters });
      expect(store.dispatched).toContainEqual({
        type: "EXPENSELIST",
        payload: { hostelId: "h1", page: 1, size: 10 },
      });
    });
  });

  describe("pagination", () => {
    it("page change reloads that page and shows the spinner", () => {
      const { store, container } = setup({ ExpenseList: withData });
      expect(container.querySelector(".animate-spin")).toBeNull();
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ page: 2, size: 10 });
      expect(container.querySelector(".animate-spin")).not.toBeNull();
    });

    it("size change reloads with the new size", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-size-50"));
      expect(lastOf(store, "EXPENSELIST").payload).toMatchObject({ page: 1, size: 50 });
      expect(screen.getByTestId("api-pagination")).toHaveTextContent("size 50");
    });
  });

  describe("row actions", () => {
    it("clicking a row opens the overview for that expense", () => {
      setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("expense-new-action-2-1"));
      expect(propsOf("expense-overview")).toEqual({ show: true, selectedExpenseId: 12 });
      fireEvent.click(screen.getByTestId("expense-overview-onClose"));
      expect(screen.queryByTestId("expense-overview")).not.toBeInTheDocument();
    });

    it("Settle from the overview opens ExpenseSettlement for the same expense", () => {
      setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("expense-new-action-2-0"));
      fireEvent.click(screen.getByTestId("expense-overview-handleShowSettlement"));
      expect(propsOf("expense-settlement")).toEqual({ show: true, selectedExpenseId: 11 });
      fireEvent.click(screen.getByTestId("expense-settlement-handleClose"));
      expect(screen.queryByTestId("expense-settlement")).not.toBeInTheDocument();
    });

    it("the dots button opens the menu without opening the overview", () => {
      setup({ ExpenseList: withData });
      openDots(0);
      expect(screen.getByText("Tag Asset")).toBeInTheDocument();
      expect(screen.getByText("Delete")).toBeInTheDocument();
      expect(screen.queryByTestId("expense-overview")).not.toBeInTheDocument();
      openDots(0);
      expect(screen.queryByText("Tag Asset")).not.toBeInTheDocument();
    });

    it("closes the menu on an outside click", () => {
      setup({ ExpenseList: withData });
      openDots(1);
      fireEvent.mouseDown(document.body);
      expect(screen.queryByText("Tag Asset")).not.toBeInTheDocument();
    });

    // Current behaviour: Tag Asset and Edit are hard-disabled (handlers commented out),
    // even with full permissions.
    it("Tag Asset and Edit are always disabled", () => {
      setup({ ExpenseList: withData });
      openDots(0);
      expect(screen.getByTestId("expense-new-tag-asset-btn-0")).toBeDisabled();
      expect(screen.getByTestId("expense-new-edit-btn-0")).toBeDisabled();
      fireEvent.click(screen.getByTestId("expense-new-edit-btn-0"));
      expect(navigate).not.toHaveBeenCalled();
    });

    it("Delete opens DeleteExpense with the row's id and closes the menu", () => {
      setup({ ExpenseList: withData });
      openDots(0);
      fireEvent.click(screen.getByTestId("expense-new-delete-action-0"));
      expect(propsOf("delete-expense")).toEqual({ show: true, deleteExpenseRowData: 11 });
      expect(screen.queryByText("Tag Asset")).not.toBeInTheDocument();
      expect(screen.queryByTestId("expense-overview")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("delete-expense-handleClose"));
      expect(screen.queryByTestId("delete-expense")).not.toBeInTheDocument();
    });

    it("Delete does nothing without delete permission", () => {
      setup({ perms: { canDelete: false }, ExpenseList: withData });
      openDots(0);
      fireEvent.click(screen.getByTestId("expense-new-delete-action-0"));
      expect(screen.queryByTestId("delete-expense")).not.toBeInTheDocument();
    });
  });

  describe("customize columns", () => {
    const openCustomize = () => fireEvent.click(screen.getByTestId("expense-new-open-icon"));
    const panelLabels = () => screen.getAllByTestId("expense-new-customize-items-checkbox");

    it("lists every column with its selected state", () => {
      setup({ ExpenseList: withData });
      openCustomize();
      expect(screen.getByText("Customize Tabs")).toBeInTheDocument();
      const boxes = panelLabels();
      expect(boxes).toHaveLength(11);
      expect(boxes[0]).toBeChecked();
      expect(boxes[10]).not.toBeChecked(); // Payment Mode
      expect(screen.getByText("Select all")).toBeInTheDocument();
    });

    // Current behaviour: the panel lives inside the table branch, so it cannot be
    // opened while the list is empty.
    it("cannot open while the list is empty", () => {
      setup();
      openCustomize();
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
    });

    it("Save sends the order and selection", () => {
      const { store } = setup({ ExpenseList: withData });
      openCustomize();
      fireEvent.click(panelLabels()[10]); // select Payment Mode
      fireEvent.click(screen.getByTestId("expense-new-save-btn"));
      const action = lastOf(store, "EXPENSE_CUSTOMIZE_SAGA");
      expect(action.payload.hostelId).toBe("h1");
      expect(action.payload.customize).toHaveLength(11);
      expect(action.payload.customize[0]).toEqual({ fieldName: "Expense No", isSelected: true, order: 1 });
      expect(action.payload.customize[10]).toEqual({ fieldName: "Payment Mode", isSelected: true, order: 11 });
      expect(screen.getByTestId("expense-new-save-btn")).toBeDisabled();
      expect(screen.getByTestId("expense-new-save-btn")).toHaveTextContent("Saving...");
    });

    it("Select all / Unselect all, and Save with nothing selected shows an error", () => {
      const { store } = setup({ ExpenseList: withData });
      openCustomize();
      fireEvent.click(screen.getByTestId("expense-new-customize-items-action"));
      expect(panelLabels().every((b) => b.checked)).toBe(true);
      expect(screen.getByText("Unselect all")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("expense-new-customize-items-action"));
      expect(panelLabels().some((b) => b.checked)).toBe(false);
      fireEvent.click(screen.getByTestId("expense-new-save-btn"));
      expect(screen.getByText("Please select at least one column")).toBeInTheDocument();
      expect(ofType(store, "EXPENSE_CUSTOMIZE_SAGA")).toHaveLength(0);
    });

    it("Reset restores the original selection and clears the error", () => {
      setup({ ExpenseList: withData });
      openCustomize();
      fireEvent.click(screen.getByTestId("expense-new-customize-items-action")); // select all
      fireEvent.click(screen.getByTestId("expense-new-customize-items-action")); // unselect all
      fireEvent.click(screen.getByTestId("expense-new-save-btn"));
      fireEvent.click(screen.getByTestId("expense-new-reset-btn"));
      expect(screen.queryByText("Please select at least one column")).not.toBeInTheDocument();
      expect(panelLabels()[0]).toBeChecked();
      expect(panelLabels()[10]).not.toBeChecked();
    });

    it("the search box filters the column list", () => {
      setup({ ExpenseList: withData });
      openCustomize();
      fireEvent.change(screen.getByTestId("expense-new-search-text-input"), { target: { value: "amount" } });
      expect(panelLabels()).toHaveLength(3);
      fireEvent.change(screen.getByTestId("expense-new-search-text-input"), { target: { value: "zzz" } });
      expect(screen.getByText("No results found")).toBeInTheDocument();
    });

    it("the overlay closes the panel and discards unsaved changes", () => {
      setup({ ExpenseList: withData });
      openCustomize();
      fireEvent.click(panelLabels()[0]);
      fireEvent.click(screen.getByTestId("expense-new-open-action"));
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
      openCustomize();
      expect(panelLabels()[0]).toBeChecked();
    });

    it("on save success (200) reloads, closes the panel and clears the code", () => {
      const { store } = setup({ ExpenseList: withData });
      openCustomize();
      fireEvent.click(screen.getByTestId("expense-new-save-btn"));
      updateState(store, buildState({ ExpenseList: { ...withData, customizeExpenseSuccessCode: 200 } }));
      expect(lastOf(store, "EXPENSELIST")).toEqual({
        type: "EXPENSELIST",
        payload: { hostelId: "h1", page: 1, size: 10 },
      });
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_EXPENSE_CUSTOMIZE_REDUCER" });
    });
  });

  describe("status-code follow-ups", () => {
    // Current behaviour: these reloads drop the active search/filters (only hostel/page/size).
    it.each([
      ["add (201)", { StatusCodeForAddExpenseSuccess: 201 }],
      ["delete (204)", { deleteExpenseStatusCode: 204 }],
      ["update (200)", { StatusCodeForUpdateExpenseSuccess: 200 }],
    ])("%s reloads the list and clears all three codes after 200ms", (_n, codes) => {
      const { store } = setup({ ExpenseList: codes });
      expect(store.dispatched).toContainEqual({
        type: "EXPENSELIST",
        payload: { hostelId: "h1", page: 1, size: 10 },
      });
      act(() => vi.advanceTimersByTime(199));
      expect(ofType(store, "CLEAR_DELETE_EXPENSE")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_DELETE_EXPENSE" });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_ADD_EXPENSE_SATUS_CODE" });
      expect(store.dispatched).toContainEqual({ type: "REMOVE_UPDATE_EXPENSE_REDUCER" });
    });

    it("a successful delete closes DeleteExpense and reloads the current page", () => {
      const { store } = setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      openDots(0);
      fireEvent.click(screen.getByTestId("expense-new-delete-action-0"));
      updateState(store, buildState({ ExpenseList: { ...withData, deleteExpenseStatusCode: 204 } }));
      expect(screen.queryByTestId("delete-expense")).not.toBeInTheDocument();
      expect(lastOf(store, "EXPENSELIST")).toEqual({
        type: "EXPENSELIST",
        payload: { hostelId: "h1", page: 2, size: 10 },
      });
    });

    it("clears an access-restriction error after 100ms", () => {
      const { store } = setup({ UsersList: { accessRestrictionError: "Restricted" } });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    });

    it("clears the export status after 200ms", () => {
      const { store } = setup({ UsersList: { statusCodeForExportExpence: 200 } });
      act(() => vi.advanceTimersByTime(200));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_EXPORT_EXPENSE_DETAILS" });
    });

    it("clears a network error after 3s and stops the spinner", () => {
      const { store, container } = setup({ ExpenseList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      expect(container.querySelector(".animate-spin")).not.toBeNull();
      updateState(store, buildState({ ExpenseList: withData, createAccount: { networkError: "Network error" } }));
      expect(container.querySelector(".animate-spin")).toBeNull();
      act(() => vi.advanceTimersByTime(3000));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    });
  });
});
