/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import LedgerFilter from "../../../Pages/Banking/LedgerFilter";
import TransactionFilter from "../../../Pages/Banking/TransactionFilter";

// The filters parse "DD/MM/YYYY" with dayjs(str, format); the plugin is registered
// by other modules in the app but not by the filters themselves.
dayjs.extend(customParseFormat);

// Complements BankingFilters.test.jsx: backdrop apply-and-close, date coupling,
// restoring saved dates, reset, error handling and the loading state.

vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange }) => (
    <select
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
  ),
}));

vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange, minDate, maxDate }) => (
    <input
      type="text"
      data-min={minDate ? "set" : ""}
      data-max={maxDate ? "set" : ""}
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
    successPatch: { getBankingLedgerListSuccessStatus: 200 },
    removeReducer: "REMOVE_GET_BANKING_LEDGER_REDUCER",
  },
  {
    name: "TransactionFilter",
    Component: TransactionFilter,
    prefix: "transaction-filter",
    setFilters: "SET_BANK_TRANSACTION_FILTERS",
    fetchSaga: "GET_ALL_TRANSACTION_SAGA",
    savedKey: "bankFilters",
    successPatch: { allTransactionSuccess: 200 },
    removeReducer: "REMOVE_GET_ALL_TRANSACTION_REDUCER",
  },
];

const pick = (testId, value) =>
  fireEvent.change(within(screen.getByTestId(testId)).getByRole("combobox"), { target: { value } });
const typeDate = (testId, value) =>
  fireEvent.change(within(screen.getByTestId(testId)).getByRole("textbox"), { target: { value } });
const dateInput = (testId) => within(screen.getByTestId(testId)).getByRole("textbox");
const selectInput = (testId) => within(screen.getByTestId(testId)).getByRole("combobox");

let warnSpy;
beforeEach(() => {
  // the filters select the whole store; react-redux warns about it on every mount.
  const origWarn = console.warn;
  warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
    if (String(args[0]).includes("returned the root state")) return;
    origWarn(...args);
  });
});
afterEach(() => warnSpy.mockRestore());

