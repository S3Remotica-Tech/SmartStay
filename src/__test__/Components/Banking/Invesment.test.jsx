/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import Invesment from "../../../Pages/Banking/Invesment";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled }) => (
    <select
      disabled={!!isDisabled}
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
        onChange(new Date(y, m - 1, d));
      }}
    />
  ),
}));

const banks = [
  { bankId: "b1", accountHolderName: "Owner One", accountType: "BANK", bankName: "HDFC", displayName: "Main" },
  { bankId: "b2", accountHolderName: "Cash Box", accountType: "CASH" },
];

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<Invesment show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      bankingDetails: { newBankingList: banks, ...banking },
      ...extra,
    },
  });

const pickBank = (value) =>
  fireEvent.change(
    within(screen.getByTestId("invesment-payment-bank-select")).getByRole("combobox"),
    { target: { value } },
  );
const typeDate = (value) =>
  fireEvent.change(within(screen.getByTestId("invesment-date")).getByRole("textbox"), {
    target: { value },
  });
const typeAmount = (value) =>
  fireEvent.change(screen.getByTestId("invesment-amount-inr-input"), { target: { value } });
const submit = () => fireEvent.click(screen.getByTestId("invesment-submit-btn"));
const addMoney = (store) => store.dispatched.find((a) => a.type === "ADD_MONEY_SAGA");

describe("Invesment", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Investment")).not.toBeInTheDocument();
  });

  it("loads the banking list for the hostel once", () => {
    const { store } = setup();
    const loads = store.dispatched.filter((a) => a.type === "BANKING_LIST_SAGA");
    expect(loads).toEqual([{ type: "BANKING_LIST_SAGA", payload: { hostelId: "h1" } }]);
  });

  it("lists the banking accounts as payment options", () => {
    setup();
    const select = within(screen.getByTestId("invesment-payment-bank-select"));
    expect(select.getByRole("option", { name: "Owner One" })).toBeInTheDocument();
    expect(select.getByRole("option", { name: "Cash Box" })).toBeInTheDocument();
  });

  it("validates the required fields and does not save", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
    expect(screen.getByText("Plese Select Date")).toBeInTheDocument();
    expect(screen.getByText("Please Select Payment Method")).toBeInTheDocument();
    expect(addMoney(store)).toBeUndefined();
  });

  it("rejects a zero amount", () => {
    setup();
    typeAmount("0");
    submit();
    expect(screen.getByText("Please Enter a valid Amount")).toBeInTheDocument();
  });

  it("clears a field error once the field is filled", () => {
    setup();
    submit();
    typeAmount("100");
    expect(screen.queryByText("Please Enter Amount")).not.toBeInTheDocument();
  });

  it("saves the investment with the entered details and shows Saving...", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("invesment-investment-input"), {
      target: { value: "Ravi" },
    });
    typeAmount("2500");
    typeDate("2026-11-05");
    pickBank("b1");
    fireEvent.change(screen.getByTestId("invesment-transaction-id-input"), {
      target: { value: "TXN9" },
    });
    fireEvent.change(screen.getByTestId("invesment-notes-textarea"), {
      target: { value: "seed money" },
    });
    submit();

    expect(addMoney(store)).toEqual({
      type: "ADD_MONEY_SAGA",
      payload: {
        hostelId: "h1",
        bankId: "b1",
        paymentMethodId: "",
        description: "seed money",
        transactionDate: "05-11-2026",
        amount: 2500,
        transactionId: "TXN9",
        investorName: "Ravi",
      },
    });
    const btn = screen.getByTestId("invesment-submit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving...");
  });

  it("locks the bank and shows the payment method when opened for a payment method", () => {
    const { store } = setup({
      bankDetails: { bankId: "b1", paymentMethodId: "pm1", paymentMethod: "UPI", displayName: "GPay" },
    });
    const select = within(screen.getByTestId("invesment-payment-bank-select")).getByRole("combobox");
    expect(select).toBeDisabled();
    expect(select).toHaveValue("b1");
    expect(screen.getByTestId("invesment-payment-method-input")).toHaveValue("GPay - UPI");

    typeAmount("10");
    typeDate("2026-11-05");
    submit();
    expect(addMoney(store).payload).toMatchObject({ bankId: "b1", paymentMethodId: "pm1" });
  });

  it("closes from Cancel and the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("invesment-cancel-btn"));
    fireEvent.click(screen.getByTestId("invesment-close-icon"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("closes when the store reports success", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { addMoneySuccess: 200 });
    expect(close).toHaveBeenCalled();
  });

  it("clears a network error", () => {
    const { store } = setup({}, {}, { createAccount: { networkError: "offline" } });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("clears the add-money error when it unmounts", () => {
    const { store, unmount } = setup();
    unmount();
    expect(store.dispatched.filter((a) => a.type === "REMOVE_ERROR_ADD_AMOUNT").length).toBeGreaterThan(0);
  });
});
