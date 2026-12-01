/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import VendorDetailsOverview from "../../../Pages/VendorFIle/VendorDetailsOverview";
import { renderWithStore } from "../../testUtils";

vi.mock("recharts", () => {
  const Passthrough = ({ children }) => <div>{children}</div>;
  const Nothing = () => null;
  return {
    ResponsiveContainer: Passthrough,
    BarChart: ({ data }) => <div data-testid="chart">{data.length} bars</div>,
    Bar: Nothing,
    XAxis: Nothing,
    YAxis: Nothing,
    CartesianGrid: Nothing,
    Tooltip: Nothing,
  };
});

const vendor = {
  fullName: "Acme",
  vendorCategoryName: "Plumbing",
  businessMobileCode: "91",
  mobile: "9876543210",
  contactPerson: "Ravi",
  contactPersonMobile: "8888888888",
  contactPersonMobileCode: "+44",
  emailId: "a@acme.com",
  houseNo: "5",
  city: "Chennai",
  pinCode: "600001",
  gst: "GST123",
  allowCredit: true,
  creditLimit: 9000,
  creditPeriod: 15,
  vendorCode: "V9",
  monthSummary: [{ month: "Jan", paidAmount: 1, balanceAmount: 2 }],
  filterOptions: { periods: [{ type: "THIS_MONTH", name: "This Month" }] },
};

const setup = (vendorOverview = vendor, handleSelected = vi.fn()) => {
  const result = renderWithStore(<VendorDetailsOverview handleSelected={handleSelected} />, {
    preloadedState: { ComplianceList: { vendorOverview } },
  });
  return { ...result, handleSelected };
};

describe("VendorDetailsOverview", () => {
  it("shows vendor information with normalised phone codes", () => {
    setup();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("+91 9876543210")).toBeInTheDocument();
    expect(screen.getByText("+44 8888888888")).toBeInTheDocument();
    expect(screen.getByText("a@acme.com")).toBeInTheDocument();
  });

  it("uses placeholders when data is missing", () => {
    setup(null);
    expect(screen.getAllByText("---").length).toBeGreaterThanOrEqual(5);
  });

  it("reports the default period on mount and passes chart data", () => {
    const { handleSelected } = setup();
    expect(handleSelected).toHaveBeenCalledWith({ type: "", name: "All" });
    expect(screen.getByTestId("chart")).toHaveTextContent("1 bars");
  });

  it("expands and collapses address and business sections", () => {
    setup();
    expect(screen.queryByText("5, Chennai, 600001")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("vendor-details-overview-address-details-action"));
    expect(screen.getByText("5, Chennai, 600001")).toBeInTheDocument();

    expect(screen.queryByText("GST123")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("vendor-details-overview-business-details-action"));
    expect(screen.getByText("GST123")).toBeInTheDocument();
    expect(screen.getByText("₹9000")).toBeInTheDocument();
    expect(screen.getByText("15 Days")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("vendor-details-overview-vendor-information-action"));
    expect(screen.queryByText("Acme")).not.toBeInTheDocument();
  });

  it("choosing a period notifies the parent", () => {
    const { handleSelected } = setup();
    fireEvent.click(screen.getByTestId("vendor-details-overview-show-period-dropdown-btn"));
    fireEvent.click(screen.getByTestId("vendor-details-overview-selected-period-btn-THIS_MONTH"));
    expect(handleSelected).toHaveBeenCalledWith({ type: "THIS_MONTH", name: "This Month" });
    expect(screen.getByTestId("vendor-details-overview-show-period-dropdown-btn")).toHaveTextContent("This Month");
  });
});
