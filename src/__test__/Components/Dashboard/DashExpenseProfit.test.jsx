/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

// Trend icons -> markers so the up/down branch is observable.
vi.mock("iconsax-react", async (orig) => ({
  ...(await orig()),
  TrendUp: () => <span data-testid="trend-up" />,
  TrendDown: () => <span data-testid="trend-down" />,
}));

import DashExpenseProfit from "../../../Pages/Dashboard/DashExpense&Profit";

const buildState = (dashboardList, pg = {}) => ({
  login: { selectedHostel_Id: "h1" },
  PgList: { dashboardList, ...pg },
});

const setup = (dashboardList = {}, pg = {}) =>
  renderWithStore(<DashExpenseProfit />, { preloadedState: buildState(dashboardList, pg) });

// The amount/percentage cell renders as several text nodes inside one span.
const textOf = (el) => el.textContent.replace(/\s+/g, " ").trim();

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("DashExpenseProfit - initial render", () => {
  it("renders the header with the default period and dispatches nothing on mount", () => {
    const { store } = setup({});
    expect(screen.getByText("Expenses & Profit")).toBeInTheDocument();
    expect(screen.getByTestId("dash-expense-profit-calendar-open-btn")).toHaveTextContent("This Month");
    act(() => vi.advanceTimersByTime(1000));
    // The GET_DASHBOARD_SAGA period reload is commented out (DashExpense&Profit.jsx:104-119).
    expect(store.dispatched).toEqual([]);
  });

  it("falls back to ₹ 0 / 0 % and 'No Data Available' when the dashboard has no finance data", () => {
    setup({});
    expect(screen.getAllByText("₹ 0")).toHaveLength(3);
    expect(screen.getAllByText(/^0 %/)).toHaveLength(3);
    expect(screen.getAllByTestId("trend-up")).toHaveLength(3);
    expect(screen.getByText("No Data Available")).toBeInTheDocument();
  });

  it("falls back the same way when dashboardList itself is undefined", () => {
    setup(undefined);
    expect(screen.getAllByText("₹ 0")).toHaveLength(3);
    expect(screen.getByText("No Data Available")).toBeInTheDocument();
  });

  it("crashes when the PgList slice is missing (unguarded state.PgList.getDashboardSuccessStatus)", () => {
    // DashExpense&Profit.jsx:128 reads state.PgList.getDashboardSuccessStatus without ?.
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      renderWithStore(<DashExpenseProfit />, { preloadedState: { login: {} } }),
    ).toThrow();
  });
});

describe("DashExpenseProfit - stat cards", () => {
  const finance = {
    totalIncome: 125000,
    incomeTrend: 12.5,
    totalExpense: 40000,
    expenseTrend: -4,
    netProfit: 85000,
    profitTrend: 0,
  };

  it("renders revenue, expenses and profit as raw (unformatted) numbers", () => {
    setup({ finance });
    // No locale grouping is applied: 125000 stays "125000" (not "1,25,000").
    expect(screen.getByText("₹ 125000")).toBeInTheDocument();
    expect(screen.getByText("₹ 40000")).toBeInTheDocument();
    expect(screen.getByText("₹ 85000")).toBeInTheDocument();
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByText("Expenses")).toBeInTheDocument();
    expect(screen.getByText("Profit")).toBeInTheDocument();
  });

  it("shows trends with up/down icons and colour by sign", () => {
    setup({ finance });
    const up = screen.getByText(/12\.5 %/);
    const down = screen.getByText(/-4 %/);
    expect(up).toHaveStyle({ color: "#00A63E" });
    expect(down).toHaveStyle({ color: "#E53935" });
    // 12.5 and 0 are >= 0 -> up; -4 -> down. changeColor in statsCards is never used.
    expect(screen.getAllByTestId("trend-up")).toHaveLength(2);
    expect(screen.getAllByTestId("trend-down")).toHaveLength(1);
  });

  it("shows 'vs last time' only on Revenue and Profit", () => {
    setup({ finance });
    expect(screen.getAllByText("vs last time")).toHaveLength(2);
    expect(textOf(screen.getByText(/-4 %/))).toBe("-4 %");
  });

  it("treats a zero amount as the 0 fallback and a string amount verbatim", () => {
    setup({ finance: { totalIncome: 0, totalExpense: "1,200.50", netProfit: null } });
    expect(screen.getByText("₹ 1,200.50")).toBeInTheDocument();
    expect(screen.getAllByText("₹ 0")).toHaveLength(2);
  });

  it("hides 'View Report' outside development mode", () => {
    setup({ finance });
    expect(screen.queryByText("View Report")).not.toBeInTheDocument();
  });

  it("shows 'View Report' on every card in development mode (no click handler)", () => {
    vi.stubEnv("MODE", "development");
    setup({ finance });
    expect(screen.getAllByText("View Report")).toHaveLength(3);
  });
});

