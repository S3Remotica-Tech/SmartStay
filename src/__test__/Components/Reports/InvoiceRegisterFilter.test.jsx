/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
import InvoiceRegisterFilter from "../../../Reports/InvoiceRegister/InvoiceRegisterFilter";
import { renderWithStore } from "../../testUtils";

// react-select replaced by a button list: clicking toggles (multi) or picks (single).
// onChange gets (next, { action, option }) like the real component.
vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = ({ options = [], value, onChange, isMulti, isOptionSelected }) =>
    React.createElement(
      "div",
      null,
      React.createElement(
        "span",
        { "data-role": "value" },
        isMulti ? (value || []).map((v) => v.label).join("|") : value?.label || "",
      ),
      options.map((o) =>
        React.createElement(
          "button",
          {
            key: o.value,
            type: "button",
            onClick: () => {
              if (isMulti) {
                const cur = value || [];
                const has = isOptionSelected ? isOptionSelected(o) : cur.some((c) => c.value === o.value);
                onChange(has ? cur.filter((c) => c.value !== o.value) : [...cur, o], {
                  action: has ? "deselect-option" : "select-option",
                  option: o,
                });
              } else onChange(o, { action: "select-option", option: o });
            },
          },
          o.label,
        ),
      ),
    );
  return { default: Select, components: { Option: () => null } };
});

// react-bootstrap Offcanvas reads window.matchMedia, which jsdom lacks.
beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
});

afterEach(() => {
  vi.useRealTimers();
});

const filterOptions = {
  paymentStatus: [
    { name: "Paid", type: "PAID" },
    { name: "Pending", type: "PENDING" },
  ],
  invoiceTypes: [
    { name: "Rent", type: "RENT" },
    { name: "Electricity", type: "EB" },
  ],
  invoiceModes: [
    { name: "Auto", type: "AUTO" },
    { name: "Manual", type: "MANUAL" },
  ],
  createdBy: [{ name: "Ravi", userId: 7 }],
  periods: ["This Month", "Last Month"],
};

const setup = (props = {}, over = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <InvoiceRegisterFilter
      show
      handleClose={handleClose}
      size={10}
      startDate="01-03-2025"
      endDate="31-03-2025"
      {...props}
    />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        reports: { getInvoiceRegister: { filterOptions }, ...over.reports },
        createAccount: {},
        ...over.root,
      },
    },
  );
  return { handleClose, ...utils };
};

const group = (testId) => within(screen.getByTestId(testId));
const field = (suffix) => screen.getByTestId(`invoice-register-filter-${suffix}`);
const apply = () => fireEvent.click(field("apply-btn"));
const setFilters = (store) =>
  store.dispatched.find((a) => a.type === "SET_INVOICE_REGISTER_FILTERS");
const sagas = (store) =>
  store.dispatched.filter((a) => a.type === "GET_REPORTS_INVOICE_REGISTER_SAGA");

