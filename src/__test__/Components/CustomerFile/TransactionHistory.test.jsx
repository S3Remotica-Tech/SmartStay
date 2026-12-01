/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import TransactionHistory from "../../../Pages/CustomerFile/TransactionHistory";
import { renderWithStore, permissionState } from "../../testUtils";

const setup = (transactionList, canRead = true) => {
  const perm = permissionState("Customers", { canRead });
  return renderWithStore(<TransactionHistory />, {
    preloadedState: {
      AssetList: perm.AssetList,
      UsersList: { ...perm.UsersList, customerdetails: { transactionList } },
    },
  });
};

const txn = {
  transactionDate: "05/03/2024",
  billName: "Rent March",
  amountPaid: 7000,
  transactionReferenceNumber: "TX1",
  referenceNumber: "RC1",
  paidTo: "Owner",
  bankName: "HDFC",
  paymentMode: "UPI",
  status: "Paid",
};

describe("TransactionHistory", () => {
  it("shows permission denied without read access", () => {
    setup([txn], false);
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.queryByText("Rent March")).not.toBeInTheDocument();
  });

  it("shows the empty state", () => {
    setup([]);
    expect(screen.getByText("No Transaction found yet")).toBeInTheDocument();
  });

  it("renders transaction rows with formatted values", () => {
    setup([txn]);
    expect(screen.getByText("Bill name")).toBeInTheDocument();
    expect(screen.getByText("05 Mar 2024")).toBeInTheDocument();
    expect(screen.getByText("Rent March")).toBeInTheDocument();
    expect(screen.getByText("7000")).toBeInTheDocument();
    expect(screen.getByText("TX1 / RC1")).toBeInTheDocument();
    expect(screen.getByText("HDFC - UPI")).toBeInTheDocument();
    expect(screen.getByText("Paid")).toBeInTheDocument();
  });
});
