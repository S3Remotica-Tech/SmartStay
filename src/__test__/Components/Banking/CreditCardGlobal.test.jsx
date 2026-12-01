/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import CreditCardGlobal from "../../../Pages/Banking/AddMethod/CreditCardGlobal";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange, isDisabled }, ref) {
    return (
      <select
        ref={ref}
        disabled={!!isDisabled}
        value={value?.value ?? ""}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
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

const bankList = [
  { bankId: "b1", accountType: "BANK", displayName: "Main", bankName: "SBI" },
  { bankId: "c1", accountType: "CARD", displayName: "Other" },
];

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<CreditCardGlobal handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      bankingDetails: { newBankingList: bankList, ...banking },
      ...extra,
    },
  });

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const pick = (id, value) =>
  fireEvent.change(within(screen.getByTestId(id)).getByRole("combobox"), { target: { value } });
const save = () => fireEvent.click(screen.getByTestId("credit-card-global-save-credit-btn"));
const call = (store, type) => store.dispatched.find((a) => a.type === type);

const fillValid = () => {
  pick("credit-card-global-card-network-select", "VISA");
  change("credit-card-global-card-holder-name-input", "John Doe");
  change("credit-card-global-card-number-last-4-digits-input", "1234");
  change("credit-card-global-display-name-input", "HDFC Card");
};

describe("CreditCardGlobal", () => {
  it("loads the banking list for the hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "BANKING_LIST_SAGA", payload: { hostelId: "h1" } });
  });

  it("starts as a standalone card", () => {
    setup();
    expect(screen.getByText("Standalone credit card")).toBeInTheDocument();
    expect(screen.queryByTestId("credit-card-global-linked-bank-select")).not.toBeInTheDocument();
  });

  it("validates the required fields and does not save", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("Please select card network")).toBeInTheDocument();
    expect(screen.getByText("Please enter card holder name")).toBeInTheDocument();
    expect(screen.getByText("Please enter last 4 digits")).toBeInTheDocument();
    expect(screen.getByText("Please enter display name")).toBeInTheDocument();
    expect(call(store, "ADD_BANKING_SAGA")).toBeUndefined();
  });

  it("rejects 0000 as last four digits", () => {
    const { store } = setup();
    fillValid();
    change("credit-card-global-card-number-last-4-digits-input", "0000");
    save();
    expect(screen.getByText("Last 4 digits cannot be 0000")).toBeInTheDocument();
    expect(call(store, "ADD_BANKING_SAGA")).toBeUndefined();
  });

  it("rejects digits in the holder name and non-digits in the limit", () => {
    setup();
    change("credit-card-global-card-holder-name-input", "Jo1");
    expect(screen.getByTestId("credit-card-global-card-holder-name-input")).toHaveValue("");
    change("credit-card-global-credit-limit-input", "5a0");
    expect(screen.getByTestId("credit-card-global-credit-limit-input")).toHaveValue("50");
  });

  it("reflects the entry on the sample card", () => {
    setup();
    expect(screen.getAllByText("Credit Card", { selector: "p" })).toHaveLength(2);
    change("credit-card-global-display-name-input", "HDFC Card");
    change("credit-card-global-card-number-last-4-digits-input", "9876");
    expect(screen.getByText("HDFC Card")).toBeInTheDocument();
    expect(screen.getByText("**** **** **** 9876")).toBeInTheDocument();
  });

  it("saves a standalone card and shows the saving state", () => {
    const { store } = setup();
    fillValid();
    change("credit-card-global-credit-limit-input", "50000");
    pick("credit-card-global-billing-cycle-select", "10");
    change("credit-card-global-description-textarea", " note ");
    save();
    expect(call(store, "ADD_BANKING_SAGA").payload).toEqual({
      hostelId: "h1",
      linkedBankId: "",
      isDefault: true,
      accountType: "CARD",
      holderName: "John Doe",
      cardNumber: "1234",
      displayName: "HDFC Card",
      description: "note",
      cardNetwork: "VISA",
      creditLimit: 50000,
      billingCycle: 10,
      bankName: "",
      bankAccountType: "",
      branchName: "",
      cashAccountType: "",
      ifscCode: "",
      openingBalance: 0,
      responsiblePerson: "",
    });
    expect(screen.getByTestId("credit-card-global-save-credit-btn")).toBeDisabled();
    expect(screen.getByTestId("credit-card-global-save-credit-btn")).toHaveTextContent("Saving");
  });

  it("requires a bank when linking, listing only bank accounts", () => {
    const { store } = setup();
    fillValid();
    fireEvent.click(screen.getByTestId("credit-card-global-is-linked-checkbox"));
    const banks = within(screen.getByTestId("credit-card-global-linked-bank-select"));
    expect(banks.getByRole("option", { name: "Main - SBI" })).toBeInTheDocument();
    expect(banks.queryByRole("option", { name: /Other/ })).not.toBeInTheDocument();
    save();
    expect(screen.getByText("Please select bank")).toBeInTheDocument();
    expect(call(store, "ADD_BANKING_SAGA")).toBeUndefined();
  });

  it("saves a linked card with the chosen bank", () => {
    const { store } = setup();
    fillValid();
    fireEvent.click(screen.getByTestId("credit-card-global-is-linked-checkbox"));
    pick("credit-card-global-linked-bank-select", "b1");
    save();
    expect(call(store, "ADD_BANKING_SAGA").payload.linkedBankId).toBe("b1");
  });

  it("prefills and updates an existing card", () => {
    const { store } = setup({
      editBankDetails: {
        bankId: "c9",
        displayName: "HDFC",
        accountHolder: "John",
        cardNumber: "4321",
        description: "d",
        creditLimit: 5000,
        billingCycle: 5,
        cardNerwork: "VISA",
        linkedBankId: "b1",
      },
    });
    expect(screen.getByTestId("credit-card-global-display-name-input")).toHaveValue("HDFC");
    expect(within(screen.getByTestId("credit-card-global-card-network-select")).getByRole("combobox")).toBeDisabled();
    pick("credit-card-global-linked-bank-select", "b1");
    save();
    expect(call(store, "EDIT_V2_BANKING_SAGA").payload).toEqual({
      hostelId: "h1",
      bankId: "c9",
      accountHolderName: "John",
      cardNumber: "4321",
      displayName: "HDFC",
      description: "d",
      creditLimit: 5000,
      billingCycle: 5,
      linkedBankId: "b1",
    });
    expect(call(store, "ADD_BANKING_SAGA")).toBeUndefined();
  });

  it("closes from Cancel and when the store reports success", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("credit-card-global-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(1);
    setup({ handleClose: close }, { statusCodeForCreateBanking: 201 });
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("clears errors from the store", () => {
    const { store } = setup({}, { createBankingError: "x", addPaymentError: "Duplicate" }, { createAccount: { networkError: "off" } });
    expect(screen.getByText("Duplicate")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_BANKING_ERROR" });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });
});
