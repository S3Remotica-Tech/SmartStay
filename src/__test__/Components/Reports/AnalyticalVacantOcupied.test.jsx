/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import dayjs from "dayjs";
import AnalyticalVacantOcupied from "../../../Reports/AnalyticalVacantOcupied/AnalyticalVacantOcupied";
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

const prefix = "analytical-vacant-ocupied";

runAnalyticalNavSuite({
  name: "AnalyticalVacantOcupied",
  Component: AnalyticalVacantOcupied,
  prefix,
  ownAction: "vacant-vs-occupied-beds-action",
  title: "Vacant vs Occupied Beds",
  others: [
    "Month vs Month Revenue",
    "Collected vs Outstanding",
    "Monthly Expense Trend",
    "Overdue Invoices Trend",
    "Complaints Resolved",
  ],
  navigate,
});

const setup = () =>
  renderWithStore(<AnalyticalVacantOcupied />, {
    preloadedState: { login: { selectedHostel_Id: "h1" } },
  });
const id = (suffix) => screen.getByTestId(`${prefix}-${suffix}`);

beforeEach(() => navigate.mockClear());

describe("AnalyticalVacantOcupied page", () => {
  describe("date range", () => {
    it("defaults to the current month", () => {
      setup();
      expect(id("input")).toHaveValue(
        `${dayjs().startOf("month").format("YYYY-MM-DD")}|${dayjs().endOf("month").format("YYYY-MM-DD")}`,
      );
    });

    it("updates when a new range is picked and clears when cleared", () => {
      setup();
      fireEvent.click(screen.getByTestId("pick-range"));
      expect(id("input")).toHaveValue("2025-01-01|2025-01-31");
      fireEvent.click(screen.getByTestId("clear-range"));
      expect(id("input")).toHaveValue("");
    });

    it("disables future dates and dates before the range start", () => {
      setup();
      expect(id("input")).toHaveAttribute("data-future-disabled", "true");
      expect(id("input")).toHaveAttribute("data-past-disabled", "true");
      expect(id("input")).toHaveAttribute("data-start-disabled", "false");
    });

    it("only disables future dates once the range is cleared", () => {
      setup();
      fireEvent.click(screen.getByTestId("clear-range"));
      expect(id("input")).toHaveAttribute("data-future-disabled", "true");
      expect(id("input")).toHaveAttribute("data-past-disabled", "false");
    });
  });

  it("has inert filter and export buttons", () => {
    const { store } = setup();
    fireEvent.click(id("filter-btn"));
    fireEvent.click(id("export-btn"));
    expect(navigate).not.toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
  });

  it("renders the three bed cards", () => {
    setup();
    expect(screen.getByText("Total Beds")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
    expect(screen.getByText("Available capacity")).toBeInTheDocument();
    expect(screen.getByText("Occupied Beds")).toBeInTheDocument();
    expect(screen.getByText("43")).toBeInTheDocument();
    expect(screen.getByText("Vacant Beds")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("Good availability")).toBeInTheDocument();
  });

  it("draws the occupied progress bar at the card's progress value", () => {
    const { container } = setup();
    expect(screen.getByText("83%")).toBeInTheDocument();
    expect(container.querySelector("div.bg-\\[\\#3B82F6\\].h-full").style.width).toBe("83%");
  });

  it("renders the occupancy distribution pie with occupied and vacant slices", () => {
    const { container } = setup();
    expect(screen.getByText("Occupancy Distribution")).toBeInTheDocument();
    expect(screen.getByText("Current bed allocation status")).toBeInTheDocument();
    const pie = charts(container, "Pie")[0];
    expect(pie).toHaveAttribute("data-rows", "2");
    expect(pie).toHaveAttribute("data-key", "value");
    expect(charts(container, "Cell")).toHaveLength(2);
  });

  it("shows the occupied and vacant share of total beds under the pie", () => {
    setup();
    // 43 of 50 and 7 of 50, rounded
    expect(screen.getByText("Occupied 86%")).toBeInTheDocument();
    expect(screen.getByText("Vacant 14%")).toBeInTheDocument();
  });

  it("renders the bed comparison bar chart with one row and two series", () => {
    const { container } = setup();
    expect(screen.getByText("Bed Comparison")).toBeInTheDocument();
    expect(screen.getByText("Occupied vs vacant bed count")).toBeInTheDocument();
    expect(charts(container, "BarChart")[0]).toHaveAttribute("data-rows", "1");
    expect(charts(container, "Bar").map((b) => b.getAttribute("data-key"))).toEqual(["Occupied", "Vacant"]);
    expect(charts(container, "XAxis")[0]).toHaveAttribute("data-key", "name");
  });

  it("shows a legend under the bar chart", () => {
    setup();
    expect(screen.getByText("Occupied", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Vacant", { selector: "span" })).toBeInTheDocument();
  });
});
