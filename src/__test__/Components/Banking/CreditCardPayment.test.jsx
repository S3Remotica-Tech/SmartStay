/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import CreditCardPayment from "../../../Pages/Banking/CreditCardPayment";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect(
    { options = [], value, onChange, isDisabled },
    ref,
  ) {
    return (
      <select
        ref={ref}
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
    );
  });
  return { default: Select };
});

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

const initializeList = {
  availableCreditCards: [
    { cardId: "c1", cardNetwork: "VISA", cardNumber: "1234", linkedBankAccount: { bankName: "HDFC" } },
    { cardId: "c2", cardNetwork: "RUPAY", cardNumber: "9999" },
  ],
  otherPaymentMethods: [
    { bankId: "b1", accountHolderName: "Owner One", accountType: "BANK", bankName: "SBI", displayName: "Main" },
    { bankId: "c1", accountHolderName: "Card Holder", accountType: "CARD" },
  ],
};

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<CreditCardPayment show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      bankingDetails: { getCreditCardinitializeList: initializeList, ...banking },
      ...extra,
    },
  });

const combo = (testId) => within(screen.getByTestId(testId)).getByRole("combobox");
const pickCard = (v) =>
  fireEvent.change(combo("credit-card-payment-credit-card-account-select"), { target: { value: v } });
const pickPayment = (v) =>
  fireEvent.change(combo("credit-card-payment-payment-method-select"), { target: { value: v } });
const typeAmount = (v) =>
  fireEvent.change(screen.getByTestId("credit-card-payment-amount-inr-input"), { target: { value: v } });
const typeDate = (v) =>
  fireEvent.change(
    within(screen.getByTestId("credit-card-payment-settlement-date")).getByRole("textbox"),
    { target: { value: v } },
  );
const submit = () => fireEvent.click(screen.getByTestId("credit-card-payment-submit-btn"));
const paySaga = (store) => store.dispatched.find((a) => a.type === "CREDIT_CARD_PAYMENT_SAGA");

describe("CreditCardPayment", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Credit Card Payment")).not.toBeInTheDocument();
  });

  it("loads the credit card initialize data for the hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "GET_CREDIT_CARD_INITIALIZE_SAGA",
      payload: { hostelId: "h1" },
    });
  });

  it("labels each credit card with network, number and linked bank", () => {
    setup();
    const select = within(screen.getByTestId("credit-card-payment-credit-card-account-select"));
    expect(select.getByRole("option", { name: "VISA - 1234 - HDFC" })).toBeInTheDocument();
    expect(select.getByRole("option", { name: "RUPAY - 9999" })).toBeInTheDocument();
  });

  it("disables the payment method until a credit card is chosen", () => {
    setup();
    expect(combo("credit-card-payment-payment-method-select")).toBeDisabled();
    pickCard("c2");
    expect(combo("credit-card-payment-payment-method-select")).toBeEnabled();
  });

  it("excludes the chosen credit card from the payment methods", () => {
    setup();
    const methods = () => within(screen.getByTestId("credit-card-payment-payment-method-select"));
    expect(methods().getByRole("option", { name: "Card Holder" })).toBeInTheDocument();
    pickCard("c1");
    expect(methods().queryByRole("option", { name: "Card Holder" })).not.toBeInTheDocument();
    expect(methods().getByRole("option", { name: "Owner One" })).toBeInTheDocument();
  });

  it("validates the required fields and does not save", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please Select Credit Card Account")).toBeInTheDocument();
    expect(screen.getByText("Please Enter a valid Amount")).toBeInTheDocument();
    expect(screen.getByText("Please Select Settlement Date")).toBeInTheDocument();
    expect(screen.getByText("Please Select Payment Method")).toBeInTheDocument();
    expect(paySaga(store)).toBeUndefined();
  });

  it("rejects a zero amount", () => {
    setup();
    typeAmount("0");
    submit();
    expect(screen.getByText("Please Enter a valid Amount")).toBeInTheDocument();
  });

  it("saves the payment and shows Saving...", () => {
    const { store } = setup();
    pickCard("c1");
    pickPayment("b1");
    typeAmount("4500");
    typeDate("2026-11-05");
    fireEvent.change(screen.getByTestId("credit-card-payment-transaction-id-input"), {
      target: { value: "TXN1" },
    });
    fireEvent.change(screen.getByTestId("credit-card-payment-notes-textarea"), {
      target: { value: "bill paid" },
    });
    submit();

    expect(paySaga(store)).toEqual({
      type: "CREDIT_CARD_PAYMENT_SAGA",
      payload: {
        hostelId: "h1",
        creditCardAccount: "c1",
        paymentMethod: "b1",
        transactionId: "TXN1",
        amount: 4500,
        settlementDate: "05-11-2026",
        description: "bill paid",
      },
    });
    const btn = screen.getByTestId("credit-card-payment-submit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving...");
  });

  it("locks the credit card when opened for a specific card", () => {
    setup({ bankId: "c1", isBank: false });
    const card = combo("credit-card-payment-credit-card-account-select");
    expect(card).toBeDisabled();
    expect(card).toHaveValue("c1");
  });

  it("preselects the bank as payment method when opened from a bank", () => {
    setup({ bankId: "b1", isBank: true });
    expect(combo("credit-card-payment-payment-method-select")).toHaveValue("b1");
  });

  it("toggles the how-it-works help", () => {
    setup();
    expect(screen.queryByText("How Credit Card Payment Works?")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("credit-card-payment-show-works-icon"));
    expect(screen.getByText("How Credit Card Payment Works?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("credit-card-payment-show-works-icon"));
    expect(screen.queryByText("How Credit Card Payment Works?")).not.toBeInTheDocument();
  });

  it("closes from Cancel and the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("credit-card-payment-cancel-btn"));
    fireEvent.click(screen.getByTestId("credit-card-payment-close-icon"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("closes when the store reports success", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { createCreditCardPaymentSuccessCode: 200 });
    expect(close).toHaveBeenCalled();
  });

  it("clears a network error", () => {
    const { store } = setup({}, {}, { createAccount: { networkError: "offline" } });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("clears the payment error when it unmounts", () => {
    const { store, unmount } = setup();
    unmount();
    expect(
      store.dispatched.filter((a) => a.type === "REMOVE_CREDIT_CARD_PAYMENT_REDUCER_ERROR").length,
    ).toBeGreaterThan(0);
  });
});
