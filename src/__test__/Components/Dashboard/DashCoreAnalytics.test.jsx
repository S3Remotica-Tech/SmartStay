/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

// recharts -> simple divs exposing their data / config.
vi.mock("recharts", () => {
  const box = (name) =>
    function Stub({ children, data, dataKey }) {
      return (
        <div data-testid={`rc-${name}${dataKey ? `-${dataKey}` : ""}`} data-chart={data ? JSON.stringify(data) : undefined}>
          {children}
        </div>
      );
    };
  return {
    ResponsiveContainer: ({ children }) => (
      <div data-testid="rc-container" style={{ width: 800, height: 300 }}>
        {children}
      </div>
    ),
    LineChart: box("line-chart"),
    BarChart: box("bar-chart"),
    Line: box("line"),
    Bar: box("bar"),
    XAxis: box("xaxis"),
    YAxis: box("yaxis"),
    CartesianGrid: box("grid"),
    Tooltip: ({ formatter }) => (
      <div data-testid="rc-tooltip">{formatter ? JSON.stringify(formatter(12.5)) : "default"}</div>
    ),
  };
});

import DashCoreAnalytics from "../../../Pages/Dashboard/DashCoreAnalytics";

const dashboardList = {
  occupancyTrendSummary: {
    avgOccupied: 98,
    avgVacant: 21,
    occupancyTrend: [
      { date: "Jan 1", occupied: 96, vacant: 22, extra: "x" },
      { date: "Today", occupied: 101, vacant: 19 },
    ],
  },
  revenueTrend: [
    { month: "Dec", collected: 15.6, outstanding: 0.9, other: 1 },
    { month: "Jan", collected: 3.1, outstanding: 12.8 },
  ],
  revenueSummary: {
    totalCollected: { amount: "1,20,000", percentageChange: 12 },
    totalOutstanding: { amount: "8,500", percentageChange: -4 },
  },
  filters: ["This Month", "Last Month"],
};

const setup = (PgList = {}) =>
  renderWithStore(<DashCoreAnalytics />, { preloadedState: { login: { selectedHostel_Id: "h1" }, PgList } });

const chartData = (id) => JSON.parse(screen.getByTestId(id).dataset.chart);

describe("DashCoreAnalytics", () => {
  afterEach(() => vi.useRealTimers());

  it("does not fetch anything on mount", () => {
    const { store } = setup({ dashboardList });
    expect(store.dispatched).toEqual([]);
  });

  it("maps the occupancy trend into the line chart", () => {
    setup({ dashboardList });
    expect(chartData("rc-line-chart")).toEqual([
      { label: "Jan 1", occupied: 96, vacant: 22 },
      { label: "Today", occupied: 101, vacant: 19 },
    ]);
    expect(screen.getByTestId("rc-line-occupied")).toBeInTheDocument();
    expect(screen.getByTestId("rc-line-vacant")).toBeInTheDocument();
    expect(screen.getByText("Avg Occupied").nextSibling).toHaveTextContent("98");
    expect(screen.getByText("Avg Vacant").nextSibling).toHaveTextContent("21");
  });

  it("maps the revenue trend into the bar chart with a rupee tooltip", () => {
    setup({ dashboardList });
    expect(chartData("rc-bar-chart")).toEqual([
      { month: "Dec", collected: 15.6, outstanding: 0.9 },
      { month: "Jan", collected: 3.1, outstanding: 12.8 },
    ]);
    expect(screen.getByTestId("rc-bar-collected")).toBeInTheDocument();
    expect(screen.getByTestId("rc-bar-outstanding")).toBeInTheDocument();
    const [lineTip, barTip] = screen.getAllByTestId("rc-tooltip");
    expect(lineTip).toHaveTextContent("default");
    expect(JSON.parse(barTip.textContent)).toEqual(["₹ 12.5 ", ""]);
  });

  it("renders revenue totals with up/down trend colours", () => {
    setup({ dashboardList });
    expect(screen.getByText("Total Collected").nextSibling).toHaveTextContent("₹ 1,20,000");
    const collectedPct = screen.getByText("Total Collected").nextSibling.nextSibling;
    expect(collectedPct).toHaveTextContent("12 % from last month");
    expect(collectedPct).toHaveClass("text-[#00A63E]");

    expect(screen.getByText("Total Outstanding").nextSibling).toHaveTextContent("₹8,500");
    const outstandingPct = screen.getByText("Total Outstanding").nextSibling.nextSibling;
    expect(outstandingPct).toHaveTextContent("-4 % from last month");
    expect(outstandingPct).toHaveClass("text-[#E53935]");
  });

  it("falls back to empty charts, blank amounts and 0% with no data", () => {
    setup({});
    expect(chartData("rc-line-chart")).toEqual([]);
    expect(chartData("rc-bar-chart")).toEqual([]);
    expect(screen.getByText("Avg Occupied").nextSibling).toHaveTextContent(/^$/);
    // Pinned: no amount fallback (DashCoreAnalytics.jsx:327-331, 352-356) -> a bare "₹".
    expect(screen.getByText("Total Collected").nextSibling.textContent.trim()).toBe("₹");
    expect(screen.getByText("Total Outstanding").nextSibling.textContent.trim()).toBe("₹");
    const pct = screen.getByText("Total Collected").nextSibling.nextSibling;
    expect(pct).toHaveTextContent("0 % from last month");
    expect(pct).toHaveClass("text-[#00A63E]");
  });

  it("the period button is permanently disabled, so the filter menu can't open", () => {
    // Pinned: DashCoreAnalytics.jsx:144 hard-codes `disabled`; the dropdown and the
    // filter options from dashboardList.filters are unreachable, and `selected` never
    // triggers a fetch (the fetch effect is commented out).
    const { store } = setup({ dashboardList });
    const btn = screen.getByTestId("dash-core-analytics-open-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("This Month");
    fireEvent.click(btn);
    expect(screen.queryByTestId("dash-core-analytics-selected-btn-Last Month")).not.toBeInTheDocument();
    expect(store.dispatched).toEqual([]);
  });

  it("never shows its loading spinner", () => {
    const { container } = setup({});
    expect(container.querySelector(".animate-spin")).not.toBeInTheDocument();
  });

  it("dispatches REMOVE_GET_DASHBOARD_REDUCER 200ms after mount when status is already 200", () => {
    vi.useFakeTimers();
    const { store } = setup({ getDashboardSuccessStatus: 200 });
    act(() => vi.advanceTimersByTime(199));
    expect(store.dispatched).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(store.dispatched).toEqual([{ type: "REMOVE_GET_DASHBOARD_REDUCER" }]);
  });

  it("ignores a status code that arrives after mount (useState used as an effect)", () => {
    // Pinned: DashCoreAnalytics.jsx:89 uses useState(() => …, deps) instead of useEffect.
    vi.useFakeTimers();
    const { store } = setup({});
    act(() => {
      store.replaceReducer(() => ({ login: { selectedHostel_Id: "h1" }, PgList: { getDashboardSuccessStatus: 200 } }));
    });
    act(() => vi.advanceTimersByTime(1000));
    expect(store.dispatched).toEqual([]);
  });
});
