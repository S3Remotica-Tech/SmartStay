/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import dayjs from "dayjs";
import ReceiptRegister from "../../../Reports/ReceiptRegister/ReceiptRegister";
import { renderWithStore, permissionState } from "../../testUtils";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("antd", async () => (await import("./antdPickerMock")).default);

// Child components have their own behaviour; stand-ins expose the props the page passes.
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
      <button type="button" data-testid="size-20" onClick={() => onSizeChange(20)}>
        s20
      </button>
    </div>
  ),
}));

vi.mock("../../../Reports/ReceiptRegister/ReceiptFilter", () => ({
  default: ({ show, handleClose, startDate, endDate, size, page }) => (
    <div
      data-testid="receipt-filter"
      data-show={String(show)}
      data-start={startDate}
      data-end={endDate}
      data-size={size}
      data-page={page}
    >
      <button type="button" data-testid="receipt-filter-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

const monthStart = dayjs().startOf("month").format("DD-MM-YYYY");
const monthEnd = dayjs().endOf("month").format("DD-MM-YYYY");

const register = {
  data: [
    {
      receiptNo: "RC-001",
      date: "05/03/2025",
      customerName: "Asha Rao",
      invoiceNumber: "INV-001",
      type: "Rent",
      paymentMade: 5000,
      bankAccount: "HDFC 1234",
      collectedBy: "Ravi",
    },
    {
      receiptNo: "RC-002",
      date: "06/03/2025",
      customerName: "Meena Iyer",
      invoiceNumber: "INV-002",
      type: "Advance",
      paymentMade: 3000,
      bankAccount: "UPI",
      collectedBy: "Kumar",
    },
  ],
  totalItems: 25,
  currentPage: 1,
  totalPages: 3,
  summary: {
    totalTransactionAmount: 9000,
    receivedAmount: 8000,
    returnedAmount: 1000,
    startDate: "01/03/2025",
    endDate: "31/03/2025",
  },
};

const setup = ({ reports = {}, root = {}, permission = true, data = register } = {}) =>
  renderWithStore(<ReceiptRegister />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      ...permissionState(
        "Reports",
        permission
          ? { canRead: true, canWrite: true, canUpdate: true, canDelete: true }
          : { canRead: false },
      ),
      reports: {
        getReceiptRegister: data,
        getReceiptRegisterSuccess: 200,
        receiptRegisterFilters: {},
        ...reports,
      },
      createAccount: {},
      ...root,
    },
  });

const id = (suffix) => screen.getByTestId(`receipt-register-${suffix}`);
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const SAGA = "GET_REPORTS_RECEIPT_REGISTER_SAGA";
const SET_FILTERS = "SET_RECEIPT_REGISTER_FILTERS";
const statValue = (title) =>
  screen.getByText(title).closest(".bg-white").querySelector("h2").textContent;
const RESET_PAYLOAD = {
  startDate: undefined,
  endDate: undefined,
  invoiceType: [],
  invoiceTypeLabels: [],
  collectedBy: [],
  createdByLabels: [],
  period: [],
  periodLabel: "",
  paymentMode: [],
  paymentModeLabels: [],
};
const firstFetch = async (store) => {
  await waitFor(() => expect(ofType(store, SAGA).length).toBeGreaterThan(0));
};

beforeEach(() => navigate.mockClear());

describe("ReceiptRegister", () => {
  describe("header", () => {
    it("renders the title, breadcrumb and action buttons", () => {
      setup();
      expect(screen.getByRole("heading", { name: "Receipt Register" })).toBeInTheDocument();
      expect(screen.getByText("Reports / Receipt Register")).toBeInTheDocument();
      expect(id("filter-btn")).toBeInTheDocument();
      expect(id("export-btn")).toBeInTheDocument();
    });

    it("goes back to the reports list and clears the saved filters", () => {
      const { store } = setup();
      fireEvent.click(id("navigate-reports-icon"));
      expect(navigate).toHaveBeenCalledWith("/reports/h1");
      expect(ofType(store, SET_FILTERS).pop().payload).toEqual(RESET_PAYLOAD);
    });
  });

  describe("report switcher", () => {
    const open = () => fireEvent.click(id("receipt-register-action"));
    const item = (i) => id(`navigate-register-action-${i}`);
    const none = () =>
      expect(screen.queryByTestId("receipt-register-navigate-register-action-0")).not.toBeInTheDocument();

    it("is closed by default", () => {
      setup();
      none();
    });

    it("lists the Tenant, Expense and Invoice registers, not itself", () => {
      setup();
      open();
      expect(item(0)).toHaveTextContent("Tenant Register");
      expect(item(1)).toHaveTextContent("Expense Register");
      expect(item(2)).toHaveTextContent("Invoice Register");
      expect(screen.queryByTestId("receipt-register-navigate-register-action-3")).not.toBeInTheDocument();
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
      [0, "/reports/tenant-register/h1"],
      [1, "/reports/expense-register/h1"],
      [2, "/reports/invoice-register/h1"],
    ])("item %i navigates to %s, clears saved filters and closes", (index, path) => {
      const { store } = setup();
      open();
      fireEvent.click(item(index));
      expect(navigate).toHaveBeenCalledWith(path);
      expect(ofType(store, SET_FILTERS).pop().payload).toEqual(RESET_PAYLOAD);
      none();
    });
  });

  describe("date range", () => {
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
      const { store } = setup();
      await firstFetch(store);
      expect(ofType(store, SAGA)[0].payload).toEqual({
        hostelId: "h1",
        filters: {
          startDate: monthStart,
          endDate: monthEnd,
          size: 10,
          page: 1,
          invoiceType: undefined,
          paymentMode: undefined,
          collectedBy: undefined,
          period: undefined,
        },
      });
    });

    it("passes saved filters along with the initial fetch", async () => {
      const { store } = setup({
        reports: {
          receiptRegisterFilters: {
            invoiceType: ["rent"],
            paymentMode: ["cash"],
            collectedBy: [7],
            period: "this_month",
          },
        },
      });
      await firstFetch(store);
      expect(ofType(store, SAGA)[0].payload.filters).toMatchObject({
        invoiceType: ["rent"],
        paymentMode: ["cash"],
        collectedBy: [7],
        period: "this_month",
      });
    });

    it("shows a loading spinner while fetching", async () => {
      const { container } = setup();
      await waitFor(() => expect(container.querySelector(".animate-spin")).toBeInTheDocument());
    });

    it("picking a range stores it and fetches with the saved filters", () => {
      const { store } = setup({
        reports: { receiptRegisterFilters: { invoiceType: ["rent"], paymentMode: ["cash"] } },
      });
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("pick-range"));

      expect(id("date-change-input")).toHaveValue("2025-01-01|2025-01-31");
      const expected = {
        startDate: "01-01-2025",
        endDate: "31-01-2025",
        size: 10,
        page: 1,
        invoiceType: ["rent"],
        paymentMode: ["cash"],
        collectedBy: undefined,
        period: undefined,
      };
      expect(ofType(store, SET_FILTERS)[0].payload).toEqual(expected);
      expect(ofType(store, SAGA)[0].payload).toEqual({ hostelId: "h1", filters: expected });
    });

    it("clearing the range resets the dates and fetches without them", () => {
      const { store } = setup();
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("clear-range"));
      expect(id("date-change-input")).toHaveValue("");
      expect(ofType(store, SET_FILTERS)[0].payload).toEqual({ startDate: undefined, endDate: undefined });
      expect(ofType(store, SAGA)[0].payload).toEqual({
        hostelId: "h1",
        filters: { size: 10, page: 1 },
      });
    });

    it("does not fetch without a selected hostel", async () => {
      const { store } = setup({ root: { login: {} } });
      await new Promise((r) => setTimeout(r, 150));
      expect(ofType(store, SAGA)).toHaveLength(0);
    });
  });

  describe("summary cards", () => {
    it("shows the totals from the API", () => {
      setup();
      expect(statValue("Total Receipts")).toBe("25");
      expect(statValue("Total Amount")).toBe("₹ 9000");
      expect(statValue("Collected Amount")).toBe("₹ 8000");
      expect(statValue("Refunded Amount")).toBe("₹ 1000");
    });

    it("shows zeros when the totals are missing", () => {
      setup({ data: { data: register.data } });
      expect(statValue("Total Receipts")).toBe("0");
      expect(statValue("Total Amount")).toBe("₹ 0");
      expect(statValue("Collected Amount")).toBe("₹ 0");
      expect(statValue("Refunded Amount")).toBe("₹ 0");
    });
  });

  describe("table", () => {
    it("renders the column headers", () => {
      setup();
      [
        "Receipt No",
        "date",
        "Name",
        "Invoice No",
        "Type",
        "Amount",
        "Payment Mode",
        "Collected BY",
      ].forEach((h) => expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument());
    });

    it("renders a row per receipt", () => {
      setup();
      expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2
      const row = screen.getByText("RC-001").closest("tr");
      ["RC-001", "05/03/2025", "Asha Rao", "INV-001", "Rent", "₹ 5000", "HDFC 1234", "Ravi"].forEach((t) =>
        expect(within(row).getByText(t)).toBeInTheDocument(),
      );
      expect(screen.getByText("RC-002")).toBeInTheDocument();
      expect(screen.getByText("₹ 3000")).toBeInTheDocument();
    });

    it.each([
      ["customer name", "Asha Rao"],
      ["bank account", "HDFC 1234"],
      ["collected by", "Ravi"],
    ])("shows a tooltip with the full %s on hover and hides it on leave", (_label, text) => {
      setup();
      const cell = screen.getByText(text).closest("td");
      expect(screen.getAllByText(text)).toHaveLength(1);
      fireEvent.mouseEnter(cell);
      expect(screen.getAllByText(text)).toHaveLength(2);
      fireEvent.mouseLeave(cell);
      expect(screen.getAllByText(text)).toHaveLength(1);
    });

    it("shows only one tooltip at a time per row cell type", () => {
      setup();
      fireEvent.mouseEnter(screen.getByText("Asha Rao").closest("td"));
      fireEvent.mouseEnter(screen.getByText("Meena Iyer").closest("td"));
      expect(screen.getAllByText("Asha Rao")).toHaveLength(1);
      expect(screen.getAllByText("Meena Iyer")).toHaveLength(2);
    });
  });

  describe("empty state", () => {
    it("shows the no-data message when there are no receipts", () => {
      setup({ data: { ...register, data: [] } });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Receipt found yet")).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    });

    it("shows the no-search-results message when filters are applied", () => {
      setup({
        data: { ...register, data: [] },
        reports: { receiptRegisterFilters: { invoiceType: ["rent"], invoiceTypeLabels: ["Rent"] } },
      });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    });

    it("shows the no-data message before the first response arrives", () => {
      setup({ reports: { getReceiptRegister: undefined, getReceiptRegisterSuccess: undefined } });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
    });
  });

  describe("pagination", () => {
    it("passes the page info and default size", () => {
      setup();
      const p = screen.getByTestId("pagination");
      expect(p).toHaveAttribute("data-current", "1");
      expect(p).toHaveAttribute("data-pages", "3");
      expect(p).toHaveAttribute("data-total", "25");
      expect(p).toHaveAttribute("data-size", "10");
    });

    it("falls back to page 1 of 1 with 0 records when the API omits them", () => {
      setup({ data: { data: register.data } });
      const p = screen.getByTestId("pagination");
      expect(p).toHaveAttribute("data-current", "1");
      expect(p).toHaveAttribute("data-pages", "1");
      expect(p).toHaveAttribute("data-total", "0");
    });

    it("fetches the chosen page", async () => {
      const { store } = setup();
      await firstFetch(store);
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("page-2"));
      await waitFor(() => expect(ofType(store, SAGA)).toHaveLength(1));
      expect(ofType(store, SAGA)[0].payload.filters.page).toBe(2);
    });

    it("fetches again with the chosen page size", async () => {
      const { store } = setup();
      await firstFetch(store);
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("size-20"));
      await waitFor(() => expect(ofType(store, SAGA)).toHaveLength(1));
      expect(ofType(store, SAGA)[0].payload.filters.size).toBe(20);
    });
  });

  describe("page size follows the window width", () => {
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

  describe("filter chips", () => {
    const filters = {
      startDate: "01-03-2025",
      endDate: "31-03-2025",
      invoiceType: ["rent", "eb"],
      invoiceTypeLabels: ["Rent", "Electricity"],
      createdByLabels: ["Ravi", "Kumar"],
      periodLabel: "This Month",
      paymentMode: ["cash"],
      paymentModeLabels: ["Cash"],
    };
    const chip = (label, value) =>
      screen.getByText((_, el) => el?.tagName === "SPAN" && el.textContent === `${label} :${value}`);

    it("shows no chips when no filter is set", () => {
      setup();
      expect(screen.queryByText("Reset")).not.toBeInTheDocument();
    });

    it("shows one chip per applied filter, joining multiple values", () => {
      setup({ reports: { receiptRegisterFilters: filters } });
      expect(chip("Date Range is", "01-03-2025 - 31-03-2025")).toBeInTheDocument();
      expect(chip("Type is", "Rent, Electricity")).toBeInTheDocument();
      expect(chip("Collected By is", "Ravi, Kumar")).toBeInTheDocument();
      expect(chip("Period is", "This Month")).toBeInTheDocument();
      expect(chip("Payment Mode is", "Cash")).toBeInTheDocument();
    });

    it("shows a date chip with only one end when the other is missing", () => {
      setup({ reports: { receiptRegisterFilters: { endDate: "31-03-2025" } } });
      expect(chip("Date Range is", "31-03-2025")).toBeInTheDocument();
    });

    it("shows an empty value when a filter has no labels", () => {
      setup({ reports: { receiptRegisterFilters: { invoiceType: ["rent"] } } });
      expect(chip("Type is", "")).toBeInTheDocument();
    });

    it("reset clears the filters, restores the month and refetches", () => {
      const { store } = setup({ reports: { receiptRegisterFilters: filters } });
      fireEvent.click(screen.getByTestId("pick-range"));
      store.dispatched.length = 0;
      fireEvent.click(id("reset-action"));
      expect(ofType(store, SET_FILTERS)[0].payload).toEqual(RESET_PAYLOAD);
      expect(ofType(store, SAGA)[0].payload).toEqual({
        hostelId: "h1",
        filters: { size: 10, page: 1 },
      });
      expect(id("date-change-input")).toHaveValue(
        `${dayjs().startOf("month").format("YYYY-MM-DD")}|${dayjs().endOf("month").format("YYYY-MM-DD")}`,
      );
    });
  });

  describe("filter drawer", () => {
    it("is closed by default", () => {
      setup();
      expect(screen.queryByTestId("receipt-filter")).not.toBeInTheDocument();
    });

    it("opens from the Filter button with the current range, size and page", () => {
      setup();
      fireEvent.click(id("filter-btn"));
      const drawer = screen.getByTestId("receipt-filter");
      expect(drawer).toHaveAttribute("data-show", "true");
      expect(drawer).toHaveAttribute("data-start", monthStart);
      expect(drawer).toHaveAttribute("data-end", monthEnd);
      expect(drawer).toHaveAttribute("data-size", "10");
      expect(drawer).toHaveAttribute("data-page", "1");
    });

    it("closes when the drawer asks to close", () => {
      setup();
      fireEvent.click(id("filter-btn"));
      fireEvent.click(screen.getByTestId("receipt-filter-close"));
      expect(screen.queryByTestId("receipt-filter")).not.toBeInTheDocument();
    });
  });

  describe("export", () => {
    it("is enabled with Reports read access and an active subscription", () => {
      setup();
      expect(id("export-btn")).toBeEnabled();
    });

    it("is disabled without Reports read access", () => {
      const { store } = setup({ permission: false });
      expect(id("export-btn")).toBeDisabled();
      store.dispatched.length = 0;
      fireEvent.click(id("export-btn"));
      expect(ofType(store, "REPORTS_RECEIPT_REGISTER_PDFSAGA")).toHaveLength(0);
    });

    it("is disabled when the subscription is inactive", () => {
      setup({ root: { ...permissionState("Reports", { canRead: true }, false) } });
      expect(id("export-btn")).toBeDisabled();
    });

    it("requests the PDF with the current range and saved filters", () => {
      const { store } = setup({
        reports: {
          receiptRegisterFilters: {
            invoiceType: ["rent"],
            paymentMode: ["cash"],
            collectedBy: [7],
            period: "this_month",
          },
        },
      });
      fireEvent.click(id("export-btn"));
      expect(ofType(store, "REPORTS_RECEIPT_REGISTER_PDFSAGA")[0].payload).toEqual({
        hostelId: "h1",
        startDate: monthStart,
        endDate: monthEnd,
        invoiceType: ["rent"],
        paymentMode: ["cash"],
        collectedBy: [7],
        period: "this_month",
      });
    });

    it("shows a loading spinner while the PDF is prepared", () => {
      const { container } = setup();
      fireEvent.click(id("export-btn"));
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("does nothing without a selected hostel", () => {
      const { store } = setup({ root: { login: {} } });
      fireEvent.click(id("export-btn"));
      expect(ofType(store, "REPORTS_RECEIPT_REGISTER_PDFSAGA")).toHaveLength(0);
    });

    it("opens the PDF in a new tab once it is ready and clears it from the store", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setup({
        reports: { reportsReceiptPdfSuccess: 200, reportsReceiptPdf: "http://files/receipts.pdf" },
      });
      expect(open).toHaveBeenCalledWith("http://files/receipts.pdf", "_blank");
      expect(ofType(store, "REMOVE_REPORTS_RECEIPT_REGISTER_PDF_REDUCER")).toHaveLength(1);
      open.mockRestore();
    });

    it("does not open a tab when the PDF response has no link", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setup({ reports: { reportsReceiptPdfSuccess: 200, reportsReceiptPdf: "" } });
      expect(open).not.toHaveBeenCalled();
      expect(ofType(store, "REMOVE_REPORTS_RECEIPT_REGISTER_PDF_REDUCER")).toHaveLength(0);
      open.mockRestore();
    });

    it("clears an export error", () => {
      const { store } = setup({ reports: { reportsPdfExportError: "boom" } });
      expect(ofType(store, "REMOVE_REPORTS_PDF_EXPORT_ERROR")).toHaveLength(1);
    });
  });

  describe("lifecycle", () => {
    it("clears the loaded result from the store after it is shown", async () => {
      const { store } = setup();
      await waitFor(() =>
        expect(ofType(store, "REMOVE_GET_REPORTS_RECEIPT_REGISTER_REDUCER")).toHaveLength(1),
      );
    });

    it("clears a network error after three seconds", () => {
      vi.useFakeTimers();
      const { store } = setup({ root: { createAccount: { networkError: true } } });
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
      vi.useRealTimers();
    });

    it("clears the saved filters when the page unmounts", () => {
      const { store, unmount } = setup();
      store.dispatched.length = 0;
      unmount();
      expect(ofType(store, SET_FILTERS).pop().payload).toEqual(RESET_PAYLOAD);
    });
  });
});
