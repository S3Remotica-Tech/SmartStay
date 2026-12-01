/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import VendorOverView from "../../../Pages/VendorFIle/VendorOverView";
import { renderWithStore } from "../../testUtils";

const mockNavigate = vi.fn();
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => mockNavigate,
}));
vi.mock("../../../Pages/VendorFIle/VendorExpenseHistory", () => ({
  default: () => <div>EXPENSE_HISTORY</div>,
}));
vi.mock("../../../Pages/VendorFIle/VendorComments", () => ({
  default: () => <div>COMMENTS_TAB</div>,
}));
vi.mock("../../../Pages/VendorFIle/VendorPaymentHistory", () => ({
  default: () => <div>PAYMENT_HISTORY</div>,
}));
vi.mock("../../../Pages/VendorFIle/VendorDetailsOverview", () => ({
  default: () => <div>DETAILS_OVERVIEW</div>,
}));

const perms = (vendorWrite = true, expenseWrite = true) => ({
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: [
        { moduleName: "Vendor", canRead: true, canWrite: vendorWrite, canUpdate: true, canDelete: true },
        { moduleName: "Expense", canRead: true, canWrite: expenseWrite, canUpdate: true, canDelete: true },
      ],
    },
  },
  UsersList: { hotelDetailsinPg: { isSubscriptionActive: true } },
});

const overview = {
  businessName: "acme traders",
  vendorCode: "V-001",
  vendorCategoryName: "Electrical",
  businessMobileCode: "+91",
  mobile: "9999999999",
  houseNo: "12",
  city: "Chennai",
  summary: { totalExpense: 1000, totalPaid: 400, outstanding: 600 },
  creditLimit: 5000,
  allowCredit: true,
  creditPeriod: 30,
};

const setup = (props = {}, { vendorOverview = overview, vendorWrite, expenseWrite } = {}) =>
  renderWithStore(
    <VendorOverView
      show
      onClose={vi.fn()}
      handleShowSettlement={vi.fn()}
      selectedVendorId="5"
      {...props}
    />,
    {
      preloadedState: {
        ...perms(vendorWrite, expenseWrite),
        login: { selectedHostel_Id: "h1" },
        ComplianceList: { vendorOverview },
        ExpenseList: {},
      },
    },
  );

describe("VendorOverView", () => {
  it("loads the vendor overview and settlement init", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "PARTICULAR_VENDOR_OVERVIEW_SAGA",
      payload: { vendorId: "5", period: "" },
    });
    expect(store.dispatched).toContainEqual({
      type: "VENDOR_SETTLE_INITIALIZE_SAGA",
      payload: { hostelId: "h1", vendorId: 5 },
    });
  });

  it("shows header details, summary and credit info", () => {
    setup();
    expect(screen.getByText("acme traders")).toBeInTheDocument();
    expect(screen.getByText("V-001")).toBeInTheDocument();
    expect(screen.getByText("Electrical")).toBeInTheDocument();
    expect(screen.getByText("12, Chennai")).toBeInTheDocument();
    expect(screen.getByText("₹ 600")).toBeInTheDocument();
    expect(screen.getByText("30 Days")).toBeInTheDocument();
  });

  it("falls back to dashes and zero amounts when no overview", () => {
    setup({}, { vendorOverview: null });
    expect(screen.getByText("Total Expenses")).toBeInTheDocument();
    expect(screen.getAllByText("₹ 0.00").length).toBeGreaterThan(0);
  });

  it("starts on the overview tab and switches tabs", () => {
    setup();
    expect(screen.getByText("DETAILS_OVERVIEW")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("vendor-over-view-payments-made-btn"));
    expect(screen.getByText("PAYMENT_HISTORY")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("vendor-over-view-expenses-btn"));
    expect(screen.getByText("EXPENSE_HISTORY")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("vendor-over-view-comments-btn"));
    expect(screen.getByText("COMMENTS_TAB")).toBeInTheDocument();
  });

  it("opens on the expenses tab when triggered", () => {
    setup({ trigger: true });
    expect(screen.getByText("EXPENSE_HISTORY")).toBeInTheDocument();
  });

  it("Settle Payment calls handleShowSettlement", () => {
    const settle = vi.fn();
    setup({ handleShowSettlement: settle });
    fireEvent.click(screen.getByTestId("vendor-over-view-payments-made-btn"));
    fireEvent.click(screen.getByTestId("vendor-over-view-settle-payment-btn"));
    expect(settle).toHaveBeenCalledWith(true);
  });

  it("Settle Payment is disabled when nothing is outstanding or no write permission", () => {
    setup({}, { vendorOverview: { ...overview, summary: { outstanding: 0 } } });
    fireEvent.click(screen.getByTestId("vendor-over-view-payments-made-btn"));
    expect(screen.getByTestId("vendor-over-view-settle-payment-btn")).toBeDisabled();
  });

  it("Settle Payment is disabled without vendor write permission", () => {
    setup({}, { vendorWrite: false });
    fireEvent.click(screen.getByTestId("vendor-over-view-payments-made-btn"));
    expect(screen.getByTestId("vendor-over-view-settle-payment-btn")).toBeDisabled();
  });

  it("Add Expense navigates with the vendor in router state", () => {
    setup();
    fireEvent.click(screen.getByTestId("vendor-over-view-expenses-btn"));
    fireEvent.click(screen.getByTestId("vendor-over-view-add-expense-btn"));
    expect(mockNavigate).toHaveBeenCalledWith("/add-expense/h1", {
      state: { isVendorOverViewWay: true, selectedVendorId: "5" },
    });
  });

  it("Add Expense is disabled without expense write permission", () => {
    setup({}, { expenseWrite: false });
    fireEvent.click(screen.getByTestId("vendor-over-view-expenses-btn"));
    expect(screen.getByTestId("vendor-over-view-add-expense-btn")).toBeDisabled();
  });

  it("closes", () => {
    const onClose = vi.fn();
    setup({ onClose });
    fireEvent.click(screen.getByTestId("vendor-over-view-close-btn"));
    expect(onClose).toHaveBeenCalled();
  });
});
