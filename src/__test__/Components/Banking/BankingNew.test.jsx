/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
import BankingNew from "../../../Pages/Banking/BankingNew";
import { renderWithStore } from "../../testUtils";

const navigate = vi.fn();
vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => navigate,
}));

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange, isDisabled }, ref) {
    return (
      <select
        ref={ref}
        disabled={!!isDisabled}
        value={value?.value ?? ""}
        onChange={(e) => onChange(options.find((o) => o.value === e.target.value) || null)}
      >
        <option value="">--</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  });
  return { default: Select };
});

vi.mock("../../../Utils/CustomTooltip", () => ({ default: ({ children }) => <>{children}</> }));
vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ totalRecords, onPageChange }) => (
    <button onClick={() => onPageChange(3)}>pagination {totalRecords}</button>
  ),
}));
vi.mock("../../../Pages/Banking/BankingAddForm", () => ({ default: () => <div>add-form</div> }));
vi.mock("../../../Pages/Banking/SelfTransferNew", () => ({
  default: ({ selfDetails }) => <div>self-transfer {selfDetails?.bankId}</div>,
}));
vi.mock("../../../Pages/Banking/SelfTransferGlobal", () => ({ default: () => <div>self-transfer-global</div> }));
vi.mock("../../../Pages/Banking/BankingOverview", () => ({
  default: ({ onClose, bankingOverviewDetails }) => (
    <button onClick={onClose}>overview {bankingOverviewDetails?.bankId}</button>
  ),
}));
vi.mock("../../../Pages/Banking/TenantPayment", () => ({ default: () => <div>tenant-payment</div> }));
vi.mock("../../../Pages/Banking/CreditCardPayment", () => ({ default: () => <div>credit-card-payment</div> }));
vi.mock("../../../Pages/Banking/Invesment", () => ({
  default: ({ bankDetails }) => <div>investment {bankDetails?.bankId}</div>,
}));
vi.mock("../../../Pages/Banking/AddNewAccount", () => ({
  default: ({ editBankDetails }) => <div>add-account {editBankDetails?.bankId}</div>,
}));
vi.mock("../../../Pages/Banking/VendorPayment", () => ({ default: () => <div>vendor-payment</div> }));
vi.mock("../../../Pages/Banking/TransactionFilter", () => ({
  default: ({ handleClose }) => <button onClick={handleClose}>transaction-filter</button>,
}));
vi.mock("../../../Pages/Banking/DeleteBanking", () => ({
  default: ({ deleteBankId }) => <div>delete-bank {deleteBankId}</div>,
}));

const perms = (flags) => ({
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: ["Banking", "Vendor", "Expense"].map((moduleName) => ({
        moduleName,
        ...flags,
      })),
    },
  },
  UsersList: { hotelDetailsinPg: { isSubscriptionActive: true } },
});
const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };
const NONE = { canRead: false, canWrite: false, canUpdate: false, canDelete: false };

const accounts = [
  {
    id: 1,
    bankId: "b1",
    accountType: "BANK",
    bankName: "SBI",
    displayName: "Main",
    branchName: "Anna Nagar",
    upiId: "main@sbi",
    balance: 12500,
    lastTransactionDate: "01 Nov 2026",
  },
  { id: 2, bankId: "c1", accountType: "CASH", cashAccountType: "Petty Cash", displayName: "Front", balance: 300 },
  {
    id: 3,
    bankId: "k1",
    accountType: "CARD",
    displayName: "HDFC",
    cardType: "CREDIT_CARD",
    cardNumber: "1234",
    bankName: "HDFC",
    balance: 0,
    dueDate: "05 Dec 2026",
  },
  { id: 4, bankId: "d1", accountType: "BANK", bankName: "Old", displayName: "Gone", balance: 0, isDeleted: true },
];

const transactions = [
  {
    createdAt: "01 Nov 2026",
    source: "SELF_TRANSFER",
    type: "DEBIT",
    accountType: "BANK",
    bankName: "SBI",
    displayName: "Main",
    transactionAmount: 500,
  },
  {
    createdAt: "02 Nov 2026",
    source: "EXPENSE",
    type: "DEBIT",
    accountType: "CASH",
    paymentMethod: "Cash",
    displayName: "Front",
    description: "Tea",
    transactionAmount: 50,
  },
];

