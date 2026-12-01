/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Reports from "../../../Reports/Reports";
import { renderWithStore, permissionState } from "../../testUtils";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("antd", async () => {
  const React = await import("react");
  const RangePicker = ({ value, onChange, disabled, ...rest }) =>
    React.createElement(
      "div",
      null,
      React.createElement("input", {
        "data-testid": rest["data-testid"],
        readOnly: true,
        disabled,
        value: value ? value[0].format("DD/MM/YYYY") + " - " + value[1].format("DD/MM/YYYY") : "",
      }),
      React.createElement("button", { "data-testid": "mock-clear-range", onClick: () => onChange(null) }),
    );
  return { DatePicker: { RangePicker } };
});

const baseState = (over = {}) => ({
  ...permissionState("Reports"),
  login: { selectedHostel_Id: "h1" },
  reports: {
    getReportsList: {
      totalRevenue: 1500,
      outStandingAmount: 400,
      tenantInfo: { totalTenants: 12, occupancyRate: 80 },
      invoices: { totalAmount: 900 },
      receipts: { totalAmount: 700 },
      expense: { totalExpenseAmount: 300 },
    },
  },
  createAccount: {},
  ...over,
});

describe("Reports", () => {
  beforeEach(() => {
    navigate.mockClear();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2025-03-15T10:00:00"));
    vi.stubEnv("MODE", "development");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("renders summary figures, report cards and the current month range", () => {
    renderWithStore(<Reports />, { preloadedState: baseState() });
    expect(screen.getByText("₹1500")).toBeInTheDocument();
    expect(screen.getByText("₹400")).toBeInTheDocument();
    expect(screen.getByText("80 %")).toBeInTheDocument();
    expect(screen.getByText("₹900")).toBeInTheDocument();
    expect(screen.getByText("₹700")).toBeInTheDocument();
    expect(screen.getByText("₹300")).toBeInTheDocument();
    expect(screen.getByTestId("reports-date-change-input")).toHaveValue("01/03/2025 - 31/03/2025");
  });

  it("requests the reports for the selected month once on mount", () => {
    const { store } = renderWithStore(<Reports />, { preloadedState: baseState() });
    const calls = store.dispatched.filter((a) => a.type === "GET_REEPORTS_SAGA");
    expect(calls).toHaveLength(1);
    expect(calls[0].payload).toEqual({
      hostelId: "h1",
      filters: { startDate: "01-03-2025", endDate: "31-03-2025" },
    });
  });

  it("does not request reports without a selected hostel", () => {
    const { store } = renderWithStore(<Reports />, {
      preloadedState: baseState({ login: {} }),
    });
    expect(store.dispatched.some((a) => a.type === "GET_REEPORTS_SAGA")).toBe(false);
  });

  it("falls back to zero values when no report data", () => {
    renderWithStore(<Reports />, { preloadedState: baseState({ reports: {} }) });
    expect(screen.getAllByText("₹0").length).toBeGreaterThanOrEqual(5);
  });

  it("clears the reports reducer when the fetch succeeded (200)", () => {
    const { store } = renderWithStore(<Reports />, {
      preloadedState: baseState({
        reports: { getSuccessReports: 200, getReportsList: {} },
      }),
    });
    expect(store.dispatched.some((a) => a.type === "CLEAR_GET_REPORTS_REDUCER")).toBe(true);
  });

  it("enables only the four supported registers and navigates on click", () => {
    renderWithStore(<Reports />, { preloadedState: baseState() });
    // Invoice, Receipt, Tenant, Expense are all clickable cards
    expect(screen.getAllByText("View Report")).toHaveLength(4);
    fireEvent.click(screen.getByTestId("reports-action-0"));
    expect(navigate).toHaveBeenLastCalledWith("/reports/invoice-register/h1");
    fireEvent.click(screen.getByTestId("reports-action-1"));
    expect(navigate).toHaveBeenLastCalledWith("/reports/receipt-register/h1");
    fireEvent.click(screen.getByTestId("reports-action-2"));
    expect(navigate).toHaveBeenLastCalledWith("/reports/tenant-register/h1");
    fireEvent.click(screen.getByTestId("reports-action-3"));
    expect(navigate).toHaveBeenLastCalledWith("/reports/expense-register/h1");
  });

  it("switches to the analytical tab and navigates to each analytic", () => {
    renderWithStore(<Reports />, { preloadedState: baseState() });
    fireEvent.click(screen.getByTestId("reports-active-tab-btn-analytical"));
    expect(screen.getAllByText("View Analytics")).toHaveLength(6);
    const targets = [
      "month-revenue",
      "collected-outstanding",
      "vacant-occupied",
      "expense-trend",
      "overdue-invoice-trend",
      "complaints-resolved",
    ];
    targets.forEach((t, i) => {
      fireEvent.click(screen.getByTestId(`reports-view-analytics-action-${i}`));
      expect(navigate).toHaveBeenLastCalledWith(`/reports/${t}/h1`);
    });
    // switching back
    fireEvent.click(screen.getByTestId("reports-active-tab-btn-operational"));
    expect(screen.getByText("Total Revenue (MTD)")).toBeInTheDocument();
  });

  it("shows Coming Soon on the analytical tab outside development", () => {
    vi.stubEnv("MODE", "qa");
    renderWithStore(<Reports />, { preloadedState: baseState() });
    fireEvent.click(screen.getByTestId("reports-active-tab-btn-analytical"));
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
    expect(screen.queryByText("View Analytics")).not.toBeInTheDocument();
  });

  it("shows the permission message and disables the range when read is denied", () => {
    renderWithStore(<Reports />, {
      preloadedState: baseState({
        ...permissionState("Reports", { canRead: false, canWrite: false, canUpdate: false, canDelete: false }),
      }),
    });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.queryByText("Total Revenue (MTD)")).not.toBeInTheDocument();
    expect(screen.getByTestId("reports-date-change-input")).toBeDisabled();
  });

  it("re-requests unfiltered reports when the range is cleared", () => {
    const { store } = renderWithStore(<Reports />, { preloadedState: baseState() });
    fireEvent.click(screen.getByTestId("mock-clear-range"));
    const last = store.dispatched.filter((a) => a.type === "GET_REEPORTS_SAGA").pop();
    expect(last.payload).toEqual({ hostelId: "h1", filters: {} });
    expect(screen.getByTestId("reports-date-change-input")).toHaveValue("");
  });

  it("clears the access restriction error shortly after it appears", () => {
    vi.useRealTimers();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-03-15T10:00:00"));
    const { store } = renderWithStore(<Reports />, {
      preloadedState: baseState({ UsersList: { hotelDetailsinPg: { isSubscriptionActive: true }, accessRestrictionError: true } }),
    });
    vi.advanceTimersByTime(150);
    expect(store.dispatched.some((a) => a.type === "ACCESS_RESTRICTION_ERROR_REMOVE")).toBe(true);
  });

  it("clears the network error after 3 seconds", () => {
    vi.useRealTimers();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-03-15T10:00:00"));
    const { store } = renderWithStore(<Reports />, {
      preloadedState: baseState({ createAccount: { networkError: "x" } }),
    });
    expect(store.dispatched.some((a) => a.type === "CLEAR_NETWORK_ERROR")).toBe(false);
    vi.advanceTimersByTime(3100);
    expect(store.dispatched.some((a) => a.type === "CLEAR_NETWORK_ERROR")).toBe(true);
  });
});
