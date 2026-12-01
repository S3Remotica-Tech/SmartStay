/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import SelfTransferGlobal from "../../../Pages/Banking/SelfTransferGlobal";
import { renderWithStore } from "../../testUtils";

vi.mock("react-datepicker", () => ({
  default: ({ selected }) => (
    <input readOnly value={selected ? selected.toDateString() : ""} />
  ),
}));

const accounts = [
  { bankId: "from1", bankName: "HDFC", accountType: "BANK", accountHolderName: "Owner", accountNumber: "1111", balance: 5000 },
  { bankId: "from2", accountType: "CASH", cashAccountType: "Petty Cash", displayName: "Cash box", balance: 20 },
];

const initialize = {
  fromBank: { bankId: "from1", balance: 5000 },
  toBanks: [
    { index: 0, bankId: "bank2", bankName: "SBI", accountType: "BANK", accountHolderName: "Owner", accountNumber: "2222", balance: 100 },
    { index: 1, bankId: "bank4", paymentMethod: "UPI", paymentMethodId: "pm9", displayName: "GPay", upiId: "me@upi", balance: 0 },
  ],
};

const setup = (props = {}, banking = {}) =>
  renderWithStore(<SelfTransferGlobal show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      bankingDetails: { newBankingList: accounts, ...banking },
    },
  });

const pickFrom = (id) =>
  fireEvent.click(screen.getByTestId(`self-transfer-global-account-avl-bal-action-${id}`));
const pickTo = (index) =>
  fireEvent.click(screen.getByTestId(`self-transfer-global-avl-bal-action-${index}`));
const typeAmount = (value) =>
  fireEvent.change(screen.getByTestId("self-transfer-global-amount-to-transfer-input"), {
    target: { value },
  });
const transferBtn = () => screen.getByTestId("self-transfer-global-transfer-btn");

describe("SelfTransferGlobal", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 28, 12, 0, 0));
  });
  afterEach(() => vi.useRealTimers());

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Self Transfer")).not.toBeInTheDocument();
  });

  it("loads the banking list for the hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "BANKING_LIST_SAGA",
      payload: { hostelId: "h1" },
    });
  });

  it("lists the source accounts", () => {
    setup();
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    expect(screen.getByText("Petty Cash")).toBeInTheDocument();
    expect(screen.getByText("Avl Bal : ₹ 5,000")).toBeInTheDocument();
  });

  it("shows the empty message for both lists when there are no accounts", () => {
    setup({}, { newBankingList: [] });
    expect(screen.getAllByText("No account available to transfer")).toHaveLength(2);
  });

  it("loads the destinations when a source account is chosen", () => {
    const { store } = setup();
    pickFrom("from1");
    expect(store.dispatched).toContainEqual({
      type: "SELF_TRANSFER_INITIALIZE_V3_SAGA",
      payload: { hostelId: "h1", bankId: "from1" },
    });
    expect(screen.getByTestId("self-transfer-global-selected-bank-radio-from1")).toBeChecked();
  });

  it("keeps Transfer disabled until a destination and a valid amount are set", () => {
    setup({}, { selfTransferInitializeV3: initialize });
    pickFrom("from1");
    expect(transferBtn()).toBeDisabled();
    pickTo(0);
    expect(transferBtn()).toBeDisabled();
    typeAmount("100");
    expect(transferBtn()).toBeEnabled();
  });

  it("disables Transfer when the amount exceeds the source balance", () => {
    setup({}, { selfTransferInitializeV3: initialize });
    pickFrom("from1");
    pickTo(0);
    typeAmount("5001");
    expect(transferBtn()).toBeDisabled();
  });

  it("transfers to a bank account with the date and notes", () => {
    const { store } = setup({}, { selfTransferInitializeV3: initialize });
    pickFrom("from1");
    pickTo(0);
    typeAmount("750");
    fireEvent.change(screen.getByTestId("self-transfer-global-notes-textarea"), {
      target: { value: "rebalance" },
    });
    fireEvent.click(transferBtn());
    expect(store.dispatched).toContainEqual({
      type: "SELF_TRANSFER_V3_SAGA",
      payload: {
        hostelId: "h1",
        fromBankId: "from1",
        toBankId: "bank2",
        amount: 750,
        date: "28-11-2026",
        notes: "rebalance",
      },
    });
    expect(transferBtn()).toHaveTextContent("Processing...");
  });

  it("uses the payment method id for a payment method destination", () => {
    const { store } = setup({}, { selfTransferInitializeV3: initialize });
    pickFrom("from1");
    pickTo(1);
    typeAmount("10");
    fireEvent.click(transferBtn());
    const saga = store.dispatched.find((a) => a.type === "SELF_TRANSFER_V3_SAGA");
    expect(saga.payload.toBankId).toBe("pm9");
  });

  it("ignores non-numeric input in the amount", () => {
    setup();
    typeAmount("12abc");
    expect(screen.getByTestId("self-transfer-global-amount-to-transfer-input")).toHaveValue(null);
  });

  it("shows the API error and clears the initialize error", () => {
    const { store } = setup({}, {
      selfTransferInitializeV3: initialize,
      selfError: "Transfer failed",
      selfInitializeError: "boom",
    });
    expect(screen.getByText("Transfer failed")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "CLEAR_SELF_REDUCER" });
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("self-transfer-global-close-icon"));
    expect(close).toHaveBeenCalled();
  });
});
