/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import dayjs from "dayjs";
import ReceiptFilter from "../../../Pages/Receipt/ReceiptFilter";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isMulti }) => (
    <select
      value={isMulti ? "" : (value?.value ?? "")}
      onChange={(e) => {
        const opt = options.find((o) => o.value === e.target.value);
        onChange(isMulti ? (opt ? [opt] : []) : opt || null);
      }}
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
  components: { Option: ({ children }) => <div>{children}</div> },
}));

vi.mock("antd", () => ({
  DatePicker: ({ onChange, "data-testid": testId }) => (
    <input
      data-testid={testId}
      onChange={(e) => onChange(e.target.value ? dayjs(e.target.value) : null)}
    />
  ),
}));

const filterOptions = {
  invoiceType: [{ name: "Rent", type: "RENT" }],
  period: [
    { name: "This Month", type: "THIS_MONTH" },
    { name: "Custom", type: "CUSTOM" },
  ],
  paymentMethod: [{ name: "Cash", type: "CASH" }],
  collectedBy: [{ name: "Admin", userId: "u1" }],
};

const baseState = {
  login: { selectedHostel_Id: "h1" },
  createAccount: {},
  InvoiceList: { getCustomizeReceiptList: { filterOptions } },
};

const setup = (props = {}, state = baseState) =>
  renderWithStore(<ReceiptFilter show handleClose={vi.fn()} size={10} {...props} />, {
    preloadedState: state,
  });

const pick = (testId, value) =>
  fireEvent.change(within(screen.getByTestId(testId)).getByRole("combobox"), {
    target: { value },
  });

describe("ReceiptFilter", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Filter")).not.toBeInTheDocument();
  });

  it("renders the filter fields", () => {
    setup();
    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(screen.getByText("Paid Amount Range")).toBeInTheDocument();
    expect(screen.getByTestId("receipt-filter-apply-btn")).toBeInTheDocument();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("receipt-filter-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("does not dispatch when no filter is chosen", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    expect(store.dispatched.some((a) => a.type === "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toBe(false);
  });

  it("dispatches the filter actions with the chosen values", () => {
    const { store } = setup();
    pick("receipt-filter-invoice-type-select", "RENT");
    pick("receipt-filter-payment-mode-select", "CASH");
    pick("receipt-filter-collected-by-select", "u1");
    fireEvent.change(screen.getByTestId("receipt-filter-paid-amount-range-input"), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));

    const saga = store.dispatched.find((a) => a.type === "CUSTOMIZE_RECEIPTS_LIST_SAGA");
    expect(saga.payload).toMatchObject({
      hostelId: "h1",
      page: 1,
      size: 10,
      invoiceType: "RENT",
      paymentMode: ["CASH"],
      collectedBy: ["u1"],
      minAmount: "100",
      maxAmount: "",
    });
    const saved = store.dispatched.find((a) => a.type === "SET_RECEIPT_FILTERS");
    expect(saved.payload).toMatchObject({
      type: "Rent",
      paymentLabels: ["Cash"],
      collectedBYLabels: ["Admin"],
    });
  });

  it("shows a spinner after applying", () => {
    const { container } = setup();
    pick("receipt-filter-invoice-type-select", "RENT");
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("requires a start date when only an end date is set", () => {
    const { store } = setup();
    pick("receipt-filter-period-select", "CUSTOM");
    fireEvent.change(screen.getByTestId("receipt-filter-end-date"), {
      target: { value: "2025-01-10" },
    });
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    expect(screen.getByText("Please Select Start Date")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "CUSTOMIZE_RECEIPTS_LIST_SAGA")).toBe(false);
  });

  it("formats custom dates as DD/MM/YYYY", () => {
    const { store } = setup();
    pick("receipt-filter-period-select", "CUSTOM");
    fireEvent.change(screen.getByTestId("receipt-filter-start-date"), {
      target: { value: "2025-01-05" },
    });
    fireEvent.change(screen.getByTestId("receipt-filter-end-date"), {
      target: { value: "2025-01-10" },
    });
    fireEvent.click(screen.getByTestId("receipt-filter-apply-btn"));
    const saga = store.dispatched.find((a) => a.type === "CUSTOMIZE_RECEIPTS_LIST_SAGA");
    expect(saga.payload).toMatchObject({
      startDate: "05/01/2025",
      endDate: "10/01/2025",
      period: " ",
    });
  });

  it("Reset clears the amount inputs", () => {
    setup();
    const min = screen.getByTestId("receipt-filter-paid-amount-range-input");
    fireEvent.change(min, { target: { value: "50" } });
    fireEvent.click(screen.getByTestId("receipt-filter-reset-btn"));
    expect(min).toHaveValue(null);
  });

  it("closes when the store reports a 200 and clears the reducer later", () => {
    vi.useFakeTimers();
    const close = vi.fn();
    const { store } = setup(
      { handleClose: close },
      { ...baseState, InvoiceList: { ...baseState.InvoiceList, getReceiptSucessStatus: 200 } },
    );
    expect(close).toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(store.dispatched).toContainEqual({ type: "REMOVE_CUSTOMIZE_RECEIPTS_LIST_REDUCER" });
    vi.useRealTimers();
  });

  it("restores saved filters when opened", () => {
    setup(
      {},
      {
        ...baseState,
        InvoiceList: {
          ...baseState.InvoiceList,
          receiptFilters: { type: "Rent", modes: [], collectedBy: [], minAmount: "75", maxAmount: "" },
        },
      },
    );
    expect(screen.getByTestId("receipt-filter-paid-amount-range-input")).toHaveValue(75);
    expect(
      within(screen.getByTestId("receipt-filter-invoice-type-select")).getByRole("combobox"),
    ).toHaveValue("RENT");
  });
});
