/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import SelfTransferNew from "../../../Pages/Banking/SelfTransferNew";
import { renderWithStore } from "../../testUtils";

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

const initialize = {
  fromBank: {
    bankId: "from1",
    bankName: "HDFC",
    accountType: "BANK",
    accountHolderName: "Owner",
    accountNumber: "1111",
    balance: 5000,
  },
  toBanks: [
    { index: 0, bankId: "bank2", bankName: "SBI", accountType: "BANK", accountHolderName: "Owner", accountNumber: "2222", balance: 100 },
    { index: 1, bankId: "bank3", accountType: "CASH", cashAccountType: "Petty Cash", displayName: "Cash box", balance: 50 },
    { index: 2, bankId: "bank4", paymentMethod: "UPI", paymentMethodId: "pm9", displayName: "GPay", upiId: "me@upi", balance: 0 },
  ],
};

const setup = (props = {}, banking = { selfTransferInitializeV3: initialize }) =>
  renderWithStore(
    <SelfTransferNew show handleClose={vi.fn()} selfDetails={{ bankId: "from1" }} {...props} />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        createAccount: {},
        bankingDetails: banking,
      },
    },
  );

const selectRow = (index) =>
  fireEvent.click(screen.getByTestId(`self-transfer-new-avl-bal-action-${index}`));
const typeAmount = (value) =>
  fireEvent.change(screen.getByTestId("self-transfer-new-amount-to-transfer-input"), {
    target: { value },
  });
const transferBtn = () => screen.getByTestId("self-transfer-new-transfer-btn");

describe("SelfTransferNew", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 28, 12, 0, 0));
  });
  afterEach(() => vi.useRealTimers());

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Self Transfer")).not.toBeInTheDocument();
  });

  it("loads the V3 transfer details once for the source bank", () => {
    const { store } = setup();
    const loads = store.dispatched.filter((a) => a.type === "SELF_TRANSFER_INITIALIZE_V3_SAGA");
    expect(loads).toEqual([
      { type: "SELF_TRANSFER_INITIALIZE_V3_SAGA", payload: { hostelId: "h1", bankId: "from1" } },
    ]);
  });

  it("does not load details without a source bank id", () => {
    const { store } = setup({ selfDetails: {} });
    expect(store.dispatched.some((a) => a.type === "SELF_TRANSFER_INITIALIZE_V3_SAGA")).toBe(false);
  });

  it("shows the source bank balance and each destination", () => {
    setup();
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    expect(screen.getByText("Avl Bal : ₹ 5000")).toBeInTheDocument();
    expect(screen.getByText("SBI")).toBeInTheDocument();
    expect(screen.getByText("Petty Cash")).toBeInTheDocument();
    expect(screen.getByText("GPay - UPI")).toBeInTheDocument();
  });

  it("shows the empty message when there are no destination accounts", () => {
    setup({}, { selfTransferInitializeV3: { ...initialize, toBanks: [] } });
    expect(screen.getByText("No account available to transfer")).toBeInTheDocument();
  });

  it("shows the cash-specific empty message for a cash source", () => {
    setup({}, {
      selfTransferInitializeV3: {
        fromBank: { ...initialize.fromBank, accountType: "CASH" },
        toBanks: [],
      },
    });
    expect(screen.getByText("No cash accounts available")).toBeInTheDocument();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("self-transfer-new-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("disables Transfer until a destination is picked", () => {
    setup();
    expect(transferBtn()).toBeDisabled();
    selectRow(0);
    expect(transferBtn()).toBeEnabled();
  });

  it("disables Transfer when the amount exceeds the source balance", () => {
    setup();
    selectRow(0);
    typeAmount("5001");
    expect(transferBtn()).toBeDisabled();
  });

  it("ignores non-numeric input in the amount", () => {
    setup();
    typeAmount("12abc");
    expect(screen.getByTestId("self-transfer-new-amount-to-transfer-input")).toHaveValue(null);
  });

  it("asks for an amount when it is empty", () => {
    const { store } = setup();
    selectRow(0);
    fireEvent.click(transferBtn());
    expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "SELF_TRANSFER_V3_SAGA")).toBe(false);
  });

  it("transfers to a bank account with date and notes", () => {
    const { store } = setup();
    selectRow(0);
    typeAmount("750");
    fireEvent.change(screen.getByTestId("self-transfer-new-notes-textarea"), {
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

  it("uses the payment method id when the destination is a payment method", () => {
    const { store } = setup();
    selectRow(2);
    typeAmount("10");
    fireEvent.click(transferBtn());
    const saga = store.dispatched.find((a) => a.type === "SELF_TRANSFER_V3_SAGA");
    expect(saga.payload.toBankId).toBe("pm9");
  });

  it("sends the chosen date in DD-MM-YYYY", () => {
    const { store } = setup();
    selectRow(0);
    typeAmount("10");
    const picker = within(screen.getByTestId("self-transfer-new-date")).getByRole("textbox");
    fireEvent.change(picker, { target: { value: "2026-11-05" } });
    fireEvent.click(transferBtn());
    const saga = store.dispatched.find((a) => a.type === "SELF_TRANSFER_V3_SAGA");
    expect(saga.payload.date).toBe("05-11-2026");
  });

  it("shows the API error from the store", () => {
    setup({}, { selfTransferInitializeV3: initialize, selfError: "Transfer failed" });
    expect(screen.getByText("Transfer failed")).toBeInTheDocument();
  });

  it("clears the initialize error from the store", () => {
    const { store } = setup({}, {
      selfTransferInitializeV3: initialize,
      selfInitializeError: "boom",
    });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_SELF_REDUCER" });
  });
});