describe("InvoiceRegisterFilter", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("System Filter")).not.toBeInTheDocument();
  });

  it("renders every filter group with options from the API", () => {
    setup();
    expect(screen.getByText("System Filter")).toBeInTheDocument();
    expect(screen.getByText("Other Filter")).toBeInTheDocument();
    expect(group("invoice-register-filter-status-select").getByText("All")).toBeInTheDocument();
    expect(group("invoice-register-filter-status-select").getByText("Pending")).toBeInTheDocument();
    expect(group("invoice-register-filter-type-select").getByText("Electricity")).toBeInTheDocument();
    expect(group("invoice-register-filter-mode-select").getByText("Manual")).toBeInTheDocument();
    expect(group("invoice-register-filter-user-select").getByText("Ravi")).toBeInTheDocument();
    expect(group("invoice-register-filter-period-select").getByText("Last Month")).toBeInTheDocument();
  });

  it("tolerates missing filter options", () => {
    setup({}, { reports: { getInvoiceRegister: {} } });
    expect(screen.getByText("System Filter")).toBeInTheDocument();
    // only the built-in "All" status option remains
    expect(group("invoice-register-filter-status-select").getByText("All")).toBeInTheDocument();
  });

  it("applies the chosen filters: stores them and dispatches the register saga", () => {
    const { store } = setup();
    fireEvent.change(field("tenant-name-input"), { target: { value: "  Asha  " } });
    fireEvent.click(group("invoice-register-filter-status-select").getByText("Paid"));
    fireEvent.click(group("invoice-register-filter-type-select").getByText("Rent"));
    fireEvent.click(group("invoice-register-filter-mode-select").getByText("Auto"));
    fireEvent.click(group("invoice-register-filter-user-select").getByText("Ravi"));
    fireEvent.change(field("paid-amount-range-input"), { target: { value: "100" } });
    fireEvent.change(field("paid-amount-range-input-2"), { target: { value: "500" } });
    fireEvent.change(field("outstanding-amount-range-input"), { target: { value: "10" } });
    fireEvent.change(field("outstanding-amount-range-input-2"), { target: { value: "50" } });
    apply();

    const expected = {
      search: "Asha",
      paymentStatus: ["PAID"],
      paymentStatusLabels: ["Paid"],
      invoiceModes: ["AUTO"],
      invoiceModeLabels: ["Auto"],
      invoiceTypes: ["RENT"],
      invoiceTypeLabels: ["Rent"],
      createdBy: [7],
      createdByLabels: ["Ravi"],
      period: "",
      periodLabel: "",
      minPaidAmount: "100",
      maxPaidAmount: "500",
      minOutstandingAmount: "10",
      maxOutstandingAmount: "50",
      page: 1,
      size: 10,
      startDate: "01-03-2025",
      endDate: "31-03-2025",
    };
    expect(setFilters(store).payload).toEqual(expected);
    expect(sagas(store)).toHaveLength(1);
    expect(sagas(store)[0].payload).toEqual({ hostelId: "h1", filters: expected });
  });

  it("drops the explicit dates when a period is picked", () => {
    const { store } = setup();
    fireEvent.click(group("invoice-register-filter-period-select").getByText("This Month"));
    apply();
    const payload = sagas(store)[0].payload.filters;
    expect(payload.period).toBe("This Month");
    expect(payload.periodLabel).toBe("This Month");
    expect(payload.startDate).toBeUndefined();
    expect(payload.endDate).toBeUndefined();
  });

  it("leaves empty groups undefined in the payload", () => {
    const { store } = setup();
    apply();
    const payload = sagas(store)[0].payload.filters;
    expect(payload.search).toBeUndefined();
    expect(payload.paymentStatus).toBeUndefined();
    expect(payload.invoiceTypes).toBeUndefined();
    expect(payload.invoiceModes).toBeUndefined();
    expect(payload.createdBy).toBeUndefined();
  });

  it("selecting All picks every status; selecting All again clears them", () => {
    const { store } = setup();
    const status = group("invoice-register-filter-status-select");
    fireEvent.click(status.getByText("All"));
    expect(status.getAllByText("All")[0]).toBeInTheDocument();
    apply();
    expect(sagas(store)[0].payload.filters.paymentStatus).toEqual(["PAID", "PENDING"]);
    expect(sagas(store)[0].payload.filters.paymentStatusLabels).toEqual(["Paid", "Pending"]);

    fireEvent.click(status.getByText("All"));
    apply();
    expect(sagas(store)[1].payload.filters.paymentStatus).toBeUndefined();
  });

  it("selecting every status one by one is treated as All", () => {
    const { store } = setup();
    const status = group("invoice-register-filter-status-select");
    fireEvent.click(status.getByText("Paid"));
    fireEvent.click(status.getByText("Pending"));
    apply();
    expect(sagas(store)[0].payload.filters.paymentStatus).toEqual(["PAID", "PENDING"]);
  });

  it("toggling an option twice removes it", () => {
    const { store } = setup();
    const btn = group("invoice-register-filter-type-select").getByText("Rent");
    fireEvent.click(btn);
    fireEvent.click(btn);
    apply();
    expect(sagas(store)[0].payload.filters.invoiceTypes).toBeUndefined();
  });

  it("blocks apply when the paid minimum is above the maximum", () => {
    const { store } = setup();
    fireEvent.change(field("paid-amount-range-input"), { target: { value: "500" } });
    fireEvent.change(field("paid-amount-range-input-2"), { target: { value: "100" } });
    expect(screen.getAllByText("Max amount should be greater than Min")).toHaveLength(1);
    apply();
    expect(store.dispatched).toHaveLength(0);
  });

  it("blocks apply when the outstanding minimum is above the maximum", () => {
    const { store } = setup();
    fireEvent.change(field("outstanding-amount-range-input"), { target: { value: "90" } });
    fireEvent.change(field("outstanding-amount-range-input-2"), { target: { value: "20" } });
    expect(screen.getAllByText("Max amount should be greater than Min")).toHaveLength(1);
    apply();
    expect(store.dispatched).toHaveLength(0);
  });

  it("does nothing on apply without a selected hostel", () => {
    const { store } = setup({}, { root: { login: {} } });
    apply();
    expect(store.dispatched).toHaveLength(0);
  });

  it("reset clears every field", () => {
    const { store } = setup();
    fireEvent.change(field("tenant-name-input"), { target: { value: "Asha" } });
    fireEvent.click(group("invoice-register-filter-type-select").getByText("Rent"));
    fireEvent.click(group("invoice-register-filter-user-select").getByText("Ravi"));
    fireEvent.change(field("paid-amount-range-input"), { target: { value: "100" } });
    fireEvent.change(field("outstanding-amount-range-input-2"), { target: { value: "50" } });

    fireEvent.click(field("reset-btn"));
    expect(field("tenant-name-input")).toHaveValue("");
    expect(field("paid-amount-range-input")).toHaveValue(null);
    expect(field("outstanding-amount-range-input-2")).toHaveValue(null);

    apply();
    const payload = sagas(store)[0].payload.filters;
    expect(payload.search).toBeUndefined();
    expect(payload.invoiceTypes).toBeUndefined();
    expect(payload.createdBy).toBeUndefined();
    expect(payload.minPaidAmount).toBe("");
    expect(payload.maxOutstandingAmount).toBe("");
  });

  it("restores saved filters when opened", () => {
    const { store } = setup(
      {},
      {
        reports: {
          getInvoiceRegister: { filterOptions },
          invoiceRegisterFilters: {
            search: "Asha",
            paymentStatus: ["PAID"],
            invoiceTypes: ["EB"],
            invoiceModes: ["MANUAL"],
            createdBy: [7],
            period: "Last Month",
            minPaidAmount: "100",
            maxPaidAmount: "500",
            minOutstandingAmount: "5",
            maxOutstandingAmount: "9",
          },
        },
      },
    );
    expect(field("tenant-name-input")).toHaveValue("Asha");
    expect(field("paid-amount-range-input")).toHaveValue(100);
    expect(field("paid-amount-range-input-2")).toHaveValue(500);
    expect(field("outstanding-amount-range-input")).toHaveValue(5);
    expect(field("outstanding-amount-range-input-2")).toHaveValue(9);

    apply();
    const payload = sagas(store)[0].payload.filters;
    expect(payload).toMatchObject({
      search: "Asha",
      paymentStatus: ["PAID"],
      invoiceTypes: ["EB"],
      invoiceModes: ["MANUAL"],
      createdBy: [7],
      period: "Last Month",
      periodLabel: "Last Month",
    });
  });

  it("closes via the X icon without dispatching", () => {
    const { handleClose, store } = setup();
    fireEvent.click(field("close-icon"));
    expect(handleClose).toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
  });

  it("clears a network error after three seconds", () => {
    vi.useFakeTimers();
    const { store } = setup({}, { root: { createAccount: { networkError: true } } });
    expect(store.dispatched.some((a) => a.type === "CLEAR_NETWORK_ERROR")).toBe(false);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(store.dispatched.some((a) => a.type === "CLEAR_NETWORK_ERROR")).toBe(true);
  });
});
