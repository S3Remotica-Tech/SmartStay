/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, waitFor, act } from "@testing-library/react";
import dayjs from "dayjs";
import TenantsRegister from "../../../Reports/TenantsRegister/TenantsRegister";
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

vi.mock("../../../Reports/TenantsRegister/TenantsFilter", () => ({
  default: ({ show, handleClose, startDate, endDate, size, page }) => (
    <div
      data-testid="tenants-filter"
      data-show={String(show)}
      data-start={startDate}
      data-end={endDate}
      data-size={size}
      data-page={page}
    >
      <button type="button" data-testid="tenants-filter-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

const monthStart = dayjs().startOf("month").format("DD-MM-YYYY");
const monthEnd = dayjs().endOf("month").format("DD-MM-YYYY");

const register = {
  summary: {
    totalTenants: 12,
    activeTenants: { count: 8 },
    noticePeriod: { count: 2 },
    checkoutMTD: { count: 1 },
    inactive: { count: 3 },
    booked: { count: 4 },
  },
  tenants: [
    {
      tenantId: 1,
      name: "Asha Rao",
      initials: "AR",
      mobileNo: "9876543210",
      sharing: "2 Sharing",
      checkInDate: "01/02/2025",
      checkOutDate: "28/02/2025",
      stayDuration: "28 days",
    },
    { tenantId: 2, name: "Ravi", profilePic: "http://img/ravi.png", mobileNo: "9000000000" },
  ],
  currentPage: 1,
  totalPages: 3,
  totalItems: 25,
  dateRange: { from: "01/03/2025", to: "31/03/2025" },
};

const setup = ({ reports = {}, root = {}, permission = true, data = register } = {}) =>
  renderWithStore(<TenantsRegister />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      ...permissionState(
        "Reports",
        permission
          ? { canRead: true, canWrite: true, canUpdate: true, canDelete: true }
          : { canRead: false },
      ),
      reports: {
        getTenantRegister: data,
        getTenantRegisterSuccess: 200,
        tenantRegisterFilters: {},
        ...reports,
      },
      createAccount: {},
      ...root,
    },
  });

const id = (suffix) => screen.getByTestId(`tenants-register-${suffix}`);
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const statValue = (title) =>
  screen.getByText(title).closest(".bg-white").querySelector("h2").textContent;
const RESET_PAYLOAD = {
  startDate: undefined,
  endDate: undefined,
  period: [],
  periodLabel: "",
  search: "",
  tenantStatus: [],
  floor: [],
  room: [],
  size: "",
  page: "",
  floorId: [],
  roomId: [],
  sharingType: "",
  sharingTypeLabel: "",
  tenantStatusLabel: [],
};

beforeEach(() => navigate.mockClear());

describe("TenantsRegister", () => {
  describe("header", () => {
    it("renders the title, breadcrumb and action buttons", async () => {
      setup();
      expect(screen.getByRole("heading", { name: "Tenant Register" })).toBeInTheDocument();
      expect(screen.getByText("Reports / Tenant Register")).toBeInTheDocument();
      expect(id("filter-btn")).toBeInTheDocument();
      expect(id("export-btn")).toBeInTheDocument();
    });

    it("goes back to the reports list and clears the saved filters", () => {
      const { store } = setup();
      fireEvent.click(id("navigate-reports-icon"));
      expect(navigate).toHaveBeenCalledWith("/reports/h1");
      const last = ofType(store, "SET_TENANT_REGISTER_FILTERS").pop();
      expect(last.payload).toEqual(RESET_PAYLOAD);
    });
  });

  describe("report switcher", () => {
    const open = () => fireEvent.click(id("tenant-register-action"));
    const item = (i) => id(`navigate-register-action-${i}`);

    it("is closed by default", () => {
      setup();
      expect(screen.queryByTestId("tenants-register-navigate-register-action-0")).not.toBeInTheDocument();
    });

    it("lists the Invoice, Receipt and Expense registers", () => {
      setup();
      open();
      expect(item(0)).toHaveTextContent("Invoice Register");
      expect(item(1)).toHaveTextContent("Receipt Register");
      expect(item(2)).toHaveTextContent("Expense Register");
      expect(screen.queryByTestId("tenants-register-navigate-register-action-3")).not.toBeInTheDocument();
    });

    it("toggles closed when the title is clicked again", () => {
      setup();
      open();
      open();
      expect(screen.queryByTestId("tenants-register-navigate-register-action-0")).not.toBeInTheDocument();
    });

    it("closes on a click outside and stays open on a click inside", () => {
      setup();
      open();
      fireEvent.mouseDown(item(0));
      expect(item(0)).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByTestId("tenants-register-navigate-register-action-0")).not.toBeInTheDocument();
    });

    it.each([
      [0, "/reports/invoice-register/h1"],
      [1, "/reports/receipt-register/h1"],
      [2, "/reports/expense-register/h1"],
    ])("item %i navigates to %s, clears saved filters and closes", (index, path) => {
      const { store } = setup();
      open();
      fireEvent.click(item(index));
      expect(navigate).toHaveBeenCalledWith(path);
      expect(ofType(store, "SET_TENANT_REGISTER_FILTERS").pop().payload).toEqual(RESET_PAYLOAD);
      expect(screen.queryByTestId("tenants-register-navigate-register-action-0")).not.toBeInTheDocument();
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
      await waitFor(() => expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA").length).toBeGreaterThan(0));
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")[0].payload).toEqual({
        hostelId: "h1",
        filters: {
          startDate: monthStart,
          endDate: monthEnd,
          size: 10,
          page: 1,
          status: undefined,
          period: undefined,
          floor: undefined,
          room: undefined,
          search: undefined,
          sharingType: undefined,
        },
      });
    });

    it("passes saved filters along with the initial fetch", async () => {
      const { store } = setup({
        reports: {
          tenantRegisterFilters: {
            tenantStatus: ["ACTIVE"],
            period: ["this_month"],
            floorId: [1],
            roomId: [5],
            search: "asha",
            sharingType: "2",
          },
        },
      });
      await waitFor(() => expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA").length).toBeGreaterThan(0));
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")[0].payload.filters).toMatchObject({
        status: ["ACTIVE"],
        period: ["this_month"],
        floor: [1],
        room: [5],
        search: "asha",
        sharingType: "2",
      });
    });

    it("picking a range stores it and fetches page 1 with the saved filters", () => {
      const { store } = setup({ reports: { tenantRegisterFilters: { tenantStatus: ["ACTIVE"], search: "x" } } });
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("pick-range"));

      expect(id("date-change-input")).toHaveValue("2025-01-01|2025-01-31");
      const expected = {
        startDate: "01-01-2025",
        endDate: "31-01-2025",
        size: 10,
        page: 1,
        status: ["ACTIVE"],
        period: undefined,
        floor: undefined,
        room: undefined,
        search: "x",
        sharingType: undefined,
      };
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")[0].payload).toEqual({
        hostelId: "h1",
        filters: expected,
      });
      expect(ofType(store, "SET_TENANT_REGISTER_FILTERS")[0].payload).toEqual(expected);
    });

    it("clearing the range resets the dates and fetches without them", () => {
      const { store } = setup();
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("clear-range"));
      expect(id("date-change-input")).toHaveValue("");
      expect(ofType(store, "SET_TENANT_REGISTER_FILTERS")[0].payload).toEqual({
        startDate: undefined,
        endDate: undefined,
      });
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")[0].payload).toEqual({
        hostelId: "h1",
        filters: { size: 10, page: 1 },
      });
    });

    it("does not fetch without a selected hostel", async () => {
      const { store } = setup({ root: { login: {} } });
      await new Promise((r) => setTimeout(r, 150));
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")).toHaveLength(0);
    });
  });

  describe("summary cards", () => {
    it("shows the counts from the API summary", () => {
      setup();
      expect(statValue("Total Tenants")).toBe("12");
      expect(statValue("Active Tenants")).toBe("8");
      expect(statValue("Notice Period")).toBe("2");
      expect(statValue("Check out(MTD)")).toBe("1");
      expect(statValue("Inactive")).toBe("3");
      expect(statValue("Booked Tenants")).toBe("4");
    });

    it("shows empty cards when the summary is missing", () => {
      setup({ data: { tenants: [{ tenantId: 1, name: "Solo", mobileNo: "1" }] } });
      expect(statValue("Total Tenants")).toBe("");
      expect(statValue("Booked Tenants")).toBe("");
    });
  });

  describe("table", () => {
    it("renders the column headers", () => {
      setup();
      ["NAME", "Mobile No", "Sharing", "Checkin date", "Checkout date", "Stay Duration"].forEach((h) =>
        expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument(),
      );
    });

    it("renders a row per tenant", () => {
      setup();
      expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2
      expect(screen.getByText("Asha Rao")).toBeInTheDocument();
      expect(screen.getByText("9876543210")).toBeInTheDocument();
      expect(screen.getByText("2 Sharing")).toBeInTheDocument();
      expect(screen.getByText("01/02/2025")).toBeInTheDocument();
      expect(screen.getByText("28/02/2025")).toBeInTheDocument();
      expect(screen.getByText("28 days")).toBeInTheDocument();
    });

    it("shows initials without a photo and the photo when there is one", () => {
      const { container } = setup();
      expect(screen.getByText("AR")).toBeInTheDocument();
      const images = container.querySelectorAll("tbody img");
      expect(images).toHaveLength(1);
      expect(images[0]).toHaveAttribute("src", "http://img/ravi.png");
    });

    it("shows a dash for missing sharing, dates and duration", () => {
      setup();
      const ravi = screen.getByText("Ravi").closest("tr");
      expect(ravi.querySelectorAll("td")[3]).toHaveTextContent("-");
      expect(ravi.querySelectorAll("td")[4]).toHaveTextContent("-");
      expect(ravi.querySelectorAll("td")[5]).toHaveTextContent("-");
      expect(ravi.querySelectorAll("td")[6]).toHaveTextContent("-");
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
  });

  describe("empty state", () => {
    it("shows the no-data message when there are no tenants", () => {
      setup({ data: { ...register, tenants: [] } });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Tenant found yet")).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    });

    it("shows the no-search-results message when filters are applied", () => {
      setup({
        data: { ...register, tenants: [] },
        reports: { tenantRegisterFilters: { search: "zzz" } },
      });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    });

    it("shows the no-data message before the first response arrives", () => {
      setup({ reports: { getTenantRegister: undefined, getTenantRegisterSuccess: undefined } });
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
      setup({ data: { tenants: register.tenants } });
      const p = screen.getByTestId("pagination");
      expect(p).toHaveAttribute("data-current", "1");
      expect(p).toHaveAttribute("data-pages", "1");
      expect(p).toHaveAttribute("data-total", "0");
    });

    it("fetches the chosen page", async () => {
      const { store } = setup();
      await waitFor(() => expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA").length).toBeGreaterThan(0));
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("page-2"));
      await waitFor(() => expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")).toHaveLength(1));
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")[0].payload.filters.page).toBe(2);
    });

    it("fetches again with the chosen page size", async () => {
      const { store } = setup();
      await waitFor(() => expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA").length).toBeGreaterThan(0));
      store.dispatched.length = 0;
      fireEvent.click(screen.getByTestId("size-20"));
      await waitFor(() => expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")).toHaveLength(1));
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")[0].payload.filters.size).toBe(20);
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
      period: ["this_month"],
      periodLabel: "This Month",
      sharingTypeLabel: "2 Sharing",
      search: "asha",
      tenantStatusLabel: [{ label: "Active" }, "Notice"],
      floor: [{ label: "Ground" }, "First"],
      room: [{ label: "R1" }],
    };

    it("shows no chips when no filter is set", () => {
      setup();
      expect(screen.queryByText("Reset")).not.toBeInTheDocument();
    });

    it("shows one chip per applied filter", () => {
      setup({ reports: { tenantRegisterFilters: filters } });
      const chipText = (label, value) =>
        screen.getByText((_, el) => el?.tagName === "SPAN" && el.textContent === `${label} :${value}`);
      expect(chipText("Date", "01-03-2025 - 31-03-2025")).toBeInTheDocument();
      expect(chipText("Period", "This Month")).toBeInTheDocument();
      expect(chipText("Sharing Type", "2 Sharing")).toBeInTheDocument();
      expect(chipText("Search", "asha")).toBeInTheDocument();
      expect(chipText("Status", "Active")).toBeInTheDocument();
      expect(chipText("Status", "Notice")).toBeInTheDocument();
      expect(chipText("Floor", "Ground")).toBeInTheDocument();
      expect(chipText("Floor", "First")).toBeInTheDocument();
      expect(chipText("Room", "R1")).toBeInTheDocument();
    });

    it("shows a date chip with only one end when the other is missing", () => {
      setup({ reports: { tenantRegisterFilters: { startDate: "01-03-2025" } } });
      expect(
        screen.getByText((_, el) => el?.tagName === "SPAN" && el.textContent === "Date :01-03-2025"),
      ).toBeInTheDocument();
    });

    it("ignores a blank search", () => {
      setup({ reports: { tenantRegisterFilters: { search: "   " } } });
      expect(screen.queryByText("Reset")).not.toBeInTheDocument();
    });

    it("reset clears the filters, restores the month and refetches", () => {
      const { store } = setup({ reports: { tenantRegisterFilters: filters } });
      fireEvent.click(screen.getByTestId("pick-range"));
      store.dispatched.length = 0;
      fireEvent.click(id("reset-action"));
      expect(ofType(store, "SET_TENANT_REGISTER_FILTERS")[0].payload).toEqual(RESET_PAYLOAD);
      expect(ofType(store, "GET_REPORTS_TENANT_REGISTER_SAGA")[0].payload).toEqual({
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
      expect(screen.queryByTestId("tenants-filter")).not.toBeInTheDocument();
    });

    it("opens from the Filter button with the current range, size and page", () => {
      setup();
      fireEvent.click(id("filter-btn"));
      const drawer = screen.getByTestId("tenants-filter");
      expect(drawer).toHaveAttribute("data-show", "true");
      expect(drawer).toHaveAttribute("data-start", monthStart);
      expect(drawer).toHaveAttribute("data-end", monthEnd);
      expect(drawer).toHaveAttribute("data-size", "10");
      expect(drawer).toHaveAttribute("data-page", "1");
    });

    it("closes when the drawer asks to close", () => {
      setup();
      fireEvent.click(id("filter-btn"));
      fireEvent.click(screen.getByTestId("tenants-filter-close"));
      expect(screen.queryByTestId("tenants-filter")).not.toBeInTheDocument();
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
      expect(ofType(store, "REPORTS_TENANT_REGISTER_PDFSAGA")).toHaveLength(0);
    });

    it("is disabled when the subscription is inactive", () => {
      setup({
        root: { ...permissionState("Reports", { canRead: true }, false) },
      });
      expect(id("export-btn")).toBeDisabled();
    });

    it("requests the PDF with the current range and saved filters", async () => {
      const { store } = setup({
        reports: {
          tenantRegisterFilters: {
            tenantStatus: ["ACTIVE"],
            period: ["this_month"],
            floorId: [1],
            roomId: [5],
            search: "asha",
            sharingType: "2",
          },
        },
      });
      fireEvent.click(id("export-btn"));
      expect(ofType(store, "REPORTS_TENANT_REGISTER_PDFSAGA")[0].payload).toEqual({
        hostelId: "h1",
        startDate: monthStart,
        endDate: monthEnd,
        status: ["ACTIVE"],
        period: ["this_month"],
        floor: [1],
        room: [5],
        search: "asha",
        sharingType: "2",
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
      expect(ofType(store, "REPORTS_TENANT_REGISTER_PDFSAGA")).toHaveLength(0);
    });

    it("opens the PDF in a new tab once it is ready and clears it from the store", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { store } = setup({
        reports: { reportsTenantsPdfSuccess: 200, reportsTenantsPdf: "http://files/tenants.pdf" },
      });
      expect(open).toHaveBeenCalledWith("http://files/tenants.pdf", "_blank");
      expect(ofType(store, "REMOVE_REPORTS_TENANT_REGISTER_PDF_REDUCER")).toHaveLength(1);
      open.mockRestore();
    });

    it("does not open a tab when the PDF response has no link", () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      setup({ reports: { reportsTenantsPdfSuccess: 200, reportsTenantsPdf: "" } });
      expect(open).not.toHaveBeenCalled();
      open.mockRestore();
    });

    it("clears an export error", () => {
      const { store } = setup({ reports: { reportsPdfExportError: "boom" } });
      expect(ofType(store, "REMOVE_REPORTS_PDF_EXPORT_ERROR")).toHaveLength(1);
    });
  });

  describe("loading and lifecycle", () => {
    it("shows a spinner while the register is being fetched", async () => {
      const { container } = setup();
      await waitFor(() => expect(container.querySelector(".animate-spin")).toBeInTheDocument());
    });

    it("clears the loaded result from the store after it is shown", async () => {
      const { store } = setup();
      await waitFor(() =>
        expect(ofType(store, "REMOVE_GET_REPORTS_TENANT_REGISTER_REDUCER")).toHaveLength(1),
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
      expect(ofType(store, "SET_TENANT_REGISTER_FILTERS").pop().payload).toEqual(RESET_PAYLOAD);
    });
  });
});
