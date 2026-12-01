/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import BankingOverview from "../../../Pages/Banking/BankingOverview";
import { renderWithStore } from "../../testUtils";

const navigate = vi.fn();
vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => navigate,
}));

vi.mock("../../../Pages/Banking/BankingChart", () => ({ default: () => <div>chart</div> }));
vi.mock("../../../Pages/Banking/BankingLinkMethod", () => ({
  default: ({ isDeleted }) => <div>link-methods deleted:{String(!!isDeleted)}</div>,
}));
vi.mock("../../../Pages/Banking/BankingLedger", () => ({ default: () => <div>ledger</div> }));
vi.mock("../../../Pages/Banking/SelfTransferNew", () => ({
  default: ({ selfDetails, handleClose }) => (
    <button onClick={handleClose}>self-transfer {selfDetails?.bankId}</button>
  ),
}));
vi.mock("../../../Pages/Banking/CreditCardPayment", () => ({
  default: ({ bankId, isBank }) => <div>credit-card {bankId} {String(isBank)}</div>,
}));
vi.mock("../../../Pages/Banking/Invesment", () => ({ default: () => <div>investment-form</div> }));
vi.mock("../../../Pages/Banking/VendorPayment", () => ({
  default: ({ isBanking }) => <div>vendor-payment {String(isBanking)}</div>,
}));

const perms = (flags) => ({
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: ["Banking", "Vendor", "Expense"].map((moduleName) => ({
        moduleName,
        canRead: true,
        canWrite: flags,
      })),
    },
  },
  UsersList: { hotelDetailsinPg: { isSubscriptionActive: true } },
});

const bank = { bankId: "b1", accountType: "BANK", bankName: "SBI", branchName: "Anna Nagar" };

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<BankingOverview show onClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      bankingDetails: {
        OverviewBankDetails: bank,
        getBankingOverviewList: {
          filterOptions: {
            dateFilter: [
              { name: "This Month", type: "THIS_MONTH" },
              { name: "Last Month", type: "LAST_MONTH" },
            ],
          },
        },
        ...banking,
      },
      ...perms(true),
      ...extra,
    },
  });

const openMenu = () => fireEvent.click(screen.getByTestId("banking-overview-add-transaction-btn"));

beforeEach(() => navigate.mockClear());

