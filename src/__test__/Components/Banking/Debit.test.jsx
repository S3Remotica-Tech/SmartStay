/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import Debit from "../../../Pages/Banking/AddMethod/Debit";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange }, ref) {
    return (
      <select
        ref={ref}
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

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<Debit handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      bankingDetails: { OverviewBankDetails: { bankId: "b1", bankName: "SBI" }, ...banking },
      ...extra,
    },
  });

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const pick = (value) =>
  fireEvent.change(within(screen.getByTestId("debit-card-network-select")).getByRole("combobox"), {
    target: { value },
  });
const save = () => fireEvent.click(screen.getByTestId("debit-save-debit-btn"));
const addSaga = (store) => store.dispatched.find((a) => a.type === "ADD_PAYMENT_METHOD_SAGA");

const fillValid = () => {
  pick("RUPAY");
  change("debit-card-holder-name-input", "Jane Roe");
  change("debit-card-number-last-4-digits-input", "4321");
  change("debit-display-name-input", "SBI Debit");
};

describe("Debit", () => {
  it("shows the linked bank read-only", () => {
    setup();
    expect(screen.getByTestId("debit-linked-bank-input")).toHaveValue("SBI");
    expect(screen.getByTestId("debit-linked-bank-input")).toBeDisabled();
  });

  it("validates the required fields and does not save", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("Please select card network")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Card Holder Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Last 4 Digits")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Display Name")).toBeInTheDocument();
    expect(addSaga(store)).toBeUndefined();
  });

  it("rejects digits in the card holder name and collapses extra spaces", () => {
    setup();
    change("debit-card-holder-name-input", "Jane");
    change("debit-card-holder-name-input", "Jane1");
    expect(screen.getByTestId("debit-card-holder-name-input")).toHaveValue("Jane");
    change("debit-card-holder-name-input", "Jane   Roe");
    expect(screen.getByTestId("debit-card-holder-name-input")).toHaveValue("Jane Roe");
  });

  it("limits the card number to four digits and warns when short", () => {
    setup();
    change("debit-card-number-last-4-digits-input", "12x3456");
    expect(screen.getByTestId("debit-card-number-last-4-digits-input")).toHaveValue("1234");
    change("debit-card-number-last-4-digits-input", "12");
    expect(screen.getByText("Enter exactly 4 digits")).toBeInTheDocument();
  });

  it("rejects 0000 as last four digits", () => {
    const { store } = setup();
    fillValid();
    change("debit-card-number-last-4-digits-input", "0000");
    save();
    expect(screen.getByText("Last 4 digits cannot be 0000")).toBeInTheDocument();
    expect(addSaga(store)).toBeUndefined();
  });

  it("saves the debit card and shows the saving state", () => {
    const { store } = setup();
    fillValid();
    change("debit-description-textarea", " note ");
    save();
    expect(addSaga(store)).toEqual({
      type: "ADD_PAYMENT_METHOD_SAGA",
      payload: {
        hostelId: "h1",
        bankId: "b1",
        paymentMethod: "Debit Card",
        displayName: "SBI Debit",
        description: "note",
        cardNumber: "4321",
        cardNetwork: "RUPAY",
        cardHolderName: "Jane Roe",
      },
    });
    const btn = screen.getByTestId("debit-save-debit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving");
  });

  it("closes from Cancel and when the store reports success", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("debit-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(1);
    setup({ handleClose: close }, { addPaymentMethodSuccessCode: 201 });
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("shows and clears an API error", () => {
    const { store } = setup({}, { addPaymentError: "Duplicate card" });
    expect(screen.getByText("Duplicate card")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_PAYEMNT_METHOD_BANKING_ERROR" });
  });

  it("clears a network error", () => {
    const { store } = setup({}, {}, { createAccount: { networkError: "off" } });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });
});
