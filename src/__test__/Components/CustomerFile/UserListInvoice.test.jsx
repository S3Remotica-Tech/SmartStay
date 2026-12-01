/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const navigateMock = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("../../../Pages/Bills/RecordPayment", () => ({
  default: (p) => (
    <div
      data-testid="record-payment-stub"
      data-user={p.selectedUserId}
      data-invoice={p.invoiceList?.invoiceId}
      data-due={p.invoiceList?.balanceDue}
    />
  ),
}));
vi.mock("../../../Pages/Bills/RefundAmount", () => ({
  default: (p) => <div data-testid="refund-amount-stub" data-invoice={p.refundDetails?.invoiceId} />,
}));
vi.mock("../../../Pages/Bills/UnPaidInvoice", () => ({
  default: (p) => <div data-testid="unpaid-stub" data-invoice={p.selectedInvoice?.invoiceId} />,
}));
vi.mock("../../../Pages/PDF/DiscountInvoice", () => ({
  default: (p) => <div data-testid="discount-stub" data-invoice={p.discountDetails?.invoiceId} />,
}));
vi.mock("../../../Pages/Bills/DeleteBill", () => ({
  default: (p) => (p.show ? <div data-testid="delete-bill-stub" data-bill={p.billId} /> : null),
}));

import UserListInvoice from "../../../Pages/CustomerFile/UserListInvoice";

const inv = (over = {}) => ({
  invoiceId: "i1",
  invoiceNumber: "INV-001",
  invoiceType: "Rent",
  invoiceMode: "Auto",
  invoiceDate: "01/03/2024",
  dueDate: "10/03/2024",
  totalAmount: 5000,
  dueAmount: 5000,
  paymentStatus: "Pending",
  canEdit: true,
  canUnpaid: true,
  ...over,
});

const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

const setup = ({ invoices = [inv()], flags, details = {}, invoiceList = {}, subscription = true } = {}) => {
  const perm = permissionState("Invoice", flags, subscription);
  return renderWithStore(<UserListInvoice />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      AssetList: perm.AssetList,
      UsersList: {
        ...perm.UsersList,
        customerdetails: { customerId: "c1", hostelId: "h1", invoiceResponseList: invoices, ...details },
      },
      InvoiceList: invoiceList,
    },
  });
};

const openMenu = (id = "i1") => fireEvent.click(screen.getByTestId(`user-list-invoice-action-${id}`));

beforeEach(() => {
  navigateMock.mockClear();
});

