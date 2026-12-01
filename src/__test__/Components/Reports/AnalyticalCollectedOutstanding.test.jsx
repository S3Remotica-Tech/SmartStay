/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import AnalyticalCollectedOutstanding from "../../../Reports/AnalyticalCollectedVsOutstanding.jsx/AnalyticalCollectedOutstanding";
import { renderWithStore } from "../../testUtils";
import { charts } from "./rechartsMock";
import { runAnalyticalNavSuite } from "./analyticalChartSuite";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("recharts", async () => (await import("./rechartsMock")).default);

const prefix = "analytical-collected-outstanding";

runAnalyticalNavSuite({
  name: "AnalyticalCollectedOutstanding",
  Component: AnalyticalCollectedOutstanding,
  prefix,
  ownAction: "collected-vs-outstanding-action",
  title: "Collected vs Outstanding",
  others: [
    "Month vs Month Revenue",
    "Vacant vs Occupied Beds",
    "Monthly Expense Trend",
    "Overdue Invoices Trend",
    "Complaints Resolved",
  ],
  navigate,
});

const setup = () =>
  renderWithStore(<AnalyticalCollectedOutstanding />, {
    preloadedState: { login: { selectedHostel_Id: "h1" } },
  });
const id = (suffix) => screen.getByTestId(`${prefix}-${suffix}`);

beforeEach(() => navigate.mockClear());

describe("AnalyticalCollectedOutstanding page", () => {
  it("renders the three amount cards", () => {
    setup();
    expect(screen.getByText("Collected Amount")).toBeInTheDocument();
    expect(screen.getByText("₹1,22,350")).toBeInTheDocument();
    expect(screen.getByText("Outstanding Amount")).toBeInTheDocument();
    expect(screen.getByText("₹45,650")).toBeInTheDocument();
    expect(screen.getByText("Total Amount")).toBeInTheDocument();
    expect(screen.getByText("₹1,68,000")).toBeInTheDocument();
    expect(screen.getByText("Collection Rate: 72.8%")).toBeInTheDocument();
  });

  it("shows the share of each amount as a labelled progress bar", () => {
    const { container } = setup();
    expect(screen.getByText("73%")).toBeInTheDocument();
    expect(screen.getByText("27%")).toBeInTheDocument();
    const widths = Array.from(container.querySelectorAll(".bg-gradient-to-r")).map((el) => el.style.width);
    expect(widths).toEqual(["73%", "27%"]);
  });

  it("renders the breakdown heading and legend", () => {
    setup();
    expect(screen.getByText("Collection Breakdown")).toBeInTheDocument();
    expect(screen.getByText("Collected vs outstanding amounts for current month")).toBeInTheDocument();
    expect(screen.getByText("Collected", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Outstanding", { selector: "span" })).toBeInTheDocument();
  });

  it("feeds six months of data into a two-series bar chart", () => {
    const { container } = setup();
    expect(charts(container, "BarChart")[0]).toHaveAttribute("data-rows", "6");
    expect(charts(container, "Bar").map((b) => b.getAttribute("data-key"))).toEqual([
      "collected",
      "outstanding",
    ]);
    expect(charts(container, "XAxis")[0]).toHaveAttribute("data-key", "month");
  });

  describe("period dropdown", () => {
    const options = ["Today", "This Week", "This Month", "Last Month", "Last 3 Months"];

    it("defaults to This Month and starts closed", () => {
      setup();
      expect(id("open-btn")).toHaveTextContent("This Month");
      expect(screen.queryByTestId(`${prefix}-selected-btn-Today`)).not.toBeInTheDocument();
    });

    it("lists every period when opened", () => {
      setup();
      fireEvent.click(id("open-btn"));
      options.forEach((o) => expect(id(`selected-btn-${o}`)).toHaveTextContent(o));
    });

    it("highlights the current selection", () => {
      setup();
      fireEvent.click(id("open-btn"));
      expect(id("selected-btn-This Month").className).toContain("text-blue-600");
      expect(id("selected-btn-Today").className).toContain("text-gray-600");
    });

    it("picks a period, shows it on the button and closes", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("selected-btn-Last Month"));
      expect(id("open-btn")).toHaveTextContent("Last Month");
      expect(screen.queryByTestId(`${prefix}-selected-btn-Today`)).not.toBeInTheDocument();
    });

    it("closes when the button is clicked again", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("open-btn"));
      expect(screen.queryByTestId(`${prefix}-selected-btn-Today`)).not.toBeInTheDocument();
    });

    it("keeps the new selection highlighted when reopened", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("selected-btn-Today"));
      fireEvent.click(id("open-btn"));
      expect(id("selected-btn-Today").className).toContain("text-blue-600");
      expect(id("selected-btn-This Month").className).toContain("text-gray-600");
    });
  });

  it("has an inert export button", () => {
    const { store } = setup();
    fireEvent.click(id("export-btn"));
    expect(navigate).not.toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
    expect(within(id("export-btn").parentElement).getByText("Export")).toBeInTheDocument();
  });
});
