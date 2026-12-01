/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import dayjs from "dayjs";
import ExpenseRegister from "../../../Reports/ExpenseRegister/ExpenseRegister";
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

vi.mock("../../../Reports/ExpenseRegister/ExpenseFilter", () => ({
  default: ({ show, handleClose, startDate, endDate, size, page }) => (
    <div
      data-testid="expense-filter"
      data-show={String(show)}
      data-start={startDate}
      data-end={endDate}
      data-size={size}
      data-page={page}
    >
      <button type="button" data-testid="expense-filter-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

const monthStart = dayjs().startOf("month").format("DD-MM-YYYY");
const monthEnd = dayjs().endOf("month").format("DD-MM-YYYY");

const full = {
  expenseNumber: "EXP-001",
  date: "05/03/2025",
  expenseCategory: "Maintenance",
  expenseSubCategory: "Plumbing",
  expenseTitle: "Pipe fix",
  status: "Full",
  amount: 5000,
  paidAmount: 5000,
  balanceAmount: 0,
  description: "Fixed leak",
  assetsName: "Pump",
  vendorName: "ABC Co",
  account: "HDFC 1234",
};
const bare = { expenseNumber: "EXP-002", date: "06/03/2025", expenseCategory: "Food" };

const register = {
  expenseLists: [full, bare],
  totalRecords: 25,
  currentPage: 1,
  totalPages: 3,
  summary: {
    totalExpenses: 7,
    totalAmount: 9000,
    totalPaidAmount: 5000,
    totalUnPaidAmount: 3000,
    totalPartialPaidAmount: 1000,
    startDate: "01/03/2025",
    endDate: "31/03/2025",
  },
};

const setup = ({ reports = {}, root = {}, permission = true, data = register } = {}) =>
  renderWithStore(<ExpenseRegister />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      ...permissionState(
        "Reports",
        permission
          ? { canRead: true, canWrite: true, canUpdate: true, canDelete: true }
          : { canRead: false },
      ),
      reports: {
        getExpenseRegister: data,
        getExpenseRegisterSuccess: 200,
        expenseRegisterFilters: {},
        ...reports,
      },
      createAccount: {},
      ...root,
    },
  });

const id = (suffix) => screen.getByTestId(`expense-register-${suffix}`);
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const SAGA = "GET_REPORTS_EXPENSE_REGISTER_SAGA";
const SET_FILTERS = "SET_EXPENSE_REGISTER_FILTERS";
const statValue = (title) =>
  screen.getByText(title).closest(".bg-white").querySelector("h2").textContent;
const cells = (rowText) => Array.from(screen.getByText(rowText).closest("tr").querySelectorAll("td"));
const RESET_PAYLOAD = {
  startDate: undefined,
  endDate: undefined,
  category: [],
  period: [],
  periodLabel: [],
  paymentMode: [],
  paidTo: [],
  createdBy: [],
  createdByLabels: [],
  categoryLabel: [],
  subCategory: [],
  subCategoryLabel: [],
  vendorId: "",
  vendorName: "",
  paymentStatus: "",
};
const firstFetch = async (store) => {
  await waitFor(() => expect(ofType(store, SAGA).length).toBeGreaterThan(0));
};

beforeEach(() => navigate.mockClear());

describe("ExpenseRegister", () => {
  describe("header", () => {
    it("renders the title, breadcrumb and action buttons", () => {
      setup();
      expect(screen.getByRole("heading", { name: "Expense Register" })).toBeInTheDocument();
      expect(screen.getByText("Reports / Expense Register")).toBeInTheDocument();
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
    const open = () => fireEvent.click(id("expense-register-action"));
    const item = (i) => id(`navigate-register-action-${i}`);
    const none = () =>
      expect(screen.queryByTestId("expense-register-navigate-register-action-0")).not.toBeInTheDocument();

    it("is closed by default", () => {
      setup();
      none();
    });

    it("lists the Invoice, Receipt and Tenant registers, not itself", () => {
      setup();
      open();
      expect(item(0)).toHaveTextContent("Invoice Register");
      expect(item(1)).toHaveTextContent("Receipt Register");
      expect(item(2)).toHaveTextContent("Tenant Register");
      expect(screen.queryByTestId("expense-register-navigate-register-action-3")).not.toBeInTheDocument();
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
      [0, "/reports/invoice-register/h1"],
      [1, "/reports/receipt-register/h1"],
      [2, "/reports/tenant-register/h1"],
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
          category: undefined,
          subCategory: undefined,
          paymentMode: undefined,
          createdBy: undefined,
          period: undefined,
          vendorId: undefined,
          vendorName: undefined,
          paymentStatus: undefined,
        },
      });
    });

    it("passes saved filters along with the initial fetch", async () => {
      const { store } = setup({
        reports: {
          expenseRegisterFilters: {
            category: [1],
            subCategory: [2],
            paymentMode: ["cash"],
            createdBy: [7],
            period: "this_month",
            vendorId: 9,
            vendorName: "ABC Co",
            paymentStatus: "Full",
          },
        },
      });
      await firstFetch(store);
      expect(ofType(store, SAGA)[0].payload.filters).toMatchObject({
        category: [1],
        subCategory: [2],
        paymentMode: ["cash"],
        createdBy: [7],
        period: "this_month",
        vendorId: 9,
        vendorName: "ABC Co",
        paymentStatus: "Full",
      });
    });

    it("shows a loading spinner while fetching", async () => {
      const { container } = setup();
      await waitFor(() => expect(container.querySelector(".animate-spin")).toBeInTheDocument());
    });

    it("picking a range stores it and fetches page 1 with the saved filters", () => {
      const { store } = setup({
        reports: { expenseRegisterFilters: { category: [1], paymentStatus: "Full" } },
      });
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("pick-range"));

      expect(id("date-change-input")).toHaveValue("2025-01-01|2025-01-31");
      const expected = {
        startDate: "01-01-2025",
        endDate: "31-01-2025",
        size: 10,
        page: 1,
        category: [1],
        subCategory: undefined,
        paymentMode: undefined,
        createdBy: undefined,
        period: undefined,
        vendorId: undefined,
        vendorName: undefined,
        paymentStatus: "Full",
      };
      expect(ofType(store, SET_FILTERS)[0].payload).toEqual(expected);
      expect(ofType(store, SAGA)[0].payload).toEqual({ hostelId: "h1", filters: expected });
    });

    it("clearing the range resets every saved filter and fetches without dates", () => {
      const { store } = setup();
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("clear-range"));
      expect(id("date-change-input")).toHaveValue("");
      expect(ofType(store, SET_FILTERS)[0].payload).toEqual(RESET_PAYLOAD);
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
      expect(statValue("Total Expenses")).toBe("7");
      expect(statValue("Total Expense Amount")).toBe("₹ 9000");
      expect(statValue("Paid")).toBe("₹ 5000");
      expect(statValue("Unpaid")).toBe("₹ 3000");
      expect(statValue("Partially paid")).toBe("₹ 1000");
    });

    it("shows zeros when the totals are missing", () => {
      setup({ data: { expenseLists: register.expenseLists } });
      expect(statValue("Total Expenses")).toBe("0");
      expect(statValue("Total Expense Amount")).toBe("₹ 0");
      expect(statValue("Paid")).toBe("₹ 0");
      expect(statValue("Unpaid")).toBe("₹ 0");
      expect(statValue("Partially paid")).toBe("₹ 0");
    });
  });

  describe("table", () => {
    it("renders the column headers", () => {
      setup();
      [
        "Expense No",
        "date",
        "Category",
        "Sub Category",
        "Expense Title",
        "Status",
        "Total Amount",
        "Paid Amount",
        "Balance Amount",
        "Description",
        "Assigned Asset",
        "Vendor",
        "Debited from",
      ].forEach((h) => expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument());
    });

    it("renders a fully filled row", () => {
      setup();
      expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2
      const t = cells("EXP-001").map((c) => c.textContent);
      expect(t).toEqual([
        "EXP-001",
        "05/03/2025",
        "Maintenance",
        "Plumbing",
        "Pipe fix",
        "Full",
        "₹5000", // total (no space)
        "₹ 5000", // paid (with space)
        "₹0", // balance
        "Fixed leak",
        "Pump",
        "ABC Co",
        "HDFC 1234",
      ]);
    });

    it("shows dashes and zero amounts for missing values", () => {
      setup();
      const t = cells("EXP-002").map((c) => c.textContent);
      expect(t).toEqual([
        "EXP-002",
        "06/03/2025",
        "Food",
        "-",
        "-",
        "-",
        "₹0",
        "₹ 0",
        "₹0",
        "-",
        "-",
        "-",
        "-",
      ]);
    });

    describe("status badge colours", () => {
      const rows = ["Full", "Partial", "Pending", "Other"].map((status, i) => ({
        ...bare,
        expenseNumber: `S-${i}`,
        status,
      }));

      it.each([
        ["Full", "rgb(239, 255, 242)", "rgb(3, 140, 61)"],
        ["Partial", "rgb(255, 244, 229)", "rgb(247, 144, 9)"],
        ["Pending", "rgb(254, 228, 226)", "rgb(217, 45, 32)"],
        ["Other", "rgb(243, 244, 246)", "rgb(107, 114, 128)"],
      ])("%s uses the right background and dot colour", (status, bg, dot) => {
        setup({ data: { ...register, expenseLists: rows } });
        const badge = screen.getByText(status);
        expect(badge).toHaveStyle({ backgroundColor: bg });
        expect(badge.querySelector("span")).toHaveStyle({ backgroundColor: dot });
      });
    });

    describe("tooltips", () => {
      it("shows the full category on hover and hides it on leave", () => {
        setup();
        const span = screen.getByText("Maintenance");
        fireEvent.mouseEnter(span);
        expect(screen.getAllByText("Maintenance")).toHaveLength(2);
        fireEvent.mouseLeave(span);
        expect(screen.getAllByText("Maintenance")).toHaveLength(1);
      });

      it("shows the full sub category on hover", () => {
        setup();
        const span = screen.getByText("Plumbing");
        fireEvent.mouseEnter(span);
        expect(screen.getAllByText("Plumbing")).toHaveLength(2);
        fireEvent.mouseLeave(span);
        expect(screen.getAllByText("Plumbing")).toHaveLength(1);
      });

      it("shows no tooltip for an empty sub category", () => {
        setup();
        const span = cells("EXP-002")[3].querySelector("span");
        fireEvent.mouseEnter(span);
        expect(within(cells("EXP-002")[3]).getAllByText("-")).toHaveLength(1);
      });

      it("shows one category/sub category tooltip at a time", () => {
        setup();
        fireEvent.mouseEnter(screen.getByText("Maintenance"));
        fireEvent.mouseEnter(screen.getByText("Plumbing"));
        expect(screen.getAllByText("Maintenance")).toHaveLength(1);
        expect(screen.getAllByText("Plumbing")).toHaveLength(2);
      });

      it("shows the full description on hover and hides it on leave", () => {
        setup();
        const cell = screen.getByText("Fixed leak").closest("td");
        fireEvent.mouseEnter(cell);
        expect(screen.getAllByText("Fixed leak")).toHaveLength(2);
        fireEvent.mouseLeave(cell);
        expect(screen.getAllByText("Fixed leak")).toHaveLength(1);
      });

      it("shows the debited-from account on hover and hides it on leave", () => {
        setup();
        const cell = screen.getByText("HDFC 1234").closest("td");
        fireEvent.mouseEnter(cell);
        expect(screen.getAllByText("HDFC 1234")).toHaveLength(2);
        fireEvent.mouseLeave(cell);
        expect(screen.getAllByText("HDFC 1234")).toHaveLength(1);
      });
    });
  });

  describe("empty state", () => {
    it("shows the no-data message when there are no expenses", () => {
      setup({ data: { ...register, expenseLists: [] } });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Expense found yet")).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    });

    it("shows the no-search-results message when filters are applied", () => {
      setup({
        data: { ...register, expenseLists: [] },
        reports: { expenseRegisterFilters: { vendorName: "ABC Co" } },
      });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    });

    it("shows the no-data message before the first response arrives", () => {
      setup({ reports: { getExpenseRegister: undefined, getExpenseRegisterSuccess: undefined } });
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
      setup({ data: { expenseLists: register.expenseLists } });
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
      categoryLabel: ["Maintenance", "Food"],
      subCategoryLabel: ["Plumbing"],
      createdByLabels: ["Ravi", "Kumar"],
      period: ["this_month"],
      periodLabel: "This Month",
      vendorName: "ABC Co",
      paymentStatus: "Full",
      paymentMode: ["cash", "upi"],
    };
    const chip = (label, value) =>
      screen.getByText((_, el) => el?.tagName === "SPAN" && el.textContent === `${label} :${value}`);

    it("shows no chips when no filter is set", () => {
      setup();
      expect(screen.queryByText("Reset")).not.toBeInTheDocument();
    });

    it("shows one chip per applied filter, joining multiple values", () => {
      setup({ reports: { expenseRegisterFilters: filters } });
      expect(chip("Date Range is", "01-03-2025 - 31-03-2025")).toBeInTheDocument();
      expect(chip("Category  is", "Maintenance, Food")).toBeInTheDocument();
      expect(chip("SubCategory  is", "Plumbing")).toBeInTheDocument();
      expect(chip("Collected By  is", "Ravi, Kumar")).toBeInTheDocument();
      expect(chip("Period  is", "This Month")).toBeInTheDocument();
      expect(chip("Vendor  is", "ABC Co")).toBeInTheDocument();
      expect(chip("Payment Status  is", "Full")).toBeInTheDocument();
      expect(chip("PaymentMode  is", "cash, upi")).toBeInTheDocument();
    });

    it("shows a date chip with only one end when the other is missing", () => {
      setup({ reports: { expenseRegisterFilters: { startDate: "01-03-2025" } } });
      expect(chip("Date Range is", "01-03-2025")).toBeInTheDocument();
    });

    it("reset clears the filters, restores the month and refetches", () => {
      const { store } = setup({ reports: { expenseRegisterFilters: filters } });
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
      expect(screen.queryByTestId("expense-filter")).not.toBeInTheDocument();
    });

    it("opens from the Filter button with the current range, size and page", () => {
      setup();
      fireEvent.click(id("filter-btn"));
      const drawer = screen.getByTestId("expense-filter");
      expect(drawer).toHaveAttribute("data-show", "true");
      expect(drawer).toHaveAttribute("data-start", monthStart);
      expect(drawer).toHaveAttribute("data-end", monthEnd);
      expect(drawer).toHaveAttribute("data-size", "10");
      expect(drawer).toHaveAttribute("data-page", "1");
    });

    it("closes when the drawer asks to close", () => {
      setup();
      fireEvent.click(id("filter-btn"));
      fireEvent.click(screen.getByTestId("expense-filter-close"));
      expect(screen.queryByTestId("expense-filter")).not.toBeInTheDocument();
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
      expect(ofType(store, "REPORTS_EXPENSE_REGISTER_PDFSAGA")).toHaveLength(0);
    });

    it("is disabled when the subscription is inactive", () => {
      setup({ root: { ...permissionState("Reports", { canRead: true }, false) } });
      expect(id("export-btn")).toBeDisabled();
    });

    it("requests the PDF with the current range and saved filters", () => {
      const { store } = setup({
        reports: {
          expenseRegisterFilters: {
            category: [1],
            subCategory: [2],
            paymentMode: ["cash"],
            createdBy: [7],
            period: "this_month",
            vendorId: 9,
            vendorName: "ABC Co",
            paymentStatus: "Full",
          },
        },
      });
      fireEvent.click(id("export-btn"));
      expect(ofType(store, "REPORTS_EXPENSE_REGISTER_PDFSAGA")[0].payload).toEqual({
        hostelId: "h1",
        startDate: monthStart,
        endDate: monthEnd,
        category: [1],
        subCategory: [2],
        paymentMode: ["cash"],
        createdBy: [7],
        period: "this_month",
        vendorId: 9,
        vendorName: "ABC Co",
        paymentStatus: "Full",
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
      expect(ofType(store, "REPORTS_EXPENSE_REGISTER_PDFSAGA")).toHaveLength(0);
    });

    it("opens the PDF in a new tab once it is ready and clears it from the store", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setup({
        reports: { reportsExpensePdfSuccess: 200, reportsExpensePdf: "http://files/expenses.pdf" },
      });
      expect(open).toHaveBeenCalledWith("http://files/expenses.pdf", "_blank");
      expect(ofType(store, "REMOVE_REPORTS_EXPENSE_REGISTER_PDF_REDUCER")).toHaveLength(1);
      open.mockRestore();
    });

    it("does not open a tab when the PDF response has no link", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setup({ reports: { reportsExpensePdfSuccess: 200, reportsExpensePdf: "" } });
      expect(open).not.toHaveBeenCalled();
      expect(ofType(store, "REMOVE_REPORTS_EXPENSE_REGISTER_PDF_REDUCER")).toHaveLength(0);
      open.mockRestore();
    });

    it("clears an export error", () => {
      const { store } = setup({ reports: { reportsPdfExportError: "boom" } });
      expect(ofType(store, "REMOVE_REPORTS_PDF_EXPORT_ERROR")).toHaveLength(1);
    });
  });

  describe("lifecycle", () => {
    it("clears the loaded result from the store as soon as it is shown", () => {
      const { store } = setup();
      expect(ofType(store, "REMOVE_GET_REPORTS_EXPENSE_REGISTER_REDUCER")).toHaveLength(1);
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
