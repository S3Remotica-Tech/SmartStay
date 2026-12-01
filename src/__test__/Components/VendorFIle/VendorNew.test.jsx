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
vi.mock("../../../Pages/VendorFIle/AddVendorNew", () => stub("add-vendor"));
vi.mock("../../../Pages/VendorFIle/SettlementPayment", () => stub("settlement-payment"));
vi.mock("../../../Pages/VendorFIle/VendorOverView", () => stub("vendor-overview"));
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
import Vendor from "../../../Pages/VendorFIle/VendorNew";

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

const VendorList = {
  totalVendors: 2,
  currentPage: 1,
  totalPages: 3,
  vendorSummary: { totalVendors: 2, totalPurchase: 5000, totalPaid: 3000, outstandingAmount: 2000 },
  filterOptions: {
    category: [{ type: "c1", name: "Grocery" }],
    paymentStatus: ["Fully Settled", "Not Paid"],
  },
  tableHeaders: [
    "Profile Pic",
    "Full Name",
    "Mobile No",
    "Email ID",
    "Vendor Code",
    "Vendor Category",
    "Outstanding",
    "Payment Status",
    "Credit Limit",
    "businessName",
  ],
  vendors: [
    [
      "http://img/p.png",
      "Ravi Traders",
      "9876543210",
      "ravi@x.com",
      "VC-1",
      "Grocery",
      1500,
      "Not Paid",
      10000,
      { a: 1 },
      { vendorId: 7, status: "active" },
    ],
    ["KM", "Kumar Stores", "9000000000", null, "VC-2", "Dairy", 0, "Fully Settled", null, "Kumar Co", { vendorId: 8 }],
  ],
  columnList: [
    { fieldName: "Profile Pic", selected: true },
    { fieldName: "Full Name", selected: true },
    { fieldName: "Mobile No", selected: true },
    { fieldName: "Email ID", selected: true },
    { fieldName: "Vendor Code", selected: true },
    { fieldName: "Vendor Category", selected: true },
    { fieldName: "Outstanding", selected: true },
    { fieldName: "Payment Status", selected: true },
    { fieldName: "Credit Limit", selected: true },
    { fieldName: "businessName", selected: true },
    { fieldName: "Address", selected: true },
    { fieldName: "Credit Period", selected: false },
  ],
};

const withData = { getVendorStatusCode: 200, VendorList };

const buildState = ({
  perms = {},
  subscriptionActive = true,
  hostelId = "h1",
  ComplianceList: cl = {},
  UsersList: ul = {},
} = {}) => {
  const p = permissionState(
    "Vendor",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscriptionActive,
  );
  return {
    login: { selectedHostel_Id: hostelId },
    ComplianceList: { vendorFilters: {}, ...cl },
    UsersList: { ...p.UsersList, ...ul },
    AssetList: p.AssetList,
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

const setup = (stateOpts = {}, route = "/") =>
  renderWithStore(<Vendor />, { preloadedState: buildState(stateOpts), route });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const lastOf = (store, type) => ofType(store, type).at(-1);
const propsOf = (id) => JSON.parse(screen.getByTestId(id).getAttribute("data-props"));
const searchBox = () => screen.getByTestId("vendor-new-input-change-input");
const categorySelect = () => within(screen.getByTestId("vendor-new-statusselect-select")).getByRole("combobox");
const statusSelect = () => within(screen.getByTestId("vendor-new-statusselect-select-2")).getByRole("combobox");
const openDots = (i = 0) => fireEvent.click(screen.getByTestId(`vendor-new-action-3-${i}`));
const openCustomize = () => fireEvent.click(screen.getByTestId("vendor-new-open-icon"));

const blankFilters = {
  paymentStatus: "",
  paymentStatusLabel: "",
  search: "",
  categoryName: "",
  categoryId: "",
};

const originalWidth = window.innerWidth;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = originalWidth;
});

