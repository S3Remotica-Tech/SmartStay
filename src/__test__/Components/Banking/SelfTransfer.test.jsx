/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import SelfTransfer from "../../../Pages/Banking/SelfTransfer";
import { renderWithStore } from "../../testUtils";

const initialize = {
  fromBank: {
    bankingId: "from1",
    bankName: "HDFC",
    accountType: "Savings",
    accountHolderName: "Owner",
    accountNumber: "1111",
    accountBalance: 5000,
  },
  toBanks: [
    { bankingId: "to1", bankName: "SBI", accountType: "Current", accountHolderName: "Owner", accountNumber: "2222" },
    { bankingId: "to2", bankName: "ICICI", accountType: "Savings", accountHolderName: "Owner", accountNumber: "3333" },
  ],
};

const setup = (props = {}, banking = { selfTransferInitialize: initialize }) =>
  renderWithStore(
    <SelfTransfer show handleClose={vi.fn()} selfDetails={{ bankingId: "from1" }} {...props} />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        createAccount: {},
        bankingDetails: banking,
      },
    },
  );

const type = (value) =>
  fireEvent.change(screen.getByTestId("self-transfer-change-input"), { target: { value } });

describe("SelfTransfer", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Self Transfer")).not.toBeInTheDocument();
  });

  it("loads the transfer details for the source bank on open", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "SELF_TRANSER_INITIALIZE_SAGA",
      payload: { hostelId: "h1", bankId: "from1" },
    });
  });

  it("shows the source bank and the destination banks", () => {
    setup();
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    expect(screen.getByText("Avl Bal : ₹ 5000")).toBeInTheDocument();
    expect(screen.getByText("SBI")).toBeInTheDocument();
    expect(screen.getByText("ICICI")).toBeInTheDocument();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("self-transfer-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("disables Transfer until a destination is selected", () => {
    setup();
    expect(screen.getByTestId("self-transfer-transfer-btn")).toBeDisabled();
    fireEvent.click(screen.getByTestId("self-transfer-select-action-to1"));
    expect(screen.getByTestId("self-transfer-transfer-btn")).toBeEnabled();
  });

  it("requires a valid amount", () => {
    setup();
    fireEvent.click(screen.getByTestId("self-transfer-select-action-to1"));
    fireEvent.click(screen.getByTestId("self-transfer-transfer-btn"));
    expect(screen.getByText("Please enter a valid amount")).toBeInTheDocument();
  });

  it("disables Transfer when the amount exceeds the available balance", () => {
    setup();
    fireEvent.click(screen.getByTestId("self-transfer-select-action-to1"));
    type("5001");
    expect(screen.getByTestId("self-transfer-transfer-btn")).toBeDisabled();
  });

  it("dispatches the transfer saga and shows Processing", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("self-transfer-select-action-to2"));
    type("1200.5");
    fireEvent.click(screen.getByTestId("self-transfer-transfer-btn"));
    expect(store.dispatched).toContainEqual({
      type: "SELF_TRANSER_SAGA",
      payload: { hostelId: "h1", fromBankId: "from1", toBankId: "to2", balance: 1200.5 },
    });
    expect(screen.getByTestId("self-transfer-transfer-btn")).toHaveTextContent("Processing...");
  });

  it("shows the API error from the store", () => {
    setup({}, { selfTransferInitialize: initialize, selfError: "Transfer failed" });
    expect(screen.getByText("Transfer failed")).toBeInTheDocument();
  });
});
