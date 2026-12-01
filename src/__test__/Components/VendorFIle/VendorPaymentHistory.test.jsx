/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import VendorPaymentHistory from "../../../Pages/VendorFIle/VendorPaymentHistory";
import { renderWithStore } from "../../testUtils";

vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ currentPage, totalRecords, onPageChange, onSizeChange }) => (
    <div>
      <span>page {currentPage} of {totalRecords}</span>
      <button onClick={() => onPageChange(2)}>next</button>
      <button onClick={() => onSizeChange(50)}>size</button>
    </div>
  ),
}));

const payments = [
  { id: 1, paymentDate: "01 Jan 2026", transactionId: "TX1", bankName: "HDFC", paidAmount: 500 },
  { id: 2, paymentDate: "02 Jan 2026", paymentMethod: "Cash", paidAmount: 700 },
  { id: 3, paymentDate: "03 Jan 2026", paidAmount: 100 },
];

const setup = (vendorOverviewExpensePaymentList, id = "v1") =>
  renderWithStore(<VendorPaymentHistory selectedVendorId={id} />, {
    preloadedState: { ComplianceList: { vendorOverviewExpensePaymentList } },
  });

describe("VendorPaymentHistory", () => {
  it("requests the payment list for the vendor (once)", () => {
    const { store } = setup({ payments });
    const calls = store.dispatched.filter((a) => a.type === "VENDOR_OVERVIEW_EXPENSE_PAYMENTLIST_SAGA");
    expect(calls).toHaveLength(1);
    expect(calls[0].payload).toMatchObject({ vendorId: "v1", page: 1 });
  });

  it("does not dispatch without a vendor id", () => {
    const { store } = setup({ payments }, null);
    expect(store.dispatched).toHaveLength(0);
  });

  it("shows the empty state with no payments", () => {
    setup({ payments: [] });
    expect(screen.getByText(/No Vendor Payment History found yet/i)).toBeInTheDocument();
    expect(screen.queryByText("DATE")).not.toBeInTheDocument();
  });

  it("renders rows with fallbacks for reference and mode", () => {
    setup({ payments, currentPage: 1, totalRecords: 3, totalPayments: 3 });
    expect(screen.getByText("TX1")).toBeInTheDocument();
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    expect(screen.getByText("Cash")).toBeInTheDocument();
    expect(screen.getByText("₹ 500")).toBeInTheDocument();
    expect(screen.getAllByText("Paid")).toHaveLength(3);
    // third row has neither transaction id nor mode
    expect(screen.getAllByText("-").length).toBeGreaterThanOrEqual(3);
  });

  it("paging dispatches a new request", () => {
    const { store } = setup({ payments, totalPayments: 3 });
    fireEvent.click(screen.getByText("next"));
    const calls = store.dispatched.filter((a) => a.type === "VENDOR_OVERVIEW_EXPENSE_PAYMENTLIST_SAGA");
    expect(calls[calls.length - 1].payload).toMatchObject({ vendorId: "v1", page: 2 });
  });
});
