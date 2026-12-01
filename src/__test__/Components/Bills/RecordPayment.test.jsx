/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import dayjs from "dayjs";
import RecordPayment from "../../../Pages/Bills/RecordPayment";
import { renderWithStore } from "../../testUtils";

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

vi.mock("antd", () => ({
  DatePicker: ({ onChange, "data-testid": testId }) => (
    <input
      data-testid={testId}
      onChange={(e) => onChange(e.target.value ? dayjs(`${e.target.value}T12:00:00`) : null)}
    />
  ),
}));

const details = {
  invoiceId: "inv1",
  customerInfo: { fullName: "Priya S", initials: "PS" },
  stayInfo: { floorName: "First", roomName: "R1", bedName: "B1" },
  accountInfo: [{ bankId: "b1", accountHolderName: "Owner", accountType: "CASH", displayName: "Petty" }],
};

const invoiceList = { invoiceId: "inv1", balanceDue: 1000, invoiceDate: "01/01/2025" };

const setup = (props = {}, invoice = {}) =>
  renderWithStore(
    <RecordPayment
      show
      handleClose={vi.fn()}
      selectedUserId="u1"
      invoiceList={invoiceList}
      {...props}
    />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        createAccount: {},
        InvoiceList: { initializeRecordPayment: details, ...invoice },
      },
    },
  );

const amount = (v) =>
  fireEvent.change(screen.getByTestId("record-payment-paid-amount-input"), { target: { value: v } });
const date = (v) =>
  fireEvent.change(screen.getByTestId("record-payment-paid-date"), { target: { value: v } });
const save = () => fireEvent.click(screen.getByTestId("record-payment-save-record-payment-btn"));

describe("RecordPayment", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Record Payment")).not.toBeInTheDocument();
  });

  it("loads the initialize data on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "GET_INITIALIZE_RECORD_PAYMENT_SAGA",
      payload: { hostelId: "h1", invoiceId: "inv1" },
    });
  });

  it("shows the tenant details", () => {
    setup();
    expect(screen.getByText("Priya S")).toBeInTheDocument();
  });

  it("closes from the icon and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("record-payment-close-icon"));
    fireEvent.click(screen.getByTestId("record-payment-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("validates an empty form", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
    expect(screen.getByText("Please Select Date")).toBeInTheDocument();
    expect(screen.getByText("Please Select Transaction Type")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "RECORD_PAYMENT")).toBe(false);
  });

  it("caps the amount at the balance due and updates the balance", () => {
    setup();
    amount("400");
    expect(screen.getByTestId("record-payment-balance-amount-input")).toHaveValue(600);
    amount("5000");
    expect(screen.getByTestId("record-payment-paid-amount-input")).toHaveValue(1000);
    expect(screen.getByTestId("record-payment-balance-amount-input")).toHaveValue(0);
  });

  it("rejects a paid date before the bill date", () => {
    const { store } = setup();
    amount("100");
    date("2024-12-20");
    save();
    expect(screen.getByText("Paid date should not be before Bill date")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "RECORD_PAYMENT")).toBe(false);
  });

  it("dispatches RECORD_PAYMENT and shows Recording", () => {
    const { store } = setup();
    amount("400");
    date("2025-02-10");
    fireEvent.change(
      within(screen.getByTestId("record-payment-mode-of-transaction-select")).getByRole("combobox"),
      { target: { value: "b1" } },
    );
    fireEvent.change(screen.getByTestId("record-payment-transaction-id-input"), {
      target: { value: "REF1" },
    });
    save();
    expect(store.dispatched).toContainEqual({
      type: "RECORD_PAYMENT",
      payload: {
        hostelId: "h1",
        invoiceId: "inv1",
        data: { bankId: "b1", paymentDate: "10-02-2025", referenceId: "REF1", amount: 400 },
      },
    });
    expect(screen.getByTestId("record-payment-save-record-payment-btn")).toHaveTextContent("Recording...");
    expect(screen.getByTestId("record-payment-save-record-payment-btn")).toBeDisabled();
  });

  it("closes on a 200 success and clears the reducer later", () => {
    vi.useFakeTimers();
    const close = vi.fn();
    const { store } = setup({ handleClose: close }, { RecordPaymentUpdateStatusCode: 200 });
    expect(close).toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(store.dispatched).toContainEqual({ type: "CLEAR_RECORD_PAYMENT" });
    vi.useRealTimers();
  });
});
