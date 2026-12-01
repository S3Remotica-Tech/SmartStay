/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import dayjs from "dayjs";
import InvoiceRegister from "../../../Reports/InvoiceRegister/InvoiceRegister";
import { permissionState } from "../../testUtils";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("antd", async () => (await import("./antdPickerMock")).default);

// Child components have their own tests; these stand-ins expose the props the page
// passes them and buttons that trigger the callbacks the page hands over.
vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ currentPage, totalPages, totalRecords, size, onPageChange, onSizeChange }) => (
    <div
      data-testid="pagination"
      data-current={currentPage}
      data-pages={totalPages}
      data-total={totalRecords}
      data-size={size}
    >
      <button type="button" data-testid="page-2" onClick={() => onPageChange(2)}>
        p2
      </button>
      <button type="button" data-testid="page-same" onClick={() => onPageChange(currentPage)}>
        same
      </button>
      <button type="button" data-testid="size-20" onClick={() => onSizeChange(20)}>
        s20
      </button>
    </div>
  ),
}));

vi.mock("../../../Reports/InvoiceRegister/InvoiceRegisterFilter", () => ({
  default: ({ show, handleClose, startDate, endDate, size, page }) => (
    <div
      data-testid="list-filter"
      data-show={String(show)}
      data-start={startDate}
      data-end={endDate}
      data-size={size}
      data-page={page}
    >
      <button type="button" data-testid="list-filter-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

vi.mock("../../../Reports/InvoiceRegister/ConsolidatedInvoiceTable", async (importOriginal) => {
  const actual = await importOriginal();
  const dayjs = (await import("dayjs")).default;
  return {
    ...actual,
    default: (props) => (
      <div
        data-testid="consolidated-table"
        data-beds={props.beds.length}
        data-columns={props.tableColumns.map((c) => c.fieldName).join("|")}
        data-loading={String(props.isLoading)}
        data-include-all={String(props.includeAllTenants)}
        data-show-filter={String(props.showFilter)}
        data-floors={props.floorOptions.join("|")}
        data-statuses={props.statusOptions.map((s) => s.key).join("|")}
        data-search={props.filters.search}
        data-filter-statuses={(props.filters.statuses || []).join("|")}
        data-filter-floors={(props.filters.floors || []).join("|")}
        data-overdue={String(props.filters.overdueOnly)}
        data-period={
          props.period?.from ? dayjs(props.period.from).format("YYYY-MM-DD") : "none"
        }
      >
        {props.viewSwitcher}
        {props.pagination}
        <button type="button" data-testid="tbl-include-all" onClick={() => props.onIncludeAllTenantsChange(true)}>
          include
        </button>
        <button
          type="button"
          data-testid="tbl-columns-saved"
          onClick={() =>
            props.onColumnsSaved([
              { fieldName: "Saved Col", key: "saved", known: true, selected: true, locked: false },
            ])
          }
        >
          saved
        </button>
        <button type="button" data-testid="tbl-close-filter" onClick={props.onCloseFilter}>
          close
        </button>
        <button
          type="button"
          data-testid="tbl-apply"
          onClick={() =>
            props.onApplyFilters({
              filters: { search: "kumar", statuses: ["PENDING"], overdueOnly: false, floors: [] },
              range: [dayjs("2025-01-01"), dayjs("2025-01-31")],
            })
          }
        >
          apply
        </button>
        <button
          type="button"
          data-testid="tbl-apply-same-period"
          onClick={() =>
            props.onApplyFilters({
              filters: { search: "same", statuses: [], overdueOnly: false, floors: [] },
              range: [dayjs().startOf("month"), dayjs().endOf("month")],
            })
          }
        >
          apply same
        </button>
        <button
          type="button"
          data-testid="tbl-apply-no-range"
          onClick={() =>
            props.onApplyFilters({
              filters: { search: "norange", statuses: [], overdueOnly: false, floors: [] },
              range: null,
            })
          }
        >
          apply no range
        </button>
      </div>
    ),
  };
});

vi.mock("../../../Reports/InvoiceRegister/ConsolidatedExportSettings", () => ({
  default: ({ show, onClose, onPreviewClosed, scope }) => (
    <div
      data-testid="export-settings"
      data-show={String(show)}
      data-scope-search={scope.filters.search}
      data-scope-include-all={String(scope.includeAllTenants)}
      data-scope-period={scope.period?.from ? "yes" : "no"}
    >
      <button type="button" data-testid="export-close" onClick={onClose}>
        close
      </button>
      <button type="button" data-testid="export-preview-closed" onClick={onPreviewClosed}>
        preview closed
      </button>
    </div>
  ),
}));

// ---------------------------------------------------------------- fixtures

const monthStart = dayjs().startOf("month").format("DD-MM-YYYY");
const monthEnd = dayjs().endOf("month").format("DD-MM-YYYY");

const invoice = (over = {}) => ({
  invoiceNumber: "INV-001",
  invoiceId: 101,
  hostelId: "h1",
  fullName: "Asha Rao",
  initials: "AR",
  invoiceType: "Rent",
  invoiceDate: "01/03/2025",
  dueDate: "05/03/2025",
  invoiceAmount: 5000,
  dueAmount: 4000,
  paymentStatus: "Pending",
  ...over,
});

const listData = {
  invoiceList: [
    invoice(),
    invoice({
      invoiceNumber: "INV-002",
      invoiceId: 102,
      fullName: "Ravi Kumar",
      initials: "RK",
      profilePic: "http://img/ravi.png",
      invoiceType: "Advance",
      invoiceAmount: 3000,
      dueAmount: 0,
      paymentStatus: "Paid",
    }),
  ],
  totalInvoices: 25,
  totalAmount: 9000,
  paidAmount: 5000,
  outStandingAmount: 4000,
  totalBookingAmount: 700,
  refundAmount: 300,
  cancelledAmount: 200,
  currentPage: 1,
  totalPages: 3,
  startDate: "01/03/2025",
  endDate: "31/03/2025",
};

const cBed = (id, name, tenant, extra = {}) => ({
  bedId: id,
  bedName: name,
  tenantName: tenant,
  tenantCountryCode: "+91",
  tenantMobile: "9876543210",
  status: "Pending",
  actualRent: "5000",
  pendingRent: "3900",
  ebAmount: "100",
  totalPendingAmount: "4000",
  invoices: [
    {
      invoiceNumber: `C-${id}-1`,
      invoiceType: "Rent",
      invoiceAmount: "5000",
      paidAmount: "1100",
      dueAmount: "3900",
      status: "Pending",
    },
    {
      invoiceNumber: `C-${id}-2`,
      invoiceType: "EB",
      invoiceAmount: "100",
      paidAmount: "0",
      dueAmount: "100",
      status: "Pending",
    },
  ],
  ...extra,
});

const consolidatedData = (over = {}) => ({
  invoiceHeader: {
    totalInvoices: 12,
    totalAmount: 90000,
    paidAmount: 50000,
    outstandingAmount: 40000,
    bookingAmount: 5000,
    refundedBookingAmount: 1000,
    cancelledAmount: 2000,
  },
  filters: {
    paymentStatus: [
      { key: "PENDING", label: "Pending" },
      { key: "PAID", label: "Paid" },
    ],
    floors: [
      { floorId: 1, floorName: "Ground" },
      { floorId: 2, floorName: "First" },
    ],
  },
  tableColumns: [
    { fieldName: "Floor", order: 1, isSelected: true, isLocked: true },
    { fieldName: "Tenant Name", order: 2, isSelected: true, isLocked: false },
    { fieldName: "Total Pending Amount", order: 3, isSelected: true, isLocked: true },
  ],
  floors: [
    {
      floorName: "Ground",
      rooms: [
        {
          roomId: 1,
          roomName: "101",
          beds: [
            cBed(11, "B1", "Asha Rao"),
            cBed(12, "B2", "Ravi Kumar", { status: "Paid", totalPendingAmount: "0", invoices: [] }),
          ],
        },
      ],
    },
  ],
  paginationData: { currentPage: 1, totalPages: 3, totalElements: 25 },
  ...over,
});

const INVOICE_RESET = {
  startDate: undefined,
  endDate: undefined,
  invoiceTypes: [],
  invoiceTypeLabels: [],
  createdBy: [],
  createdByLabels: [],
  invoiceModes: [],
  invoiceModeLabels: [],
  paymentStatus: [],
  paymentStatusLabels: [],
  search: "",
  minPaidAmount: "",
  maxPaidAmount: "",
  minOutstandingAmount: "",
  maxOutstandingAmount: "",
  period: [],
  periodLabel: "",
};
const CONSOLIDATED_DEFAULT = { search: "", statuses: [], overdueOnly: false, floors: [] };

// ---------------------------------------------------------------- harness

// Real reducer only for the two things the page reads back from the store:
// the saved Consolidated filters and the selected property.
const setup = ({
  reports = {},
  root = {},
  permission = true,
  hostel = "h1",
  data = listData,
} = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "SET_CONSOLIDATED_INVOICE_FILTERS") {
        return { ...state, reports: { ...state.reports, consolidatedInvoiceFilters: action.payload } };
      }
      if (action.type === "TEST_SET_CONS_ERROR") {
        return { ...state, reports: { ...state.reports, getConsolidatedInvoiceError: "boom" } };
      }
      if (action.type === "TEST_SET_HOSTEL") {
        return { ...state, login: { ...state.login, selectedHostel_Id: action.payload } };
      }
      return state;
    },
    {
      login: { selectedHostel_Id: hostel },
      ...permissionState(
        "Reports",
        permission
          ? { canRead: true, canWrite: true, canUpdate: true, canDelete: true }
          : { canRead: false },
      ),
      reports: {
        getInvoiceRegister: data,
        getInvoiceRegisterSuccess: 200,
        invoiceRegisterFilters: {},
        ...reports,
      },
      createAccount: {},
      ...root,
    },
  );
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <InvoiceRegister />
      </MemoryRouter>
    </Provider>,
  );
  return { store, dispatched, ...utils };
};