const list = (extra = {}) => ({
  bankV2Lists: accounts,
  transactions,
  currentPage: 1,
  totalPages: 2,
  totalRecords: 12,
  filterOptions: {
    dateFilter: [
      { name: "This Month", type: "THIS_MONTH" },
      { name: "Custom", type: "CUSTOM" },
    ],
    source: [{ name: "Expense", type: "EXPENSE" }],
  },
  ...extra,
});

const setup = ({ flags = ALL, banking = {}, extra = {}, route = "/" } = {}) =>
  renderWithStore(<BankingNew />, {
    route,
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      ExpenseList: {},
      UsersList: {},
      bankingDetails: { allTransactionSuccess: 200, allTransactionList: list(), ...banking },
      ...perms(flags),
      ...extra,
    },
  });

const openDots = (id) => fireEvent.click(screen.getByTestId(`banking-new-action-${id}`));
const openAddMenu = () => fireEvent.click(screen.getByTestId("banking-new-add-transaction-btn"));
const types = (store, type) => store.dispatched.filter((a) => a.type === type);

beforeEach(() => navigate.mockClear());

describe("BankingNew", () => {
  it("requests all transactions for the hostel on mount", () => {
    const { store } = setup();
    const req = types(store, "GET_ALL_TRANSACTION_SAGA")[0];
    expect(req.payload).toMatchObject({ hostelId: "h1", page: 1 });
    expect(types(store, "SET_BANK_TRANSACTION_FILTERS").length).toBeGreaterThan(0);
  });

  it("does not request without a selected hostel", () => {
    const { store } = setup({ extra: { login: {} } });
    expect(types(store, "GET_ALL_TRANSACTION_SAGA")).toHaveLength(0);
  });

  it("renders an account card per bank, cash and card account", () => {
    setup();
    expect(screen.getAllByText("SBI - Main").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Petty Cash").length).toBeGreaterThan(0);
    expect(screen.getAllByText("HDFC - credit card").length).toBeGreaterThan(0);
    expect(screen.getByText("₹12,500")).toBeInTheDocument();
    expect(screen.getByText("Anna Nagar")).toBeInTheDocument();
    expect(screen.getByText("UPI : main@sbi")).toBeInTheDocument();
    expect(screen.getByText("**** **** ****1234")).toBeInTheDocument();
    expect(screen.getByText("Last Txn : 01 Nov 2026")).toBeInTheDocument();
    expect(screen.getByText("Due Date : 05 Dec 2026")).toBeInTheDocument();
  });

  it("shows the add-account tile instead of cards when there are none", () => {
    setup({ banking: { allTransactionList: list({ bankV2Lists: [] }) } });
    expect(screen.getByTestId("banking-new-add-bank-cash-credit-action")).toBeInTheDocument();
    expect(screen.queryByTestId("banking-new-add-bank-cash-credit-action-2")).not.toBeInTheDocument();
  });

  it("opens the add account drawer from the add tile", () => {
    setup();
    fireEvent.click(screen.getByTestId("banking-new-add-bank-cash-credit-action-2"));
    expect(screen.getByText("add-account")).toBeInTheDocument();
  });

  it("opens the overview from a card and stores the bank details", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("banking-new-balance-action-1"));
    expect(screen.getByText("overview b1")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "STOREBANK_DETAILS", payload: accounts[0] });
    expect(store.dispatched).toContainEqual({ type: "CLOSE_BANK_OVERVIEW" });
    fireEvent.click(screen.getByText("overview b1"));
    expect(screen.queryByText("overview b1")).not.toBeInTheDocument();
  });

  it("does not open the card menu for a deleted account", () => {
    setup();
    openDots(4);
    expect(screen.queryByTestId("banking-new-delete-btn-4")).not.toBeInTheDocument();
  });

  it("opens self transfer, investment and delete from the card menu", () => {
    setup();
    openDots(1);
    fireEvent.click(screen.getByTestId("banking-new-self-transfer-btn-2-1"));
    expect(screen.getByText("self-transfer b1")).toBeInTheDocument();

    openDots(2);
    fireEvent.click(screen.getByTestId("banking-new-investment-btn-2-2"));
    expect(screen.getByText("investment c1")).toBeInTheDocument();

    openDots(3);
    fireEvent.click(screen.getByTestId("banking-new-delete-btn-3"));
    expect(screen.getByText("delete-bank k1")).toBeInTheDocument();
  });

  it("keeps Edit disabled outside the development build", () => {
    setup();
    openDots(1);
    expect(screen.getByTestId("banking-new-edit-btn-1")).toBeDisabled();
  });

  it("shows the bank information popup", () => {
    setup();
    fireEvent.click(screen.getByTestId("banking-new-icon-1"));
    expect(screen.getByTestId("banking-new-description-action-1")).toBeInTheDocument();
    expect(screen.getByText("Beneficiary")).toBeInTheDocument();
  });

  it("renders the transaction rows", () => {
    setup();
    expect(screen.getByText("01 Nov 2026", { selector: "td" })).toBeInTheDocument();
    expect(screen.getByText("Self Transfer")).toBeInTheDocument();
    expect(screen.getByText("expense")).toBeInTheDocument();
    expect(screen.getByText("BANK / SBI / Main")).toBeInTheDocument();
    expect(screen.getByText("CASH/ Cash / Front")).toBeInTheDocument();
    expect(screen.getByText("Tea")).toBeInTheDocument();
    expect(screen.getByText("₹500")).toBeInTheDocument();
  });

  it("shows the empty state when there are no transactions", () => {
    setup({ banking: { allTransactionList: list({ transactions: [] }) } });
    expect(screen.getByText("No Data Found !")).toBeInTheDocument();
  });

  it("requests again for the chosen page, period and source", () => {
    const { store } = setup();
    fireEvent.click(screen.getByText("pagination 12"));
    fireEvent.change(within(screen.getByTestId("banking-new-period-select")).getByRole("combobox"), {
      target: { value: "THIS_MONTH" },
    });
    fireEvent.change(within(screen.getByTestId("banking-new-source-select")).getByRole("combobox"), {
      target: { value: "EXPENSE" },
    });
    const reqs = types(store, "GET_ALL_TRANSACTION_SAGA");
    expect(reqs[reqs.length - 1].payload).toMatchObject({ dateFilter: "THIS_MONTH", source: "EXPENSE", page: 1 });
    expect(reqs.some((a) => a.payload.page === 3)).toBe(true);
    expect(
      within(screen.getByTestId("banking-new-period-select")).queryByRole("option", { name: "Custom" }),
    ).not.toBeInTheDocument();
  });

  it("opens and closes the transaction filter", () => {
    setup();
    // The filter icon shares its id with the info icon of the account whose id is 2; it renders last.
    fireEvent.click(screen.getAllByTestId("banking-new-icon-2").at(-1));
    fireEvent.click(screen.getByText("transaction-filter"));
    expect(screen.queryByText("transaction-filter")).not.toBeInTheDocument();
  });

  it("shows filter chips and resets them", () => {
    const { store } = setup({
      banking: { bankFilters: { period: "THIS_MONTH", periodLabel: "This Month", source: "EXPENSE", sourceLabel: "Expense" } },
    });
    expect(screen.getByText("This Month", { selector: "span" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("banking-new-reset-action"));
    expect(
      types(store, "SET_BANK_TRANSACTION_FILTERS").some((a) => a.payload.period === "" && a.payload.search === ""),
    ).toBe(true);
    expect(screen.queryByTestId("banking-new-reset-action")).not.toBeInTheDocument();
  });

  describe("add transaction menu", () => {
    it("opens each form", () => {
      setup();
      openAddMenu();
      fireEvent.click(screen.getByTestId("banking-new-vendor-payment-btn"));
      expect(screen.getByText("vendor-payment")).toBeInTheDocument();
      openAddMenu();
      fireEvent.click(screen.getByTestId("banking-new-credit-card-payment-btn"));
      expect(screen.getByText("credit-card-payment")).toBeInTheDocument();
      openAddMenu();
      fireEvent.click(screen.getByTestId("banking-new-investment-btn"));
      expect(screen.getByText(/^investment/)).toBeInTheDocument();
      openAddMenu();
      fireEvent.click(screen.getByTestId("banking-new-self-transfer-btn"));
      expect(screen.getByText("self-transfer-global")).toBeInTheDocument();
    });

    it("navigates to Add Expense", () => {
      const { store } = setup();
      openAddMenu();
      fireEvent.click(screen.getByTestId("banking-new-add-expense-btn"));
      expect(navigate).toHaveBeenCalledWith("/add-expense/h1", { state: { isBankingWayTrigger: true } });
      expect(store.dispatched).toContainEqual({ type: "REMOVE_STOREBANK_DETAILS" });
    });

    it("keeps Tenant Payment disabled", () => {
      setup();
      openAddMenu();
      expect(screen.getByTestId("banking-new-tenant-payment-btn")).toBeDisabled();
    });
  });

  describe("permission gating", () => {
    it("shows the restriction message without read permission", () => {
      setup({ flags: NONE });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByText("All Transactions")).not.toBeInTheDocument();
    });

    it("disables write actions without write permission", () => {
      setup({ flags: { ...ALL, canWrite: false, canUpdate: false, canDelete: false } });
      openAddMenu();
      ["add-expense", "self-transfer", "vendor-payment", "credit-card-payment", "investment"].forEach((n) =>
        expect(screen.getByTestId(`banking-new-${n}-btn`)).toBeDisabled(),
      );
      openDots(1);
      expect(screen.getByTestId("banking-new-self-transfer-btn-2-1")).toBeDisabled();
      expect(screen.getByTestId("banking-new-investment-btn-2-1")).toBeDisabled();
      expect(screen.getByTestId("banking-new-delete-btn-1")).toBeDisabled();
    });

    it("ignores the add-account tile without write permission", () => {
      setup({ flags: { ...ALL, canWrite: false } });
      fireEvent.click(screen.getByTestId("banking-new-add-bank-cash-credit-action-2"));
      expect(screen.queryByText("add-account")).not.toBeInTheDocument();
    });
  });

  it("offers a view-overview popup after a new account is created", () => {
    const { store } = setup({
      banking: { toOpenBankOverview: true, OverviewBankDetails: { bankId: "b1" } },
    });
    expect(screen.getByText("What would you like to do next?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("banking-new-view-overview-btn"));
    expect(screen.getByText("overview b1")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "CLOSE_BANK_OVERVIEW" });
  });

  it("dismisses the post-create popup with Cancel", () => {
    setup({ banking: { toOpenBankOverview: true, OverviewBankDetails: { bankId: "b1" } } });
    fireEvent.click(screen.getByTestId("banking-new-cancel-btn"));
    expect(screen.queryByText("What would you like to do next?")).not.toBeInTheDocument();
  });

  it("opens the overview after an expense is added from banking", () => {
    const { store } = setup({ extra: { ExpenseList: { StatusCodeForAddExpenseSuccess: 201 } } });
    expect(store.dispatched).toContainEqual({ type: "OPEN_BANK_OVERVIEW" });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_ADD_EXPENSE_SATUS_CODE" });
  });

  it("refreshes the lists after related actions succeed", () => {
    const { store } = setup({
      banking: {
        deleteBankingSuccess: 204,
        createTenantPaymentSuccessCode: 201,
        createCreditCardPaymentSuccessCode: 200,
        statusSuccessSelfTransfer: 200,
        addMoneySuccess: 200,
        statusCodeForCreateBanking: 201,
        updateBankingSuccess: 200,
      },
    });
    [
      "REMOVE_DELETE_V2_BANKING_REDUCER",
      "REMOVE_TENANT_PAYMENT_REDUCER",
      "REMOVE_CREDIT_CARD_PAYMENT_REDUCER",
      "REMOVE_SELF_TRANSFER_REDUCER",
      "REMOVE_ADD_MONEY_REDUCER",
      "REMOVE_ADD_BANKING_REDUCER",
      "REMOVE_EDIT_V2_BANKING_REDUCER",
    ].forEach((type) => expect(store.dispatched).toContainEqual({ type }));
  });

  it("clears the all-transaction reducer once data is loaded", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_GET_ALL_TRANSACTION_REDUCER" });
  });

  it("clears an access restriction error shortly after it appears", () => {
    vi.useFakeTimers();
    const { store } = setup({ extra: { UsersList: { hotelDetailsinPg: { isSubscriptionActive: true }, accessRestrictionError: "no" } } });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    vi.useRealTimers();
  });

  it("clears the stored filters on unmount", () => {
    const { store, unmount } = setup();
    store.dispatched.length = 0;
    unmount();
    expect(
      store.dispatched.some(
        (a) => a.type === "SET_BANK_TRANSACTION_FILTERS" && a.payload.period === "" && a.payload.source === "",
      ),
    ).toBe(true);
  });
});
