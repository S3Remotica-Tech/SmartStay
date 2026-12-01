/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import Credit from "../../../Pages/Banking/AddMethod/Credit";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange }, ref) {
    return (
      <select
        ref={ref}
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

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<Credit handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      bankingDetails: { OverviewBankDetails: { bankId: "b1", bankName: "SBI" }, ...banking },
      ...extra,
    },
  });

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const pick = (id, value) =>
  fireEvent.change(within(screen.getByTestId(id)).getByRole("combobox"), { target: { value } });
const save = () => fireEvent.click(screen.getByTestId("credit-save-credit-btn"));
const addSaga = (store) => store.dispatched.find((a) => a.type === "ADD_BANKING_SAGA");

const fillValid = () => {
  pick("credit-card-network-select", "VISA");
  change("credit-card-holder-name-input", "John Doe");
  change("credit-card-number-last-4-digits-input", "1234");
  change("credit-display-name-input", "HDFC Card");
};

describe("Credit", () => {
  it("shows the linked bank read-only", () => {
    setup();
    expect(screen.getByTestId("credit-linked-bank-input")).toHaveValue("SBI");
    expect(screen.getByTestId("credit-linked-bank-input")).toBeDisabled();
  });

  it("validates the required fields and does not save", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("Please select card network")).toBeInTheDocument();
    expect(screen.getByText("Please enter card holder name")).toBeInTheDocument();
    expect(screen.getByText("Please enter last 4 digits")).toBeInTheDocument();
    expect(screen.getByText("Please enter display name")).toBeInTheDocument();
    expect(addSaga(store)).toBeUndefined();
  });

  it("ignores non-letter characters in the card holder name", () => {
    setup();
    change("credit-card-holder-name-input", "John");
    change("credit-card-holder-name-input", "John123");
    expect(screen.getByTestId("credit-card-holder-name-input")).toHaveValue("John");
  });

  it("keeps only the first four digits of the card number", () => {
    setup();
    change("credit-card-number-last-4-digits-input", "12ab345678");
    expect(screen.getByTestId("credit-card-number-last-4-digits-input")).toHaveValue("1234");
  });

  it("warns while fewer than four digits are entered", () => {
    setup();
    change("credit-card-number-last-4-digits-input", "12");
    expect(screen.getByText("Enter exactly 4 digits")).toBeInTheDocument();
  });

  it("rejects 0000 as last four digits", () => {
    const { store } = setup();
    fillValid();
    change("credit-card-number-last-4-digits-input", "0000");
    save();
    expect(screen.getByText("Last 4 digits cannot be 0000")).toBeInTheDocument();
    expect(addSaga(store)).toBeUndefined();
  });

  it("rejects a zero credit limit", () => {
    const { store } = setup();
    fillValid();
    change("credit-credit-limit-input", "0");
    expect(screen.getByText("Credit limit must be greater than 0")).toBeInTheDocument();
    save();
    expect(addSaga(store)).toBeUndefined();
  });

  it("strips non-digits from the credit limit", () => {
    setup();
    change("credit-credit-limit-input", "5,0a00");
    expect(screen.getByTestId("credit-credit-limit-input")).toHaveValue("5000");
  });

  it("saves the card as a banking account and shows the saving state", () => {
    const { store } = setup();
    fillValid();
    change("credit-credit-limit-input", "50000");
    pick("credit-billing-cycle-select", "15");
    change("credit-description-textarea", " note ");
    save();

    expect(addSaga(store)).toEqual({
      type: "ADD_BANKING_SAGA",
      payload: {
        hostelId: "h1",
        linkedBankId: "b1",
        isDefault: true,
        accountType: "CARD",
        holderName: "John Doe",
        cardNumber: "1234",
        displayName: "HDFC Card",
        description: "note",
        cardNetwork: "VISA",
        creditLimit: "50000",
        billingCycle: 15,
      },
    });
    const btn = screen.getByTestId("credit-save-credit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving");
  });

  it("closes from Cancel and when the store reports success", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("credit-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(1);
    setup({ handleClose: close }, { statusCodeForCreateBanking: 201 });
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("clears a create-banking error and a network error", () => {
    const { store } = setup({}, { createBankingError: "boom" }, { createAccount: { networkError: "off" } });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_BANKING_ERROR" });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("shows a stored payment error", () => {
    setup({}, { addPaymentError: "Duplicate card" });
    expect(screen.getByText("Duplicate card")).toBeInTheDocument();
  });
});