const id = (suffix) => screen.getByTestId(`invoice-register-${suffix}`);
const ofType = (list, type) => list.filter((a) => a.type === type);
const LIST_SAGA = "GET_REPORTS_INVOICE_REGISTER_SAGA";
const CONS_SAGA = "GET_REPORTS_CONSOLIDATED_INVOICE_SAGA";
const SET_LIST_FILTERS = "SET_INVOICE_REGISTER_FILTERS";
const SET_CONS_FILTERS = "SET_CONSOLIDATED_INVOICE_FILTERS";
const statValue = (title) =>
  screen.getByText(title).closest(".bg-white").querySelector("h2").textContent;
const chip = (label, value) =>
  screen.getByText((_, el) => el?.tagName === "SPAN" && el.textContent === `${label} :${value}`);
const firstFetch = async (list, type = LIST_SAGA) => {
  await waitFor(() => expect(ofType(list, type).length).toBeGreaterThan(0));
};
const openViewMenu = () => fireEvent.click(id("view-menu-open-btn"));
const goConsolidated = () => {
  openViewMenu();
  fireEvent.click(id("select-view-action-consolidated"));
};

beforeEach(() => navigate.mockClear());

// ================================================================ list view

describe("InvoiceRegister - header", () => {
  it("renders the title, breadcrumb and action buttons", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Invoice Register" })).toBeInTheDocument();
    expect(screen.getByText("Reports / Invoice Register")).toBeInTheDocument();
    expect(id("filter-btn")).toBeInTheDocument();
    expect(id("export-btn")).toBeInTheDocument();
  });

  it("goes back to the reports list and clears the saved list filters", () => {
    const { dispatched } = setup();
    fireEvent.click(id("navigate-reports-icon"));
    expect(navigate).toHaveBeenCalledWith("/reports/h1");
    expect(ofType(dispatched, SET_LIST_FILTERS).pop().payload).toEqual(INVOICE_RESET);
  });
});

describe("InvoiceRegister - report switcher", () => {
  const open = () => fireEvent.click(id("invoice-register-action"));
  const item = (i) => id(`navigate-register-action-${i}`);
  const none = () =>
    expect(screen.queryByTestId("invoice-register-navigate-register-action-0")).not.toBeInTheDocument();

  it("is closed by default", () => {
    setup();
    none();
  });

  it("lists the Receipt, Tenant and Expense registers, not itself", () => {
    setup();
    open();
    expect(item(0)).toHaveTextContent("Receipt Register");
    expect(item(1)).toHaveTextContent("Tenant Register");
    expect(item(2)).toHaveTextContent("Expense Register");
    expect(screen.queryByTestId("invoice-register-navigate-register-action-3")).not.toBeInTheDocument();
  });

  it("toggles closed when the title is clicked again", () => {
    setup();
    open();
    open();
    none();
  });

  it("closes on a click outside and stays open on a click inside", () => {
    setup();
    open();
    fireEvent.mouseDown(item(0));
    expect(item(0)).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    none();
  });

  it.each([
    [0, "/reports/receipt-register/h1"],
    [1, "/reports/tenant-register/h1"],
    [2, "/reports/expense-register/h1"],
  ])("item %i navigates to %s, clears saved filters and closes", (index, path) => {
    const { dispatched } = setup();
    open();
    fireEvent.click(item(index));
    expect(navigate).toHaveBeenCalledWith(path);
    expect(ofType(dispatched, SET_LIST_FILTERS).pop().payload).toEqual(INVOICE_RESET);
    none();
  });
});