describe("DashExpenseProfit - expense breakdown", () => {
  const breakdown = [
    { expenseType: "Electricity", amount: 5000, percentage: 50 },
    { expenseType: "Salary", amount: 3000, percentage: 30 },
    { expenseType: "Food", amount: 1000, percentage: 10 },
    { expenseType: "Water", amount: 600, percentage: 6 },
    { expenseType: "Misc", amount: 400, percentage: 4 },
  ];

  it("lists each expense with amount, percentage and a proportional bar", () => {
    const { container } = setup({ expenseSummary: { breakdown } });
    expect(screen.queryByText("No Data Available")).not.toBeInTheDocument();
    expect(screen.getByText("Electricity")).toBeInTheDocument();
    expect(textOf(screen.getByText(/₹5000/))).toBe("₹5000 (50%)");
    expect(textOf(screen.getByText(/₹400/))).toBe("₹400 (4%)");

    const bars = container.querySelectorAll(".h-2.rounded-full[style]");
    expect(bars).toHaveLength(5);
    expect(bars[0]).toHaveStyle({ width: "50%" });
    expect(bars[4]).toHaveStyle({ width: "4%" });
  });

  it("cycles the four bar colours", () => {
    const { container } = setup({ expenseSummary: { breakdown } });
    const bars = container.querySelectorAll(".h-2.rounded-full[style]");
    expect(bars[0].className).toContain("bg-[#155DFC]");
    expect(bars[1].className).toContain("bg-[#00A63E]");
    expect(bars[2].className).toContain("bg-[#F54900]");
    expect(bars[3].className).toContain("bg-[#9810FA]");
    expect(bars[4].className).toContain("bg-[#155DFC]");
  });

  it("shows the empty state for an empty breakdown array", () => {
    setup({ expenseSummary: { breakdown: [] } });
    expect(screen.getByText("No Data Available")).toBeInTheDocument();
  });

  it("renders undefined amount/percentage verbatim", () => {
    setup({ expenseSummary: { breakdown: [{ expenseType: "Odd" }] } });
    // No fallback (DashExpense&Profit.jsx:80): the template string leaks "₹undefined";
    // an undefined percentage renders as nothing.
    expect(textOf(screen.getByText(/₹undefined/))).toBe("₹undefined (%)");
  });
});

describe("DashExpenseProfit - period filter", () => {
  it("keeps the period button disabled, so filter options never open", () => {
    const { store } = setup({ filters: ["This Month", "Last Month"] });
    const btn = screen.getByTestId("dash-expense-profit-calendar-open-btn");
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(
      screen.queryByTestId("dash-expense-profit-selected-data-btn-Last Month"),
    ).not.toBeInTheDocument();
    expect(btn).toHaveTextContent("This Month");
    expect(store.dispatched).toEqual([]);
  });
});

describe("DashExpenseProfit - dashboard status reset", () => {
  it("dispatches REMOVE_GET_DASHBOARD_REDUCER 200ms after mount when status is already 200", () => {
    const { store } = setup({}, { getDashboardSuccessStatus: 200 });
    act(() => vi.advanceTimersByTime(199));
    expect(store.dispatched).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(store.dispatched).toEqual([{ type: "REMOVE_GET_DASHBOARD_REDUCER" }]);
  });

  it("does not react to a later status change (useState used as an effect)", () => {
    // DashExpense&Profit.jsx:127 is `useState(() => {...}, [deps])`: the initializer runs once.
    const { store } = setup({}, { getDashboardSuccessStatus: null });
    updateState(store, buildState({}, { getDashboardSuccessStatus: 200 }));
    act(() => vi.advanceTimersByTime(1000));
    expect(store.dispatched).toEqual([]);
  });

  it("re-renders figures when the dashboard data changes in the store", () => {
    const { store } = setup({});
    updateState(store, buildState({ finance: { totalIncome: 900 } }));
    expect(screen.getByText("₹ 900")).toBeInTheDocument();
  });
});
