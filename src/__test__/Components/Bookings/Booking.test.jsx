/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, within } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const { navigate, toastError } = vi.hoisted(() => ({ navigate: vi.fn(), toastError: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

vi.mock("react-toastify", () => ({
  toast: { error: toastError, success: vi.fn() },
  ToastContainer: () => null,
}));

// react-select -> a native <select>; values compared as strings.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled }) => (
    <select
      disabled={isDisabled}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
    >
      <option value="">-</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

// Children are tested in their own files; here they only expose their props.
vi.mock("../../../Pages/Bookings/BookingInvoice", () => ({
  default: () => <div data-testid="booking-invoice-stub">booking invoice</div>,
}));

vi.mock("../../../Pages/Bookings/BookingsFilter", () => ({
  default: ({ show, handleClose, size }) => (
    <div data-testid="bookings-filter-stub">
      filter show={String(show)} size={size}
      <button data-testid="bookings-filter-stub-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

vi.mock("../../../Pages/Bookings/ApplyInvoices", () => ({
  default: ({ show, handleClose, advanceDetails }) => (
    <div data-testid="apply-invoices-stub">
      apply show={String(show)} details={JSON.stringify(advanceDetails)}
      <button data-testid="apply-invoices-stub-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

vi.mock("../../../Pages/Bookings/RetainerApplyInvoice", () => ({
  default: ({ show, handleClose, advanceDetails }) => (
    <div data-testid="retainer-apply-stub">
      retainer show={String(show)} details={JSON.stringify(advanceDetails)}
      <button data-testid="retainer-apply-stub-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ currentPage, totalPages, totalRecords, onPageChange, onSizeChange, size, isTenantPagination }) => (
    <div data-testid="pagination-stub">
      page {currentPage}/{totalPages} records {totalRecords} size {size} tenant={String(isTenantPagination)}
      <button data-testid="pagination-page-2" onClick={() => onPageChange(2)}>
        p2
      </button>
      <button data-testid="pagination-size-20" onClick={() => onSizeChange(20)}>
        s20
      </button>
    </div>
  ),
}));

import Booking from "../../../Pages/Bookings/Booking";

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

const HEADERS = [
  "Profile Pic",
  "Inv No",
  "Booking Date",
  "Tenant Name",
  "Mobile No",
  "Joining Date",
  "Floor Name",
  "Room Name",
  "Bed Name",
  "Amount",
  "Available Amount",
  "Status",
  "Invoice Date",
];

const api1 = { invoiceId: "inv1", canApply: true, availableAmount: 2000, customerId: "c1", invoiceType: "BOOKING" };
const api2 = { invoiceId: "inv2", canApply: true, availableAmount: 500, customerId: "c2", invoiceType: "RENT" };
const api3 = { invoiceId: "inv3", canApply: false, availableAmount: 0, customerId: "c3", invoiceType: "ADVANCE" };

const rows = [
  ["RV", "INV-1", "01/11/2026", "Ravi", "9876543210", "05/11/2026", "Ground", "R1", "B1", "₹5000", "₹2000", "Partially Redeemed", "02/11/2026", api1],
  ["https://x/p.png", "INV-2", null, "Meena", null, null, null, null, null, null, null, "Available", null, api2],
  ["AK", "INV-3", "03/11/2026", "Arun", "9000000000", "06/11/2026", "First", "R2", "B2", "₹1000", "₹0", "Redeemed", "04/11/2026", api3],
];

const columnList = [
  { fieldName: "Profile Pic", selected: true },
  { fieldName: "Inv No", selected: true },
  { fieldName: "Tenant Name", selected: true },
  { fieldName: "Booking Date", selected: true },
  { fieldName: "Mobile No", selected: true },
  { fieldName: "Joining Date", selected: false },
  { fieldName: "Floor Name", selected: true },
  { fieldName: "Room Name", selected: true },
  { fieldName: "Bed Name", selected: true },
  { fieldName: "Amount", selected: true },
  { fieldName: "Available Amount", selected: true },
  { fieldName: "Status", selected: true },
  { fieldName: "Invoice Date", selected: true },
];

const filterOptions = {
  status: [
    { name: "Booked", type: "BOOKED" },
    { name: "Redeemed", type: "REDEEMED" },
  ],
  period: [
    { name: "This Month", type: "THIS_MONTH" },
    { name: "Last Month", type: "LAST_MONTH" },
  ],
};

const tenantBookingList = {
  retainerSummary: {
    totalRetainerAmount: 9000,
    totalBookingAmount: 3000,
    totalAdvanceAmount: 2500,
    totalRentAmount: 1200,
    totalEbAmount: 300,
    otherAmount: 100,
  },
  tableHeaders: HEADERS,
  bookingsList: rows,
  columnList,
  filterOptions,
  currentPage: 1,
  totalPage: 4,
  totalBookings: 3,
};

// Same shape as BookingReducer's initial bookingFilters.
const EMPTY_FILTERS = {
  period: "",
  periodLabel: "",
  status: "",
  statusLabel: "",
  paymentMode: "",
  name: "",
  floor: "",
  room: "",
  minPaidAmount: "",
  maxPaidAmount: "",
  floorId: "",
  roomId: "",
};

const CLEARED_FILTERS = { type: "SET_BOOKING_FILTERS", payload: EMPTY_FILTERS };

const buildState = ({
  perms = {},
  subscriptionActive = true,
  Booking = {},
  UsersList = {},
  createAccount = {},
  hostelId = "h1",
  withRows = true,
  filters = EMPTY_FILTERS,
} = {}) => {
  const p = permissionState(
    "Invoice",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscriptionActive,
  );
  return {
    login: { selectedHostel_Id: hostelId },
    Booking: {
      bookingFilters: filters,
      ...(withRows
        ? { tenantBookingList, statusCodeGetBooking: 200 }
        : { tenantBookingList: { filterOptions, bookingsList: [], tableHeaders: HEADERS }, statusCodeGetBooking: 200 }),
      ...Booking,
    },
    UsersList: { ...p.UsersList, ...UsersList },
    AssetList: p.AssetList,
    createAccount,
  };
};

// Swap the store state in place (the page reacts to status codes in it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (stateOpts = {}) => renderWithStore(<Booking />, { preloadedState: buildState(stateOpts) });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const lastOfType = (store, type) => ofType(store, type).at(-1);

const listCall = (extra = {}) => ({
  type: "GET_BOOKING_LIST",
  payload: {
    hostelId: "h1",
    name: "",
    page: 1,
    size: 10,
    period: "",
    status: "",
    floor: "",
    room: "",
    minAmount: "",
    maxAmount: "",
    ...extra,
  },
});

const savedFilters = (extra = {}) => ({
  type: "SET_BOOKING_FILTERS",
  payload: {
    name: "",
    period: "",
    periodLabel: "",
    status: "",
    statusLabel: "",
    floor: "",
    room: "",
    minAmount: "",
    maxAmount: "",
    ...extra,
  },
});

const searchInput = () => screen.getByTestId("booking-handlefilter-input");
const statusSelect = () =>
  within(screen.getByTestId("booking-selected-bill-status-select")).getByRole("combobox");
const monthSelect = () => within(screen.getByTestId("booking-month-change-select")).getByRole("combobox");
const rowCells = (id) =>
  within(screen.getByTestId(`booking-action-2-${id}`))
    .getAllByRole("cell")
    .map((c) => c.textContent.trim());
const openDots = (id) => fireEvent.click(screen.getByTestId(`booking-icon-${id}`));
const spinner = (container) => container.querySelector(".h-10.w-10.animate-spin");

let innerWidth;
beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  toastError.mockReset();
  innerWidth = window.innerWidth;
  window.innerWidth = 1024;
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = innerWidth;
});

describe("Booking (Retainer Invoice list)", () => {
  describe("initial load", () => {
    it("dispatches the list request and saves the filters on mount", () => {
      const { store } = setup();
      expect(store.dispatched).toEqual([
        { type: "CLEAR_BOOKING_LIST" },
        { type: "SET_BOOKING_FILTERS", payload: { ...EMPTY_FILTERS, name: "" } },
        listCall(),
        savedFilters(),
      ]);
    });

    it("sends the saved store filters with the request", () => {
      const { store } = setup({
        filters: {
          ...EMPTY_FILTERS,
          name: "Ravi",
          status: "BOOKED",
          statusLabel: "Booked",
          period: "THIS_MONTH",
          periodLabel: "This Month",
          floor: "Ground",
          room: "R1",
          floorId: "f1",
          roomId: "r1",
          minPaidAmount: "100",
          maxPaidAmount: "900",
        },
      });
      expect(ofType(store, "GET_BOOKING_LIST")).toEqual([
        listCall({
          name: "Ravi",
          status: "BOOKED",
          period: "THIS_MONTH",
          floor: "f1",
          room: "r1",
          minAmount: "100",
          maxAmount: "900",
        }),
      ]);
      // Current behaviour (Booking.jsx:642-655): the saved filters store the
      // floor/room *ids* under `floor`/`room` (overwriting the labels the
      // chips show) and the paid amounts under `minAmount`/`maxAmount`.
      expect(lastOfType(store, "SET_BOOKING_FILTERS")).toEqual(
        savedFilters({
          name: "Ravi",
          period: "THIS_MONTH",
          periodLabel: "This Month",
          status: "BOOKED",
          statusLabel: "Booked",
          floor: "f1",
          room: "r1",
          minAmount: "100",
          maxAmount: "900",
        }),
      );
    });

    it("uses a page size of 20 on wide screens", () => {
      window.innerWidth = 1500;
      const { store } = setup();
      expect(ofType(store, "GET_BOOKING_LIST")).toEqual([listCall({ size: 20 })]);
    });

    it("re-requests with the new size after a resize (300ms debounce)", () => {
      const { store } = setup();
      window.innerWidth = 1500;
      fireEvent(window, new Event("resize"));
      act(() => vi.advanceTimersByTime(299));
      expect(ofType(store, "GET_BOOKING_LIST")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall({ size: 20 }));
    });

    it("does not request without a selected hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(ofType(store, "GET_BOOKING_LIST")).toHaveLength(0);
    });

    it("shows the spinner while loading and hides it when the 200 arrives", () => {
      const { store, container } = setup({ Booking: { statusCodeGetBooking: 0 } });
      expect(spinner(container)).not.toBeNull();
      expect(screen.queryByTestId("booking-action-2-inv1")).not.toBeInTheDocument();
      expect(ofType(store, "CLEAR_BOOKING_LIST")).toHaveLength(0);
      updateState(store, buildState());
      expect(spinner(container)).toBeNull();
      expect(screen.getByTestId("booking-action-2-inv1")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "CLEAR_BOOKING_LIST" });
    });

    it("never renders BookingInvoice", () => {
      setup();
      expect(screen.queryByTestId("booking-invoice-stub")).not.toBeInTheDocument();
    });
  });

  describe("stat cards and table", () => {
    const statValue = (label) => screen.getByText(label).nextElementSibling;

    it("shows the retainer summary", () => {
      setup();
      expect(screen.getByText("Retainer Invoice")).toBeInTheDocument();
      expect(statValue("Total Retainer Amount")).toHaveTextContent("₹ 9000");
      expect(screen.getByText("₹ 3000")).toBeInTheDocument();
      expect(screen.getByText("₹ 2500")).toBeInTheDocument();
      expect(screen.getByText("₹ 300")).toBeInTheDocument();
      expect(screen.getByText("₹ 100")).toBeInTheDocument();
    });

    // Current behaviour (Booking.jsx:151): "Available Retainer Amount" shows
    // retainerSummary.totalRentAmount.
    it("Available Retainer Amount reads totalRentAmount", () => {
      setup();
      expect(statValue("Available Retainer Amount")).toHaveTextContent("₹ 1200");
    });

    it("stat amounts fall back to ₹ 0", () => {
      setup({ withRows: false });
      expect(screen.getAllByText("₹ 0")).toHaveLength(6);
    });

    it("renders the selected columns in columnList order plus Action", () => {
      setup();
      const headers = screen.getAllByRole("columnheader").map((h) => h.textContent.trim());
      expect(headers).toEqual([
        "Profile Pic",
        "Inv No",
        "Tenant Name",
        "Booking Date",
        "Mobile No",
        "Floor Name",
        "Room Name",
        "Bed Name",
        "Amount",
        "Available Amount",
        "Status",
        "Invoice Date",
        "Action",
      ]);
    });

    it("renders a row per booking mapped through tableHeaders", () => {
      setup();
      expect(rowCells("inv1")).toEqual([
        "RV",
        "INV-1",
        "RaviRavi",
        "01/11/2026",
        "9876543210",
        "Ground",
        "R1",
        "B1",
        "₹5000",
        "₹2000",
        "Partially Redeemed",
        "02/11/2026",
        "",
      ]);
    });

    it("null values render as '-' and an http profile picture renders an image", () => {
      const { container } = setup();
      expect(rowCells("inv2")).toEqual([
        "",
        "INV-2",
        "MeenaMeena",
        "-",
        "-",
        "-",
        "-",
        "-",
        "-",
        "-",
        "Available",
        "-",
        "",
      ]);
      expect(container.querySelector('img[src="https://x/p.png"]')).not.toBeNull();
    });

    it("colours the status badge from the status map", () => {
      setup();
      const badge = within(screen.getByTestId("booking-action-2-inv3")).getByText("Redeemed");
      expect(badge).toHaveStyle({ backgroundColor: "#EFFFF2" });
    });

    it("passes the pagination props from the response", () => {
      setup();
      expect(screen.getByTestId("pagination-stub")).toHaveTextContent("page 1/4 records 3 size 10 tenant=true");
    });
  });

  describe("empty state", () => {
    it("shows the no-data message without table or pagination", () => {
      setup({ withRows: false });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Retainer found yet")).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(screen.queryByTestId("pagination-stub")).not.toBeInTheDocument();
    });

    it("while searching shows 'No Search Results Found'; Clear Search resets", () => {
      const { store } = setup({ withRows: false });
      fireEvent.change(searchInput(), { target: { value: "zz" } });
      act(() => vi.advanceTimersByTime(500));
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall({ name: "zz" }));
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("no-data-message-clear-search-btn"));
      expect(searchInput()).toHaveValue("");
      expect(store.dispatched).toContainEqual(CLEARED_FILTERS);
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall());
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
    });

    // Current behaviour: the Customize icon sits in the toolbar, but its panel
    // lives inside the table container (Booking.jsx:1589), so with no rows it
    // does nothing.
    it("the Customize icon opens nothing without rows", () => {
      setup({ withRows: false });
      fireEvent.click(screen.getByTestId("booking-open-icon"));
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
    });
  });

  describe("permissions (module 'Invoice')", () => {
    it("without read permission shows the restricted message and hides the list", () => {
      setup({ perms: { canRead: false } });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByText("Total Retainer Amount")).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(screen.queryByTestId("booking-btn")).not.toBeInTheDocument();
    });

    // Current behaviour: the list request (Booking.jsx:590) is not gated by
    // read permission and the search box stays enabled.
    it("still requests the list and keeps search enabled without read permission", () => {
      const { store } = setup({ perms: { canRead: false } });
      expect(ofType(store, "GET_BOOKING_LIST")).toHaveLength(1);
      expect(searchInput()).toBeEnabled();
    });

    it("Retainer is disabled without update permission", () => {
      setup({ perms: { canUpdate: false } });
      expect(screen.getByTestId("booking-retainer-btn")).toBeDisabled();
    });

    it("Retainer and row apply actions are disabled when the subscription is inactive", () => {
      setup({ subscriptionActive: false });
      expect(screen.getByTestId("booking-retainer-btn")).toBeDisabled();
      openDots("inv1");
      expect(screen.getByTestId("booking-apply-invoices-btn-inv1")).toBeDisabled();
    });
  });

  describe("Retainer button", () => {
    it("navigates to the add-retainer page for the hostel", () => {
      setup();
      fireEvent.click(screen.getByTestId("booking-retainer-btn"));
      expect(navigate).toHaveBeenCalledWith("/add-retainer/h1");
      expect(toastError).not.toHaveBeenCalled();
    });

    it("without a hostel shows a toast instead", () => {
      setup({ hostelId: "" });
      fireEvent.click(screen.getByTestId("booking-retainer-btn"));
      expect(navigate).not.toHaveBeenCalled();
      expect(toastError).toHaveBeenCalledWith(
        "Please add a hostel before adding invoice information.",
        expect.objectContaining({ hideProgressBar: true, autoClose: 1500 }),
      );
    });
  });

  describe("search", () => {
    it("debounces the name by 500ms", () => {
      const { store } = setup();
      fireEvent.change(searchInput(), { target: { value: "Ravi" } });
      act(() => vi.advanceTimersByTime(499));
      expect(ofType(store, "GET_BOOKING_LIST")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall({ name: "Ravi" }));
      expect(lastOfType(store, "SET_BOOKING_FILTERS")).toEqual(savedFilters({ name: "Ravi" }));
    });

    it("only the last value typed within the window is sent", () => {
      const { store } = setup();
      fireEvent.change(searchInput(), { target: { value: "Ra" } });
      act(() => vi.advanceTimersByTime(300));
      fireEvent.change(searchInput(), { target: { value: "Ravi" } });
      act(() => vi.advanceTimersByTime(500));
      expect(ofType(store, "GET_BOOKING_LIST").map((a) => a.payload.name)).toEqual(["", "Ravi"]);
    });

    it("clearing the box saves an empty name and requests without it immediately", () => {
      const { store } = setup();
      fireEvent.change(searchInput(), { target: { value: "Ravi" } });
      act(() => vi.advanceTimersByTime(500));
      fireEvent.change(searchInput(), { target: { value: "" } });
      expect(store.dispatched.slice(-3)).toEqual([
        { type: "SET_BOOKING_FILTERS", payload: { ...EMPTY_FILTERS, name: "" } },
        listCall(),
        savedFilters(),
      ]);
    });

    // Current behaviour: the page reset (Booking.jsx:513) and the fetch
    // (Booking.jsx:590) run in the same commit, so a search on page 2 is sent
    // once with page 2 and again with page 1.
    it("a search on page 2 is sent twice (page 2, then page 1)", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      fireEvent.change(searchInput(), { target: { value: "Ravi" } });
      act(() => vi.advanceTimersByTime(500));
      expect(ofType(store, "GET_BOOKING_LIST").map((a) => a.payload)).toEqual([
        listCall().payload,
        listCall({ page: 2 }).payload,
        listCall({ page: 2, name: "Ravi" }).payload,
        listCall({ name: "Ravi" }).payload,
      ]);
    });
  });

  describe("status and period selects", () => {
    it("status lists All plus the response's statuses", () => {
      setup();
      const options = within(screen.getByTestId("booking-selected-bill-status-select"))
        .getAllByRole("option")
        .slice(1)
        .map((o) => o.textContent);
      expect(options).toEqual(["All", "Booked", "Redeemed"]);
      expect(statusSelect()).toHaveValue("ALL");
    });

    it("choosing a status saves it and requests it", () => {
      const { store } = setup();
      fireEvent.change(statusSelect(), { target: { value: "BOOKED" } });
      expect(store.dispatched.slice(-3)).toEqual([
        {
          type: "SET_BOOKING_FILTERS",
          payload: { ...EMPTY_FILTERS, status: "BOOKED", statusLabel: "Booked" },
        },
        listCall({ status: "BOOKED" }),
        savedFilters({ status: "BOOKED", statusLabel: "Booked" }),
      ]);
      expect(statusSelect()).toHaveValue("BOOKED");
    });

    it("switching back to All sends an empty status", () => {
      const { store } = setup();
      fireEvent.change(statusSelect(), { target: { value: "BOOKED" } });
      fireEvent.change(statusSelect(), { target: { value: "ALL" } });
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall());
      expect(ofType(store, "SET_BOOKING_FILTERS").at(-2).payload).toMatchObject({ status: "", statusLabel: "" });
    });

    it("period lists the response's periods", () => {
      setup();
      const options = within(screen.getByTestId("booking-month-change-select"))
        .getAllByRole("option")
        .slice(1)
        .map((o) => o.textContent);
      expect(options).toEqual(["This Month", "Last Month"]);
    });

    it("choosing a period saves it and requests it", () => {
      const { store } = setup();
      fireEvent.change(monthSelect(), { target: { value: "THIS_MONTH" } });
      expect(store.dispatched.slice(-3)).toEqual([
        {
          type: "SET_BOOKING_FILTERS",
          payload: { ...EMPTY_FILTERS, period: "THIS_MONTH", periodLabel: "This Month" },
        },
        listCall({ period: "THIS_MONTH" }),
        savedFilters({ period: "THIS_MONTH", periodLabel: "This Month" }),
      ]);
      expect(monthSelect()).toHaveValue("THIS_MONTH");
    });

    it("a saved store status wins over the dropdown selection", () => {
      const { store } = setup({ filters: { ...EMPTY_FILTERS, status: "REDEEMED", statusLabel: "Redeemed" } });
      fireEvent.change(statusSelect(), { target: { value: "BOOKED" } });
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall({ status: "REDEEMED" }));
    });
  });

  describe("filter drawer and chips", () => {
    it("the filter button opens BookingsFilter with the page size, and it can close", () => {
      setup();
      expect(screen.queryByTestId("bookings-filter-stub")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("booking-btn"));
      expect(screen.getByTestId("bookings-filter-stub")).toHaveTextContent("filter show=true size=10");
      fireEvent.click(screen.getByTestId("bookings-filter-stub-close"));
      expect(screen.queryByTestId("bookings-filter-stub")).not.toBeInTheDocument();
    });

    it("no chips and no Reset with the empty reducer filters", () => {
      setup();
      expect(screen.queryByTestId("booking-reset-action")).not.toBeInTheDocument();
    });

    it("no chips when bookingFilters is missing", () => {
      setup({ filters: undefined });
      expect(screen.queryByTestId("booking-reset-action")).not.toBeInTheDocument();
    });

    it("shows a chip for each saved filter", () => {
      setup({
        filters: {
          ...EMPTY_FILTERS,
          statusLabel: "Booked",
          periodLabel: "This Month",
          name: "Ravi",
          floor: "Ground",
          room: "R1",
          minPaidAmount: "100",
          maxPaidAmount: "900",
          paymentMode: "Cash",
        },
      });
      const chipText = (label) => screen.getByText(`${label} :`, { exact: false }).textContent;
      expect(chipText("Status")).toBe("Status :Booked");
      expect(chipText("Period")).toBe("Period :This Month");
      expect(chipText("Search")).toBe("Search :Ravi");
      expect(chipText("Floor")).toBe("Floor :Ground");
      expect(chipText("Room")).toBe("Room :R1");
      expect(chipText("Min Paid")).toBe("Min Paid :₹ 100");
      expect(chipText("Max Paid")).toBe("Max Paid :₹ 900");
      expect(chipText("Payment Mode")).toBe("Payment Mode :Cash");
      expect(screen.getByTestId("booking-reset-action")).toBeInTheDocument();
    });

    it("an 'All' status label and array floors/rooms", () => {
      setup({
        filters: {
          ...EMPTY_FILTERS,
          statusLabel: "All",
          floor: [{ label: "Ground" }, "First"],
          room: [{ label: "R1" }],
        },
      });
      expect(screen.queryByText("Status :", { exact: false })).not.toBeInTheDocument();
      expect(screen.getAllByText("Floor :", { exact: false }).map((c) => c.textContent)).toEqual([
        "Floor :Ground",
        "Floor :First",
      ]);
      expect(screen.getByText("Room :", { exact: false })).toHaveTextContent("Room :R1");
    });

    // Current behaviour (Booking.jsx:814/823): the paid-amount checks only
    // exclude "" and null, so filters without those keys show "₹ undefined" chips.
    it("filters missing the paid-amount keys show '₹ undefined' chips", () => {
      setup({ filters: { statusLabel: "Booked" } });
      expect(screen.getByText("Min Paid :", { exact: false })).toHaveTextContent("Min Paid :₹ undefined");
      expect(screen.getByText("Max Paid :", { exact: false })).toHaveTextContent("Max Paid :₹ undefined");
    });

    // Current behaviour: once the fetch effect has saved `minAmount`/`maxAmount`
    // (Booking.jsx:652) next to `minPaidAmount`/`maxPaidAmount`, both pairs of chips show.
    it("paid amounts saved under both key names show duplicate chips", () => {
      setup({
        filters: { ...EMPTY_FILTERS, minPaidAmount: "100", minAmount: "100", maxPaidAmount: "900", maxAmount: "900" },
      });
      expect(screen.getByText("Min Paid :", { exact: false })).toHaveTextContent("₹ 100");
      expect(screen.getByText("Min Amount :", { exact: false })).toHaveTextContent("₹ 100");
      expect(screen.getByText("Max Paid :", { exact: false })).toHaveTextContent("₹ 900");
      expect(screen.getByText("Max Amount :", { exact: false })).toHaveTextContent("₹ 900");
    });

    it("Reset clears the filters, reloads with page/size only and hides the chips", () => {
      const { store } = setup({ filters: { ...EMPTY_FILTERS, statusLabel: "Booked", status: "BOOKED" } });
      fireEvent.click(screen.getByTestId("booking-reset-action"));
      expect(store.dispatched.slice(-2)).toEqual([
        CLEARED_FILTERS,
        { type: "GET_BOOKING_LIST", payload: { hostelId: "h1", page: 1, size: 10 } },
      ]);
      expect(screen.queryByTestId("booking-reset-action")).not.toBeInTheDocument();
    });

    // Current behaviour (Booking.jsx:701): Reset keeps the current page.
    it("Reset on page 2 reloads page 2", () => {
      const { store } = setup({ filters: { ...EMPTY_FILTERS, periodLabel: "This Month" } });
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      fireEvent.click(screen.getByTestId("booking-reset-action"));
      expect(store.dispatched.slice(-2)).toEqual([
        CLEARED_FILTERS,
        { type: "GET_BOOKING_LIST", payload: { hostelId: "h1", page: 2, size: 10 } },
      ]);
    });

    it("Reset resets the selects and the search box, then re-requests without them", () => {
      const { store } = setup({ filters: { ...EMPTY_FILTERS, periodLabel: "This Month" } });
      fireEvent.change(monthSelect(), { target: { value: "LAST_MONTH" } });
      fireEvent.change(statusSelect(), { target: { value: "BOOKED" } });
      fireEvent.change(searchInput(), { target: { value: "Ra" } });
      const before = store.dispatched.length;
      fireEvent.click(screen.getByTestId("booking-reset-action"));
      expect(store.dispatched.slice(before, before + 2)).toEqual([
        CLEARED_FILTERS,
        { type: "GET_BOOKING_LIST", payload: { hostelId: "h1", page: 1, size: 10 } },
      ]);
      expect(searchInput()).toHaveValue("");
      expect(statusSelect()).toHaveValue("ALL");
      expect(monthSelect()).toHaveValue("");
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall());
    });
  });

  describe("pagination", () => {
    it("changing the page requests that page", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall({ page: 2 }));
    });

    it("changing the size requests that size", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-size-20"));
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual(listCall({ size: 20 }));
      expect(screen.getByTestId("pagination-stub")).toHaveTextContent("size 20");
    });
  });

  describe("row navigation", () => {
    it("clicking a row opens the retainer invoice details", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("booking-action-2-inv1"));
      expect(navigate).toHaveBeenCalledWith("/retainer-invoice/details/inv1", {
        state: { rowData: "inv1" },
      });
      expect(ofType(store, "CUSTOMERDETAILS")).toHaveLength(0);
    });

    // Current behaviour (Booking.jsx:1275): the id uses the column key, so
    // every row shares "booking-action-3-Tenant Name".
    it("the tenant-name test id repeats on every row", () => {
      setup();
      expect(screen.getAllByTestId("booking-action-3-Tenant Name")).toHaveLength(3);
    });

    it("the tenant name opens the tenant profile without opening the invoice", () => {
      const { store } = setup();
      fireEvent.click(screen.getAllByTestId("booking-action-3-Tenant Name")[1]);
      expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c2" } });
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith("/tenant/details/c2", {
        state: { customerId: "c2", IsOverView: true, totriggerBillTap: false, isBookingWay: true },
      });
    });
  });

  describe("row menu and apply actions", () => {
    it("the dots open the menu without navigating, and toggle it closed", () => {
      setup();
      openDots("inv1");
      expect(screen.getByTestId("booking-apply-invoices-btn-inv1")).toHaveTextContent("Apply Invoices");
      expect(navigate).not.toHaveBeenCalled();
      openDots("inv1");
      expect(screen.queryByTestId("booking-apply-invoices-btn-inv1")).not.toBeInTheDocument();
    });

    it("closes on a mousedown outside but not inside", () => {
      setup();
      openDots("inv1");
      fireEvent.mouseDown(screen.getByTestId("booking-apply-invoices-btn-inv1"));
      expect(screen.getByTestId("booking-apply-invoices-btn-inv1")).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByTestId("booking-apply-invoices-btn-inv1")).not.toBeInTheDocument();
    });

    it("Booking/Advance rows: Apply Invoices opens ApplyInvoices with the row's api data and closes the menu", () => {
      setup();
      openDots("inv1");
      fireEvent.click(screen.getByTestId("booking-apply-invoices-btn-inv1"));
      expect(screen.getByTestId("apply-invoices-stub")).toHaveTextContent(
        `apply show=true details=${JSON.stringify(api1)}`,
      );
      expect(screen.queryByTestId("booking-apply-invoices-btn-inv1")).not.toBeInTheDocument();
      expect(navigate).not.toHaveBeenCalled();
      fireEvent.click(screen.getByTestId("apply-invoices-stub-close"));
      expect(screen.queryByTestId("apply-invoices-stub")).not.toBeInTheDocument();
    });

    // Current behaviour (Booking.jsx:333): unlike Apply Invoices, this does
    // not close the row menu.
    it("other rows: Apply to Invoices opens RetainerApplyInvoice and leaves the menu open", () => {
      setup();
      openDots("inv2");
      expect(screen.queryByTestId("booking-apply-invoices-btn-inv2")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("booking-apply-to-invoices-btn-inv2"));
      expect(screen.getByTestId("retainer-apply-stub")).toHaveTextContent(
        `retainer show=true details=${JSON.stringify(api2)}`,
      );
      expect(screen.getByTestId("booking-apply-to-invoices-btn-inv2")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("retainer-apply-stub-close"));
      expect(screen.queryByTestId("retainer-apply-stub")).not.toBeInTheDocument();
    });

    it("the apply action is disabled when the row cannot apply", () => {
      setup();
      openDots("inv3");
      expect(screen.getByTestId("booking-apply-invoices-btn-inv3")).toBeDisabled();
    });

    it("the apply action is disabled without update permission", () => {
      setup({ perms: { canUpdate: false } });
      openDots("inv2");
      expect(screen.getByTestId("booking-apply-to-invoices-btn-inv2")).toBeDisabled();
    });
  });

  describe("customize columns", () => {
    const openCustomize = () => fireEvent.click(screen.getByTestId("booking-open-icon"));
    const checkboxes = () => screen.getAllByTestId("booking-customize-items-checkbox");

    it("lists every column with its selection", () => {
      setup();
      openCustomize();
      expect(screen.getByText("Customize Tabs")).toBeInTheDocument();
      expect(checkboxes().map((c) => c.checked)).toEqual(columnList.map((c) => c.selected));
      expect(screen.getByTestId("booking-customize-items-action")).toHaveTextContent("Select all");
    });

    it("the overlay closes the panel", () => {
      setup();
      openCustomize();
      fireEvent.click(screen.getByTestId("booking-open-action"));
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
    });

    it("searching filters the column list", () => {
      setup();
      openCustomize();
      fireEvent.change(screen.getByTestId("booking-search-text-input"), { target: { value: "name" } });
      expect(checkboxes()).toHaveLength(4);
      fireEvent.change(screen.getByTestId("booking-search-text-input"), { target: { value: "zzz" } });
      expect(screen.getByText("No results found")).toBeInTheDocument();
    });

    it("Select all / Unselect all toggles every column", () => {
      setup();
      openCustomize();
      fireEvent.click(screen.getByTestId("booking-customize-items-action"));
      expect(checkboxes().every((c) => c.checked)).toBe(true);
      expect(screen.getByTestId("booking-customize-items-action")).toHaveTextContent("Unselect all");
      fireEvent.click(screen.getByTestId("booking-customize-items-action"));
      expect(checkboxes().some((c) => c.checked)).toBe(false);
    });

    it("Save with no column selected shows an error and dispatches nothing", () => {
      const { store } = setup();
      openCustomize();
      fireEvent.click(screen.getByTestId("booking-customize-items-action"));
      fireEvent.click(screen.getByTestId("booking-customize-items-action"));
      fireEvent.click(screen.getByTestId("booking-save-btn"));
      expect(screen.getByText("Please select at least one column")).toBeInTheDocument();
      expect(ofType(store, "CUSTOMIZE_COLUMNS_BOOKING_SAGA")).toHaveLength(0);
    });

    it("toggling a column and saving sends the full ordered list", () => {
      const { store } = setup();
      openCustomize();
      fireEvent.click(checkboxes()[0]);
      fireEvent.click(screen.getByTestId("booking-save-btn"));
      expect(lastOfType(store, "CUSTOMIZE_COLUMNS_BOOKING_SAGA")).toEqual({
        type: "CUSTOMIZE_COLUMNS_BOOKING_SAGA",
        payload: {
          hostelId: "h1",
          customize: columnList.map((c, i) => ({
            fieldName: c.fieldName,
            isSelected: i === 0 ? false : c.selected,
            order: i + 1,
          })),
        },
      });
      expect(screen.getByTestId("booking-save-btn")).toHaveTextContent("Saving...");
      expect(screen.getByTestId("booking-save-btn")).toBeDisabled();
    });

    it("unchecking a column hides it from the table immediately", () => {
      setup();
      openCustomize();
      fireEvent.click(checkboxes()[0]);
      expect(screen.queryByRole("columnheader", { name: "Profile Pic" })).not.toBeInTheDocument();
    });

    it("Reset restores the original selection", () => {
      setup();
      openCustomize();
      fireEvent.click(checkboxes()[0]);
      fireEvent.click(screen.getByTestId("booking-reset-btn"));
      expect(checkboxes().map((c) => c.checked)).toEqual(columnList.map((c) => c.selected));
    });

    it("closing discards unsaved changes", () => {
      setup();
      openCustomize();
      fireEvent.click(checkboxes()[0]);
      openCustomize();
      openCustomize();
      expect(checkboxes()[0]).toBeChecked();
    });

    it("on save success (200) reloads, closes and clears the status after 100ms", () => {
      const { store } = setup();
      openCustomize();
      fireEvent.click(screen.getByTestId("booking-save-btn"));
      updateState(store, buildState({ Booking: { successBookingCustomizeColumns: 200 } }));
      expect(lastOfType(store, "GET_BOOKING_LIST")).toEqual({
        type: "GET_BOOKING_LIST",
        payload: { hostelId: "h1", page: 1, size: 10 },
      });
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(99));
      expect(ofType(store, "REMOVE_CUSTOMIZE_COLUMNS_BOOKING_REDUCER")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_CUSTOMIZE_COLUMNS_BOOKING_REDUCER" });
      openCustomize();
      expect(screen.getByTestId("booking-save-btn")).toHaveTextContent("Save");
    });
  });

  describe("status-code follow-ups", () => {
    it("after invoices are applied (201) reloads with page/size and clears the code", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      updateState(store, buildState({ Booking: { applyinvoiceSuccessCode: 201 } }));
      expect(store.dispatched.slice(-2)).toEqual([
        { type: "GET_BOOKING_LIST", payload: { hostelId: "h1", page: 2, size: 10 } },
        { type: "REMOVE_APPLY_INVOICE_REDUCER" },
      ]);
    });

    it("clears a created retainer status (201)", () => {
      const { store } = setup({ UsersList: { createRetainerInvoiceStatusCode: 201 } });
      expect(store.dispatched).toContainEqual({ type: "REMOVE_CREATE_RETAINER_REDUCER" });
    });

    it("clears a network error immediately and stops the spinner", () => {
      const { store, container } = setup({ Booking: { statusCodeGetBooking: 0 } });
      expect(spinner(container)).not.toBeNull();
      updateState(store, buildState({ Booking: { statusCodeGetBooking: 0 }, createAccount: { networkError: "x" } }));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
      expect(spinner(container)).toBeNull();
    });

    it("clears an access-restriction error after 100ms and stops the spinner", () => {
      const { store, container } = setup({ Booking: { statusCodeGetBooking: 0 } });
      updateState(
        store,
        buildState({ Booking: { statusCodeGetBooking: 0 }, UsersList: { accessRestrictionError: "Restricted" } }),
      );
      expect(spinner(container)).toBeNull();
      act(() => vi.advanceTimersByTime(99));
      expect(ofType(store, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    });
  });

  describe("hostel change and unmount", () => {
    it("a new hostel clears the saved filters and requests its list", () => {
      const { store } = setup();
      const before = store.dispatched.length;
      updateState(store, buildState({ hostelId: "h2" }));
      expect(store.dispatched.slice(before)).toEqual([
        CLEARED_FILTERS,
        listCall({ hostelId: "h2" }),
        savedFilters(),
      ]);
    });

    it("clears the saved filters once on unmount", () => {
      const { store, unmount } = setup();
      const before = store.dispatched.length;
      unmount();
      expect(store.dispatched.slice(before)).toEqual([CLEARED_FILTERS]);
    });
  });
});