describe("BankingOverview", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add Transaction")).not.toBeInTheDocument();
  });

  it("shows the bank account header with branch", () => {
    setup();
    expect(screen.getByText("SBI")).toBeInTheDocument();
    expect(screen.getByText("bank Account")).toBeInTheDocument();
    expect(screen.getByText("Anna Nagar")).toBeInTheDocument();
  });

  it("shows the display name for a card and the cash account type for cash", () => {
    setup({}, { OverviewBankDetails: { accountType: "CARD", displayName: "HDFC Card" } });
    expect(screen.getByText("HDFC Card")).toBeInTheDocument();
    expect(screen.getByText("card Account")).toBeInTheDocument();
  });

  it("shows the cash account type for a cash account", () => {
    setup({}, { OverviewBankDetails: { accountType: "CASH", cashAccountType: "Petty Cash" } });
    expect(screen.getByText("Petty Cash")).toBeInTheDocument();
  });

  it("loads the overview for the default period on open", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "GET_BANKING_OVERVIEW_SAGA",
      payload: { hostelId: "h1", bankId: "b1", dateFilter: "THIS_MONTH" },
    });
    expect(screen.getByText("chart")).toBeInTheDocument();
  });

  it("offers Linked Methods only for bank accounts", () => {
    setup();
    expect(screen.getByTestId("banking-overview-active-tab-btn-linkedMethods")).toBeInTheDocument();
  });

  it("hides Linked Methods for non-bank accounts", () => {
    setup({}, { OverviewBankDetails: { bankId: "c1", accountType: "CARD", displayName: "X" } });
    expect(screen.queryByTestId("banking-overview-active-tab-btn-linkedMethods")).not.toBeInTheDocument();
    expect(screen.getByTestId("banking-overview-active-tab-btn-ledger")).toBeInTheDocument();
  });

  it("loads linked payment methods when the tab is opened", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("banking-overview-active-tab-btn-linkedMethods"));
    expect(store.dispatched).toContainEqual({
      type: "LINKED_PAYMENT_METHOD_SAGA",
      payload: { hostelId: "h1", bankId: "b1" },
    });
    expect(screen.getByText("link-methods deleted:false")).toBeInTheDocument();
  });

  it("shows the ledger tab", () => {
    setup();
    fireEvent.click(screen.getByTestId("banking-overview-active-tab-btn-ledger"));
    expect(screen.getByText("ledger")).toBeInTheDocument();
    expect(screen.queryByText("chart")).not.toBeInTheDocument();
  });

  it("reloads the overview when the period changes", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("banking-overview-show-menu-btn"));
    fireEvent.click(screen.getByTestId("banking-overview-period-action-LAST_MONTH"));
    expect(store.dispatched).toContainEqual({
      type: "GET_BANKING_OVERVIEW_SAGA",
      payload: { hostelId: "h1", bankId: "b1", dateFilter: "LAST_MONTH" },
    });
    expect(screen.getByTestId("banking-overview-show-menu-btn")).toHaveTextContent("Last Month");
  });

  it("opens each add-transaction form from the menu", () => {
    setup();
    openMenu();
    fireEvent.click(screen.getByTestId("banking-overview-vendor-payment-btn"));
    expect(screen.getByText("vendor-payment true")).toBeInTheDocument();

    openMenu();
    fireEvent.click(screen.getByTestId("banking-overview-credit-card-payment-btn"));
    expect(screen.getByText("credit-card b1 true")).toBeInTheDocument();

    openMenu();
    fireEvent.click(screen.getByTestId("banking-overview-investment-btn"));
    expect(screen.getByText("investment-form")).toBeInTheDocument();
  });

  it("navigates to Add Expense", () => {
    setup();
    openMenu();
    fireEvent.click(screen.getByTestId("banking-overview-add-expense-btn"));
    expect(navigate).toHaveBeenCalledWith("/add-expense/h1", {
      state: { isBankingWayTrigger: true },
    });
  });

  it("keeps Tenant Payment disabled", () => {
    setup();
    openMenu();
    expect(screen.getByTestId("banking-overview-tenant-payment-btn")).toBeDisabled();
  });

  it("opens and closes the self transfer drawer", () => {
    setup();
    fireEvent.click(screen.getByTestId("banking-overview-transfer-btn"));
    fireEvent.click(screen.getByText("self-transfer b1"));
    expect(screen.queryByText("self-transfer b1")).not.toBeInTheDocument();
  });

  it("disables credit card payment for cash accounts", () => {
    setup({}, { OverviewBankDetails: { bankId: "c1", accountType: "CASH", cashAccountType: "Cash" } });
    openMenu();
    expect(screen.getByTestId("banking-overview-credit-card-payment-btn")).toBeDisabled();
  });

  it("disables write actions without write permission", () => {
    setup({}, {}, perms(false));
    openMenu();
    expect(screen.getByTestId("banking-overview-add-expense-btn")).toBeDisabled();
    expect(screen.getByTestId("banking-overview-vendor-payment-btn")).toBeDisabled();
    expect(screen.getByTestId("banking-overview-credit-card-payment-btn")).toBeDisabled();
    expect(screen.getByTestId("banking-overview-investment-btn")).toBeDisabled();
    expect(screen.getByTestId("banking-overview-transfer-btn")).toBeDisabled();
  });

  it("disables transactions and transfers for a deleted account", () => {
    setup({ bankingOverviewDetails: { isDeleted: true } });
    expect(screen.getByTestId("banking-overview-add-transaction-btn")).toBeDisabled();
    expect(screen.getByTestId("banking-overview-transfer-btn")).toBeDisabled();
    fireEvent.click(screen.getByTestId("banking-overview-active-tab-btn-linkedMethods"));
    expect(screen.getByText("link-methods deleted:true")).toBeInTheDocument();
  });

  it("closes from the close button", () => {
    const onClose = vi.fn();
    setup({ onClose });
    fireEvent.click(screen.getByTestId("banking-overview-close-btn"));
    expect(onClose).toHaveBeenCalled();
  });

  it("refreshes the overview after a successful add money", () => {
    const { store } = setup({}, { addMoneySuccess: 200 });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_MONEY_REDUCER" });
    expect(
      store.dispatched.filter((a) => a.type === "GET_BANKING_OVERVIEW_SAGA").length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("refreshes linked methods after a created payment method or card", () => {
    const { store } = setup({}, { addPaymentMethodSuccessCode: 201, statusCodeForCreateBanking: 201 });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_PAYMENT_METHOD_REDUCER" });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_BANKING_REDUCER" });
  });

  it("refreshes after a credit card payment or self transfer", () => {
    const { store } = setup({}, { createCreditCardPaymentSuccessCode: 200, statusSuccessSelfTransfer: 200 });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_CREDIT_CARD_PAYMENT_REDUCER" });
  });

  it("refreshes after a vendor settlement and resets the reducer shortly after", () => {
    vi.useFakeTimers();
    const { store } = setup({}, {}, { UsersList: { hotelDetailsinPg: { isSubscriptionActive: true }, settlementPaymentSuccessCode: 200 } });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_SETTLEMENT_PAYMENT_REDUCER" });
    vi.useRealTimers();
  });
});
