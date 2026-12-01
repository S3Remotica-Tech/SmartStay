/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import dayjs from "dayjs";
import AnalyticalComplaintsResolved from "../../../Reports/AnalyticalComplaintsResolved/AnalyticalComplaintsResolved";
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

const prefix = "analytical-complaints-resolved";

runAnalyticalNavSuite({
  name: "AnalyticalComplaintsResolved",
  Component: AnalyticalComplaintsResolved,
  prefix,
  ownAction: "complaints-resolved-action",
  title: "Complaints Resolved",
  others: [
    "Month vs Month Revenue",
    "Collected vs Outstanding",
    "Vacant vs Occupied Beds",
    "Monthly Expense Trend",
    "Overdue Invoices Trend",
  ],
  navigate,
});

const setup = () =>
  renderWithStore(<AnalyticalComplaintsResolved />, {
    preloadedState: { login: { selectedHostel_Id: "h1" } },
  });
const id = (suffix) => screen.getByTestId(`${prefix}-${suffix}`);

beforeEach(() => navigate.mockClear());

describe("AnalyticalComplaintsResolved page", () => {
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
    fireEvent.click(id("export-btn-2"));
    expect(navigate).not.toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
  });

  it("renders the three summary cards", () => {
    setup();
    expect(screen.getByText("Total Complaints (This Month)")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
    expect(screen.getByText("Raised by tenants")).toBeInTheDocument();
    expect(screen.getByText("Complaints Resolved", { selector: "label" })).toBeInTheDocument();
    expect(screen.getByText("43")).toBeInTheDocument();
    expect(screen.getByText("Resolution Rate")).toBeInTheDocument();
    expect(screen.getByText("Excellent")).toBeInTheDocument();
    // 83% is both the progress label and the resolution rate
    expect(screen.getAllByText("83%")).toHaveLength(2);
  });

  it("draws the resolved progress bar at 83%", () => {
    const { container } = setup();
    expect(container.querySelector(".bg-\\[\\#00C950\\]").style.width).toBe("83%");
  });

  it("renders the resolution breakdown chart with pending and resolved series", () => {
    const { container } = setup();
    expect(screen.getByText("Resolution Breakdown")).toBeInTheDocument();
    expect(screen.getByText("Resolved vs pending complaints for current month")).toBeInTheDocument();
    expect(charts(container, "BarChart")[0]).toHaveAttribute("data-rows", "1");
    expect(charts(container, "Bar").map((b) => b.getAttribute("data-key"))).toEqual(["pending", "resolved"]);
    expect(charts(container, "XAxis")[0]).toHaveAttribute("data-key", "name");
    expect(screen.getByText("Pending", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Resolved", { selector: "span" })).toBeInTheDocument();
  });

  it("lists complaints by category with counts and bar widths", () => {
    const { container } = setup();
    expect(screen.getByText("Complaints by Category")).toBeInTheDocument();
    expect(screen.getByText("Breakdown of complaint types")).toBeInTheDocument();
    ["Maintenance Issues", "Cleanliness", "Food Quality", "Other"].forEach((l) =>
      expect(screen.getByText(l)).toBeInTheDocument(),
    );
    expect(screen.getByText("7 complaints")).toBeInTheDocument();
    expect(screen.getByText("5 complaints")).toBeInTheDocument();
    expect(screen.getAllByText("3 complaints")).toHaveLength(2);
    const widths = Array.from(container.querySelectorAll(".bg-\\[\\#030213\\]")).map((el) => el.style.width);
    expect(widths).toEqual(["70%", "50%", "30%", "30%"]);
  });

  describe("period dropdown", () => {
    const options = ["Today", "This Week", "This Month", "Last Month", "Last 3 Months"];

    it("defaults to This Month and starts closed", () => {
      setup();
      expect(id("open-btn")).toHaveTextContent("This Month");
      expect(screen.queryByTestId(`${prefix}-selected-btn-Today`)).not.toBeInTheDocument();
    });

    it("lists every period and highlights the current one", () => {
      setup();
      fireEvent.click(id("open-btn"));
      options.forEach((o) => expect(id(`selected-btn-${o}`)).toHaveTextContent(o));
      expect(id("selected-btn-This Month").className).toContain("text-blue-600");
      expect(id("selected-btn-Today").className).toContain("text-gray-600");
    });

    it("picks a period, shows it on the button and closes", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("selected-btn-Last 3 Months"));
      expect(id("open-btn")).toHaveTextContent("Last 3 Months");
      expect(screen.queryByTestId(`${prefix}-selected-btn-Today`)).not.toBeInTheDocument();
    });

    it("closes when the button is clicked again", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("open-btn"));
      expect(screen.queryByTestId(`${prefix}-selected-btn-Today`)).not.toBeInTheDocument();
    });
  });
});
