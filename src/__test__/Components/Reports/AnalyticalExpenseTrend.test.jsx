/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AnalyticalExpenseTrend from "../../../Reports/AnalyticalExpenseTrend/AnalyticalExpenseTrend";
import { renderWithStore } from "../../testUtils";
import { charts } from "./rechartsMock";
import { runAnalyticalNavSuite, runPeriodDropdownSuite } from "./analyticalChartSuite";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("recharts", async () => (await import("./rechartsMock")).default);

const prefix = "analytical-expense-trend";

runAnalyticalNavSuite({
  name: "AnalyticalExpenseTrend",
  Component: AnalyticalExpenseTrend,
  prefix,
  ownAction: "monthly-expense-trend-action",
  title: "Monthly Expense Trend",
  others: [
    "Month vs Month Revenue",
    "Collected vs Outstanding",
    "Vacant vs Occupied Beds",
    "Overdue Invoices Trend",
    "Complaints Resolved",
  ],
  navigate,
});

runPeriodDropdownSuite({ name: "AnalyticalExpenseTrend", Component: AnalyticalExpenseTrend, prefix });

const setup = () =>
  renderWithStore(<AnalyticalExpenseTrend />, {
    preloadedState: { login: { selectedHostel_Id: "h1" } },
  });

beforeEach(() => navigate.mockClear());

describe("AnalyticalExpenseTrend page", () => {
  it("renders the total expenses card with the last-month comparison", () => {
    setup();
    expect(screen.getByText("Total Expenses (This Month)")).toBeInTheDocument();
    expect(screen.getByText("vs Last Month:")).toBeInTheDocument();
  });

  it("renders the expense change card flagged as an increase", () => {
    setup();
    expect(screen.getByText("Expense Change (%)")).toBeInTheDocument();
    expect(screen.getByText("+7.3%")).toBeInTheDocument();
    expect(screen.getByText("Increased")).toBeInTheDocument();
  });

  it("shows the change in red and the comparison value only on the first card", () => {
    const { container } = setup();
    expect(screen.getByText("+7.3%").className).toContain("text-[#C10007]");
    // first card repeats its value next to "vs Last Month:"; the increase card does not
    const cards = container.querySelectorAll(".relative.rounded-xl");
    expect(cards).toHaveLength(2);
    expect(cards[0].textContent).toContain("vs Last Month:");
    expect(cards[0].textContent.match(/₹45,200/g)).toHaveLength(2);
    expect(cards[1].textContent.match(/\+7\.3%/g)).toHaveLength(1);
  });

  it("renders the chart heading", () => {
    setup();
    expect(screen.getByText("6-Month Expense Trend")).toBeInTheDocument();
    expect(screen.getByText("Monthly expense trend over the last 6 months")).toBeInTheDocument();
  });

  it("feeds six months into an area chart on the expense series", () => {
    const { container } = setup();
    expect(charts(container, "AreaChart")[0]).toHaveAttribute("data-rows", "6");
    expect(charts(container, "Area")[0]).toHaveAttribute("data-key", "expense");
    expect(charts(container, "XAxis")[0]).toHaveAttribute("data-key", "month");
  });

  it("shows the average, highest and lowest month under the chart", () => {
    setup();
    expect(screen.getByText("Average Monthly").parentElement).toHaveTextContent("Average Monthly ₹41,833");
    expect(screen.getByText("Highest Month").parentElement).toHaveTextContent("Highest Month ₹45,200");
    expect(screen.getByText("Lowest Month").parentElement).toHaveTextContent("Lowest Month ₹38,500");
  });

  it("has an inert export button", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId(`${prefix}-export-btn`));
    expect(navigate).not.toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
  });
});
