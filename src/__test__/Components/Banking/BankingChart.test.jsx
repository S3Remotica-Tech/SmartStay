/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import BankingChart from "../../../Pages/Banking/BankingChart";
import { renderWithStore } from "../../testUtils";

// jsdom has no layout, so recharts would render nothing; expose the data instead.
vi.mock("recharts", () => {
  const Pass = ({ children }) => <div>{children}</div>;
  return {
    ResponsiveContainer: Pass,
    AreaChart: ({ data, children }) => (
      <div data-testid="area-chart" data-points={JSON.stringify(data)}>
        {children}
      </div>
    ),
    Area: () => null,
    XAxis: () => null,
    YAxis: ({ domain }) => <div data-testid="y-axis" data-domain={JSON.stringify(domain)} />,
    CartesianGrid: () => null,
    Tooltip: () => null,
  };
});

const overview = {
  currentBalance: 50000,
  openingBalance: 10000,
  invoiceAmount: 7000,
  expenseAmount: 1500,
  assetsAmount: 300,
  bookingRefundAmount: 200,
  depositAmount: 900,
  rentRefundAmount: 400,
  selfTransferAmount: 600,
  averageMonthly: 2500,
  highestMonth: { netChange: 8000 },
  lowestMonth: { netChange: -1200 },
  accountType: "BANK",
  bankName: "HDFC",
  beneficiaryName: "Owner",
  accountNumber: "1234567890",
  ifscCode: "HDFC0001",
  branch: "Chennai",
  monthData: [
    { month: "Jan", currentBalance: 12000 },
    { month: "Feb", currentBalance: 25500 },
  ],
};

const setup = (data = overview) =>
  renderWithStore(<BankingChart />, {
    preloadedState: { bankingDetails: { getBankingOverviewList: data } },
  });

describe("BankingChart", () => {
  it("shows every summary card with its amount", () => {
    setup();
    const cards = {
      "Current Balance": "₹ 50000",
      "Opening Balance": "₹ 10000",
      "Inflow (Income)": "₹ 7000",
      "Out flow (Expense)": "₹ 1500",
      "Out flow (Asset)": "₹ 300",
      "Out flow (Booking Refund)": "₹ 200",
      "Inflow (Deposit)": "₹ 900",
      "Out flow (Rent Refund)": "₹ 400",
      Transfers: "₹ 600",
    };
    Object.entries(cards).forEach(([title, amount]) => {
      expect(screen.getByText(title).nextSibling).toHaveTextContent(amount);
    });
  });

  it("falls back to ₹ 0 when the overview has no data", () => {
    setup(null);
    expect(screen.getByText("Current Balance").nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText("Transfers").nextSibling).toHaveTextContent("₹ 0");
  });

  it("maps monthData to chart points", () => {
    setup();
    expect(JSON.parse(screen.getByTestId("area-chart").dataset.points)).toEqual([
      { month: "Jan", balance: 12000 },
      { month: "Feb", balance: 25500 },
    ]);
  });

  it("rounds the Y axis max up to the next 10,000", () => {
    setup();
    expect(JSON.parse(screen.getByTestId("y-axis").dataset.domain)).toEqual([0, 30000]);
  });

  it("uses a 10,000 Y axis max when there is no data", () => {
    setup(null);
    expect(JSON.parse(screen.getByTestId("y-axis").dataset.domain)).toEqual([0, 10000]);
  });

  it("shows average, highest and lowest month", () => {
    setup();
    expect(screen.getByText("Average Monthly").nextSibling).toHaveTextContent("₹ 2500");
    expect(screen.getByText("Highest Month").nextSibling).toHaveTextContent("₹ 8000");
    expect(screen.getByText("Lowest Month").nextSibling).toHaveTextContent("₹ -1200");
  });

  it("shows bank details for a bank account", () => {
    setup();
    expect(screen.getByText("Bank Name")).toBeInTheDocument();
    expect(screen.getByText("HDFC0001")).toBeInTheDocument();
    expect(screen.getByText("Chennai")).toBeInTheDocument();
  });

  it("hides bank details for a cash account", () => {
    setup({ ...overview, accountType: "CASH" });
    expect(screen.queryByText("Bank Name")).not.toBeInTheDocument();
    expect(screen.queryByText("IFSC Code")).not.toBeInTheDocument();
  });
});