describe.each(CONFIGS)("$name (extra)", (cfg) => {
  const setup = (banking = {}, props = {}) => {
    const dispatched = [];
    const store = createStore(
      (state, action) => {
        if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
        if (action.type === "TEST_PATCH") {
          return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
        }
        return state;
      },
      {
        login: { selectedHostel_Id: "h1" },
        bankingDetails: {
          allTransactionList: { filterOptions },
          OverviewBankDetails: { bankId: "bank1" },
          ...banking,
        },
      },
    );
    const handleClose = vi.fn();
    const utils = render(
      <Provider store={store}>
        <cfg.Component show handleClose={handleClose} size={25} {...props} />
      </Provider>,
    );
    const patch = (slice, values) =>
      act(() => {
        store.dispatch({ type: "TEST_PATCH", slice, patch: values });
      });
    return { store, dispatched, handleClose, patch, ...utils };
  };

  const id = (suffix) => `${cfg.prefix}-${suffix}`;
  const ofType = (list, type) => list.filter((a) => a.type === type);
  const saved = (over) => ({ [cfg.savedKey]: over });

  it("uses the page size in the fetch and goes back to page 1", () => {
    const { dispatched } = setup();
    pick(id("period-select"), "TODAY");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    const action = ofType(dispatched, cfg.fetchSaga)[0];
    expect(action.payload.size).toBe(25);
    expect(action.payload.page).toBe(1);
    expect(action.payload.dateFilter).toBe("TODAY");
    expect(action.payload.fromDate).toBe("");
    expect(action.payload.toDate).toBe("");
  });

  it("applies with nothing chosen: empty dates and labels", () => {
    const { dispatched } = setup();
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    const stored = ofType(dispatched, cfg.setFilters).pop().payload;
    expect(stored).toEqual({
      startDate: "",
      endDate: "",
      period: undefined,
      periodLabel: "",
      source: undefined,
      sourceLabel: "",
    });
    expect(ofType(dispatched, cfg.fetchSaga)).toHaveLength(1);
  });

  it("clicking the backdrop applies the filter and closes the drawer", () => {
    const { dispatched, handleClose } = setup();
    pick(id("period-select"), "TODAY");
    fireEvent.click(screen.getByTestId(id("filter-close-action")));
    expect(ofType(dispatched, cfg.fetchSaga)).toHaveLength(1);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("clicking the backdrop with an incomplete custom range still closes (nothing fetched)", () => {
    const { dispatched, handleClose } = setup();
    pick(id("period-select"), "CUSTOM");
    fireEvent.click(screen.getByTestId(id("filter-close-action")));
    expect(ofType(dispatched, cfg.fetchSaga)).toHaveLength(0);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("asks for the From date when only the To date is set", () => {
    const { dispatched } = setup();
    pick(id("period-select"), "CUSTOM");
    typeDate(id("to-date"), "2026-11-20");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    expect(screen.getByText("Please Select From Date")).toBeInTheDocument();
    expect(screen.queryByText("Please Select To Date")).not.toBeInTheDocument();
    expect(ofType(dispatched, cfg.fetchSaga)).toHaveLength(0);
  });

  it("marks the dependent date label as required once the other date is set", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    expect(screen.getByText("To Date").querySelector("span")).toBeNull();
    typeDate(id("from-date"), "2026-11-10");
    expect(screen.getByText("To Date").querySelector("span")).not.toBeNull();
  });

  it("caps both pickers at today and the To picker at the From date", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    expect(dateInput(id("from-date"))).toHaveAttribute("data-max", "set");
    expect(dateInput(id("to-date"))).toHaveAttribute("data-max", "set");
    expect(dateInput(id("to-date"))).toHaveAttribute("data-min", "");
    typeDate(id("from-date"), "2026-11-10");
    expect(dateInput(id("to-date"))).toHaveAttribute("data-min", "set");
  });

  it("moving the From date past the To date clears the To date", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    typeDate(id("from-date"), "2026-11-10");
    typeDate(id("to-date"), "2026-11-15");
    expect(dateInput(id("to-date"))).toHaveValue("2026-11-15");
    typeDate(id("from-date"), "2026-11-18");
    expect(dateInput(id("to-date"))).toHaveValue("");
  });

  it("a To date before From is rejected and the error clears on a valid pick", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    typeDate(id("from-date"), "2026-11-10");
    typeDate(id("to-date"), "2026-11-05");
    expect(screen.getByText("To Date should be after From Date")).toBeInTheDocument();
    expect(dateInput(id("to-date"))).toHaveValue("");
    typeDate(id("to-date"), "2026-11-12");
    expect(screen.queryByText("To Date should be after From Date")).not.toBeInTheDocument();
    expect(dateInput(id("to-date"))).toHaveValue("2026-11-12");
  });

  it("changing the period clears the dates and their errors", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    expect(screen.getByText("Please Select From Date")).toBeInTheDocument();
    pick(id("period-select"), "TODAY");
    pick(id("period-select"), "CUSTOM");
    expect(screen.queryByText("Please Select From Date")).not.toBeInTheDocument();
    expect(dateInput(id("from-date"))).toHaveValue("");
  });

  it("selecting a From date clears its error", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    typeDate(id("from-date"), "2026-11-10");
    expect(screen.queryByText("Please Select From Date")).not.toBeInTheDocument();
  });

  it("Reset clears the source and the custom period (hiding the date pickers)", () => {
    setup();
    pick(id("period-select"), "CUSTOM");
    pick(id("source-select"), "TENANT");
    typeDate(id("from-date"), "2026-11-10");
    typeDate(id("to-date"), "2026-11-12");
    fireEvent.click(screen.getByTestId(id("reset-btn")));
    expect(selectInput(id("source-select"))).toHaveValue("");
    expect(screen.queryByTestId(id("from-date"))).not.toBeInTheDocument();
  });

  it("restores a saved custom range with its dates when opened", () => {
    setup(saved({ period: "CUSTOM", source: "TENANT", startDate: "10/11/2026", endDate: "20/11/2026" }));
    expect(selectInput(id("period-select"))).toHaveValue("CUSTOM");
    expect(selectInput(id("source-select"))).toHaveValue("TENANT");
    expect(dateInput(id("from-date"))).toHaveValue("2026-11-10");
    expect(dateInput(id("to-date"))).toHaveValue("2026-11-20");
  });

  it("ignores a saved period or source that is no longer offered", () => {
    setup(saved({ period: "GONE", source: "GONE" }));
    expect(selectInput(id("period-select"))).toHaveValue("");
    expect(selectInput(id("source-select"))).toHaveValue("");
  });

  it("starts empty when nothing was saved", () => {
    setup();
    expect(selectInput(id("period-select"))).toHaveValue("");
  });

  it("tolerates missing filter options", () => {
    setup({ allTransactionList: {} });
    expect(within(screen.getByTestId(id("period-select"))).getAllByRole("option")).toHaveLength(1);
  });

  it("does not close before the fetch has succeeded", () => {
    const { handleClose, dispatched } = setup();
    expect(handleClose).not.toHaveBeenCalled();
    expect(ofType(dispatched, cfg.removeReducer)).toHaveLength(0);
  });

  it("shows the applying state, then closes and clears the success flag when the server confirms", () => {
    const { handleClose, patch, dispatched } = setup();
    pick(id("period-select"), "TODAY");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    expect(screen.getByTestId(id("filter-bills-btn"))).toBeDisabled();
    patch("bankingDetails", cfg.successPatch);
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(ofType(dispatched, cfg.removeReducer)).toHaveLength(1);
    expect(screen.getByTestId(id("filter-bills-btn"))).not.toBeDisabled();
  });

  it("stops the applying state and clears the error when the list request fails", () => {
    const { patch, dispatched } = setup();
    pick(id("period-select"), "TODAY");
    fireEvent.click(screen.getByTestId(id("filter-bills-btn")));
    expect(screen.getByTestId(id("filter-bills-btn"))).toBeDisabled();
    patch("bankingDetails", { allTransactionError: "Server error" });
    expect(screen.getByTestId(id("filter-bills-btn"))).not.toBeDisabled();
    expect(ofType(dispatched, "REMOVE_ALL_TRANSACTION_ERROR").length).toBeGreaterThan(0);
  });

  it("renders nothing and fetches nothing while hidden", () => {
    const { container, dispatched } = setup({}, { show: false });
    expect(container).toBeEmptyDOMElement();
    expect(ofType(dispatched, cfg.fetchSaga)).toHaveLength(0);
  });
});