describe("Vendors list page (VendorNew)", () => {
  describe("initial load", () => {
    it("dispatches VENDORLIST once with hostel, page 1, size 10 and empty filters", () => {
      const { store } = setup();
      expect(ofType(store, "VENDORLIST")).toEqual([
        {
          type: "VENDORLIST",
          payload: { hostelId: "h1", page: 1, size: 10, categoryId: "", paymentStatus: "", name: "" },
        },
      ]);
      // Current behaviour: the stored categoryId is "ALL" (not ""), unlike the request.
      expect(store.dispatched).toContainEqual({
        type: "SET_VENDOR_FILTERS",
        payload: { paymentStatus: "", search: "", categoryId: "ALL" },
      });
    });

    it("does not re-request when the debounce settles on the same empty search", () => {
      const { store } = setup();
      act(() => vi.advanceTimersByTime(2000));
      expect(ofType(store, "VENDORLIST")).toHaveLength(1);
    });

    it("uses page size 20 on wide screens (>= 1440px)", () => {
      window.innerWidth = 1440;
      const { store } = setup();
      expect(lastOf(store, "VENDORLIST").payload.size).toBe(20);
    });

    it("does not load without a selected hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(ofType(store, "VENDORLIST")).toHaveLength(0);
    });

    it("reloads for a new hostel", () => {
      const { store } = setup();
      updateState(store, buildState({ hostelId: "h2" }));
      expect(lastOf(store, "VENDORLIST").payload).toEqual({
        hostelId: "h2",
        page: 1,
        size: 10,
        categoryId: "",
        paymentStatus: "",
        name: "",
      });
    });

    it("clears the stored filters on unmount", () => {
      const { store, unmount } = setup();
      unmount();
      expect(lastOf(store, "SET_VENDOR_FILTERS")).toEqual({ type: "SET_VENDOR_FILTERS", payload: blankFilters });
    });

    it("opens the overview from router state (navigateToVendorOverviewSelectedVendorId)", () => {
      setup({}, { pathname: "/vendor", state: { navigateToVendorOverviewSelectedVendorId: 9 } });
      expect(propsOf("vendor-overview")).toEqual({ show: true, selectedVendorId: 9, trigger: true });
      fireEvent.click(screen.getByTestId("vendor-overview-onClose"));
      expect(screen.queryByTestId("vendor-overview")).not.toBeInTheDocument();
    });

    it("opens AddVendorNew from router state (isVendorForm)", () => {
      setup({}, { pathname: "/vendor", state: { isVendorForm: true } });
      expect(propsOf("add-vendor")).toEqual({ show: true, currentItem: "" });
      fireEvent.click(screen.getByTestId("add-vendor-setShow"));
      expect(screen.queryByTestId("add-vendor")).not.toBeInTheDocument();
    });
  });

  describe("rendering", () => {
    it("shows the title, search box and Add Vendor", () => {
      setup();
      expect(screen.getByText("Vendor")).toBeInTheDocument();
      expect(searchBox()).toBeEnabled();
      expect(screen.getByTestId("vendor-new-add-vendor-btn")).toBeEnabled();
    });

    it("shows zeroed stat cards before data arrives", () => {
      setup();
      ["Total Vendors", "Total Purchase", "Total Paid", "Outstanding (Payable)"].forEach((l) =>
        expect(screen.getByText(l)).toBeInTheDocument(),
      );
      expect(screen.getByText("0")).toBeInTheDocument();
      expect(screen.getAllByText("₹ 0")).toHaveLength(3);
    });

    it("shows the stat cards from the response and clears the status code", () => {
      const { store } = setup({ ComplianceList: withData });
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("₹ 5000")).toBeInTheDocument();
      expect(screen.getByText("₹ 3000")).toBeInTheDocument();
      expect(screen.getByText("₹ 2000")).toBeInTheDocument();
      expect(ofType(store, "CLEAR_GET_VENDOR_STATUS_CODE")).toHaveLength(1);
    });

    it("ignores VendorList until the status code is 200", () => {
      setup({ ComplianceList: { VendorList } });
      expect(screen.queryByTestId("vendor-new-action-2-0")).not.toBeInTheDocument();
    });

    it("renders the selected columns only, plus Action", () => {
      setup({ ComplianceList: withData });
      [
        "Profile Pic",
        "Full Name",
        "Mobile No",
        "Email ID",
        "Vendor Code",
        "Vendor Category",
        "Outstanding",
        "Payment Status",
        "Credit Limit",
        "businessName",
        "Address",
        "Action",
      ].forEach((h) => expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument());
      expect(screen.queryByRole("columnheader", { name: "Credit Period" })).not.toBeInTheDocument();
    });

    it("maps row values by header", () => {
      setup({ ComplianceList: withData });
      const row = screen.getByTestId("vendor-new-action-2-0");
      expect(within(row).getByAltText("profile")).toHaveAttribute("src", "http://img/p.png");
      expect(within(row).getAllByText("Ravi Traders")).toHaveLength(2); // cell + hover tooltip
      ["9876543210", "ravi@x.com", "VC-1", "Grocery", "₹1500", "10000"].forEach((t) =>
        expect(within(row).getByText(t)).toBeInTheDocument(),
      );
    });

    it("shows initials for a non-URL profile pic and '-' for nulls/objects", () => {
      setup({ ComplianceList: withData });
      const row0 = screen.getByTestId("vendor-new-action-2-0");
      const row1 = screen.getByTestId("vendor-new-action-2-1");
      expect(within(row1).getByText("KM")).toBeInTheDocument();
      expect(within(row1).getByText("Kumar Co")).toBeInTheDocument();
      // Email + Credit Limit are null on row 1.
      expect(within(row1).getAllByText("-")).toHaveLength(2);
      // businessName is an object on row 0 -> "-".
      expect(within(row0).getAllByText("-")).toHaveLength(1);
    });

    // Current behaviour: getAddress reads houseNo/area/... which headerKeyMap never
    // fills, so the Address column is always blank.
    it("the Address column is always empty", () => {
      setup({ ComplianceList: withData });
      const row = screen.getByTestId("vendor-new-action-2-0");
      const cells = within(row).getAllByRole("cell");
      expect(cells[10]).toHaveTextContent(/^$/);
    });

    it("colours the payment status pill", () => {
      setup({ ComplianceList: withData });
      expect(within(screen.getByTestId("vendor-new-action-2-0")).getByText("Not Paid")).toHaveStyle({
        backgroundColor: "#FEE4E2",
      });
      expect(within(screen.getByTestId("vendor-new-action-2-1")).getByText("Fully Settled")).toHaveStyle({
        backgroundColor: "#EFFFF2",
      });
    });

    it("passes the pagination figures to ApiPagination", () => {
      setup({ ComplianceList: withData });
      expect(screen.getByTestId("api-pagination")).toHaveTextContent("page 1/3 of 2 size 10");
    });
  });

  describe("empty state", () => {
    it("shows 'No Vendor found yet' without pagination", () => {
      setup();
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Vendor found yet")).toBeInTheDocument();
      expect(screen.queryByTestId("api-pagination")).not.toBeInTheDocument();
    });

    // Current behaviour: the Customize panel lives inside the table branch, so it
    // can never open while the list is empty.
    it("Customize does nothing while the list is empty", () => {
      setup();
      openCustomize();
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
    });

    it("while searching shows 'No Search Results Found'; Clear Search resets", () => {
      const { store } = setup();
      fireEvent.change(searchBox(), { target: { value: "zz" } });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("no-data-message-clear-search-btn"));
      expect(searchBox()).toHaveValue("");
      expect(store.dispatched).toContainEqual({ type: "SET_VENDOR_FILTERS", payload: blankFilters });
      expect(lastOf(store, "VENDORLIST")).toEqual({
        type: "VENDORLIST",
        payload: { hostelId: "h1", page: 1, size: 10 },
      });
    });
  });

  describe("permissions (module 'Vendor')", () => {
    it("without read access shows Permission Restricted and disables search", () => {
      setup({ perms: { canRead: false }, ComplianceList: withData });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByTestId("vendor-new-action-2-0")).not.toBeInTheDocument();
      expect(searchBox()).toBeDisabled();
    });

    // Current behaviour: the list request is sent even without read access.
    it("still requests the list without read access", () => {
      const { store } = setup({ perms: { canRead: false } });
      expect(ofType(store, "VENDORLIST")).toHaveLength(1);
    });

    it("without write access disables Add Vendor", () => {
      setup({ perms: { canWrite: false } });
      expect(screen.getByTestId("vendor-new-add-vendor-btn")).toBeDisabled();
    });

    it("without update/delete access the menu buttons are disabled", () => {
      setup({ perms: { canUpdate: false, canDelete: false }, ComplianceList: withData });
      openDots(0);
      expect(screen.getByTestId("vendor-new-edit-btn-0")).toBeDisabled();
      expect(screen.getByTestId("vendor-new-delete-btn-0")).toBeDisabled();
    });

    it("an inactive subscription disables Add/Edit/Delete but keeps the list", () => {
      setup({ subscriptionActive: false, ComplianceList: withData });
      expect(screen.getByTestId("vendor-new-add-vendor-btn")).toBeDisabled();
      openDots(0);
      expect(screen.getByTestId("vendor-new-edit-btn-0")).toBeDisabled();
      expect(screen.getByTestId("vendor-new-delete-btn-0")).toBeDisabled();
    });
  });

  describe("Add Vendor", () => {
    it("navigates to the add-vendor route", () => {
      setup();
      fireEvent.click(screen.getByTestId("vendor-new-add-vendor-btn"));
      expect(navigate).toHaveBeenCalledWith("/add-vendor/h1");
    });

    it("without a hostel shows an error toast instead", () => {
      setup({ hostelId: "" });
      fireEvent.click(screen.getByTestId("vendor-new-add-vendor-btn"));
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a hostel before adding vendor information.",
        expect.any(Object),
      );
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe("search", () => {
    it("debounces by 1.5s, then reloads page 1 with name and stores the search", () => {
      const { store, container } = setup();
      fireEvent.change(searchBox(), { target: { value: "ravi" } });
      expect(container.querySelector(".animate-spin")).not.toBeNull();
      act(() => vi.advanceTimersByTime(1499));
      expect(ofType(store, "VENDORLIST")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(lastOf(store, "VENDORLIST").payload).toEqual({
        hostelId: "h1",
        page: 1,
        size: 10,
        categoryId: "",
        paymentStatus: "",
        name: "ravi",
      });
      expect(lastOf(store, "SET_VENDOR_FILTERS").payload).toEqual({
        paymentStatus: "",
        search: "ravi",
        categoryId: "ALL",
      });
    });

    it("only the last value typed within the window is sent", () => {
      const { store } = setup();
      fireEvent.change(searchBox(), { target: { value: "ra" } });
      act(() => vi.advanceTimersByTime(1000));
      fireEvent.change(searchBox(), { target: { value: "ravi" } });
      act(() => vi.advanceTimersByTime(1500));
      expect(ofType(store, "VENDORLIST").map((a) => a.payload.name)).toEqual(["", "ravi"]);
    });

    it("searching from page 2 goes back to page 1", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      fireEvent.change(searchBox(), { target: { value: "ravi" } });
      act(() => vi.advanceTimersByTime(1500));
      expect(lastOf(store, "VENDORLIST").payload).toMatchObject({ page: 1, name: "ravi" });
    });
  });

  describe("quick filters", () => {
    it("lists 'All' plus the response's categories and statuses", () => {
      setup({ ComplianceList: withData });
      expect(within(categorySelect()).getByRole("option", { name: "All" })).toBeInTheDocument();
      expect(within(categorySelect()).getByRole("option", { name: "Grocery" })).toBeInTheDocument();
      expect(within(statusSelect()).getByRole("option", { name: "Not Paid" })).toBeInTheDocument();
      expect(String(categorySelect().value)).toBe("ALL");
    });

    it("category: stores the label and reloads with categoryId", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.change(categorySelect(), { target: { value: "c1" } });
      expect(store.dispatched).toContainEqual({ type: "SET_VENDOR_FILTERS", payload: { categoryName: "Grocery" } });
      expect(lastOf(store, "VENDORLIST").payload).toMatchObject({ categoryId: "c1", page: 1 });
      expect(lastOf(store, "SET_VENDOR_FILTERS").payload).toEqual({
        paymentStatus: "",
        search: "",
        categoryId: "c1",
      });
      expect(String(categorySelect().value)).toBe("c1");
    });

    it("category 'All' sends an empty categoryId", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.change(categorySelect(), { target: { value: "c1" } });
      fireEvent.change(categorySelect(), { target: { value: "ALL" } });
      expect(lastOf(store, "VENDORLIST").payload.categoryId).toBe("");
      expect(store.dispatched).toContainEqual({ type: "SET_VENDOR_FILTERS", payload: { categoryName: "All" } });
    });

    it("payment status: stores the label and reloads with paymentStatus", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.change(statusSelect(), { target: { value: "Not Paid" } });
      expect(store.dispatched).toContainEqual({
        type: "SET_VENDOR_FILTERS",
        payload: { paymentStatusLabel: "Not Paid" },
      });
      expect(lastOf(store, "VENDORLIST").payload).toMatchObject({ paymentStatus: "Not Paid", page: 1 });
      expect(String(statusSelect().value)).toBe("Not Paid");
    });

    // Current behaviour: the stat-card icons send "All" and "Partially  Paid"
    // (double space) as the payment status; neither matches a backend option.
    it("stat card filter icons reload with their hard-coded status", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.click(screen.getByTestId("vendor-new-payment-status-icon-3"));
      expect(lastOf(store, "VENDORLIST").payload.paymentStatus).toBe("Partially  Paid");
      fireEvent.click(screen.getByTestId("vendor-new-payment-status-icon-0"));
      expect(lastOf(store, "VENDORLIST").payload.paymentStatus).toBe("All");
      expect(screen.queryByTestId("vendor-new-payment-status-icon-2")).not.toBeInTheDocument(); // Total Paid
    });
  });

  describe("filter chips", () => {
    const vendorFilters = { search: "ravi", paymentStatusLabel: "Not Paid", categoryName: "Grocery" };

    it("shows one chip per stored filter", () => {
      setup({ ComplianceList: { vendorFilters } });
      ["Vendor :", "Payment Status :", "Category :"].forEach((l) => expect(screen.getByText(l)).toBeInTheDocument());
      expect(screen.getByText("ravi")).toBeInTheDocument();
      // chips make the empty state a "search" result
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    });

    it("no chips / Reset without stored filters", () => {
      setup();
      expect(screen.queryByTestId("vendor-new-reset-action")).not.toBeInTheDocument();
    });

    it("Reset clears stored filters and reloads without filters", () => {
      const { store } = setup({ ComplianceList: { vendorFilters } });
      fireEvent.click(screen.getByTestId("vendor-new-reset-action"));
      expect(store.dispatched).toContainEqual({ type: "SET_VENDOR_FILTERS", payload: blankFilters });
      expect(lastOf(store, "VENDORLIST")).toEqual({
        type: "VENDORLIST",
        payload: { hostelId: "h1", page: 1, size: 10 },
      });
    });

    // Current behaviour: with a category selected, Reset sends a filter-less
    // VENDORLIST and then the request effect sends a second one.
    it("Reset after choosing a category sends two requests", () => {
      const { store } = setup({ ComplianceList: { ...withData, vendorFilters } });
      fireEvent.change(categorySelect(), { target: { value: "c1" } });
      const before = ofType(store, "VENDORLIST").length;
      fireEvent.click(screen.getByTestId("vendor-new-reset-action"));
      expect(ofType(store, "VENDORLIST").slice(before).map((a) => a.payload)).toEqual([
        { hostelId: "h1", page: 1, size: 10 },
        { hostelId: "h1", page: 1, size: 10, categoryId: "", paymentStatus: "", name: "" },
      ]);
    });
  });

  describe("pagination", () => {
    it("page change reloads that page", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-page-2"));
      expect(lastOf(store, "VENDORLIST").payload).toMatchObject({ page: 2, size: 10 });
    });

    it("size change reloads with the new size", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.click(screen.getByTestId("api-pagination-size-50"));
      expect(lastOf(store, "VENDORLIST").payload).toMatchObject({ page: 1, size: 50 });
      expect(screen.getByTestId("api-pagination")).toHaveTextContent("size 50");
    });
  });

  describe("row actions", () => {
    it("clicking a row opens the overview for that vendor", () => {
      setup({ ComplianceList: withData });
      fireEvent.click(screen.getByTestId("vendor-new-action-2-1"));
      expect(propsOf("vendor-overview")).toEqual({ show: true, selectedVendorId: 8, trigger: false });
      fireEvent.click(screen.getByTestId("vendor-overview-onClose"));
      expect(screen.queryByTestId("vendor-overview")).not.toBeInTheDocument();
    });

    it("Settle from the overview opens SettlementPayment for the same vendor", () => {
      setup({ ComplianceList: withData });
      fireEvent.click(screen.getByTestId("vendor-new-action-2-0"));
      fireEvent.click(screen.getByTestId("vendor-overview-handleShowSettlement"));
      expect(propsOf("settlement-payment")).toEqual({ show: true, selectedVendorId: 7 });
      fireEvent.click(screen.getByTestId("settlement-payment-handleClose"));
      expect(screen.queryByTestId("settlement-payment")).not.toBeInTheDocument();
    });

    it("the dots button toggles the menu without opening the overview", () => {
      setup({ ComplianceList: withData });
      openDots(0);
      expect(screen.getByText("Edit")).toBeInTheDocument();
      expect(screen.getByText("Delete")).toBeInTheDocument();
      expect(screen.queryByTestId("vendor-overview")).not.toBeInTheDocument();
      openDots(0);
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("closes the menu on an outside click", () => {
      setup({ ComplianceList: withData });
      openDots(1);
      fireEvent.mouseDown(document.body);
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("Edit navigates to add-vendor with the row in EDIT mode", () => {
      setup({ ComplianceList: withData });
      openDots(1);
      fireEvent.click(screen.getByTestId("vendor-new-edit-btn-1"));
      expect(navigate).toHaveBeenCalledWith("/add-vendor/h1", {
        state: {
          check: "EDIT",
          currentItem: expect.objectContaining({
            fullName: "Kumar Stores",
            vendorCode: "VC-2",
            apiCall: { vendorId: 8, status: null },
          }),
        },
      });
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
      expect(screen.queryByTestId("vendor-overview")).not.toBeInTheDocument();
    });

    it("Delete opens the confirm dialog; Cancel closes it", () => {
      const { store } = setup({ ComplianceList: withData });
      openDots(0);
      fireEvent.click(screen.getByTestId("vendor-new-delete-btn-0"));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_VENDOR_ERROR" });
      expect(screen.getByText("Are you sure you want to delete this vendor?")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("vendor-new-cancel-btn"));
      act(() => vi.advanceTimersByTime(500));
      expect(screen.queryByText("Delete Vendor?")).not.toBeInTheDocument();
      expect(ofType(store, "DELETEVENDOR")).toHaveLength(0);
    });

    it("Confirm dispatches DELETEVENDOR with the vendor id and shows Deleting...", () => {
      const { store } = setup({ ComplianceList: withData });
      openDots(0);
      fireEvent.click(screen.getByTestId("vendor-new-delete-btn-0"));
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("vendor-new-confirm-delete-vendor-btn"));
      expect(store.dispatched).toEqual([
        { type: "REMOVE_DELETE_VENDOR_ERROR" },
        { type: "DELETEVENDOR", payload: { vendorId: 7 } },
      ]);
      expect(screen.getByTestId("vendor-new-confirm-delete-vendor-btn")).toBeDisabled();
      expect(screen.getByText("Deleting...")).toBeInTheDocument();
    });

    it("a delete error re-enables the Delete button", () => {
      const { store } = setup({ ComplianceList: withData });
      openDots(0);
      fireEvent.click(screen.getByTestId("vendor-new-delete-btn-0"));
      fireEvent.click(screen.getByTestId("vendor-new-confirm-delete-vendor-btn"));
      updateState(store, buildState({ ComplianceList: { ...withData, vendorRemoveError: "in use" } }));
      expect(screen.getByTestId("vendor-new-confirm-delete-vendor-btn")).toBeEnabled();
      expect(screen.getByText("Delete Vendor?")).toBeInTheDocument();
    });
  });

  describe("status-code follow-ups", () => {
    it.each([
      ["addVendorSuccessStatusCode", 201],
      ["deleteVendorStatusCode", 200],
      ["updateVendorSuccessStatusCode", 200],
    ])("%s=%s reloads (no filters) and clears the codes after 100ms", (key, code) => {
      const { store } = setup({ ComplianceList: withData });
      store.dispatched.length = 0;
      updateState(store, buildState({ ComplianceList: { ...withData, [key]: code } }));
      expect(ofType(store, "VENDORLIST")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toEqual([
        { type: "VENDORLIST", payload: { hostelId: "h1", page: 1, size: 10 } },
        { type: "CLEAR_ADD_VENDOR_STATUS_CODE" },
        { type: "CLEAR_UPDATE_VENDOR_STATUS_CODE" },
        { type: "CLEAR_DELETE_VENDOR_STATUS_CODE" },
      ]);
    });

    it("a successful delete closes the confirm dialog", () => {
      const { store } = setup({ ComplianceList: withData });
      openDots(0);
      fireEvent.click(screen.getByTestId("vendor-new-delete-btn-0"));
      fireEvent.click(screen.getByTestId("vendor-new-confirm-delete-vendor-btn"));
      updateState(store, buildState({ ComplianceList: { ...withData, deleteVendorStatusCode: 200 } }));
      act(() => vi.advanceTimersByTime(500));
      expect(screen.queryByText("Delete Vendor?")).not.toBeInTheDocument();
    });

    it("an access-restriction error is cleared after 100ms", () => {
      const { store } = setup();
      updateState(store, buildState({ UsersList: { accessRestrictionError: "denied" } }));
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    });

    it("a new list with status 200 replaces the rows", () => {
      const { store } = setup({ ComplianceList: withData });
      const one = { ...VendorList, vendors: [VendorList.vendors[1]] };
      updateState(store, buildState({ ComplianceList: { VendorList: one } }));
      updateState(store, buildState({ ComplianceList: { VendorList: one, getVendorStatusCode: 200 } }));
      expect(screen.getAllByText("Kumar Stores").length).toBeGreaterThan(0);
      expect(screen.queryByText("Ravi Traders")).not.toBeInTheDocument();
    });
  });

  describe("customize columns", () => {
    const checkboxes = () => screen.getAllByTestId("vendor-new-customize-items-checkbox");

    it("opens the panel listing every column with its selection", () => {
      setup({ ComplianceList: withData });
      openCustomize();
      expect(screen.getByText("Customize Tabs")).toBeInTheDocument();
      // Current behaviour: every checkbox shares one data-testid (no row key appended).
      expect(checkboxes()).toHaveLength(12);
      expect(checkboxes().map((c) => c.checked)).toEqual([...Array(11).fill(true), false]);
      expect(screen.getByText("Select all")).toBeInTheDocument();
    });

    it("the search box filters the column list", () => {
      setup({ ComplianceList: withData });
      openCustomize();
      fireEvent.change(screen.getByTestId("vendor-new-search-text-input"), { target: { value: "credit" } });
      expect(checkboxes()).toHaveLength(2);
      fireEvent.change(screen.getByTestId("vendor-new-search-text-input"), { target: { value: "zzz" } });
      expect(screen.getByText("No results found")).toBeInTheDocument();
    });

    it("Save dispatches CUSTOMIZE_VENDOR_SAGA with order and selection", () => {
      const { store } = setup({ ComplianceList: withData });
      openCustomize();
      fireEvent.click(checkboxes()[11]); // select Credit Period
      fireEvent.click(checkboxes()[0]); // unselect Profile Pic
      fireEvent.click(screen.getByTestId("vendor-new-save-btn"));
      const { payload } = lastOf(store, "CUSTOMIZE_VENDOR_SAGA");
      expect(payload.hostelId).toBe("h1");
      expect(payload.customize).toHaveLength(12);
      expect(payload.customize[0]).toEqual({ fieldName: "Profile Pic", isSelected: false, order: 1 });
      expect(payload.customize[11]).toEqual({ fieldName: "Credit Period", isSelected: true, order: 12 });
      expect(screen.getByTestId("vendor-new-save-btn")).toBeDisabled();
      expect(screen.getByText("Saving...")).toBeInTheDocument();
    });

    it("Unselect all blocks Save with an error; Reset restores", () => {
      const { store } = setup({ ComplianceList: withData });
      openCustomize();
      fireEvent.click(screen.getByTestId("vendor-new-customize-items-action")); // Select all
      expect(screen.getByText("Unselect all")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("vendor-new-customize-items-action"));
      expect(checkboxes().every((c) => !c.checked)).toBe(true);
      fireEvent.click(screen.getByTestId("vendor-new-save-btn"));
      expect(screen.getByText("Please select at least one column")).toBeInTheDocument();
      expect(ofType(store, "CUSTOMIZE_VENDOR_SAGA")).toHaveLength(0);
      fireEvent.click(screen.getByTestId("vendor-new-reset-btn"));
      expect(screen.queryByText("Please select at least one column")).not.toBeInTheDocument();
      expect(checkboxes().filter((c) => c.checked)).toHaveLength(11);
    });

    it("the backdrop closes the panel and discards changes", () => {
      setup({ ComplianceList: withData });
      openCustomize();
      fireEvent.click(checkboxes()[0]);
      fireEvent.click(screen.getByTestId("vendor-new-open-action"));
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
      openCustomize();
      expect(checkboxes()[0]).toBeChecked();
    });

    // Current behaviour: the post-save reload drops the active filters/search.
    it("save success reloads without filters, closes and clears after 100ms", () => {
      const { store } = setup({ ComplianceList: withData });
      fireEvent.change(categorySelect(), { target: { value: "c1" } });
      openCustomize();
      fireEvent.click(screen.getByTestId("vendor-new-save-btn"));
      store.dispatched.length = 0;
      updateState(store, buildState({ ComplianceList: { ...withData, updateCustomizationSuccess: 200 } }));
      expect(store.dispatched).toEqual([{ type: "VENDORLIST", payload: { hostelId: "h1", page: 1, size: 10 } }]);
      expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_CUSTOMIZE_VENDOR_REDUCER" });
    });
  });
});
