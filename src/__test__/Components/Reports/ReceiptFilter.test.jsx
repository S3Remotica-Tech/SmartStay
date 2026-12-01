/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import ReceiptFilter from "../../../Reports/ReceiptRegister/ReceiptFilter";
import { renderWithStore } from "../../testUtils";

// react-select replaced by a button list: clicking toggles (multi) or picks (single).
vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = ({ options = [], value, onChange, isMulti }) =>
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
                onChange(
                  cur.some((c) => c.value === o.value)
                    ? cur.filter((c) => c.value !== o.value)
                    : [...cur, o],
                );
              } else onChange(o);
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

const filters = {
  invoiceType: [
    { id: "rent", label: "Rent" },
    { id: "eb", label: "Electricity" },
  ],
  period: [
    { id: "this_month", label: "This Month" },
    { id: "last_month", label: "Last Month" },
  ],
  paymentMode: [{ id: "cash", label: "Cash" }],
  collectedBy: [{ user_id: 7, user_name: "Ravi" }],
};

const setup = (props = {}, over = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <ReceiptFilter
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
        reports: { getReceiptRegister: { filters }, ...over.reports },
        createAccount: {},
        ...over.root,
      },
    },
  );
  return { handleClose, ...utils };
};

const group = (testId) => within(screen.getByTestId(testId));
const sagas = (store) =>
  store.dispatched.filter((a) => a.type === "GET_REPORTS_RECEIPT_REGISTER_SAGA");

describe("ReceiptFilter", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("System Filter")).not.toBeInTheDocument();
  });

  it("renders all four filter groups with options from the API", () => {
    setup();
    expect(screen.getByText("System Filter")).toBeInTheDocument();
    expect(group("receipt-filter-invoice-type-select").getByText("Electricity")).toBeInTheDocument();
    expect(group("receipt-filter-period-select").getByText("Last Month")).toBeInTheDocument();
    expect(group("receipt-filter-payment-mode-select").getByText("Cash")).toBeInTheDocument();
    expect(group("receipt-filter-collected-by-select").getByText("Ravi")).toBeInTheDocument();
  });

  it("tolerates missing filter options", () => {
    setup({}, { reports: { getReceiptRegister: {} } });
    expect(screen.getByText("System Filter")).toBeInTheDocument();
  });

  it("applies the chosen filters: stores them and dispatches the register saga", () => {
    const { store } = setup();
    fireEvent.click(group("receipt-filter-invoice-type-select").getByText("Rent"));
    fireEvent.click(group("receipt-filter-payment-mode-select").getByText("Cash"));
    fireEvent.click(group("receipt-filter-collected-by-select").getByText("Ravi"));
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));

    const expected = {
      invoiceType: ["rent"],
      invoiceTypeLabels: ["Rent"],
      paymentMode: ["cash"],
      paymentModeLabels: ["Cash"],
      period: "",
      periodLabel: "",
      collectedBy: [7],
      createdByLabels: ["Ravi"],
      page: 1,
      size: 10,
      startDate: "01-03-2025",
      endDate: "31-03-2025",
    };
    expect(store.dispatched.find((a) => a.type === "SET_RECEIPT_REGISTER_FILTERS").payload).toEqual(expected);
    expect(sagas(store)[0].payload).toEqual({ hostelId: "h1", filters: expected });
  });

  it("drops the explicit dates when a period is picked", () => {
    const { store } = setup();
    fireEvent.click(group("receipt-filter-period-select").getByText("This Month"));
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    const payload = sagas(store)[0].payload.filters;
    expect(payload.period).toBe("this_month");
    expect(payload.periodLabel).toBe("This Month");
    expect(payload.startDate).toBeUndefined();
    expect(payload.endDate).toBeUndefined();
  });

  it("toggling an option twice removes it", () => {
    const { store } = setup();
    const btn = group("receipt-filter-invoice-type-select").getByText("Rent");
    fireEvent.click(btn);
    fireEvent.click(btn);
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    expect(sagas(store)[0].payload.filters.invoiceType).toBeUndefined();
  });

  it("does nothing on apply without a selected hostel", () => {
    const { store } = setup({}, { root: { login: {} } });
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    expect(store.dispatched).toHaveLength(0);
  });

  it("reset clears the selections", () => {
    const { store } = setup();
    fireEvent.click(group("receipt-filter-invoice-type-select").getByText("Rent"));
    expect(screen.getByText("Rent", { selector: "span" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("receipt-filter-reset-btn"));
    expect(screen.queryByText("Rent", { selector: "span" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    expect(sagas(store)[0].payload.filters.invoiceType).toBeUndefined();
  });

  it("restores saved filters when opened", () => {
    const { store } = setup(
      {},
      {
        reports: {
          getReceiptRegister: { filters },
          receiptRegisterFilters: { invoiceType: ["eb"], paymentMode: [], collectedBy: [], period: "last_month" },
        },
      },
    );
    expect(screen.getByText("Electricity", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("Last Month", { selector: "span" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    expect(sagas(store)[0].payload.filters.invoiceType).toEqual(["eb"]);
  });

  it("closes via the X icon without dispatching", () => {
    const { handleClose, store } = setup();
    fireEvent.click(screen.getByTestId("receipt-filter-close-icon"));
    expect(handleClose).toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
  });

  it("clears the network error after 3 seconds", () => {
    vi.useRealTimers();
    vi.useFakeTimers();
    const { store } = setup({}, { root: { createAccount: { networkError: "x" } } });
    vi.advanceTimersByTime(3100);
    expect(store.dispatched.some((a) => a.type === "CLEAR_NETWORK_ERROR")).toBe(true);
    vi.useRealTimers();
  });
});
