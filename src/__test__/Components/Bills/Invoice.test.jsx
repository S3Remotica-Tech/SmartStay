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

// react-select -> a native <select>; values compared as strings.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled, disabled, id }) => (
    <select
      id={id}
      disabled={isDisabled}
      data-disabled-prop={String(disabled)}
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

// Children are tested in their own files; here they only expose their props.
vi.mock("../../../Pages/Bills/InvoicelistTable", () => ({
  default: ({
    item,
    index,
    isScrolling,
    selectedRows,
    handleRowSelect,
    OnHandleshowform,
    OnHandleshowEditform,
    OnHandleshowInvoicePdf,
    OnHandleshowDeleteform,
    DisplayInvoice,
  }) => (
    <tr data-testid={`row-${item.invoiceId}`}>
      <td>
        {item.name} #{index} scrolling:{String(isScrolling)} selected:{selectedRows.join(",")}
        <button data-testid={`select-${item.invoiceId}`} onClick={() => handleRowSelect(item.invoiceId)}>
          select
        </button>
        <button data-testid={`pay-${item.invoiceId}`} onClick={() => OnHandleshowform({ item })}>
          pay
        </button>
        <button data-testid={`edit-${item.invoiceId}`} onClick={() => OnHandleshowEditform(item)}>
          edit
        </button>
        <button data-testid={`pdf-${item.invoiceId}`} onClick={() => OnHandleshowInvoicePdf(item)}>
          pdf
        </button>
        <button data-testid={`delete-${item.invoiceId}`} onClick={() => OnHandleshowDeleteform({ item })}>
          delete
        </button>
        <button data-testid={`download-${item.invoiceId}`} onClick={() => DisplayInvoice(true)}>
          download
        </button>
      </td>
    </tr>
  ),
}));
vi.mock("../../../Pages/Bills/BillsFilter", () => ({
  default: ({ show, handleClose, size }) => (
    <div data-testid="bills-filter">
      show:{String(show)} size:{size}
      <button data-testid="bills-filter-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/RecordPayment", () => ({
  default: ({ show, handleClose, selectedUserId, invoiceList }) => (
    <div data-testid="record-payment">
      show:{String(show)} user:{selectedUserId} list:{JSON.stringify(invoiceList)}
      <button data-testid="record-payment-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/DeleteBill", () => ({
  default: ({ show, onCancel, billId }) =>
    show ? (
      <div data-testid="delete-bill">
        bill:{billId}
        <button data-testid="delete-bill-cancel" onClick={onCancel}>
          cancel
        </button>
      </div>
    ) : null,
}));
vi.mock("../../../Pages/Bills/ReviewAndGenerate/ReviewGenerateBillsDrawer", () => ({
  default: ({ open, onClose }) => (
    <div data-testid="review-generate-drawer">
      open:{String(open)}
      <button data-testid="review-generate-close" onClick={onClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Recurring/RecurringBills", () => ({ default: () => <div data-testid="recurring-bill" /> }));
vi.mock("../../../Pages/Receipt/AddReceipt", () => ({ default: () => <div data-testid="add-receipt" /> }));
vi.mock("../../../Pages/OthersComponent/LoaderComponent", () => ({
  default: () => <div data-testid="loader" />,
}));
vi.mock("../../../Utils/NoDataMessage", () => ({
  default: ({ label, isSearching, isClearSearch, handleClear }) => (
    <div data-testid="no-data">
      No {label} searching:{String(isSearching)} clear:{String(isClearSearch)}
      <button data-testid="no-data-clear" onClick={handleClear}>
        clear
      </button>
    </div>
  ),
}));
vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ currentPage, totalPages, totalRecords, size, isTenantPagination, onPageChange, onSizeChange }) => (
    <div data-testid="pagination">
      {`${currentPage}/${totalPages}/${totalRecords}/${size}/${isTenantPagination}`}
      <button data-testid="page-3" onClick={() => onPageChange(3)}>
        p3
      </button>
      <button data-testid="size-20" onClick={() => onSizeChange(20)}>
        s20
      </button>
    </div>
  ),
}));

import { toast } from "react-toastify";
import Invoice from "../../../Pages/Bills/Invoice";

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

// Shared references so swapping the state does not re-fire effects by accident
// (the real reducer keeps these references stable too).
const EMPTY = [];
const FILTERS = {
  startDate: undefined,
  endDate: undefined,
  type: EMPTY,
  typeLabel: EMPTY,
  createdBy: EMPTY,
  createdByLabels: EMPTY,
  modes: EMPTY,
  modesLabel: EMPTY,
  paymentStatus: EMPTY,
  paymentStatusLabel: "",
  search: "",
  size: "",
  page: "",
};
const RESET_FILTERS = {
  startDate: undefined,
  endDate: undefined,
  type: [],
  typeLabel: [],
  createdBy: [],
  createdByLabels: [],
  modes: [],
  modesLabel: [],
  paymentStatus: [],
  paymentStatusLabel: "",
  search: "",
};

const invoices = [
  { invoiceId: "INV-1", customerId: "c1", hostelId: "h1", name: "Ravi", dueAmount: 500, invoiceDate: "01/11/2026" },
  { invoiceId: "INV-2", customerId: "c2", hostelId: "h1", name: "Priya", dueAmount: 0, invoiceDate: "02/11/2026" },
];
const summary = {
  outstandingAmount: 5000,
  totalInvoices: 12,
  collectedThisMonth: 3000,
  todaysDue: 300,
  overDueAmount: 700,
  refundedAmount: 100,
  pendingRefund: 50,
};
const filterOptions = {
  paymentStatus: [
    { name: "Paid", type: "PAID" },
    { name: "Unpaid", type: "UNPAID" },
  ],
};
const LIST = {
  listInvoices: invoices,
  invoiceSummary: summary,
  paginationSummary: { currentPage: 2, totalPages: 4, totalItems: 35 },
  filterOptions,
};
const EMPTY_LIST = { listInvoices: [], invoiceSummary: summary, filterOptions };

const buildState = ({
  invoice = {},
  login = {},
  hotel = {},
  users = {},
  booking = {},
  createAccount = {},
  perms = {},
  subscriptionActive = true,
} = {}) => {
  const p = permissionState(
    "Invoice",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscriptionActive,
  );
  return {
    login: { selectedHostel_Id: "h1", UpdateNotificationMessage: "", ...login },
    InvoiceList: {
      ManualInvoices: EMPTY,
      billsList: EMPTY,
      billsListStatusCode: 0,
      invoiceFilters: FILTERS,
      ...invoice,
    },
    UsersList: { hotelDetailsinPg: { ...p.UsersList.hotelDetailsinPg, ...hotel }, ...users },
    AssetList: p.AssetList,
    Booking: booking,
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

const setup = (opts = {}, route = "/invoice/h1") =>
  renderWithStore(<Invoice />, { preloadedState: buildState(opts), route });

// Mount, then deliver the list response (billsListStatusCode 0 -> 200).
const setupLoaded = (opts = {}, list = LIST) => {
  const utils = setup(opts);
  updateState(
    utils.store,
    buildState({ ...opts, invoice: { ...opts.invoice, billsList: list, billsListStatusCode: 200 } }),
  );
  return utils;
};
const loadedState = (opts = {}) =>
  buildState({ ...opts, invoice: { billsList: LIST, billsListStatusCode: 200, ...opts.invoice } });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const lastOf = (store, type) => ofType(store, type).at(-1);
const listRequests = (store) => ofType(store, "INVOICESLISTFILTER");
const statusSelect = () => within(screen.getByTestId("invoice-statusselect-select")).getByRole("combobox");
const monthSelect = () => within(screen.getByTestId("invoice-month-change-select")).getByRole("combobox");

const initialFilters = {
  ...FILTERS,
  paymentStatus: "",
  paymentStatusLabel: ["All"],
  search: "",
  size: 10,
  page: 1,
};

let innerWidth;
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  innerWidth = window.innerWidth;
  window.innerWidth = 1024;
  vi.spyOn(console, "error").mockImplementation(() => {}); // propTypes declare item/value/onClick as required funcs
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = innerWidth;
});

describe("Invoice page", () => {
  describe("initial load", () => {
    it("stores the filters and requests page 1 with size 10 below 1440px", () => {
      const { store } = setup();
      expect(listRequests(store)).toHaveLength(1);
      // Current behaviour: "All" sends paymentStatus as an empty string, not [] (Invoice.jsx:1060-1066),
      // and the label is compared with "ALL" while it is "All" (Invoice.jsx:1071), so ["All"] is sent.
      expect(listRequests(store)[0]).toEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: initialFilters },
      });
      expect(store.dispatched).toContainEqual({ type: "SET_INVOICE_FILTERS", payload: initialFilters });
      // The empty search box also writes search:"" into the store filters.
      expect(store.dispatched).toContainEqual({ type: "SET_INVOICE_FILTERS", payload: { ...FILTERS, search: "" } });
    });

    it("uses size 20 on wide screens (>= 1440px)", () => {
      window.innerWidth = 1500;
      const { store } = setup();
      expect(listRequests(store)[0].payload.filters).toMatchObject({ size: 20, page: 1 });
    });

    it("re-requests with the new size after a resize (300ms debounce)", () => {
      const { store } = setup();
      window.innerWidth = 1600;
      fireEvent(window, new Event("resize"));
      act(() => vi.advanceTimersByTime(299));
      expect(listRequests(store)).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(listRequests(store)).toHaveLength(2);
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters.size).toBe(20);
    });

    it("does not request anything without a selected hostel", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" }, hotel: { shouldVerifyRecurring: true } });
      expect(listRequests(store)).toHaveLength(0);
      expect(ofType(store, "GET_REVIEW_GENERATE_RECURRING_SAGA")).toHaveLength(0);
    });

    it("sends the stored filters (type, dates, modes, search) in the request", () => {
      const stored = {
        ...FILTERS,
        type: ["RENT"],
        typeLabel: ["Rent"],
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        modes: ["UPI"],
        modesLabel: ["UPI"],
        search: "ravi",
      };
      const { store } = setup({ invoice: { invoiceFilters: stored } });
      expect(listRequests(store)[0].payload.filters).toMatchObject({
        type: ["RENT"],
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        modes: ["UPI"],
        search: "ravi",
        size: 10,
        page: 1,
      });
    });

    it("a stored payment status wins over the local 'All' status", () => {
      const { store } = setup({
        invoice: { invoiceFilters: { ...FILTERS, paymentStatus: ["UNPAID"], paymentStatusLabel: ["Unpaid"] } },
      });
      expect(listRequests(store)[0].payload.filters).toMatchObject({
        paymentStatus: ["UNPAID"],
        paymentStatusLabel: ["Unpaid"],
      });
    });

    it("loads the recurring-bill review count when recurring is enabled", () => {
      const { store } = setup({ hotel: { shouldVerifyRecurring: true } });
      expect(store.dispatched).toContainEqual({
        type: "GET_REVIEW_GENERATE_RECURRING_SAGA",
        payload: { hostelId: "h1" },
      });
    });

    it("does not load the recurring review when recurring is disabled", () => {
      const { store } = setup();
      expect(ofType(store, "GET_REVIEW_GENERATE_RECURRING_SAGA")).toHaveLength(0);
      expect(screen.queryByTestId("invoice-recurring-bills-btn")).not.toBeInTheDocument();
    });

    // Current behaviour: the request sets loading=true (Invoice.jsx:1111), but the
    // ManualInvoices effect (Invoice.jsx:851) swaps `bills` for a new [] right after,
    // and the bills-empty effect (Invoice.jsx:586) turns loading off again, so the
    // loader never shows on the first load and the empty state shows instead.
    it("does not keep the loader on the first load (empty state shows before the response)", () => {
      setup();
      expect(screen.queryByTestId("loader")).not.toBeInTheDocument();
      expect(screen.getByTestId("no-data")).toBeInTheDocument();
    });

    it("redirects to create-invoice when opened with isBillsForm", () => {
      setup({}, { pathname: "/invoice/h1", state: { isBillsForm: true } });
      expect(navigate).toHaveBeenCalledWith("/create-invoice");
    });

    it("unmounting resets the stored filters", () => {
      const { store, unmount } = setup();
      unmount();
      expect(lastOf(store, "SET_INVOICE_FILTERS")).toEqual({ type: "SET_INVOICE_FILTERS", payload: RESET_FILTERS });
    });

    it("switching hostel clears the search, resets filters and reloads for the new hostel", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("invoice-handlefilter-input"), { target: { value: "ravi" } });
      act(() => vi.advanceTimersByTime(500));
      store.dispatched.length = 0;
      updateState(store, buildState({ login: { selectedHostel_Id: "h2" } }));
      act(() => vi.advanceTimersByTime(500));
      expect(screen.getByTestId("invoice-handlefilter-input")).toHaveValue("");
      expect(store.dispatched).toContainEqual({ type: "SET_INVOICE_FILTERS", payload: RESET_FILTERS });
      const last = lastOf(store, "INVOICESLISTFILTER");
      expect(last.payload.hostelId).toBe("h2");
      expect(last.payload.filters).toMatchObject({ search: "", page: 1 });
    });
  });

  describe("stats and list", () => {
    it("shows the invoice summary from the store", () => {
      setup({ invoice: { billsList: LIST } });
      expect(screen.getByText("Total Outstanding Receivables")).toBeInTheDocument();
      expect(screen.getByText("₹ 5000")).toBeInTheDocument();
      expect(screen.getByText("12")).toBeInTheDocument();
      expect(screen.getByText("₹ 3000")).toBeInTheDocument();
      expect(screen.getByText("₹ 300")).toBeInTheDocument();
      expect(screen.getByText("₹ 700")).toBeInTheDocument();
      expect(screen.getByText("₹ 100")).toBeInTheDocument();
      expect(screen.getByText("₹ 50")).toBeInTheDocument();
    });

    it("shows zeros when there is no summary", () => {
      setup();
      expect(screen.getAllByText("₹ 0")).toHaveLength(6);
      expect(screen.getByText("0")).toBeInTheDocument();
    });

    it("renders one row per invoice once billsListStatusCode becomes 200", () => {
      const { store } = setupLoaded();
      expect(screen.getByTestId("row-INV-1")).toHaveTextContent("Ravi #0");
      expect(screen.getByTestId("row-INV-2")).toHaveTextContent("Priya #1");
      expect(screen.getByText("Invoice No")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_INVOICES_LIST_FILTER" });
    });

    // Current behaviour: when the list is already in the store at mount, the
    // ManualInvoices effect (Invoice.jsx:851) runs after the billsList effect
    // (Invoice.jsx:604) and replaces the rows with ManualInvoices.
    it("a list already in the store at mount is overwritten by ManualInvoices", () => {
      setup({ invoice: { billsList: LIST, billsListStatusCode: 200 } });
      expect(screen.queryByTestId("row-INV-1")).not.toBeInTheDocument();
    });

    it("selecting rows toggles them in selectedRows", () => {
      setupLoaded();
      fireEvent.click(screen.getByTestId("select-INV-1"));
      fireEvent.click(screen.getByTestId("select-INV-2"));
      expect(screen.getByTestId("row-INV-1")).toHaveTextContent("selected:INV-1,INV-2");
      fireEvent.click(screen.getByTestId("select-INV-1"));
      expect(screen.getByTestId("row-INV-1")).toHaveTextContent("selected:INV-2");
    });

    it("rows from the manual-invoice list are shown (ManualInvoicesgetstatuscode 200)", () => {
      const { store } = setup();
      const manual = [{ invoiceId: "M-1", name: "Manual" }];
      updateState(store, buildState({ invoice: { ManualInvoices: manual, ManualInvoicesgetstatuscode: 200 } }));
      expect(screen.getByTestId("row-M-1")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STATUS_CODE_MANUAL_INVOICE_LIST" });
    });
  });

  describe("empty state", () => {
    it("shows NoDataMessage when the list comes back empty", () => {
      setupLoaded({}, EMPTY_LIST);
      expect(screen.getByTestId("no-data")).toHaveTextContent("No Invoices searching:false clear:true");
      expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    });

    it("reports isSearching when filter chips are active", () => {
      setupLoaded({ invoice: { invoiceFilters: { ...FILTERS, typeLabel: ["Rent"], type: ["RENT"] } } }, EMPTY_LIST);
      expect(screen.getByTestId("no-data")).toHaveTextContent("searching:true");
    });

    it("clear resets the filters and reloads", () => {
      const { store } = setupLoaded({}, EMPTY_LIST);
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("no-data-clear"));
      expect(store.dispatched).toContainEqual({ type: "SET_INVOICE_FILTERS", payload: RESET_FILTERS });
      expect(store.dispatched).toContainEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: { size: 10, page: 1 } },
      });
    });

    it("a no-data error (201) clears itself after 100ms", () => {
      const { store } = setup();
      updateState(store, buildState({ invoice: { BillsErrorstatusCode: 201 } }));
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_NODATA_BILL_LIST" });
    });
  });

  describe("search", () => {
    it("debounces typing by 500ms before requesting", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("invoice-handlefilter-input"), { target: { value: " ravi " } });
      act(() => vi.advanceTimersByTime(499));
      expect(listRequests(store)).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(listRequests(store)).toHaveLength(2);
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters).toMatchObject({ search: "ravi", page: 1, size: 10 });
      expect(lastOf(store, "SET_INVOICE_FILTERS").payload.search).toBe("ravi");
    });

    it("only the last value is sent when typing quickly", () => {
      const { store } = setup();
      const input = screen.getByTestId("invoice-handlefilter-input");
      fireEvent.change(input, { target: { value: "ra" } });
      act(() => vi.advanceTimersByTime(300));
      fireEvent.change(input, { target: { value: "ravi" } });
      act(() => vi.advanceTimersByTime(500));
      expect(listRequests(store)).toHaveLength(2);
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters.search).toBe("ravi");
    });

    it("clearing the box clears the stored search at once and reloads", () => {
      const { store } = setup();
      const input = screen.getByTestId("invoice-handlefilter-input");
      fireEvent.change(input, { target: { value: "ravi" } });
      act(() => vi.advanceTimersByTime(500));
      store.dispatched.length = 0;
      fireEvent.change(input, { target: { value: "" } });
      expect(store.dispatched).toContainEqual({ type: "SET_INVOICE_FILTERS", payload: { ...FILTERS, search: "" } });
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters.search).toBe("");
    });
  });

  describe("status and month filters", () => {
    it("lists 'All' plus the API payment statuses, 'All' selected", () => {
      setup({ invoice: { billsList: LIST } });
      const sel = statusSelect();
      expect(sel).toHaveValue("ALL");
      expect(within(sel).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "All", "Paid", "Unpaid"]);
    });

    it("picking a status stores it and requests that status", () => {
      const { store } = setup({ invoice: { billsList: LIST } });
      fireEvent.change(statusSelect(), { target: { value: "PAID" } });
      expect(store.dispatched).toContainEqual({
        type: "SET_INVOICE_FILTERS",
        payload: { ...FILTERS, paymentStatusLabel: ["Paid"], paymentStatus: ["PAID"] },
      });
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters).toMatchObject({
        paymentStatus: ["PAID"],
        paymentStatusLabel: ["Paid"],
        page: 1,
      });
      expect(statusSelect()).toHaveValue("PAID");
    });

    it("clearing the status stores empty arrays", () => {
      const { store } = setup({ invoice: { billsList: LIST } });
      fireEvent.change(statusSelect(), { target: { value: "" } });
      expect(store.dispatched).toContainEqual({
        type: "SET_INVOICE_FILTERS",
        payload: { ...FILTERS, paymentStatusLabel: [], paymentStatus: [] },
      });
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters).toMatchObject({
        paymentStatus: [],
        paymentStatusLabel: [],
      });
    });

    it("the month select is disabled on 'This Month'", () => {
      setup();
      expect(monthSelect()).toBeDisabled();
      expect(monthSelect()).toHaveValue("this_month");
    });

    // Current behaviour: the stat filter icons call setStatusFilter(item.search)
    // with a plain string (Invoice.jsx:1381), so statusfilter.value is undefined
    // and e.g. "Refunded Amount" requests paymentStatus [] instead of ["REFUNDED"].
    it("a stat filter icon re-requests with an empty payment status", () => {
      const { store } = setup({ invoice: { billsList: LIST } });
      fireEvent.click(screen.getByTestId("invoice-status-filter-icon-5"));
      expect(listRequests(store)).toHaveLength(2);
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters).toMatchObject({
        paymentStatus: [],
        paymentStatusLabel: [],
      });
      expect(statusSelect()).toHaveValue("");
    });

    it("the filter icon opens BillsFilter with the page size and closes it", () => {
      setup();
      fireEvent.click(screen.getByTestId("invoice-action"));
      expect(screen.getByTestId("bills-filter")).toHaveTextContent("show:true size:10");
      fireEvent.click(screen.getByTestId("bills-filter-close"));
      expect(screen.queryByTestId("bills-filter")).not.toBeInTheDocument();
    });

    it("the view switcher is disabled and shows 'List'", () => {
      setup();
      expect(screen.getByTestId("invoice-btn")).toBeDisabled();
      expect(screen.getByTestId("invoice-action-2")).toHaveTextContent("List");
    });
  });

  describe("filter chips", () => {
    const chipFilters = {
      ...FILTERS,
      paymentStatus: ["UNPAID"],
      paymentStatusLabel: ["Unpaid", "Partial"],
      type: ["RENT"],
      typeLabel: ["Rent", "EB"],
      modes: ["UPI"],
      modesLabel: ["UPI"],
      createdBy: [1],
      createdByLabels: ["Admin"],
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      search: "ravi",
    };

    it("shows a chip per active filter", () => {
      const { container } = setup({ invoice: { invoiceFilters: chipFilters } });
      const chips = [...container.querySelectorAll("span.rounded-full")].map((c) => c.textContent);
      expect(chips).toEqual([
        "Status is :Unpaid, Partial",
        "Type is :Rent, EB",
        "Mode is :UPI",
        "Created By :Admin",
        "Date Range is :2026-11-01 - 2026-11-30",
        "Tenant :ravi",
      ]);
      expect(screen.getByTestId("invoice-reset-action")).toBeInTheDocument();
    });

    it("a single date shows on its own", () => {
      setup({ invoice: { invoiceFilters: { ...FILTERS, endDate: "2026-11-30" } } });
      expect(screen.getByText("Date Range is :")).toHaveTextContent("Date Range is :2026-11-30");
    });

    it("no chips (and no Reset) for 'All' or empty filters", () => {
      setup({ invoice: { invoiceFilters: { ...FILTERS, paymentStatusLabel: ["All"] } } });
      expect(screen.queryByTestId("invoice-reset-action")).not.toBeInTheDocument();
    });

    it("Reset clears the stored filters, reloads and resets the status select", () => {
      const { store } = setup({ invoice: { invoiceFilters: chipFilters, billsList: LIST } });
      fireEvent.change(screen.getByTestId("invoice-handlefilter-input"), { target: { value: "abc" } });
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("invoice-reset-action"));
      expect(store.dispatched[0]).toEqual({ type: "SET_INVOICE_FILTERS", payload: RESET_FILTERS });
      expect(store.dispatched[1]).toEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: { size: 10, page: 1 } },
      });
      expect(screen.getByTestId("invoice-handlefilter-input")).toHaveValue("");
      expect(statusSelect()).toHaveValue("ALL");
    });
  });

  describe("pagination", () => {
    it("shows server pagination only when there are rows", () => {
      setupLoaded();
      expect(screen.getByTestId("pagination")).toHaveTextContent("2/4/35/10/true");
    });

    it("changing page requests that page", () => {
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("page-3"));
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters).toMatchObject({ page: 3, size: 10 });
    });

    it("changing size requests that size", () => {
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("size-20"));
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters).toMatchObject({ page: 1, size: 20 });
      expect(screen.getByTestId("pagination")).toHaveTextContent("/20/");
    });
  });

  describe("permissions (module 'Invoice')", () => {
    it("without read: permission message, disabled search, no stats", () => {
      setup({ perms: { canRead: false } });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.getByTestId("invoice-handlefilter-input")).toBeDisabled();
      expect(screen.queryByText("Total Outstanding Receivables")).not.toBeInTheDocument();
      expect(screen.queryByTestId("loader")).not.toBeInTheDocument();
    });

    // Current behaviour: the list request is not gated on read permission (Invoice.jsx:1051).
    it("without read the list is still requested", () => {
      const { store } = setup({ perms: { canRead: false } });
      expect(listRequests(store)).toHaveLength(1);
    });

    it("without read the filter icon does not open BillsFilter", () => {
      setup({ perms: { canRead: false } });
      expect(screen.queryByTestId("invoice-action")).not.toBeInTheDocument();
    });

    it("without write the Create Invoice button is disabled", () => {
      setup({ perms: { canWrite: false } });
      expect(screen.getByTestId("invoice-create-new-invoice-btn")).toBeDisabled();
    });

    it("an inactive subscription disables Create Invoice", () => {
      setup({ subscriptionActive: false });
      expect(screen.getByTestId("invoice-create-new-invoice-btn")).toBeDisabled();
    });
  });

  describe("create / edit", () => {
    it("Create Invoice navigates and hides the list", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("invoice-create-new-invoice-btn"));
      expect(navigate).toHaveBeenCalledWith("/create-invoice");
      expect(store.dispatched).toContainEqual({ type: "USERROOMAVAILABLEFALSE" });
      expect(screen.queryByTestId("invoice-handlefilter-input")).not.toBeInTheDocument();
    });

    it("Create Invoice without a hostel shows a toast instead", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      fireEvent.click(screen.getByTestId("invoice-create-new-invoice-btn"));
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a hostel before adding bill information.",
        expect.objectContaining({ autoClose: 1500 }),
      );
      expect(navigate).not.toHaveBeenCalled();
      expect(ofType(store, "USERROOMAVAILABLEFALSE")).toHaveLength(0);
    });

    it("Edit navigates with the bill data and hides the list", () => {
      setupLoaded();
      fireEvent.click(screen.getByTestId("edit-INV-1"));
      expect(navigate).toHaveBeenCalledWith("/create-invoice", { state: { billData: invoices[0] } });
      expect(screen.queryByTestId("row-INV-1")).not.toBeInTheDocument();
    });

    it("after an edit succeeds (200) the list comes back and reloads", () => {
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("edit-INV-1"));
      store.dispatched.length = 0;
      updateState(store, loadedState({ invoice: { manualInvoiceEditStatusCode: 200 } }));
      expect(screen.getByTestId("invoice-handlefilter-input")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: { size: 10, page: 1 } },
      });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STATUS_CODE_MANUAL_INVOICE_EDIT" });
    });

    it("after an invoice is added (201) navigates back to the hostel list and reloads", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("invoice-create-new-invoice-btn"));
      navigate.mockClear();
      updateState(store, buildState({ invoice: { manualInvoiceAddStatusCode: 201 } }));
      expect(navigate).toHaveBeenCalledWith("/invoice/h1");
      expect(screen.getByTestId("invoice-handlefilter-input")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: { size: 10, page: 1 } },
      });
      act(() => vi.advanceTimersByTime(300));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STATUS_CODE_MANUAL_INVOICE_ADD" });
    });
  });

  describe("recurring bills (generate)", () => {
    it("shows the pending count and opens the review drawer", () => {
      setup({
        hotel: { shouldVerifyRecurring: true },
        invoice: { getReviewGenerateRecurringbill: { totalInvoices: 7 } },
      });
      const btn = screen.getByTestId("invoice-recurring-bills-btn");
      expect(btn).toHaveTextContent("Recurring Bills 7");
      fireEvent.click(btn);
      expect(screen.getByTestId("review-generate-drawer")).toHaveTextContent("open:true");
      fireEvent.click(screen.getByTestId("review-generate-close"));
      expect(screen.queryByTestId("review-generate-drawer")).not.toBeInTheDocument();
    });

    it("defaults the count to 0", () => {
      setup({ hotel: { shouldVerifyRecurring: true } });
      expect(screen.getByTestId("invoice-recurring-bills-btn")).toHaveTextContent("Recurring Bills 0");
    });

    it("after bills are generated (200) reloads and clears the status", () => {
      const { store } = setup();
      updateState(store, buildState({ invoice: { reviewGenerateRecurringSuccess: 200 } }));
      expect(store.dispatched).toContainEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: { size: 10, page: 1 } },
      });
      expect(store.dispatched).toContainEqual({ type: "REMOVE_REVIEW_AND_GENERATE_BILL_REDUCER" });
    });
  });

  describe("record payment", () => {
    it("opens RecordPayment with the row's customer and invoice", () => {
      setupLoaded();
      fireEvent.click(screen.getByTestId("pay-INV-1"));
      const panel = screen.getByTestId("record-payment");
      expect(panel).toHaveTextContent("show:true user:c1");
      expect(panel).toHaveTextContent(
        JSON.stringify({ balanceDue: 500, invoiceId: "INV-1", invoiceDate: "01/11/2026" }),
      );
    });

    it("a zero due amount is passed as the string '00'", () => {
      setupLoaded();
      fireEvent.click(screen.getByTestId("pay-INV-2"));
      expect(screen.getByTestId("record-payment")).toHaveTextContent('"balanceDue":"00"');
    });

    it("closing clears the payment errors", () => {
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("pay-INV-1"));
      fireEvent.click(screen.getByTestId("record-payment-close"));
      expect(screen.queryByTestId("record-payment")).not.toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "CLEAR_PAYABLE_AMOUNT" });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_INVALID_DETAILS_ERROR" });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_UNABLE_ADD_INVOICE_DETAILS" });
    });

    // Current behaviour: no status-reset action is dispatched for RecordPaymentUpdateStatusCode
    // (Invoice.jsx:757-773), so a second payment that also returns 200 will not re-trigger this effect.
    it("after a payment (200) closes the form and reloads", () => {
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("pay-INV-1"));
      store.dispatched.length = 0;
      updateState(store, loadedState({ invoice: { RecordPaymentUpdateStatusCode: 200 } }));
      expect(screen.queryByTestId("record-payment")).not.toBeInTheDocument();
      expect(store.dispatched).toContainEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: { size: 10, page: 1 } },
      });
    });

    it("shows the 'unable to add' error and clears it after 3s", () => {
      const { store } = setup({ invoice: { unableAddInvoiceDetailsError: "Payment exceeds due" } });
      expect(screen.getByText("Payment exceeds due")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(2999));
      expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(1);
    });
  });

  describe("delete", () => {
    it("opens DeleteBill with the invoice id and cancels", () => {
      setupLoaded();
      expect(screen.queryByTestId("delete-bill")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("delete-INV-2"));
      expect(screen.getByTestId("delete-bill")).toHaveTextContent("bill:INV-2");
      fireEvent.click(screen.getByTestId("delete-bill-cancel"));
      expect(screen.queryByTestId("delete-bill")).not.toBeInTheDocument();
    });

    it("after a delete (204) reloads and clears the status", () => {
      const { store } = setupLoaded();
      store.dispatched.length = 0;
      updateState(store, loadedState({ invoice: { deleteBillsSuccess: 204 } }));
      expect(store.dispatched).toContainEqual({
        type: "INVOICESLISTFILTER",
        payload: { hostelId: "h1", filters: { size: 10, page: 1 } },
      });
      expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_BILLS_REDUCER" });
    });

    it("after a manual-invoice delete (200) reloads and clears the status", () => {
      const { store } = setup();
      updateState(store, buildState({ invoice: { manualInvoiceDeleteStatusCode: 200 } }));
      expect(lastOf(store, "INVOICESLISTFILTER").payload).toEqual({ hostelId: "h1", filters: { size: 10, page: 1 } });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STATUS_CODE_MANUAL_INVOICE_DELETE" });
    });
  });

  describe("PDF / download", () => {
    it("the PDF action requests the invoice PDF and shows the loader", () => {
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("pdf-INV-1"));
      expect(store.dispatched).toContainEqual({
        type: "INVOICEPDF",
        payload: { hostelId: "h1", invoiceId: "INV-1" },
      });
      expect(screen.getByTestId("loader")).toBeInTheDocument();
    });

    it("opens the PDF url in a new tab when it arrives and clears the status codes", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("pdf-INV-1"));
      store.dispatched.length = 0;
      updateState(
        store,
        loadedState({ invoice: { statusCodeForPDf: 200, invoicePDF: "https://x/inv1.pdf" } }),
      );
      expect(open).toHaveBeenCalledWith("https://x/inv1.pdf", "_blank");
      expect(store.dispatched).toContainEqual({ type: "CLEAR_INVOICE_PDF_STATUS_CODE" });
      expect(screen.queryByTestId("loader")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(200));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_INVOICE_LIST" });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_RECEIPT_PDF_STATUS_CODE" });
    });

    it("does not open anything when the PDF url is missing", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setupLoaded();
      updateState(store, loadedState({ invoice: { statusCodeForPDf: 200, invoicePDF: "" } }));
      expect(open).not.toHaveBeenCalled();
    });

    it("a PDF error hides the loader and clears after 100ms", () => {
      const { store } = setupLoaded();
      fireEvent.click(screen.getByTestId("pdf-INV-1"));
      updateState(store, loadedState({ invoice: { pdfErrorMessage: "PDF failed" } }));
      expect(screen.queryByTestId("loader")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_PDF_ERROR" });
    });

    // Current behaviour: DisplayInvoice(true) also wipes the status filter
    // (Invoice.jsx:429) and shortens the Create button to "+ ".
    it("download toggles the Create button text and resets the status filter", () => {
      const { store } = setupLoaded();
      const before = listRequests(store).length;
      fireEvent.click(screen.getByTestId("download-INV-1"));
      expect(screen.getByTestId("invoice-create-new-invoice-btn").textContent).toBe("+ ");
      expect(listRequests(store)).toHaveLength(before + 1);
      expect(lastOf(store, "INVOICESLISTFILTER").payload.filters.paymentStatus).toEqual([]);
    });
  });

  describe("status-code follow-ups", () => {
    const reload = { type: "INVOICESLISTFILTER", payload: { hostelId: "h1", filters: { size: 10, page: 1 } } };

    it("manual invoice marked unpaid (200) reloads and clears", () => {
      const { store } = setup();
      updateState(store, buildState({ invoice: { manualInvoiceUnpaidStatusCode: 200 } }));
      expect(store.dispatched).toContainEqual(reload);
      expect(store.dispatched).toContainEqual({ type: "REMOVE_MANUAL_BILL_UPDATE_UNPAID_REDUCER" });
    });

    it("apply invoice (201) reloads and clears", () => {
      const { store } = setup();
      updateState(store, buildState({ booking: { applyinvoiceSuccessCode: 201 } }));
      expect(store.dispatched).toContainEqual(reload);
      expect(store.dispatched).toContainEqual({ type: "REMOVE_APPLY_INVOICE_REDUCER" });
    });

    it("apply retainer (200) reloads and clears", () => {
      const { store } = setup();
      updateState(store, buildState({ booking: { applyRetainerSuccessCode: 200 } }));
      expect(store.dispatched).toContainEqual(reload);
      expect(store.dispatched).toContainEqual({ type: "REMOVE_APPLY_RETAINER_REDUCER" });
    });

    it("customer recurring toggled (200) reloads recurring bills and clears", () => {
      const { store } = setup();
      updateState(store, buildState({ invoice: { CustomerRecurringEnableDisableStatusCode: 200 } }));
      expect(store.dispatched).toContainEqual({ type: "RECURRING-BILLS-LIST", payload: "h1" });
      expect(store.dispatched).toContainEqual({ type: "REMOVE_CUSTOMER_RECURRING_ENABLE_DISABLE" });
    });

    it("new receipt PDF (200) clears after 500ms", () => {
      const { store } = setup({ invoice: { statusCodeNewReceiptStatusCode: 200 } });
      act(() => vi.advanceTimersByTime(499));
      expect(ofType(store, "CLEAR_NEE_RECEIPT_PDF_STATUS_CODE")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_NEE_RECEIPT_PDF_STATUS_CODE")).toHaveLength(1);
    });

    it("invoice list status (200) clears the list status, PDF and receipt codes", () => {
      const { store } = setup({ invoice: { InvoiceListStatusCode: 200 } });
      act(() => vi.advanceTimersByTime(1000));
      expect(ofType(store, "CLEAR_INVOICE_LIST")).toHaveLength(2); // two effects each clear it
      expect(store.dispatched).toContainEqual({ type: "CLEAR_INVOICE_PDF_STATUS_CODE" });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_RECEIPT_PDF_STATUS_CODE" });
    });

    it("access restriction clears after 100ms", () => {
      const { store } = setup({ users: { accessRestrictionError: "Restricted" } });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    });

    it("a network error is cleared twice (after 100ms and 3s)", () => {
      const { store } = setup({ createAccount: { networkError: "Network error" } });
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(2900));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(2);
    });

    it("an update notification is cleared after 100ms", () => {
      const { store } = setup({ login: { UpdateNotificationMessage: "Updated" } });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "AFTER_UPDATE_NOTIFICATION", message: null });
    });

    it("no notification -> nothing to clear", () => {
      const { store } = setup();
      act(() => vi.advanceTimersByTime(1000));
      expect(ofType(store, "AFTER_UPDATE_NOTIFICATION")).toHaveLength(0);
    });
  });
});
