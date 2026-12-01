/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import BankingLedger from "../../../Pages/Banking/BankingLedger";
import { renderWithStore, permissionState } from "../../testUtils";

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

vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ totalRecords, onPageChange }) => (
    <button onClick={() => onPageChange(2)}>pagination {totalRecords}</button>
  ),
}));

vi.mock("../../../Pages/Banking/LedgerFilter", () => ({
  default: ({ handleClose }) => <button onClick={handleClose}>ledger-filter</button>,
}));

const transactions = [
  {
    createdAt: "01 Nov 2026",
    source: "RENT_PAYMENT",
    type: "CREDIT",
    accountType: "BANK",
    paymentMethod: "UPI",
    displayName: "Main",
    description: "Rent",
    transactionAmount: 5000,
  },
  {
    createdAt: "02 Nov 2026",
    source: "SELF_TRANSFER",
    type: "DEBIT",
    accountType: "CASH",
    displayName: "Petty",
    transactionAmount: 200,
  },
];

const ledger = (extra = {}) => ({
  transactions,
  currentPage: 1,
  totalPages: 3,
  totalRecords: 25,
  filterOptions: {
    dateFilter: [
      { name: "This Month", type: "THIS_MONTH" },
      { name: "Custom", type: "CUSTOM" },
    ],
    source: [{ name: "Rent", type: "RENT" }],
  },
  ...extra,
});

const setup = (banking = {}, extra = {}) =>
  renderWithStore(<BankingLedger />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      ...permissionState("Banking"),
      bankingDetails: {
        OverviewBankDetails: { bankId: "b1" },
        getBankingLedgerList: ledger(),
        ...banking,
      },
      ...extra,
    },
  });

const combo = (id) => within(screen.getByTestId(id)).getByRole("combobox");

describe("BankingLedger", () => {
  it("requests the ledger for the bank on mount", () => {
    const { store } = setup();
    const req = store.dispatched.find((a) => a.type === "GET_BANKING_LEDGER_SAGA");
    expect(req.payload).toMatchObject({ hostelId: "h1", bankId: "b1", page: 1 });
    expect(store.dispatched.some((a) => a.type === "SET_BANK_LEDGER_FILTERS")).toBe(true);
  });

  it("does not request when no hostel is selected", () => {
    const { store } = setup({}, { login: {} });
    expect(store.dispatched.find((a) => a.type === "GET_BANKING_LEDGER_SAGA")).toBeUndefined();
  });

  it("renders the transaction rows", () => {
    setup();
    expect(screen.getByText("01 Nov 2026")).toBeInTheDocument();
    expect(screen.getByText("BANK / UPI / Main")).toBeInTheDocument();
    expect(screen.getByText("CASH / Petty")).toBeInTheDocument();
    expect(screen.getByText("rent payment")).toBeInTheDocument();
    expect(screen.getByText("Self Transfer")).toBeInTheDocument();
    expect(screen.getByText("5000")).toBeInTheDocument();
  });

  it("shows a dash when a transaction has no description", () => {
    setup();
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("shows the empty state when there are no transactions", () => {
    setup({ getBankingLedgerList: ledger({ transactions: [] }) });
    expect(screen.getByText("No Data Found !")).toBeInTheDocument();
  });

  it("hides the empty state without read permission", () => {
    setup(
      { getBankingLedgerList: ledger({ transactions: [] }) },
      permissionState("Banking", { canRead: false, canWrite: false }),
    );
    expect(screen.queryByText("No Data Found !")).not.toBeInTheDocument();
  });

  it("excludes the CUSTOM period from the period options", () => {
    setup();
    const select = within(screen.getByTestId("banking-ledger-period-select"));
    expect(select.getByRole("option", { name: "This Month" })).toBeInTheDocument();
    expect(select.queryByRole("option", { name: "Custom" })).not.toBeInTheDocument();
  });

  it("requests the ledger again when the period changes", () => {
    const { store } = setup();
    fireEvent.change(combo("banking-ledger-period-select"), { target: { value: "THIS_MONTH" } });
    const calls = store.dispatched.filter((a) => a.type === "GET_BANKING_LEDGER_SAGA");
    expect(calls[calls.length - 1].payload.dateFilter).toBe("THIS_MONTH");
  });

  it("requests the ledger again when the source changes", () => {
    const { store } = setup();
    fireEvent.change(combo("banking-ledger-source-select"), { target: { value: "RENT" } });
    const calls = store.dispatched.filter((a) => a.type === "GET_BANKING_LEDGER_SAGA");
    expect(calls[calls.length - 1].payload.source).toBe("RENT");
  });

  it("goes to another page from the pagination", () => {
    const { store } = setup();
    expect(screen.getByText("pagination 25")).toBeInTheDocument();
    fireEvent.click(screen.getByText("pagination 25"));
    const calls = store.dispatched.filter((a) => a.type === "GET_BANKING_LEDGER_SAGA");
    expect(calls[calls.length - 1].payload.page).toBe(2);
  });

  it("opens and closes the filter drawer", () => {
    setup();
    fireEvent.click(screen.getByTestId("banking-ledger-icon"));
    fireEvent.click(screen.getByText("ledger-filter"));
    expect(screen.queryByText("ledger-filter")).not.toBeInTheDocument();
  });

  it("does not open the filter drawer without read permission", () => {
    setup({}, permissionState("Banking", { canRead: false, canWrite: false }));
    fireEvent.click(screen.getByTestId("banking-ledger-icon"));
    expect(screen.queryByText("ledger-filter")).not.toBeInTheDocument();
    expect(combo("banking-ledger-period-select")).toBeDisabled();
  });

  it("shows filter chips and resets them", () => {
    const { store } = setup({
      ledgerFilter: {
        search: "rent",
        period: "THIS_MONTH",
        periodLabel: "This Month",
        source: "RENT",
        sourceLabel: "Rent",
        startDate: "01/11/2026",
        endDate: "30/11/2026",
      },
    });
    expect(screen.getByText("Search :")).toBeInTheDocument();
    expect(screen.getByText("This Month", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("01/11/2026 - 30/11/2026")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("banking-ledger-reset-action"));
    expect(store.dispatched).toContainEqual({
      type: "SET_BANK_LEDGER_FILTERS",
      payload: {
        startDate: undefined,
        endDate: undefined,
        period: "",
        periodLabel: "",
        source: "",
        sourceLabel: "",
        search: "",
        size: "",
        page: "",
      },
    });
    expect(screen.queryByText("Search :")).not.toBeInTheDocument();
  });

  it("clears the loader and the reducer once data arrives", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_GET_BANKING_LEDGER_REDUCER" });
  });

  it("clears a transaction error", () => {
    const { store } = setup({ allTransactionError: "boom" });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ALL_TRANSACTION_ERROR" });
  });

  it("clears the stored filters on unmount", () => {
    const { store, unmount } = setup();
    store.dispatched.length = 0;
    unmount();
    expect(
      store.dispatched.some(
        (a) => a.type === "SET_BANK_LEDGER_FILTERS" && a.payload.period === "" && a.payload.source === "",
      ),
    ).toBe(true);
  });
});
