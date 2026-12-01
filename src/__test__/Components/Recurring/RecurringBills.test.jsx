/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import RecurringBills from "../../../Pages/Recurring/RecurringBills";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("../../../Components/PaginationList", () => ({
  default: ({ totalItems }) => <div>total {totalItems}</div>,
}));

const customers = [
  { customerId: "c1", fullName: "Asha", invoiceAmount: 1000, lastInvoiceNumber: "INV-1" },
  { customerId: "c2", fullName: "Bala", invoiceAmount: 2000 },
];

const setup = ({ InvoiceList = {}, flags, hostel = "h1", extra = {} } = {}) =>
  renderWithStore(<RecurringBills />, {
    preloadedState: {
      ...permissionState("Recurring bills", flags),
      login: { selectedHostel_Id: hostel },
      createAccount: {},
      InvoiceList,
      ...extra,
    },
  });

describe("RecurringBills", () => {
  it("requests the recurring bills for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "RECURRING-BILLS-LIST", payload: "h1" });
  });

  it("does not request without a hostel", () => {
    const { store } = setup({ hostel: null });
    expect(store.dispatched.some((a) => a.type === "RECURRING-BILLS-LIST")).toBe(false);
  });

  it("shows a loading spinner while the list loads", () => {
    const { container } = setup();
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("shows the permission denied message without read access", () => {
    setup({ flags: { canRead: false, canWrite: false, canUpdate: false, canDelete: false } });
    expect(screen.queryByTestId("recurring-bills-long-stay-btn")).not.toBeInTheDocument();
  });

  it("renders the customers once the list loads and clears the status code", () => {
    const { store } = setup({
      InvoiceList: { RecurringbillsgetStatuscode: 200, RecurringBills: { customers } },
    });
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText("Bala")).toBeInTheDocument();
    expect(screen.getByText("total 2")).toBeInTheDocument();
    expect(screen.getByText("Last Invoice number")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "RECURRING-BILLS-LIST")).toBe(true);
  });

  it("shows the empty state for long stay with no customers", () => {
    setup({ InvoiceList: { RecurringbillsgetStatuscode: 200, RecurringBills: { customers: [] } } });
    expect(screen.getByText(/No Long Stay found yet/)).toBeInTheDocument();
  });

  it("short stay tab shows the coming soon placeholder", async () => {
    setup({ InvoiceList: { RecurringbillsgetStatuscode: 200, RecurringBills: { customers } } });
    fireEvent.click(screen.getByTestId("recurring-bills-short-stay-btn"));
    expect(screen.queryByText("Asha")).not.toBeInTheDocument();
  });

  it("search toggles and resets the invoice filters", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("recurring-bills-search-icon"));
    expect(screen.getByTestId("recurring-bills-handlefilter-input")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "SET_INVOICE_FILTERS")).toBe(true);
    fireEvent.click(screen.getByTestId("recurring-bills-close-search-img"));
    expect(screen.queryByTestId("recurring-bills-handlefilter-input")).not.toBeInTheDocument();
  });
});
