/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import WalletHistory from "../../../Pages/CustomerFile/WalletHistory";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, walletInfo = undefined) =>
  renderWithStore(<WalletHistory show handleClose={vi.fn()} {...props} />, {
    preloadedState: { UsersList: { customerdetails: { walletInfo } } },
  });

describe("WalletHistory", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryAllByText("No wallet transactions found")).toHaveLength(0);
  });

  it("shows the empty state", () => {
    setup();
    expect(screen.getAllByText("No wallet transactions found").length).toBeGreaterThan(0);
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("wallet-history-close-icon-2"));
    fireEvent.click(screen.getByTestId("wallet-history-close-icon"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("lists transactions with underscores replaced", () => {
    setup(
      {},
      {
        walletAmount: -250,
        transactions: [
          { transactionDate: "01/01/2024", source: "RENT_REFUND", invoiceStatus: "NOT_INVOICED", isInvoiced: false, amount: -250 },
        ],
      },
    );
    expect(screen.getAllByText("RENT REFUND").length).toBeGreaterThan(0);
    expect(screen.getAllByText("NOT INVOICED").length).toBeGreaterThan(0);
    // outer table shows absolute amount
    expect(screen.getAllByText("₹ 250").length).toBeGreaterThan(0);
  });
});
