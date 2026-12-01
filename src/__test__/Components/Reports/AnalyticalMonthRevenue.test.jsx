/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AnalyticalMonthRevenue from "../../../Reports/AnalyticalMonthRevenue/AnalyticalMonthRevenue";
import { renderWithStore } from "../../testUtils";
import { charts } from "./rechartsMock";
import { runAnalyticalNavSuite } from "./analyticalChartSuite";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("recharts", async () => (await import("./rechartsMock")).default);
vi.mock("antd", async () => (await import("./antdPickerMock")).default);

const prefix = "analytical-month-revenue";
const COMPARE = `${prefix}-month-input`;
const WITH = `${prefix}-month-input-2`;

runAnalyticalNavSuite({
  name: "AnalyticalMonthRevenue",
  Component: AnalyticalMonthRevenue,
  prefix,
  ownAction: "month-vs-month-revenue-action",
  title: "Month vs Month Revenue",
  others: [
    "Collected vs Outstanding",
    "Vacant vs Occupied Beds",
    "Monthly Expense Trend",
    "Overdue Invoices Trend",
    "Complaints Resolved",
  ],
  navigate,
});

const setup = () =>
  renderWithStore(<AnalyticalMonthRevenue />, {
    preloadedState: { login: { selectedHostel_Id: "h1" } },
  });

beforeEach(() => navigate.mockClear());

describe("AnalyticalMonthRevenue page", () => {
  it("renders the revenue card for the compared month", () => {
    setup();
    expect(screen.getByText("Revenue (Jan 2026)")).toBeInTheDocument();
    expect(screen.getByText("vs Dec 2025:")).toBeInTheDocument();
  });

  it("renders the revenue change card with a growth badge", () => {
    setup();
    expect(screen.getByText("Revenue Change (%)")).toBeInTheDocument();
    // the value shows in the card and again in its comparison line
    expect(screen.getAllByText("+3.3%")).toHaveLength(2);
    expect(screen.getByText("Growth")).toBeInTheDocument();
    expect(screen.getAllByText("+3.3%")[0].className).toContain("text-green-600");
  });

  it("shows the comparison value only inside the first card's comparison line", () => {
    const { container } = setup();
    const cards = container.querySelectorAll(".relative.rounded-xl");
    expect(cards).toHaveLength(2);
    expect(cards[0].textContent.match(/₹1,78,350/g)).toHaveLength(2);
    expect(cards[1].textContent.match(/\+3\.3%/g)).toHaveLength(2);
  });

  it("renders the comparison heading and month pickers", () => {
    setup();
    expect(screen.getByText("Revenue Comparison")).toBeInTheDocument();
    expect(screen.getByText("Month-over-month revenue performance")).toBeInTheDocument();
    expect(screen.getByText("Compare:")).toBeInTheDocument();
    expect(screen.getByText("With:")).toBeInTheDocument();
    expect(screen.getByText("vs")).toBeInTheDocument();
  });

  describe("month pickers", () => {
    it("default to Jan 2026 (compare) and Dec 2025 (with)", () => {
      setup();
      expect(screen.getByTestId(COMPARE)).toHaveValue("2026-01");
      expect(screen.getByTestId(WITH)).toHaveValue("2025-12");
    });

    it("update independently when a month is picked", () => {
      setup();
      fireEvent.click(screen.getByTestId(`pick-${COMPARE}`));
      expect(screen.getByTestId(COMPARE)).toHaveValue("2025-05");
      expect(screen.getByTestId(WITH)).toHaveValue("2025-12");
      fireEvent.click(screen.getByTestId(`pick-${WITH}`));
      expect(screen.getByTestId(WITH)).toHaveValue("2025-05");
    });

    it("show empty when cleared", () => {
      setup();
      fireEvent.click(screen.getByTestId(`clear-${COMPARE}`));
      fireEvent.click(screen.getByTestId(`clear-${WITH}`));
      expect(screen.getByTestId(COMPARE)).toHaveValue("");
      expect(screen.getByTestId(WITH)).toHaveValue("");
    });

    it("do not change the chart or cards (they use fixed sample data)", () => {
      setup();
      fireEvent.click(screen.getByTestId(`pick-${COMPARE}`));
      expect(screen.getByText("Revenue (Jan 2026)")).toBeInTheDocument();
      expect(screen.getByText("Revenue – Jan 2026")).toBeInTheDocument();
    });
  });

  it("splits the revenue 64% / 36% around the pie chart", () => {
    setup();
    // 178350 vs 101000 of 279350, rounded
    expect(screen.getByText("64%")).toBeInTheDocument();
    expect(screen.getByText("36%")).toBeInTheDocument();
  });

  it("feeds two slices into the pie chart", () => {
    const { container } = setup();
    const pie = charts(container, "Pie")[0];
    expect(pie).toHaveAttribute("data-rows", "2");
    expect(pie).toHaveAttribute("data-key", "value");
    expect(charts(container, "Cell")).toHaveLength(2);
  });

  it("renders the legend for both months", () => {
    setup();
    expect(screen.getByText("Revenue – Jan 2026")).toBeInTheDocument();
    expect(screen.getByText("Revenue – Dec 2025")).toBeInTheDocument();
  });

  it("renders a tooltip with the compared month and its revenue", () => {
    const { container } = setup();
    const tooltip = container.querySelector(".bg-\\[\\#1F2937\\]");
    expect(tooltip.textContent).toContain("Jan 2026");
    // the page formats with toLocaleString(), which depends on the machine's locale
    expect(tooltip.textContent).toContain(`₹${(178350).toLocaleString()}`);
  });

  it("has an inert export button", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId(`${prefix}-export-btn`));
    expect(navigate).not.toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
  });
});
