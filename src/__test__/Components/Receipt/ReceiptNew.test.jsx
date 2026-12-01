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

// react-select -> a native <select>; values compared as strings.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled }) => (
    <select
      disabled={isDisabled}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

// Children are tested in their own files; here they only expose their props.
vi.mock("../../../Pages/Receipt/ReceiptFilter", () => ({
  default: ({ show, handleClose, size }) => (
    <div data-testid="receipt-filter-stub">
      filter show={String(show)} size={size}
      <button data-testid="receipt-filter-stub-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ currentPage, totalPages, totalRecords, onPageChange, onSizeChange, size }) => (
    <div data-testid="pagination-stub">
      page {currentPage}/{totalPages} records {totalRecords} size {size}
      <button data-testid="pagination-page-2" onClick={() => onPageChange(2)}>
        p2
      </button>
      <button data-testid="pagination-size-20" onClick={() => onSizeChange(20)}>
        s20
      </button>
    </div>
  ),
}));

import ReceiptNew from "../../../Pages/Receipt/ReceiptNew";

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

const rows = [
  {
    transactionId: "t1",
    customerId: "c1",
    profilePic: null,
    initials: "RV",
    transactionNumber: "RCP-001",
    fullName: "Ravi",
    referenceNumber: "REF-9",
    invoiceNumber: "INV-1",
    paidAt: "05/11/2026",
    invoiceType: "Rent",
    bankName: "Cash",
    paidAmount: 1500,
  },
  {
    transactionId: "t2",
    customerId: "c2",
    profilePic: "https://x/p.png",
    initials: "MS",
    transactionNumber: null,
    fullName: "Meena",
    referenceNumber: null,
    invoiceNumber: null,
    paidAt: null,
    invoiceType: null,
    bankName: null,
    paidAmount: null,
  },
];

const receiptList = {
  totalReceipt: 2,
  totalAmount: 5000,
  paidAmount: 4000,
  refundAmount: 250,
  currentPage: 1,
  totalPages: 3,
  listReceipts: rows,
  filterOptions: {
    invoiceType: [
      { name: "Rent", type: "RENT" },
      { name: "Advance", type: "ADVANCE" },
    ],
  },
};

const buildState = ({
  perms = {},
  subscriptionActive = true,
  InvoiceList = {},
  UsersList = {},
  createAccount = {},
  hostelId = "h1",
  withRows = true,
} = {}) => {
  const p = permissionState(
    "Receipt",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscriptionActive,
  );
  return {
    login: { selectedHostel_Id: hostelId },
    InvoiceList: withRows
      ? { getCustomizeReceiptList: receiptList, getReceiptSucessStatus: 200, ...InvoiceList }
      : { getCustomizeReceiptList: { filterOptions: receiptList.filterOptions }, ...InvoiceList },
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

const setup = (stateOpts = {}) =>
  renderWithStore(<ReceiptNew />, { preloadedState: buildState(stateOpts) });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const lastOfType = (store, type) => ofType(store, type).at(-1);
const typeSelect = () => within(screen.getByTestId("receipt-new-type-select")).getByRole("combobox");
const openMenu = (i = 0) => fireEvent.click(screen.getByTestId(`receipt-new-action-4-${i}`));

const CLEARED_FILTERS = {
  type: "SET_RECEIPT_FILTERS",
  payload: {
    type: "",
    collectedBy: [],
    collectedBYLabels: [],
    modes: [],
    period: "",
    search: "",
    minAmount: "",
    maxAmount: "",
    paymentLabels: [],
  },
};

const listCall = (extra = {}) => ({
  type: "CUSTOMIZE_RECEIPTS_LIST_SAGA",
  payload: {
    hostelId: "h1",
    keyword: "",
    size: 10,
    page: 1,
    period: undefined,
    bankIds: [],
    invoiceType: undefined,
    collectedBy: undefined,
    minAmount: undefined,
    maxAmount: undefined,
    ...extra,
  },
});

let innerWidth;
beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  innerWidth = window.innerWidth;
  window.innerWidth = 1024;
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = innerWidth;
});

