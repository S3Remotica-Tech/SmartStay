/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AnalyticalInvoiceTrend from "../../../Reports/AnalyticalInvoiceTrend/AnalyticalInvoiceTrend";
import { renderWithStore } from "../../testUtils";
import { charts } from "./rechartsMock";
import { runAnalyticalNavSuite, runPeriodDropdownSuite } from "./analyticalChartSuite";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("recharts", async () => (await import("./rechartsMock")).default);

const prefix = "analytical-invoice-trend";

runAnalyticalNavSuite({
  name: "AnalyticalInvoiceTrend",
  Component: AnalyticalInvoiceTrend,
  prefix,
  ownAction: "overdue-invoices-trend-action",
  title: "Overdue Invoices Trend",
  others: [
    "Month vs Month Revenue",
    "Collected vs Outstanding",
    "Vacant vs Occupied Beds",
    "Monthly Expense Trend",
    "Complaints Resolved",
  ],
  navigate,
});

runPeriodDropdownSuite({ name: "AnalyticalInvoiceTrend", Component: AnalyticalInvoiceTrend, prefix });

const setup = () =>
  renderWithStore(<AnalyticalInvoiceTrend />, {
    preloadedState: { login: { selectedHostel_Id: "h1" } },
  });

beforeEach(() => navigate.mockClear());

describe("AnalyticalInvoiceTrend page", () => {
  it("renders the attention banner", () => {
    setup();
    expect(screen.getByText("Attention Required")).toBeInTheDocument();
    expect(screen.getByText("7 overdue invoices")).toBeInTheDocument();
    expect(screen.getByText(/Immediate action recommended to improve cash flow/)).toBeInTheDocument();
  });

  it("renders the overdue amount card with the last-month comparison", () => {
    setup();
    expect(screen.getByText("Total Overdue Amount")).toBeInTheDocument();
    expect(screen.getByText("vs Last Month:")).toBeInTheDocument();
  });

  it("renders the overdue count card", () => {
    setup();
    expect(screen.getByText("Overdue Invoices Count")).toBeInTheDocument();
    // the value shows in the card and again in its comparison line
    expect(screen.getAllByText("16")).toHaveLength(2);
  });

  it("repeats each card's value in its comparison line and has no 'Increased' badge", () => {
    const { container } = setup();
    const cards = container.querySelectorAll(".relative.rounded-xl");
    expect(cards).toHaveLength(2);
    // the banner and each card show ₹28,450 once more
    expect(cards[0].textContent.match(/₹28,450/g)).toHaveLength(2);
    expect(cards[1].textContent.match(/16/g)).toHaveLength(2);
    expect(screen.queryByText("Increased")).not.toBeInTheDocument();
  });

  it("renders the chart heading", () => {
    setup();
    expect(screen.getByText("Overdue Amount Trend")).toBeInTheDocument();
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
