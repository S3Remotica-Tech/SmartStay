/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import LedgerFilter from "../../../Pages/Banking/LedgerFilter";
import TransactionFilter from "../../../Pages/Banking/TransactionFilter";
import { renderWithStore } from "../../testUtils";

// react-select and react-datepicker are driven through plain native controls.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange }) => (
    <select
      value={value?.value ?? ""}
      onChange={(e) =>
        onChange(options.find((o) => o.value === e.target.value) || null)
      }
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange }) => (
    <input
      type="text"
      value={selected ? `${selected.getFullYear()}-${selected.getMonth() + 1}-${selected.getDate()}` : ""}
      onChange={(e) => {
        const [y, m, d] = e.target.value.split("-").map(Number);
        onChange(e.target.value ? new Date(y, m - 1, d) : null);
      }}
    />
  ),
}));

const filterOptions = {
  dateFilter: [
    { name: "Today", type: "TODAY" },
    { name: "Custom", type: "CUSTOM" },
  ],
  source: [{ name: "Tenant", type: "TENANT" }],
};

const CONFIGS = [
  {
    name: "LedgerFilter",
    Component: LedgerFilter,
    prefix: "ledger-filter",
    setFilters: "SET_BANK_LEDGER_FILTERS",
    fetchSaga: "GET_BANKING_LEDGER_SAGA",
    savedKey: "ledgerFilter",
    successKey: "getBankingLedgerListSuccessStatus",
    removeReducer: "REMOVE_GET_BANKING_LEDGER_REDUCER",
    extraFetch: { bankId: "bank1" },
  },
  {
    name: "TransactionFilter",
    Component: TransactionFilter,
    prefix: "transaction-filter",
    setFilters: "SET_BANK_TRANSACTION_FILTERS",
    fetchSaga: "GET_ALL_TRANSACTION_SAGA",
    savedKey: "bankFilters",
    successKey: "allTransactionSuccess",
    removeReducer: "REMOVE_GET_ALL_TRANSACTION_REDUCER",
    extraFetch: {},
  },
];

const pick = (testId, value) =>
  fireEvent.change(within(screen.getByTestId(testId)).getByRole("combobox"), {
    target: { value },
  });

const typeDate = (testId, value) =>
  fireEvent.change(within(screen.getByTestId(testId)).getByRole("textbox"), {
    target: { value },
  });

describe.each(CONFIGS)("$name", (cfg) => {
  const setup = (props = {}, banking = {}) =>
    renderWithStore(
      <cfg.Component show handleClose={vi.fn()} size={10} {...props} />,
      {
        preloadedState: {
          login: { selectedHostel_Id: "h1" },
          bankingDetails: {
            allTransactionList: { filterOptions },
            OverviewBankDetails: { bankId: "bank1" },
            ...banking,
          },
        },
      },
    );

  const id = (suffix) => `${cfg.prefix}-${suffix}`;
  const fetchActions = (store) =>
    store.dispatched.filter((a) => a.type === cfg.fetchSaga);

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Filter")).not.toBeInTheDocument();
  });

  it("builds period and source options from the API filterOptions", () => {
    setup();
    const period = within(screen.getByTestId(id("period-select")));
    expect(period.getByRole("option", { name: "Today" })).toBeInTheDocument();
    expect(period.getByRole("option", { name: "Custom" })).toBeInTheDocument();
    const source = within(screen.getByTestId(id("source-select")));
    expect(source.getByRole("option", { name: "Tenant" })).toBeInTheDocument();
  });

  it("stores the chosen period in the filters reducer", () => {
    const { store } = setup();
    pick(id("period-select"), "TODAY");
    expect(store.dispatched).toContainEqual({
      type: cfg.setFilters,
      payload: { period: "TODAY", periodLabel: "Today" },
    });
  });

  it("stores the chosen source in the filters reducer", () => {
    const { store } = setup();
    pick(id("source-select"), "TENANT");
    expect(store.dispatched).toContainEqual({
      type: cfg.setFilters,
      payload: { source: "TENANT", sourceLabel: "Tenant" },
    });
  });

  it("shows the date fields only for the Custom period", () => {
    setup();
    expect(screen.queryByTestId(id("from-date"))).not.toBeInTheDocument();
    pick(id("period-select"), "CUSTOM");
    expect(screen.getByTestId(id("from-date"))).toBeInTheDocument();
    expect(screen.getByTestId(id("to-date"))).toBeInTheDocument();
  });

  it("requires both dates for a Custom period", () => {
    const { store } = setup();
    pick(id("period-select"), "CUSTOM");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    expect(screen.getByText("Please Select From Date")).toBeInTheDocument();
    expect(screen.getByText("Please Select To Date")).toBeInTheDocument();
    expect(fetchActions(store)).toHaveLength(0);
  });

  it("asks for the To date when only From is set", () => {
    const { store } = setup();
    pick(id("period-select"), "CUSTOM");
    typeDate(id("from-date"), "2026-11-10");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    expect(screen.getByText("Please Select To Date")).toBeInTheDocument();
    expect(fetchActions(store)).toHaveLength(0);
  });

  it("rejects a To date before the From date", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    typeDate(id("from-date"), "2026-11-10");
    typeDate(id("to-date"), "2026-11-05");
    expect(screen.getByText("To Date should be after From Date")).toBeInTheDocument();
  });

  it("applies a Custom range: saves the filters, fetches and shows the loading state", () => {
    const { store } = setup();
    pick(id("period-select"), "CUSTOM");
    pick(id("source-select"), "TENANT");
    typeDate(id("from-date"), "2026-11-10");
    typeDate(id("to-date"), "2026-11-20");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));

    expect(store.dispatched).toContainEqual({
      type: cfg.setFilters,
      payload: {
        startDate: "10/11/2026",
        endDate: "20/11/2026",
        period: "CUSTOM",
        periodLabel: "Custom",
        source: "TENANT",
        sourceLabel: "Tenant",
      },
    });
    expect(fetchActions(store)).toEqual([
      {
        type: cfg.fetchSaga,
        payload: {
          hostelId: "h1",
          page: 1,
          size: 10,
          dateFilter: "CUSTOM",
          fromDate: "10/11/2026",
          toDate: "20/11/2026",
          source: "TENANT",
          ...cfg.extraFetch,
        },
      },
    ]);
    const apply = screen.getByTestId(id("filter-bills-btn"));
    expect(apply).toBeDisabled();
    expect(apply).toHaveTextContent("applying...");
  });

  it("Reset clears the selected period", () => {
    setup();
    pick(id("period-select"), "TODAY");
    expect(within(screen.getByTestId(id("period-select"))).getByRole("combobox")).toHaveValue("TODAY");
    fireEvent.click(screen.getByTestId(id("reset-btn")));
    expect(within(screen.getByTestId(id("period-select"))).getByRole("combobox")).toHaveValue("");
  });

  it("restores the saved period and source when opened", () => {
    setup({}, { [cfg.savedKey]: { period: "TODAY", source: "TENANT" } });
    expect(within(screen.getByTestId(id("period-select"))).getByRole("combobox")).toHaveValue("TODAY");
    expect(within(screen.getByTestId(id("source-select"))).getByRole("combobox")).toHaveValue("TENANT");
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId(id("close-icon")));
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("closes and clears the success flag when the fetch succeeds", () => {
    const close = vi.fn();
    const { store } = setup({ handleClose: close }, { [cfg.successKey]: 200 });
    expect(close).toHaveBeenCalled();
    expect(store.dispatched).toContainEqual({ type: cfg.removeReducer });
  });
});