describe("ReceiptNew", () => {
  describe("initial load", () => {
    it("dispatches the list request and saves the filters once on mount", () => {
      const { store } = setup();
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual([listCall()]);
      expect(ofType(store, "SET_RECEIPT_FILTERS")).toEqual([
        {
          type: "SET_RECEIPT_FILTERS",
          payload: {
            search: "",
            type: undefined,
            modes: undefined,
            collectedBy: undefined,
            collectedBYLabels: undefined,
            period: undefined,
            minAmount: undefined,
            maxAmount: undefined,
            paymentLabels: undefined,
          },
        },
      ]);
    });

    it("sends the saved store filters with the request", () => {
      const { store } = setup({
        InvoiceList: {
          receiptFilters: {
            type: "RENT",
            period: "THIS_MONTH",
            collectedBy: ["u1"],
            collectedBYLabels: ["Admin"],
            modes: ["CASH"],
            paymentLabels: ["Cash"],
            minAmount: "100",
            maxAmount: "900",
          },
        },
      });
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual([
        listCall({
          period: "THIS_MONTH",
          invoiceType: "RENT",
          collectedBy: ["u1"],
          minAmount: "100",
          maxAmount: "900",
        }),
      ]);
      expect(lastOfType(store, "SET_RECEIPT_FILTERS").payload).toEqual({
        search: "",
        type: "RENT",
        modes: ["CASH"],
        collectedBy: ["u1"],
        collectedBYLabels: ["Admin"],
        period: "THIS_MONTH",
        minAmount: "100",
        maxAmount: "900",
        paymentLabels: ["Cash"],
      });
    });

    it("uses a page size of 20 on wide screens", () => {
      window.innerWidth = 1500;
      const { store } = setup();
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual([listCall({ size: 20 })]);
    });

    it("re-requests with the new size after a resize (300ms debounce)", () => {
      const { store } = setup();
      window.innerWidth = 1500;
      fireEvent(window, new Event("resize"));
      act(() => vi.advanceTimersByTime(299));
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual(listCall({ size: 20 }));
    });

    it("does not dispatch without a selected hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toHaveLength(0);
    });

    it("clears the list reducer 100ms after a 200", () => {
      const { store } = setup();
      expect(ofType(store, "REMOVE_CUSTOMIZE_RECEIPTS_LIST_REDUCER")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_CUSTOMIZE_RECEIPTS_LIST_REDUCER" });
    });

    // Current behaviour: the effect at ReceiptNew.jsx:475 runs on mount and
    // turns the loader off in the same commit the fetch effect turns it on,
    // so no spinner is shown while the first request is in flight.
    it("shows no list spinner on mount", () => {
      const { container } = setup({ withRows: false });
      expect(container.querySelector(".animate-spin")).toBeNull();
    });
  });

  describe("stat cards and table", () => {
    it("shows the stat cards from the store", () => {
      setup();
      expect(screen.getByText("Total Receipts").parentElement.nextSibling).toHaveTextContent("2");
      expect(screen.getByText("₹ 5000")).toBeInTheDocument();
      expect(screen.getByText("₹ 4000")).toBeInTheDocument();
      expect(screen.getByText("₹ 250")).toBeInTheDocument();
    });

    it("stat amounts fall back to ₹ 0", () => {
      setup({ withRows: false });
      expect(screen.getAllByText("₹ 0")).toHaveLength(3);
    });

    it("renders the column headers", () => {
      setup();
      const headers = screen.getAllByRole("columnheader").map((h) => h.textContent.trim());
      expect(headers).toEqual([
        "Receipt No",
        "Full Name",
        "Reference Id",
        "Invoice Number",
        "Payment Date",
        "Type",
        "Payment Mode",
        "Amount",
        "Action",
      ]);
    });

    it("renders a row per receipt", () => {
      setup();
      const cells = within(screen.getByTestId("receipt-new-action-0"))
        .getAllByRole("cell")
        .map((c) => c.textContent.trim());
      expect(cells).toEqual([
        "RCP-001",
        "RVRavi",
        "REF-9",
        "INV-1",
        "05/11/2026",
        "Rent",
        "Cash",
        "₹1500",
        "",
      ]);
    });

    it("missing values render as '-' and ₹0; a profile picture replaces initials", () => {
      const { container } = setup();
      const cells = within(screen.getByTestId("receipt-new-action-1"))
        .getAllByRole("cell")
        .map((c) => c.textContent.trim());
      expect(cells).toEqual(["-", "Meena", "-", "-", "-", "-", "-", "₹0", ""]);
      expect(container.querySelector('img[src="https://x/p.png"]')).not.toBeNull();
    });

    it("passes the pagination props from the response", () => {
      setup();
      expect(screen.getByTestId("pagination-stub")).toHaveTextContent("page 1/3 records 2 size 10");
    });

    it("rows only appear once the list status is 200", () => {
      setup({ InvoiceList: { getReceiptSucessStatus: null } });
      expect(screen.queryByTestId("receipt-new-action-0")).not.toBeInTheDocument();
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    it("shows the no-data message without pagination", () => {
      setup({ withRows: false });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Receipt found yet")).toBeInTheDocument();
      expect(screen.queryByTestId("pagination-stub")).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });

    it("while searching shows 'No Search Results Found' and Clear Search resets", () => {
      const { store } = setup({ withRows: false });
      fireEvent.change(screen.getByTestId("receipt-new-input-change-input"), {
        target: { value: "zz" },
      });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("no-data-message-clear-search-btn"));
      expect(screen.getByTestId("receipt-new-input-change-input")).toHaveValue("");
      expect(lastOfType(store, "SET_RECEIPT_FILTERS")).toEqual(CLEARED_FILTERS);
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual({
        type: "CUSTOMIZE_RECEIPTS_LIST_SAGA",
        payload: { hostelId: "h1", size: 10, page: 1 },
      });
    });
  });

  describe("permissions", () => {
    it("without read permission shows the restricted message and disables controls", () => {
      setup({ perms: { canRead: false } });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.getByTestId("receipt-new-input-change-input")).toBeDisabled();
      expect(screen.queryByText("Total Receipts")).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });

    // Current behaviour: the list request (ReceiptNew.jsx:192) is not gated
    // by the "Receipt" read permission.
    it("still requests the list without read permission", () => {
      const { store } = setup({ perms: { canRead: false } });
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toHaveLength(1);
    });

    it("Delete is disabled without delete permission", () => {
      setup({ perms: { canDelete: false } });
      openMenu();
      expect(screen.getByTestId("receipt-new-delete-btn-0")).toBeDisabled();
      expect(screen.getByTestId("receipt-new-download-btn-0")).toBeEnabled();
    });

    it("Delete and Download are disabled when the subscription is inactive", () => {
      setup({ subscriptionActive: false });
      openMenu();
      expect(screen.getByTestId("receipt-new-delete-btn-0")).toBeDisabled();
      expect(screen.getByTestId("receipt-new-download-btn-0")).toBeDisabled();
    });
  });

  describe("search", () => {
    it("debounces the keyword by 1.5s", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("receipt-new-input-change-input"), {
        target: { value: "Ravi" },
      });
      act(() => vi.advanceTimersByTime(1499));
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual(listCall({ keyword: "Ravi" }));
      expect(lastOfType(store, "SET_RECEIPT_FILTERS").payload.search).toBe("Ravi");
    });

    it("only the last keyword typed within the window is sent", () => {
      const { store } = setup();
      const input = screen.getByTestId("receipt-new-input-change-input");
      fireEvent.change(input, { target: { value: "Ra" } });
      act(() => vi.advanceTimersByTime(1000));
      fireEvent.change(input, { target: { value: "Ravi" } });
      act(() => vi.advanceTimersByTime(1500));
      const keywords = ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA").map((a) => a.payload.keyword);
      expect(keywords).toEqual(["", "Ravi"]);
    });

    it("shows the spinner while typing", () => {
      const { container } = setup();
      fireEvent.change(screen.getByTestId("receipt-new-input-change-input"), {
        target: { value: "R" },
      });
      expect(container.querySelector(".animate-spin")).not.toBeNull();
    });

    it("a new search resets to page 1", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      fireEvent.change(screen.getByTestId("receipt-new-input-change-input"), {
        target: { value: "Ravi" },
      });
      act(() => vi.advanceTimersByTime(1500));
      // Current behaviour: the search first goes out with the old page, then
      // the page-reset effect (ReceiptNew.jsx:150) sends it again with page 1.
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA").map((a) => a.payload)).toEqual([
        listCall().payload,
        listCall({ page: 2 }).payload,
        listCall({ page: 2, keyword: "Ravi" }).payload,
        listCall({ keyword: "Ravi" }).payload,
      ]);
    });
  });

  describe("type select", () => {
    it("lists All plus the invoice types from the response", () => {
      setup();
      const options = within(screen.getByTestId("receipt-new-type-select"))
        .getAllByRole("option")
        .map((o) => o.textContent);
      expect(options).toEqual(["All", "Rent", "Advance"]);
    });

    it("is hidden without read permission", () => {
      setup({ perms: { canRead: false } });
      expect(screen.queryByTestId("receipt-new-type-select")).not.toBeInTheDocument();
    });

    it("choosing a type requests it and saves its label", () => {
      const { store } = setup();
      fireEvent.change(typeSelect(), { target: { value: "RENT" } });
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual(listCall({ invoiceType: "RENT" }));
      expect(lastOfType(store, "SET_RECEIPT_FILTERS").payload.type).toBe("Rent");
      expect(typeSelect()).toHaveValue("RENT");
    });

    // Current behaviour: "All" has value "" but label "All", so the saved
    // filter type becomes "All" (ReceiptNew.jsx:230) and would show an "All" chip.
    it("switching back to All drops the type but saves the label 'All'", () => {
      const { store } = setup();
      fireEvent.change(typeSelect(), { target: { value: "RENT" } });
      fireEvent.change(typeSelect(), { target: { value: "" } });
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual(listCall());
      expect(lastOfType(store, "SET_RECEIPT_FILTERS").payload.type).toBe("All");
    });

    it("choosing All first does not re-request (same request key)", () => {
      const { store } = setup();
      fireEvent.change(typeSelect(), { target: { value: "" } });
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toHaveLength(1);
    });

    // Current behaviour: like search, a type change on page 2 is sent once
    // with page 2 and again with page 1.
    it("a type change on page 2 is sent twice (page 2, then page 1)", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      fireEvent.change(typeSelect(), { target: { value: "ADVANCE" } });
      const sent = ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA").slice(2).map((a) => a.payload);
      expect(sent).toEqual([
        listCall({ page: 2, invoiceType: "ADVANCE" }).payload,
        listCall({ invoiceType: "ADVANCE" }).payload,
      ]);
    });
  });

  describe("filter drawer and chips", () => {
    it("the filter icon opens ReceiptFilter with the page size, and it can close", () => {
      setup();
      expect(screen.queryByTestId("receipt-filter-stub")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("receipt-new-icon"));
      expect(screen.getByTestId("receipt-filter-stub")).toHaveTextContent("filter show=true size=10");
      fireEvent.click(screen.getByTestId("receipt-filter-stub-close"));
      expect(screen.queryByTestId("receipt-filter-stub")).not.toBeInTheDocument();
    });

    it("the filter icon is hidden without read permission", () => {
      setup({ perms: { canRead: false } });
      expect(screen.queryByTestId("receipt-new-icon")).not.toBeInTheDocument();
    });

    it("shows a chip for each saved filter", () => {
      setup({
        InvoiceList: {
          receiptFilters: {
            search: "Ravi",
            type: "Rent",
            paymentLabels: ["Cash", "UPI"],
            collectedBy: ["u1", "u2"],
            collectedBYLabels: ["Admin", "Staff"],
            period: "This Month",
            minAmount: "100",
            maxAmount: "",
          },
        },
      });
      const chipText = (label) => screen.getByText(`${label} :`, { exact: false }).textContent;
      expect(chipText("Tenant")).toBe("Tenant :Ravi");
      expect(chipText("Type")).toBe("Type :Rent");
      // Current behaviour: the payment labels array is rendered without a
      // separator (ReceiptNew.jsx:331), unlike Collected By which is joined.
      expect(chipText("Payment Mode")).toBe("Payment Mode :CashUPI");
      expect(chipText("Collected By")).toBe("Collected By :Admin, Staff");
      expect(chipText("Period")).toBe("Period :This Month");
      expect(chipText("Amount")).toBe("Amount :₹100 - ₹∞");
    });

    it("Collected By falls back to the ids; amount chip with only a max", () => {
      setup({ InvoiceList: { receiptFilters: { collectedBy: ["u1"], maxAmount: "500" } } });
      expect(screen.getByText("Collected By :", { exact: false })).toHaveTextContent(
        "Collected By :u1",
      );
      expect(screen.getByText("Amount :", { exact: false })).toHaveTextContent("Amount :₹0 - ₹500");
    });

    it("no chips and no Reset without saved filters", () => {
      setup();
      expect(screen.queryByTestId("receipt-new-reset-action")).not.toBeInTheDocument();
    });

    it("Reset clears the saved filters, reloads without filters and hides the chips", () => {
      const { store } = setup({ InvoiceList: { receiptFilters: { type: "Rent", period: "THIS_MONTH" } } });
      fireEvent.click(screen.getByTestId("receipt-new-reset-action"));
      expect(lastOfType(store, "SET_RECEIPT_FILTERS")).toEqual(CLEARED_FILTERS);
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual({
        type: "CUSTOMIZE_RECEIPTS_LIST_SAGA",
        payload: { hostelId: "h1", size: 10, page: 1 },
      });
      expect(screen.queryByTestId("receipt-new-reset-action")).not.toBeInTheDocument();
    });
  });

  describe("pagination", () => {
    it("changing the page requests that page", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual(listCall({ page: 2 }));
    });

    it("changing the size requests that size", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("pagination-size-20"));
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual(listCall({ size: 20 }));
      expect(screen.getByTestId("pagination-stub")).toHaveTextContent("size 20");
    });
  });

  describe("row navigation", () => {
    // Current behaviour: these test ids use the inner column-map `index`
    // (ReceiptNew.jsx:932 shadows the row index), so every row shares
    // "receipt-new-action-2-0" (receipt no) and "receipt-new-action-3-1" (name).
    it("receipt-number and name test ids repeat on every row", () => {
      setup();
      expect(screen.getAllByTestId("receipt-new-action-2-0")).toHaveLength(2);
      expect(screen.getAllByTestId("receipt-new-action-3-1")).toHaveLength(2);
    });

    it("the receipt number opens the receipt details", () => {
      const { store } = setup();
      fireEvent.click(screen.getAllByTestId("receipt-new-action-2-0")[0]);
      expect(store.dispatched).toContainEqual({
        type: "RECEIPTPDF_NEWCHANGES",
        payload: { hostelId: "h1", transactionId: "t1" },
      });
      expect(navigate).toHaveBeenCalledWith("/receipts/details/t1", {
        state: {
          rowData: {
            transactionId: "t1",
            customerId: "c1",
            profilePic: null,
            initials: "RV",
            receiptNo: "RCP-001",
            name: "Ravi",
            referenceId: "REF-9",
            invoiceNo: "INV-1",
            date: "05/11/2026",
            type: "Rent",
            paymentMode: "Cash",
            amount: 1500,
          },
        },
      });
    });

    it("the tenant name opens the tenant profile", () => {
      const { store } = setup();
      fireEvent.click(screen.getAllByTestId("receipt-new-action-3-1")[1]);
      expect(store.dispatched).toContainEqual({
        type: "CUSTOMERDETAILS",
        payload: { customerId: "c2" },
      });
      expect(navigate).toHaveBeenCalledWith("/tenant/details/c2", {
        state: {
          customerId: "c2",
          IsOverView: true,
          totriggerBillTap: false,
          isReceiptWay: true,
        },
      });
    });
  });

  describe("row menu", () => {
    it("opens from the dots and toggles closed", () => {
      setup();
      openMenu();
      expect(screen.getByTestId("receipt-new-delete-btn-0")).toBeInTheDocument();
      expect(screen.getByTestId("receipt-new-download-btn-0")).toBeInTheDocument();
      openMenu();
      expect(screen.queryByTestId("receipt-new-delete-btn-0")).not.toBeInTheDocument();
    });

    it("closes on a mousedown outside", () => {
      setup();
      openMenu();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByTestId("receipt-new-delete-btn-0")).not.toBeInTheDocument();
    });

    it("Download requests the PDF and shows the spinner", () => {
      const { store, container } = setup();
      openMenu();
      fireEvent.click(screen.getByTestId("receipt-new-download-btn-0"));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
      expect(store.dispatched).toContainEqual({
        type: "RECEIPTPDF",
        payload: { transactionId: "t1", hostelId: "h1" },
      });
      expect(container.querySelector(".fixed.inset-0 .animate-spin")).not.toBeNull();
    });

    it("opens the PDF in a new tab once it is ready (200)", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store, container } = setup();
      openMenu();
      fireEvent.click(screen.getByTestId("receipt-new-download-btn-0"));
      updateState(
        store,
        buildState({ InvoiceList: { statusCodeForReceiptPDf: 200, ReceiptPDF: "https://x/r.pdf" } }),
      );
      expect(open).toHaveBeenCalledWith("https://x/r.pdf", "_blank");
      expect(store.dispatched).toContainEqual({ type: "CLEAR_RECEIPT_PDF_STATUS_CODE" });
      expect(container.querySelector(".fixed.inset-0 .animate-spin")).toBeNull();
    });

    it("does not open anything when the 200 has no PDF url", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setup({ InvoiceList: { statusCodeForReceiptPDf: 200, ReceiptPDF: "" } });
      expect(open).not.toHaveBeenCalled();
      expect(ofType(store, "CLEAR_RECEIPT_PDF_STATUS_CODE")).toHaveLength(0);
    });
  });

  describe("delete", () => {
    const openDelete = () => {
      openMenu();
      fireEvent.click(screen.getByTestId("receipt-new-delete-btn-0"));
    };

    it("asks for confirmation, then dispatches DELETE_RECEIPT", () => {
      const { store } = setup();
      openDelete();
      expect(screen.getByText("Delete Receipt?")).toBeInTheDocument();
      expect(screen.getByText("Are you sure you want to delete this Receipt?")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("receipt-new-delete-btn-2"));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
      expect(store.dispatched).toContainEqual({
        type: "DELETE_RECEIPT",
        payload: { hostelId: "h1", receiptId: "t1" },
      });
      expect(screen.getByTestId("receipt-new-delete-btn-2")).toHaveTextContent("Deleting...");
      expect(screen.getByTestId("receipt-new-delete-btn-2")).toBeDisabled();
    });

    it("Cancel closes without deleting", () => {
      const { store } = setup();
      openDelete();
      fireEvent.click(screen.getByTestId("receipt-new-cancel-btn"));
      expect(screen.queryByText("Delete Receipt?")).not.toBeInTheDocument();
      expect(ofType(store, "DELETE_RECEIPT")).toHaveLength(0);
    });

    it("on success (204) closes, reloads the list and clears the status", () => {
      const { store } = setup();
      openDelete();
      fireEvent.click(screen.getByTestId("receipt-new-delete-btn-2"));
      updateState(store, buildState({ InvoiceList: { ReceiptDeletesuccessStatuscode: 204 } }));
      expect(screen.queryByText("Delete Receipt?")).not.toBeInTheDocument();
      expect(lastOfType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toEqual({
        type: "CUSTOMIZE_RECEIPTS_LIST_SAGA",
        payload: { hostelId: "h1", size: 10, page: 1 },
      });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_DELETE_RECEIPT_STATUS_CODE" });
    });

    it("on a delete error closes the dialog and clears the error", () => {
      const { store } = setup();
      openDelete();
      fireEvent.click(screen.getByTestId("receipt-new-delete-btn-2"));
      updateState(store, buildState({ InvoiceList: { receiptDeleteError: "Cannot delete" } }));
      expect(screen.queryByText("Delete Receipt?")).not.toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_RECEIPT_ERROR" });
    });

    it("a network error re-enables the Delete button", () => {
      const { store } = setup();
      openDelete();
      fireEvent.click(screen.getByTestId("receipt-new-delete-btn-2"));
      updateState(store, buildState({ createAccount: { networkError: "Network error" } }));
      expect(screen.getByTestId("receipt-new-delete-btn-2")).toHaveTextContent("Delete");
      expect(screen.getByTestId("receipt-new-delete-btn-2")).toBeEnabled();
    });
  });

  describe("status-code follow-ups", () => {
    it("after a receipt is added (200) reloads the list and clears the codes after 1s", () => {
      const { store } = setup({ InvoiceList: { ReceiptAddsuccessStatuscode: 200 } });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_UNABLE_ADD_INVOICE_DETAILS" });
      expect(store.dispatched).toContainEqual({
        type: "CUSTOMIZE_RECEIPTS_LIST_SAGA",
        payload: { hostelId: "h1", size: 10, page: 1 },
      });
      act(() => vi.advanceTimersByTime(999));
      expect(ofType(store, "REMOVE_STATUS_CODE_RECEIPTS_ADD")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STATUS_CODE_RECEIPTS_ADD" });
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STATUS_CODE_RECEIPTS_EDIT" });
    });

    it("after a receipt is edited (200) does the same", () => {
      const { store } = setup();
      updateState(store, buildState({ InvoiceList: { ReceiptEditsuccessStatuscode: 200 } }));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_UNABLE_ADD_INVOICE_DETAILS" });
      expect(ofType(store, "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toHaveLength(2);
      act(() => vi.advanceTimersByTime(1000));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STATUS_CODE_RECEIPTS_EDIT" });
    });

    it("clears the new-receipt PDF status after 500ms", () => {
      const { store } = setup({ InvoiceList: { statusCodeNewReceiptStatusCode: 200 } });
      act(() => vi.advanceTimersByTime(499));
      expect(ofType(store, "CLEAR_NEE_RECEIPT_PDF_STATUS_CODE")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NEE_RECEIPT_PDF_STATUS_CODE" });
    });

    it("clears a PDF error after 100ms", () => {
      const { store } = setup({ InvoiceList: { pdfErrorMessage: "PDF failed" } });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_PDF_ERROR" });
    });

    it("clears an access-restriction error after 100ms", () => {
      const { store } = setup({ UsersList: { accessRestrictionError: "Restricted" } });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    });

    it("clears a network error immediately", () => {
      const { store } = setup({ createAccount: { networkError: "Network error" } });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    });
  });

  describe("hostel change and unmount", () => {
    it("a new hostel clears the saved filters and requests its list", () => {
      const { store } = setup();
      const before = store.dispatched.length;
      updateState(store, buildState({ hostelId: "h2" }));
      const after = store.dispatched.slice(before);
      expect(after).toContainEqual(CLEARED_FILTERS);
      expect(after).toContainEqual(listCall({ hostelId: "h2" }));
    });

    it("a new hostel resets the search box", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("receipt-new-input-change-input"), {
        target: { value: "Ravi" },
      });
      updateState(store, buildState({ hostelId: "h2" }));
      expect(screen.getByTestId("receipt-new-input-change-input")).toHaveValue("");
    });

    // Two separate cleanup effects (ReceiptNew.jsx:249 and :527) both reset the filters.
    it("clears the saved filters twice on unmount", () => {
      const { store, unmount } = setup();
      const before = store.dispatched.length;
      unmount();
      expect(store.dispatched.slice(before)).toEqual([CLEARED_FILTERS, CLEARED_FILTERS]);
    });
  });
});