describe("UserListInvoice", () => {
  it("shows permission denied without read access", () => {
    setup({ flags: { ...ALL, canRead: false } });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.queryByText("INV-001")).not.toBeInTheDocument();
  });

  it("shows the empty state without invoices", () => {
    setup({ invoices: [] });
    expect(screen.getByText("No Invoice found yet")).toBeInTheDocument();
  });

  it("renders invoice rows with amounts and status", () => {
    setup({
      invoices: [inv(), inv({ invoiceId: "i2", invoiceNumber: "INV-002", paymentStatus: "Paid", dueAmount: 0 })],
    });
    expect(screen.getByText("INV-001")).toBeInTheDocument();
    expect(screen.getByText("INV-002")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Paid")).toBeInTheDocument();
    expect(screen.getAllByText("₹ 5000").length).toBeGreaterThan(0);
  });

  it("shows discount and adjusted amounts", () => {
    setup({
      invoices: [
        inv({ isDiscounted: true, discountAmount: 1500, isInvoicesApplied: true, invoicesApplied: { amountApplied: 200 } }),
      ],
    });
    expect(screen.getByText(/Discount Applied/)).toBeInTheDocument();
    expect(screen.getByText("1,500")).toBeInTheDocument();
    expect(screen.getByText(/Adjusted Amount/)).toBeInTheDocument();
  });

  it("hides the action column for vacated tenants", () => {
    setup({ details: { customerCurrentStatus: "VACATED" } });
    expect(screen.queryByText("Action")).not.toBeInTheDocument();
    expect(screen.queryByTestId("user-list-invoice-action-i1")).not.toBeInTheDocument();
  });

  it("paginates large lists", () => {
    const many = Array.from({ length: 12 }, (_, i) => inv({ invoiceId: `i${i}`, invoiceNumber: `INV-${i}` }));
    setup({ invoices: many });
    expect(screen.getByText("INV-9")).toBeInTheDocument();
    expect(screen.queryByText("INV-10")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("pagination-list-change-page-btn-2"));
    expect(screen.getByText("INV-10")).toBeInTheDocument();
    expect(screen.queryByText("INV-0")).not.toBeInTheDocument();
  });

  it("navigates to the create-bill screen", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("user-list-invoice-create-bill-btn"));
    expect(navigateMock).toHaveBeenCalledWith("/create-invoice", {
      state: { id: "c1", isDisabledOverview: true },
    });
    expect(store.dispatched).toContainEqual({ type: "USERROOMAVAILABLETRUE" });
  });

  it.each([
    ["without write permission", { flags: { ...ALL, canWrite: false } }],
    ["for a booked tenant", { details: { hostelInfo: { currentStatus: "BOOKED" } } }],
    ["for a settled tenant", { details: { customerCurrentStatus: "SETTLEMENT_GENERATED" } }],
  ])("disables Create Bill %s", (_name, opts) => {
    setup(opts);
    expect(screen.getByTestId("user-list-invoice-create-bill-btn")).toBeDisabled();
  });

  it("opens the invoice details page from the number cell", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("user-list-invoice-navigate-pdf-action-i1"));
    expect(store.dispatched).toContainEqual({
      type: "GETPARTICULARBILLSDETAILS",
      payload: { hostelId: "h1", invoiceId: "i1" },
    });
    expect(store.dispatched).toContainEqual({ type: "ALL_BILLS_LIST_SAGA", payload: { hostelId: "h1" } });
    expect(navigateMock.mock.calls[0][0]).toBe("/invoice/details/i1");
    expect(navigateMock.mock.calls[0][1].state.isTenantWay).toBe(true);
  });

  it("toggles the action menu and offers the matching actions", () => {
    setup();
    expect(screen.queryByTestId("user-list-invoice-edit-btn-i1")).not.toBeInTheDocument();
    openMenu();
    expect(screen.getByTestId("user-list-invoice-edit-btn-i1")).toBeInTheDocument();
    expect(screen.getByTestId("user-list-invoice-unpaid-btn-i1")).toBeInTheDocument();
    expect(screen.getByTestId("user-list-invoice-make-discount-btn-i1")).toBeInTheDocument();
    expect(screen.getByTestId("user-list-invoice-record-payment-btn-i1")).toBeInTheDocument();
    expect(screen.getByTestId("user-list-invoice-delete-btn-i1")).toBeInTheDocument();
    expect(screen.queryByTestId("user-list-invoice-refund-amount-btn-i1")).not.toBeInTheDocument();
    openMenu();
    expect(screen.queryByTestId("user-list-invoice-edit-btn-i1")).not.toBeInTheDocument();
  });

  it("hides actions that do not apply to a paid invoice", () => {
    setup({ invoices: [inv({ paymentStatus: "Paid", canEdit: false, canUnpaid: false })] });
    openMenu();
    expect(screen.getByTestId("user-list-invoice-download-btn-i1")).toBeInTheDocument();
    expect(screen.queryByTestId("user-list-invoice-record-payment-btn-i1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("user-list-invoice-delete-btn-i1")).not.toBeInTheDocument();
    expect(screen.queryByTestId("user-list-invoice-make-discount-btn-i1")).not.toBeInTheDocument();
  });

  it("shows Refund Amount for credit invoices and opens the refund form", () => {
    setup({ invoices: [inv({ totalAmount: -300, dueAmount: 0, paymentStatus: "Pending Refund" })] });
    openMenu();
    expect(screen.queryByTestId("user-list-invoice-record-payment-btn-i1")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("user-list-invoice-refund-amount-btn-i1"));
    expect(screen.getByTestId("refund-amount-stub")).toHaveAttribute("data-invoice", "i1");
  });

  it("edit navigates to the create-invoice screen with the bill", () => {
    const row = inv();
    const { store } = setup({ invoices: [row] });
    openMenu();
    fireEvent.click(screen.getByTestId("user-list-invoice-edit-btn-i1"));
    expect(navigateMock).toHaveBeenCalledWith("/create-invoice", { state: { billData: row } });
    expect(store.dispatched).toContainEqual({ type: "USERROOMAVAILABLETRUE" });
  });

  it("opens the record payment form with the invoice due details", () => {
    setup();
    openMenu();
    fireEvent.click(screen.getByTestId("user-list-invoice-record-payment-btn-i1"));
    const stub = screen.getByTestId("record-payment-stub");
    expect(stub).toHaveAttribute("data-user", "c1");
    expect(stub).toHaveAttribute("data-invoice", "i1");
    expect(stub).toHaveAttribute("data-due", "5000");
  });

  it("opens the unpaid, discount and delete dialogs", () => {
    setup();
    openMenu();
    fireEvent.click(screen.getByTestId("user-list-invoice-unpaid-btn-i1"));
    expect(screen.getByTestId("unpaid-stub")).toHaveAttribute("data-invoice", "i1");
    // the click bubbles (React portal) to the toggle, so the menu closes after each action
    openMenu();
    fireEvent.click(screen.getByTestId("user-list-invoice-make-discount-btn-i1"));
    expect(screen.getByTestId("discount-stub")).toHaveAttribute("data-invoice", "i1");
    openMenu();
    fireEvent.click(screen.getByTestId("user-list-invoice-delete-btn-i1"));
    expect(screen.getByTestId("delete-bill-stub")).toHaveAttribute("data-bill", "i1");
  });

  it("requests the invoice PDF when download is allowed", () => {
    const { store } = setup();
    openMenu();
    fireEvent.click(screen.getByTestId("user-list-invoice-download-btn-i1"));
    expect(store.dispatched).toContainEqual({
      type: "INVOICEPDF",
      payload: { hostelId: "h1", invoiceId: "i1" },
    });
  });

  it("disables download without an active subscription", () => {
    setup({ subscription: false });
    openMenu();
    expect(screen.getByTestId("user-list-invoice-download-btn-i1")).toBeDisabled();
  });

  it("disables update and write actions without those permissions", () => {
    setup({ flags: { canRead: true, canWrite: false, canUpdate: false, canDelete: false } });
    openMenu();
    expect(screen.getByTestId("user-list-invoice-edit-btn-i1")).toBeDisabled();
    expect(screen.getByTestId("user-list-invoice-unpaid-btn-i1")).toBeDisabled();
    expect(screen.getByTestId("user-list-invoice-make-discount-btn-i1")).toBeDisabled();
    expect(screen.getByTestId("user-list-invoice-record-payment-btn-i1")).toBeDisabled();
  });

  it("does not open the delete dialog without delete permission", () => {
    setup({ flags: { ...ALL, canDelete: false } });
    openMenu();
    fireEvent.click(screen.getByTestId("user-list-invoice-delete-btn-i1"));
    expect(screen.queryByTestId("delete-bill-stub")).not.toBeInTheDocument();
  });

  it("opens the PDF url and clears the status when the PDF is ready", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const { store } = setup({ invoiceList: { statusCodeForPDf: 200, invoicePDF: "http://x/y.pdf" } });
    expect(open).toHaveBeenCalledWith("http://x/y.pdf", "_blank");
    expect(store.dispatched).toContainEqual({ type: "CLEAR_INVOICE_PDF_STATUS_CODE" });
    open.mockRestore();
  });

  it("refreshes the customer after a successful payment", () => {
    const { store } = setup({ invoiceList: { RecordPaymentUpdateStatusCode: 200 } });
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c1" } });
  });
});