describe("InvoiceRegister - date range and fetching (list view)", () => {
  it("defaults to the current month", () => {
    setup();
    expect(id("date-change-input")).toHaveValue(
      `${dayjs().startOf("month").format("YYYY-MM-DD")}|${dayjs().endOf("month").format("YYYY-MM-DD")}`,
    );
  });

  it("only disables future dates", () => {
    setup();
    expect(id("date-change-input")).toHaveAttribute("data-future-disabled", "true");
    expect(id("date-change-input")).toHaveAttribute("data-past-disabled", "false");
  });

  it("fetches the current month on load", async () => {
    const { dispatched } = setup();
    await firstFetch(dispatched);
    expect(ofType(dispatched, LIST_SAGA)[0].payload).toEqual({
      hostelId: "h1",
      filters: {
        startDate: monthStart,
        endDate: monthEnd,
        size: 10,
        page: 1,
        search: undefined,
        paymentStatus: undefined,
        invoiceModes: undefined,
        invoiceTypes: undefined,
        createdBy: undefined,
        period: "",
        minPaidAmount: undefined,
        maxPaidAmount: undefined,
        minOutstandingAmount: undefined,
        maxOutstandingAmount: undefined,
      },
    });
  });

  const savedFilters = {
    search: "asha",
    paymentStatus: ["PAID"],
    invoiceModes: ["AUTO"],
    invoiceTypes: ["RENT"],
    createdBy: [7],
    period: "This Month",
    minPaidAmount: "10",
    maxPaidAmount: "20",
    minOutstandingAmount: "1",
    maxOutstandingAmount: "5",
  };

  it("sends the saved filters with the initial fetch", async () => {
    const { dispatched } = setup({ reports: { invoiceRegisterFilters: savedFilters } });
    await firstFetch(dispatched);
    expect(ofType(dispatched, LIST_SAGA)[0].payload.filters).toMatchObject(savedFilters);
  });

  it("shows a loading spinner while fetching", async () => {
    const { container } = setup();
    await waitFor(() => expect(container.querySelector(".animate-spin")).toBeInTheDocument());
  });

  it("picking a range stores it and fetches page 1 with the saved filters", () => {
    const { dispatched } = setup({ reports: { invoiceRegisterFilters: savedFilters } });
    dispatched.length = 0;
    fireEvent.click(screen.getByTestId("pick-range"));
    expect(id("date-change-input")).toHaveValue("2025-01-01|2025-01-31");
    const sent = ofType(dispatched, LIST_SAGA)[0].payload;
    expect(sent.hostelId).toBe("h1");
    expect(sent.filters).toMatchObject({
      startDate: "01-01-2025",
      endDate: "31-01-2025",
      size: 10,
      page: 1,
      ...savedFilters,
    });
    expect(ofType(dispatched, SET_LIST_FILTERS)[0].payload).toEqual(sent.filters);
  });

  it("clearing the range resets the dates and fetches without them", () => {
    const { dispatched } = setup();
    dispatched.length = 0;
    fireEvent.click(screen.getByTestId("clear-range"));
    expect(id("date-change-input")).toHaveValue("");
    expect(ofType(dispatched, SET_LIST_FILTERS)[0].payload).toEqual({ startDate: undefined, endDate: undefined });
    expect(ofType(dispatched, LIST_SAGA)[0].payload).toEqual({
      hostelId: "h1",
      filters: { size: 10, page: 1 },
    });
  });

  it("does not fetch without a selected hostel", async () => {
    const { dispatched } = setup({ hostel: null });
    await new Promise((r) => setTimeout(r, 150));
    expect(ofType(dispatched, LIST_SAGA)).toHaveLength(0);
  });
});

describe("InvoiceRegister - list summary cards", () => {
  it("shows the totals from the API", () => {
    setup();
    expect(statValue("Total Invoices")).toBe("25");
    expect(statValue("Total Amount")).toBe("₹ 9000");
    expect(statValue("Paid Amount")).toBe("₹ 5000");
    expect(statValue("Outstanding")).toBe("₹ 4000");
    expect(statValue("Booking Amount")).toBe("₹ 700");
    expect(statValue("Refunded Booking Amount")).toBe("₹ 300");
    expect(statValue("Cancelled Amount")).toBe("₹ 200");
  });

  it("shows zeros when totals are missing", () => {
    setup({ data: { invoiceList: listData.invoiceList } });
    expect(statValue("Total Invoices")).toBe("0");
    expect(statValue("Total Amount")).toBe("₹ 0");
    expect(statValue("Cancelled Amount")).toBe("₹ 0");
  });

  it("opens the filter from the 'Click to filter' links on Paid Amount and Outstanding", () => {
    setup();
    expect(screen.getAllByText("Click to filter")).toHaveLength(2);
    fireEvent.click(id("click-to-filter-action-2"));
    expect(screen.getByTestId("list-filter")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("list-filter-close"));
    fireEvent.click(id("click-to-filter-action-3"));
    expect(screen.getByTestId("list-filter")).toBeInTheDocument();
  });
});

