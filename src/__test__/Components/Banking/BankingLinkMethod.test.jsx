/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import BankingLinkMethod from "../../../Pages/Banking/BankingLinkMethod";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("../../../Pages/Banking/AddMethod/AddMethod", () => ({
  default: ({ show, handleClose }) =>
    show ? (
      <div>
        AddMethod open
        <button onClick={handleClose}>close-add-method</button>
      </div>
    ) : null,
}));

const methods = [
  { paymentMethodId: 1, paymentMethod: "UPI", displayName: "GPay", upiId: "me@upi" },
  { paymentMethodId: 2, paymentMethod: "Debit Card", displayName: "HDFC Debit", cardNumber: "1234" },
  { paymentMethodId: 3, paymentMethod: "Credit Card", displayName: "ICICI Credit", cardNumber: "9999", creditLimit: 150000 },
  { paymentMethodId: 4, paymentMethod: "BANK", displayName: "SBI" },
];

const setup = (props = {}, { list = methods, write = true } = {}) =>
  renderWithStore(<BankingLinkMethod {...props} />, {
    preloadedState: {
      ...permissionState("Banking", { canRead: true, canWrite: write }),
      bankingDetails: { linkedPaymentMethodsList: list },
    },
  });

describe("BankingLinkMethod", () => {
  it("lists every linked method with its detail line", () => {
    setup();
    expect(screen.getByText("GPay")).toBeInTheDocument();
    expect(screen.getByText("me@upi")).toBeInTheDocument();
    expect(screen.getByText("HDFC Debit")).toBeInTheDocument();
    expect(screen.getByText(/•••• 1234/)).toBeInTheDocument();
    expect(screen.getByText(/•••• 9999/)).toBeInTheDocument();
  });

  it("shows the credit limit only for credit cards, in Indian format", () => {
    setup();
    expect(screen.getAllByText("Limit")).toHaveLength(1);
    expect(screen.getByText("₹1,50,000")).toBeInTheDocument();
  });

  it("shows the empty state when there are no methods", () => {
    setup({}, { list: [] });
    expect(screen.getByText("No Data Found !")).toBeInTheDocument();
    expect(screen.getByText("No Payment Method found yet")).toBeInTheDocument();
  });

  it("opens and closes the Add Method form", () => {
    setup();
    fireEvent.click(screen.getByTestId("banking-link-method-add-method-btn"));
    expect(screen.getByText("AddMethod open")).toBeInTheDocument();
    fireEvent.click(screen.getByText("close-add-method"));
    expect(screen.queryByText("AddMethod open")).not.toBeInTheDocument();
  });

  it("disables Add Method without write permission", () => {
    setup({}, { write: false });
    expect(screen.getByTestId("banking-link-method-add-method-btn")).toBeDisabled();
  });

  it("disables Add Method when the bank is deleted", () => {
    setup({ isDeleted: true });
    expect(screen.getByTestId("banking-link-method-add-method-btn")).toBeDisabled();
  });
});