describe("InvoiceRegister - list table", () => {
  it("renders the column headers", () => {
    setup();
    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual(["", "Invoice No", "Name", "Type", "Invoice Date", "Due Date", "Amount", "Due", "Status"]);
  });

  it("renders a row per invoice", () => {
    setup();
    expect(screen.getAllByRole("row")).toHaveLength(3);
    const cells = Array.from(screen.getByText("INV-001").closest("tr").querySelectorAll("td")).map((c) => c.textContent);
    expect(cells).toEqual(["", "INV-001", "ARAsha Rao", "Rent", "01/03/2025", "05/03/2025", "₹5000", "₹4000", "Pending"]);
  });

  it("shows initials without a photo and the photo when there is one", () => {
    const { container } = setup();
    expect(screen.getByText("AR")).toBeInTheDocument();
    const images = container.querySelectorAll("tbody img");
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute("src", "http://img/ravi.png");
    expect(images[0]).toHaveAttribute("alt", "Ravi Kumar");
  });

  it("opens the invoice details from the invoice number", () => {
    const { dispatched } = setup();
    fireEvent.click(id("navigate-bills-pdf-action-0"));
    expect(ofType(dispatched, "GETPARTICULARBILLSDETAILS")[0].payload).toEqual({
      hostelId: "h1",
      invoiceId: 101,
    });
    expect(navigate).toHaveBeenCalledWith("/invoice/details/101", {
      state: { rowData: listData.invoiceList[0], isReportsInvoiceRegisterWay: true },
    });
  });

  it("shows a tooltip with the full name on hover and hides it on leave", () => {
    setup();
    const name = screen.getByText("Asha Rao");
    expect(screen.getAllByText("Asha Rao")).toHaveLength(1);
    fireEvent.mouseEnter(name);
    expect(screen.getAllByText("Asha Rao")).toHaveLength(2);
    fireEvent.mouseLeave(name);
    expect(screen.getAllByText("Asha Rao")).toHaveLength(1);
  });

  describe("status badges", () => {
    const rowsFor = (statuses) => ({
      ...listData,
      invoiceList: statuses.map((s, i) => invoice({ invoiceNumber: `S-${i}`, invoiceId: i, paymentStatus: s })),
    });

    it.each([
      ["Paid", "bg-[#22C55E]"],
      ["Pending", "bg-[#EF4444]"],
      ["Partial Payment", "bg-[#F59E0B]"],
      ["Refunded", "bg-[#3B82F6]"],
      ["Partial Refund", "bg-[#3B82F6]"],
      ["Pending Refund", "bg-[#F59E0B]"],
      ["Cancelled", "bg-[#6B7280]"],
    ])("%s gets its own dot colour", (status, dot) => {
      setup({ data: rowsFor([status]) });
      const badge = screen.getByText(status, { selector: "span" });
      expect(badge.querySelector("span").className).toContain(dot);
    });

    it("replaces underscores in the label", () => {
      setup({ data: rowsFor(["Partial_Payment"]) });
      expect(screen.getByText("Partial Payment", { selector: "span" })).toBeInTheDocument();
    });

    it("gives an unknown status the Pending colours", () => {
      setup({ data: rowsFor(["Mystery"]) });
      const badge = screen.getByText("Mystery", { selector: "span" });
      expect(badge.querySelector("span").className).toContain("bg-[#EF4444]");
    });
  });

  it("shows the record count and passes the page info to the pagination", () => {
    setup();
    expect(screen.getByText("Showing 2 of 25 invoices")).toBeInTheDocument();
    const p = screen.getByTestId("pagination");
    expect(p).toHaveAttribute("data-current", "1");
    expect(p).toHaveAttribute("data-pages", "3");
    expect(p).toHaveAttribute("data-total", "25");
    expect(p).toHaveAttribute("data-size", "10");
  });

  it("falls back to page 1 of 1 with 0 records when the API omits them", () => {
    setup({ data: { invoiceList: listData.invoiceList } });
    const p = screen.getByTestId("pagination");
    expect(p).toHaveAttribute("data-current", "1");
    expect(p).toHaveAttribute("data-pages", "1");
    expect(p).toHaveAttribute("data-total", "0");
  });

  it("fetches the chosen page, ignoring the page already shown", async () => {
    const { dispatched } = setup();
    await firstFetch(dispatched);
    dispatched.length = 0;
    fireEvent.click(screen.getByTestId("page-same"));
    await new Promise((r) => setTimeout(r, 50));
    expect(ofType(dispatched, LIST_SAGA)).toHaveLength(0);
    fireEvent.click(screen.getByTestId("page-2"));
    await waitFor(() => expect(ofType(dispatched, LIST_SAGA)).toHaveLength(1));
    expect(ofType(dispatched, LIST_SAGA)[0].payload.filters.page).toBe(2);
  });

  it("fetches again with the chosen page size", async () => {
    const { dispatched } = setup();
    await firstFetch(dispatched);
    dispatched.length = 0;
    fireEvent.click(screen.getByTestId("size-20"));
    await waitFor(() => expect(ofType(dispatched, LIST_SAGA)).toHaveLength(1));
    expect(ofType(dispatched, LIST_SAGA)[0].payload.filters.size).toBe(20);
  });

  describe("empty state", () => {
    it("shows the no-data message when there are no invoices", () => {
      setup({ data: { ...listData, invoiceList: [] } });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Invoice found yet")).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });

    it("shows the no-search-results message when filters are applied", () => {
      setup({
        data: { ...listData, invoiceList: [] },
        reports: { invoiceRegisterFilters: { search: "zzz" } },
      });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    });

    it("shows the no-data message before the first response arrives", () => {
      setup({ reports: { getInvoiceRegister: undefined, getInvoiceRegisterSuccess: undefined } });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
    });
  });
});

describe("InvoiceRegister - page size follows the window width", () => {
  const originalWidth = window.innerWidth;
  afterEach(() => {
    vi.useRealTimers();
    window.innerWidth = originalWidth;
  });

  it("uses 20 rows on wide screens", () => {
    window.innerWidth = 1600;
    setup();
    expect(screen.getByTestId("pagination")).toHaveAttribute("data-size", "20");
  });

  it("switches the size when the window is resized, after a short delay", () => {
    vi.useFakeTimers();
    window.innerWidth = 1000;
    setup();
    expect(screen.getByTestId("pagination")).toHaveAttribute("data-size", "10");
    window.innerWidth = 1600;
    fireEvent(window, new Event("resize"));
    expect(screen.getByTestId("pagination")).toHaveAttribute("data-size", "10");
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByTestId("pagination")).toHaveAttribute("data-size", "20");
  });
});

describe("InvoiceRegister - list filter chips", () => {
  const filters = {
    paymentStatus: ["PAID"],
    paymentStatusLabels: ["Paid", "Pending"],
    createdBy: [7],
    createdByLabels: ["Ravi"],
    invoiceTypes: ["RENT"],
    invoiceTypeLabels: ["Rent", "EB"],
    invoiceModes: ["AUTO"],
    invoiceModeLabels: ["Auto"],
    period: "this_month",
    periodLabel: "This Month",
    startDate: "01-03-2025",
    endDate: "31-03-2025",
    search: "asha",
    minPaidAmount: "10",
    maxPaidAmount: "20",
    minOutstandingAmount: "1",
    maxOutstandingAmount: "5",
  };

  it("shows no chips when no filter is set", () => {
    setup();
    expect(screen.queryByText("Reset")).not.toBeInTheDocument();
  });

  it("shows one chip per applied filter, joining multiple labels", () => {
    setup({ reports: { invoiceRegisterFilters: filters } });
    expect(chip("Status is", "Paid, Pending")).toBeInTheDocument();
    expect(chip("Collected By is", "Ravi")).toBeInTheDocument();
    expect(chip("Type is", "Rent, EB")).toBeInTheDocument();
    expect(chip("Mode is", "Auto")).toBeInTheDocument();
    expect(chip("Period is", "This Month")).toBeInTheDocument();
    expect(chip("Date Range is", "01-03-2025 - 31-03-2025")).toBeInTheDocument();
    expect(chip("Tenant", "asha")).toBeInTheDocument();
    expect(chip("min-paid Amount", "₹10")).toBeInTheDocument();
    expect(chip("max-paid Amount", "₹20")).toBeInTheDocument();
    expect(chip("min-outstanding", "₹1")).toBeInTheDocument();
    expect(chip("max-outstanding", "₹5")).toBeInTheDocument();
  });

  it("shows the period value when there is no label, and joins a period list", () => {
    setup({ reports: { invoiceRegisterFilters: { period: ["a", "b"] } } });
    expect(chip("Period is", "a, b")).toBeInTheDocument();
  });

  it("shows a date chip with only one end when the other is missing", () => {
    setup({ reports: { invoiceRegisterFilters: { startDate: "01-03-2025" } } });
    expect(chip("Date Range is", "01-03-2025")).toBeInTheDocument();
  });

  it("shows an empty value when a filter has no labels", () => {
    setup({ reports: { invoiceRegisterFilters: { invoiceTypes: ["RENT"] } } });
    expect(chip("Type is", "")).toBeInTheDocument();
  });

  it("reset clears the filters, restores the month and refetches", () => {
    const { dispatched } = setup({ reports: { invoiceRegisterFilters: filters } });
    fireEvent.click(screen.getByTestId("pick-range"));
    dispatched.length = 0;
    fireEvent.click(id("reset-action"));
    expect(ofType(dispatched, SET_LIST_FILTERS)[0].payload).toEqual(INVOICE_RESET);
    expect(ofType(dispatched, LIST_SAGA)[0].payload).toEqual({
      hostelId: "h1",
      filters: { size: 10, page: 1 },
    });
    expect(id("date-change-input")).toHaveValue(
      `${dayjs().startOf("month").format("YYYY-MM-DD")}|${dayjs().endOf("month").format("YYYY-MM-DD")}`,
    );
  });
});

describe("InvoiceRegister - list filter drawer", () => {
  it("is closed by default", () => {
    setup();
    expect(screen.queryByTestId("list-filter")).not.toBeInTheDocument();
  });

  it("opens from the Filter button with the current range, size and page", () => {
    setup();
    fireEvent.click(id("filter-btn"));
    const drawer = screen.getByTestId("list-filter");
    expect(drawer).toHaveAttribute("data-show", "true");
    expect(drawer).toHaveAttribute("data-start", monthStart);
    expect(drawer).toHaveAttribute("data-end", monthEnd);
    expect(drawer).toHaveAttribute("data-size", "10");
    expect(drawer).toHaveAttribute("data-page", "1");
  });

  it("closes when the drawer asks to close", () => {
    setup();
    fireEvent.click(id("filter-btn"));
    fireEvent.click(screen.getByTestId("list-filter-close"));
    expect(screen.queryByTestId("list-filter")).not.toBeInTheDocument();
  });
});

describe("InvoiceRegister - list export", () => {
  it("is enabled with Reports read access and an active subscription", () => {
    setup();
    expect(id("export-btn")).toBeEnabled();
  });

  it("is disabled without Reports read access", () => {
    const { dispatched } = setup({ permission: false });
    expect(id("export-btn")).toBeDisabled();
    dispatched.length = 0;
    fireEvent.click(id("export-btn"));
    expect(ofType(dispatched, "REPORTS_INVOICE_REGISTER_PDFSAGA")).toHaveLength(0);
  });

  it("is disabled when the subscription is inactive", () => {
    setup({ root: { ...permissionState("Reports", { canRead: true }, false) } });
    expect(id("export-btn")).toBeDisabled();
  });

  it("requests the PDF with the current range and saved filters", () => {
    const { dispatched } = setup({
      reports: {
        invoiceRegisterFilters: {
          search: "asha",
          paymentStatus: ["PAID"],
          invoiceModes: ["AUTO"],
          invoiceTypes: ["RENT"],
          createdBy: [7],
          period: "this_month",
          minPaidAmount: "10",
          maxPaidAmount: "20",
          minOutstandingAmount: "1",
          maxOutstandingAmount: "5",
        },
      },
    });
    fireEvent.click(id("export-btn"));
    expect(ofType(dispatched, "REPORTS_INVOICE_REGISTER_PDFSAGA")[0].payload).toEqual({
      hostelId: "h1",
      startDate: monthStart,
      endDate: monthEnd,
      search: "asha",
      paymentStatus: ["PAID"],
      invoiceModes: ["AUTO"],
      invoiceTypes: ["RENT"],
      createdBy: [7],
      period: "this_month",
      minPaidAmount: "10",
      maxPaidAmount: "20",
      minOutstandingAmount: "1",
      maxOutstandingAmount: "5",
    });
  });

  it("shows a loading spinner while the PDF is prepared", () => {
    const { container } = setup();
    fireEvent.click(id("export-btn"));
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("does nothing without a selected hostel", () => {
    const { dispatched } = setup({ hostel: null });
    fireEvent.click(id("export-btn"));
    expect(ofType(dispatched, "REPORTS_INVOICE_REGISTER_PDFSAGA")).toHaveLength(0);
  });

  it("opens the PDF in a new tab once it is ready and clears it from the store", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const { dispatched } = setup({
      reports: { reportsInvoicePdfSuccess: 200, reportsInvoicePdf: "http://files/invoices.pdf" },
    });
    expect(open).toHaveBeenCalledWith("http://files/invoices.pdf", "_blank");
    expect(ofType(dispatched, "REMOVE_REPORTS_INVOICE_REGISTER_PDF_REDUCER")).toHaveLength(1);
    open.mockRestore();
  });

  it("does not open a tab when the PDF response has no link", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const { dispatched } = setup({ reports: { reportsInvoicePdfSuccess: 200, reportsInvoicePdf: "" } });
    expect(open).not.toHaveBeenCalled();
    expect(ofType(dispatched, "REMOVE_REPORTS_INVOICE_REGISTER_PDF_REDUCER")).toHaveLength(0);
    open.mockRestore();
  });

  it("clears an export error", () => {
    const { dispatched } = setup({ reports: { reportsPdfExportError: "boom" } });
    expect(ofType(dispatched, "REMOVE_REPORTS_PDF_EXPORT_ERROR")).toHaveLength(1);
  });
});

describe("InvoiceRegister - lifecycle", () => {
  it("clears the loaded list result from the store after it is shown", async () => {
    const { dispatched } = setup();
    await waitFor(() =>
      expect(ofType(dispatched, "REMOVE_GET_REPORTS_INVOICE_REGISTER_REDUCER")).toHaveLength(1),
    );
  });

  it("clears a network error after three seconds", () => {
    vi.useFakeTimers();
    const { dispatched } = setup({ root: { createAccount: { networkError: true } } });
    expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    vi.useRealTimers();
  });

  it("clears the saved list filters when the page unmounts", () => {
    const { dispatched, unmount } = setup();
    dispatched.length = 0;
    unmount();
    expect(ofType(dispatched, SET_LIST_FILTERS).pop().payload).toEqual(INVOICE_RESET);
  });
});

// ================================================================ view switcher

describe("InvoiceRegister - view switcher", () => {
  it("starts on the List View with the menu closed", () => {
    setup();
    expect(id("view-menu-open-btn")).toHaveTextContent("List View");
    expect(id("view-menu-open-btn")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.queryByTestId("consolidated-table")).not.toBeInTheDocument();
  });

  it("lists both views and marks the current one", () => {
    setup();
    openViewMenu();
    expect(id("select-view-action-list")).toHaveAttribute("aria-selected", "true");
    expect(id("select-view-action-consolidated")).toHaveAttribute("aria-selected", "false");
    expect(id("select-view-action-list")).toHaveTextContent("List View");
    expect(id("select-view-action-consolidated")).toHaveTextContent("Consolidated View");
  });

  it("closes on a click outside", () => {
    setup();
    openViewMenu();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("picking the current view just closes the menu", () => {
    setup();
    openViewMenu();
    fireEvent.click(id("select-view-action-list"));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.queryByTestId("consolidated-table")).not.toBeInTheDocument();
  });

  it("selects with the Enter and Space keys", () => {
    setup();
    openViewMenu();
    fireEvent.keyDown(id("select-view-action-consolidated"), { key: "Enter" });
    expect(screen.getByTestId("consolidated-table")).toBeInTheDocument();
    openViewMenu();
    fireEvent.keyDown(id("select-view-action-list"), { key: " " });
    expect(screen.queryByTestId("consolidated-table")).not.toBeInTheDocument();
    openViewMenu();
    fireEvent.keyDown(id("select-view-action-consolidated"), { key: "a" });
    expect(screen.queryByTestId("consolidated-table")).not.toBeInTheDocument();
  });

  it("switches to the Consolidated View and back", () => {
    setup();
    goConsolidated();
    expect(screen.getByTestId("consolidated-table")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument(); // list table is gone
    expect(id("view-menu-open-btn")).toHaveTextContent("Consolidated View");
    openViewMenu();
    fireEvent.click(id("select-view-action-list"));
    expect(screen.queryByTestId("consolidated-table")).not.toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("shows the switcher once in each view", () => {
    setup();
    expect(screen.getAllByTestId("invoice-register-view-menu-open-btn")).toHaveLength(1);
    goConsolidated();
    expect(screen.getAllByTestId("invoice-register-view-menu-open-btn")).toHaveLength(1);
  });
});

// ================================================================ consolidated view

describe("InvoiceRegister - consolidated view", () => {
  const withData = (over = {}, extra = {}) =>
    setup({
      reports: { getConsolidatedInvoice: consolidatedData(over), getConsolidatedInvoiceSuccess: 200, ...extra },
    });

  describe("fetching", () => {
    it("fetches the current month when the view is opened", async () => {
      const { dispatched } = setup();
      expect(ofType(dispatched, CONS_SAGA)).toHaveLength(0);
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      expect(ofType(dispatched, CONS_SAGA)[0].payload).toEqual({
        hostelId: "h1",
        filters: {
          startDate: monthStart,
          endDate: monthEnd,
          search: undefined,
          paymentStatus: undefined,
          floors: undefined,
          overdueOnly: undefined,
          includePaidInvoice: false,
          includeEmptyBeds: false,
          page: 1,
          size: 10,
        },
      });
    });

    it("sends the saved consolidated filters", async () => {
      const { dispatched } = setup({
        reports: {
          consolidatedInvoiceFilters: {
            search: "asha",
            statuses: ["PENDING"],
            floors: ["Ground"],
            overdueOnly: true,
          },
        },
      });
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      expect(ofType(dispatched, CONS_SAGA)[0].payload.filters).toMatchObject({
        search: "asha",
        paymentStatus: ["PENDING"],
        floors: ["Ground"],
        overdueOnly: true,
      });
    });

    it("does not fetch without a selected hostel", async () => {
      const { dispatched } = setup({ hostel: null });
      goConsolidated();
      await new Promise((r) => setTimeout(r, 100));
      expect(ofType(dispatched, CONS_SAGA)).toHaveLength(0);
    });

    it("shows the table as loading until the response arrives", async () => {
      const { dispatched } = setup();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-loading", "true");
    });

    it("stops loading, takes the data and clears it from the store once it arrives", async () => {
      const { dispatched } = withData();
      goConsolidated();
      const table = screen.getByTestId("consolidated-table");
      await waitFor(() => expect(table).toHaveAttribute("data-beds", "2"));
      await waitFor(() =>
        expect(ofType(dispatched, "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_REDUCER")).toHaveLength(1),
      );
    });

    it("stops loading and clears the error when the fetch fails", async () => {
      const { dispatched, store } = setup();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-loading", "true");
      act(() => {
        store.dispatch({ type: "TEST_SET_CONS_ERROR" });
      });
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-loading", "false");
      expect(ofType(dispatched, "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_ERROR")).toHaveLength(1);
    });
  });

  describe("what the table is given", () => {
    it("passes the beds, API columns, floors and statuses", () => {
      withData();
      goConsolidated();
      const table = screen.getByTestId("consolidated-table");
      expect(table).toHaveAttribute("data-beds", "2");
      expect(table).toHaveAttribute("data-columns", "Floor|Tenant Name|Total Pending Amount");
      expect(table).toHaveAttribute("data-floors", "Ground|First");
      expect(table).toHaveAttribute("data-statuses", "PENDING|PAID");
      expect(table).toHaveAttribute("data-period", dayjs().startOf("month").format("YYYY-MM-DD"));
    });

    it("uses the default columns until the API sends some", () => {
      setup({ reports: { getConsolidatedInvoice: consolidatedData({ tableColumns: undefined }), getConsolidatedInvoiceSuccess: 200 } });
      goConsolidated();
      expect(screen.getByTestId("consolidated-table").getAttribute("data-columns")).toContain("Tenant Name");
    });

    it("passes the saved filters", () => {
      setup({
        reports: {
          consolidatedInvoiceFilters: { search: "asha", statuses: ["PENDING"], floors: ["Ground"], overdueOnly: true },
        },
      });
      goConsolidated();
      const table = screen.getByTestId("consolidated-table");
      expect(table).toHaveAttribute("data-search", "asha");
      expect(table).toHaveAttribute("data-filter-statuses", "PENDING");
      expect(table).toHaveAttribute("data-filter-floors", "Ground");
      expect(table).toHaveAttribute("data-overdue", "true");
    });

    it("starts with all tenants off and the filter drawer closed", () => {
      setup();
      goConsolidated();
      const table = screen.getByTestId("consolidated-table");
      expect(table).toHaveAttribute("data-include-all", "false");
      expect(table).toHaveAttribute("data-show-filter", "false");
    });
  });

  describe("summary cards", () => {
    it("shows the API header totals", () => {
      withData();
      goConsolidated();
      expect(statValue("Total Invoices")).toBe("12");
      expect(statValue("Total Amount")).toBe("₹ 90,000");
      expect(statValue("Paid Amount")).toBe("₹ 50,000");
      expect(statValue("Outstanding")).toBe("₹ 40,000");
      expect(statValue("Booking Amount")).toBe("₹ 5,000");
      expect(statValue("Refunded Booking Amount")).toBe("₹ 1,000");
      expect(statValue("Cancelled Amount")).toBe("₹ 2,000");
    });

    it("computes them from the rows when the header is missing", () => {
      withData({ invoiceHeader: undefined });
      goConsolidated();
      // Asha: two pending invoices (5,000 + 100 billed, 1,100 paid), 4,000 outstanding
      expect(statValue("Total Invoices")).toBe("2");
      expect(statValue("Total Amount")).toBe("₹ 5,100");
      expect(statValue("Paid Amount")).toBe("₹ 1,100");
      expect(statValue("Outstanding")).toBe("₹ 4,000");
      expect(statValue("Booking Amount")).toBe("₹ 0");
    });

    it("has no 'Click to filter' links", () => {
      withData();
      goConsolidated();
      expect(screen.queryByText("Click to filter")).not.toBeInTheDocument();
    });

    it("explains the three amounts that are not part of the collection sheet on hover", async () => {
      withData();
      goConsolidated();
      ["Booking Amount", "Refunded Booking Amount", "Cancelled Amount"].forEach((title) =>
        expect(screen.getByText(title).className).toContain("cursor-help"),
      );
      expect(screen.getByText("Total Amount").className).not.toContain("cursor-help");
      fireEvent.mouseEnter(screen.getByText("Booking Amount").parentElement);
      expect(await screen.findByText("Not part of collection sheet.")).toBeInTheDocument();
    });
  });

  describe("filter chips", () => {
    const filters = { search: "asha", statuses: ["PENDING"], floors: ["Ground", "First"], overdueOnly: true };

    it("shows consolidated chips instead of list chips", () => {
      setup({
        reports: {
          getConsolidatedInvoice: consolidatedData(),
          getConsolidatedInvoiceSuccess: 200,
          consolidatedInvoiceFilters: filters,
          invoiceRegisterFilters: { search: "list-only" },
        },
      });
      goConsolidated();
      expect(chip("Tenant", "asha")).toBeInTheDocument();
      expect(chip("Status is", "Pending")).toBeInTheDocument();
      expect(chip("Overdue", "Yes")).toBeInTheDocument();
      expect(chip("Floor is", "Ground, First")).toBeInTheDocument();
      expect(screen.queryByText("list-only")).not.toBeInTheDocument();
    });

    it("reset clears only the consolidated filters", () => {
      const { dispatched } = setup({
        reports: { getConsolidatedInvoice: consolidatedData(), consolidatedInvoiceFilters: filters },
      });
      goConsolidated();
      dispatched.length = 0;
      fireEvent.click(id("reset-action"));
      expect(ofType(dispatched, SET_CONS_FILTERS)[0].payload).toEqual(CONSOLIDATED_DEFAULT);
      expect(ofType(dispatched, SET_LIST_FILTERS)).toHaveLength(0);
      expect(screen.queryByText("Reset")).not.toBeInTheDocument();
    });

    it("refetches with the cleared filters", async () => {
      const { dispatched } = setup({
        reports: { getConsolidatedInvoice: consolidatedData(), consolidatedInvoiceFilters: filters },
      });
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      dispatched.length = 0;
      fireEvent.click(id("reset-action"));
      await waitFor(() => expect(ofType(dispatched, CONS_SAGA)).toHaveLength(1));
      expect(ofType(dispatched, CONS_SAGA)[0].payload.filters.search).toBeUndefined();
    });
  });

  describe("include fully paid tenants and empty beds", () => {
    it("is controlled by the page and refetches with both flags", async () => {
      const { dispatched } = withData();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("tbl-include-all"));
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-include-all", "true");
      await waitFor(() => expect(ofType(dispatched, CONS_SAGA)).toHaveLength(1));
      expect(ofType(dispatched, CONS_SAGA)[0].payload.filters).toMatchObject({
        includePaidInvoice: true,
        includeEmptyBeds: true,
        page: 1,
      });
    });
  });

  describe("filter drawer", () => {
    it("opens from the Filter button instead of the list drawer", () => {
      withData();
      goConsolidated();
      fireEvent.click(id("filter-btn"));
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-show-filter", "true");
      expect(screen.queryByTestId("list-filter")).not.toBeInTheDocument();
    });

    it("closes when the table asks", () => {
      withData();
      goConsolidated();
      fireEvent.click(id("filter-btn"));
      fireEvent.click(screen.getByTestId("tbl-close-filter"));
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-show-filter", "false");
    });

    it("applying stores the filters, closes the drawer and refetches", async () => {
      const { dispatched } = withData();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      fireEvent.click(id("filter-btn"));
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("tbl-apply"));
      expect(ofType(dispatched, SET_CONS_FILTERS)[0].payload).toEqual({
        search: "kumar",
        statuses: ["PENDING"],
        overdueOnly: false,
        floors: [],
      });
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-show-filter", "false");
      await waitFor(() => expect(ofType(dispatched, CONS_SAGA).length).toBeGreaterThan(0));
      const last = ofType(dispatched, CONS_SAGA).pop().payload.filters;
      expect(last.search).toBe("kumar");
      expect(last.paymentStatus).toEqual(["PENDING"]);
    });

    it("a changed period goes through the date range handler", () => {
      const { dispatched } = withData();
      goConsolidated();
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("tbl-apply"));
      expect(id("date-change-input")).toHaveValue("2025-01-01|2025-01-31");
      expect(ofType(dispatched, LIST_SAGA)[0].payload.filters).toMatchObject({
        startDate: "01-01-2025",
        endDate: "31-01-2025",
        page: 1,
      });
      expect(ofType(dispatched, SET_LIST_FILTERS)).toHaveLength(1);
    });

    it("an unchanged period leaves the date range alone", () => {
      const { dispatched } = withData();
      goConsolidated();
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("tbl-apply-same-period"));
      expect(ofType(dispatched, SET_CONS_FILTERS)).toHaveLength(1);
      expect(ofType(dispatched, SET_LIST_FILTERS)).toHaveLength(0);
      expect(id("date-change-input")).toHaveValue(
        `${dayjs().startOf("month").format("YYYY-MM-DD")}|${dayjs().endOf("month").format("YYYY-MM-DD")}`,
      );
    });

    it("applying without a period leaves the date range alone", () => {
      const { dispatched } = withData();
      goConsolidated();
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("tbl-apply-no-range"));
      expect(ofType(dispatched, SET_CONS_FILTERS)).toHaveLength(1);
      expect(ofType(dispatched, SET_LIST_FILTERS)).toHaveLength(0);
    });
  });

  describe("pagination", () => {
    it("shows the pagination from the response in the table footer", () => {
      withData({ paginationData: { currentPage: 2, totalPages: 5, totalElements: 42 } });
      goConsolidated();
      const p = screen.getByTestId("pagination");
      expect(p).toHaveAttribute("data-current", "2");
      expect(p).toHaveAttribute("data-pages", "5");
      expect(p).toHaveAttribute("data-total", "42");
      expect(p).toHaveAttribute("data-size", "10");
    });

    it("shows no pagination when there are no records", () => {
      withData({ paginationData: { currentPage: 1, totalPages: 1, totalElements: 0 } });
      goConsolidated();
      expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    });

    it("falls back to page 1 of 1 when the response has no pagination info", () => {
      withData({ paginationData: undefined });
      goConsolidated();
      expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    });

    it("fetches the chosen page, ignoring the page already shown", async () => {
      const { dispatched } = withData();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("page-same"));
      await new Promise((r) => setTimeout(r, 50));
      expect(ofType(dispatched, CONS_SAGA)).toHaveLength(0);
      fireEvent.click(screen.getByTestId("page-2"));
      await waitFor(() => expect(ofType(dispatched, CONS_SAGA)).toHaveLength(1));
      expect(ofType(dispatched, CONS_SAGA)[0].payload.filters.page).toBe(2);
    });

    it("a new page size goes back to page 1", async () => {
      const { dispatched } = withData();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      fireEvent.click(screen.getByTestId("page-2"));
      await waitFor(() =>
        expect(ofType(dispatched, CONS_SAGA).some((a) => a.payload.filters.page === 2)).toBe(true),
      );
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("size-20"));
      await waitFor(() => expect(ofType(dispatched, CONS_SAGA).length).toBeGreaterThan(0));
      const last = ofType(dispatched, CONS_SAGA).pop().payload.filters;
      expect(last.size).toBe(20);
      expect(last.page).toBe(1);
    });

    it("keeps its own page and size apart from the list view's", async () => {
      const { dispatched } = withData();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      fireEvent.click(screen.getByTestId("size-20"));
      await waitFor(() =>
        expect(ofType(dispatched, CONS_SAGA).some((a) => a.payload.filters.size === 20)).toBe(true),
      );
      const listSizes = ofType(dispatched, LIST_SAGA).map((a) => a.payload.filters.size);
      expect(listSizes.every((s) => s === 10)).toBe(true);
    });
  });

  describe("customised columns", () => {
    it("shows the saved columns and fetches again", async () => {
      const { dispatched } = withData();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("tbl-columns-saved"));
      expect(screen.getByTestId("consolidated-table")).toHaveAttribute("data-columns", "Saved Col");
      await waitFor(() => expect(ofType(dispatched, CONS_SAGA)).toHaveLength(1));
    });
  });

  describe("export", () => {
    it("is hidden until the Consolidated View is open", () => {
      setup();
      expect(screen.queryByTestId("export-settings")).not.toBeInTheDocument();
      goConsolidated();
      expect(screen.getByTestId("export-settings")).toHaveAttribute("data-show", "false");
    });

    it("opens the export settings instead of downloading, clearing the table filters first", () => {
      const { dispatched } = setup({
        reports: {
          getConsolidatedInvoice: consolidatedData(),
          consolidatedInvoiceFilters: { search: "asha", statuses: [], floors: [], overdueOnly: false },
        },
      });
      goConsolidated();
      dispatched.length = 0;
      fireEvent.click(id("export-btn"));
      expect(ofType(dispatched, "REPORTS_INVOICE_REGISTER_PDFSAGA")).toHaveLength(0);
      expect(ofType(dispatched, SET_CONS_FILTERS)[0].payload).toEqual(CONSOLIDATED_DEFAULT);
      expect(screen.getByTestId("export-settings")).toHaveAttribute("data-show", "true");
    });

    it("hands the export the current period and whether everyone is included", () => {
      withData();
      goConsolidated();
      fireEvent.click(screen.getByTestId("tbl-include-all"));
      fireEvent.click(id("export-btn"));
      const settings = screen.getByTestId("export-settings");
      expect(settings).toHaveAttribute("data-scope-include-all", "true");
      expect(settings).toHaveAttribute("data-scope-period", "yes");
    });

    it("closes with the settings drawer", () => {
      withData();
      goConsolidated();
      fireEvent.click(id("export-btn"));
      fireEvent.click(screen.getByTestId("export-close"));
      expect(screen.getByTestId("export-settings")).toHaveAttribute("data-show", "false");
    });

    it("refetches the table when the preview closes", async () => {
      const { dispatched } = withData();
      goConsolidated();
      await firstFetch(dispatched, CONS_SAGA);
      dispatched.length = 0;
      fireEvent.click(screen.getByTestId("export-preview-closed"));
      await waitFor(() => expect(ofType(dispatched, CONS_SAGA)).toHaveLength(1));
    });

    it("stays disabled without Reports read access", () => {
      const { dispatched } = setup({ permission: false });
      goConsolidated();
      expect(id("export-btn")).toBeDisabled();
      fireEvent.click(id("export-btn"));
      expect(screen.getByTestId("export-settings")).toHaveAttribute("data-show", "false");
      expect(ofType(dispatched, SET_CONS_FILTERS)).toHaveLength(0);
    });
  });

  describe("changing property", () => {
    it("does not reset the saved filters when the page first opens", () => {
      const { dispatched } = setup({
        reports: { consolidatedInvoiceFilters: { search: "asha", statuses: [], floors: [], overdueOnly: false } },
      });
      expect(ofType(dispatched, SET_CONS_FILTERS)).toHaveLength(0);
    });

    it("resets the consolidated filters when the property changes", () => {
      const { dispatched, store } = setup({
        reports: { consolidatedInvoiceFilters: { search: "asha", statuses: [], floors: [], overdueOnly: false } },
      });
      dispatched.length = 0;
      act(() => {
        store.dispatch({ type: "TEST_SET_HOSTEL", payload: "h2" });
      });
      expect(ofType(dispatched, SET_CONS_FILTERS)[0].payload).toEqual(CONSOLIDATED_DEFAULT);
    });

    it("fetches the list again for the new property", async () => {
      const { dispatched, store } = setup();
      await firstFetch(dispatched);
      dispatched.length = 0;
      act(() => {
        store.dispatch({ type: "TEST_SET_HOSTEL", payload: "h2" });
      });
      await waitFor(() => expect(ofType(dispatched, LIST_SAGA)).toHaveLength(1));
      expect(ofType(dispatched, LIST_SAGA)[0].payload.hostelId).toBe("h2");
    });
  });
});
