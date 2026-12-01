/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal()),
  useNavigate: () => navigate,
}));

// Children are stubbed: they show what they received and expose handleClose.
vi.mock("../../../Pages/Bills/ApplyRetainerToInvoice", () => ({
  default: ({ show, handleClose, retainerDetails }) => (
    <div data-testid="retainer-stub">
      retainer {String(show)} {retainerDetails?.invoiceId}
      <button onClick={handleClose}>close-retainer</button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/RefundAmount", () => ({
  default: ({ show, handleClose, refundDetails }) => (
    <div data-testid="refund-stub">
      refund {String(show)} {refundDetails?.invoiceId}
      <button onClick={handleClose}>close-refund</button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/UnPaidInvoice", () => ({
  default: ({ show, handleClose, selectedInvoice }) => (
    <div data-testid="unpaid-stub">
      unpaid {String(show)} {selectedInvoice?.invoiceId}
      <button onClick={handleClose}>close-unpaid</button>
    </div>
  ),
}));
vi.mock("../../../Pages/PDF/DiscountInvoice", () => ({
  default: ({ show, handleClose, discountDetails }) => (
    <div data-testid="discount-stub">
      discount {String(show)} {discountDetails?.invoiceId}
      <button onClick={handleClose}>close-discount</button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bookings/ApplyInvoices", () => ({
  default: ({ show, handleClose, advanceDetails, label }) => (
    <div data-testid="apply-booking-stub">
      apply {String(show)} {advanceDetails?.invoiceId} {label}
      <button onClick={handleClose}>close-apply</button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bills/ApplyAdvance", () => ({
  default: () => <div data-testid="apply-advance-stub" />,
}));
vi.mock("../../../Pages/Bills/InvoiceWriteOff", () => ({
  default: () => <div data-testid="write-off-stub" />,
}));

import InvoiceTable from "../../../Pages/Bills/InvoicelistTable";

beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
});

const baseItem = {
  invoiceId: "inv1",
  invoiceNumber: "INV-001",
  fullName: "Priya S",
  initials: "PS",
  profilePic: null,
  customerId: "c1",
  hostelId: "h1",
  invoiceType: "Rent",
  invoiceMode: "Auto",
  invoiceDate: "01/01/2025",
  dueDate: "05/01/2025",
  invoiceAmount: 125000,
  dueAmount: 5000,
  paymentStatus: "Pending",
  canEdit: true,
  canRedeem: false,
  canApplyFromAdvance: true,
  canUnpaid: false,
  isDiscounted: false,
  isInvoicesApplied: false,
};

const buildState = ({ perms = {}, subscription = true, InvoiceList = {}, UsersList = {} } = {}) => {
  const p = permissionState(
    "Invoice",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscription,
  );
  return {
    login: { selectedHostel_Id: "h1" },
    InvoiceList: { ...InvoiceList },
    UsersList: { ...p.UsersList, ...UsersList },
    AssetList: p.AssetList,
    createAccount: {},
  };
};

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (itemOverrides = {}, stateOpts = {}) => {
  const handlers = {
    OnHandleshowform: vi.fn(),
    OnHandleshowEditform: vi.fn(),
    OnHandleshowInvoicePdf: vi.fn(),
    OnHandleshowDeleteform: vi.fn(),
    DisplayInvoice: vi.fn(),
  };
  const item = { ...baseItem, ...itemOverrides };
  const utils = renderWithStore(
    <table>
      <tbody>
        <InvoiceTable item={item} index={0} isScrolling={false} {...handlers} />
      </tbody>
    </table>,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, ...handlers, item };
};

const id = (name) => screen.getByTestId(`invoicelist-table-${name}-inv1`);
const q = (name) => screen.queryByTestId(`invoicelist-table-${name}-inv1`);
const openMenu = () => fireEvent.click(id("icon"));
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);

beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  // propTypes declare `item` as func; stub divs inside <tbody> warn about nesting.
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("InvoicelistTable row", () => {
  describe("cells", () => {
    it("renders invoice number, tenant, type, dates and amounts", () => {
      setup();
      expect(id("action")).toHaveTextContent("INV-001");
      expect(screen.getAllByText("Priya S")).toHaveLength(2); // name + hover tooltip
      expect(screen.getByText("PS")).toBeInTheDocument();
      expect(screen.getByText("Rent")).toBeInTheDocument();
      expect(screen.getByText("Auto")).toBeInTheDocument(); // invoiceMode tooltip
      expect(screen.getByText("01/01/2025")).toBeInTheDocument();
      expect(screen.getByText("05/01/2025")).toBeInTheDocument();
      expect(screen.getByText("₹1,25,000")).toBeInTheDocument();
      expect(screen.getByText("₹5,000")).toBeInTheDocument();
    });

    // Current behaviour: a missing invoice number is shown as "0.00".
    it("shows '0.00' when the invoice number is null or empty", () => {
      setup({ invoiceNumber: null });
      expect(id("action")).toHaveTextContent("0.00");
    });

    it("shows the profile picture when set and '-' when there are no initials", () => {
      const { container, unmount } = setup({ profilePic: "https://x/p.png" });
      expect(container.querySelector('img[src="https://x/p.png"]')).not.toBeNull();
      unmount();
      setup({ initials: "" });
      expect(screen.getByText("-")).toBeInTheDocument();
    });

    it("shows the manual icon only for manual invoices", () => {
      const { container, unmount } = setup();
      const autoSvgs = container.querySelectorAll("td:nth-child(3) svg").length;
      unmount();
      const manual = setup({ invoiceMode: "Manual" });
      expect(manual.container.querySelectorAll("td:nth-child(3) svg").length).toBe(autoSvgs + 1);
    });

    it("shows discount and adjusted sub-lines", () => {
      setup({
        isDiscounted: true,
        discountAmount: 1500,
        isInvoicesApplied: true,
        invoicesApplied: { amountApplied: 2500 },
      });
      expect(screen.getByText(/Discount ₹\s*1,500/)).toBeInTheDocument();
      expect(screen.getByText(/Adjusted ₹\s*2,500/)).toBeInTheDocument();
    });

    it("treats missing amounts as zero", () => {
      setup({ invoiceAmount: undefined, dueAmount: null });
      expect(screen.getAllByText("₹0")).toHaveLength(2);
    });

    it.each(["Pending", "Partial Payment", "Paid", "Refunded", "Partially Refunded", "Pending Refund", "Cancelled"])(
      "shows a badge for %s",
      (status) => {
        setup({ paymentStatus: status });
        expect(screen.getByText(status)).toBeInTheDocument();
      },
    );

    it("shows no badge for an unknown status", () => {
      setup({ paymentStatus: "Weird" });
      expect(screen.queryByText("Weird")).not.toBeInTheDocument();
    });
  });

  describe("navigation", () => {
    it("clicking the invoice number opens the invoice details", () => {
      setup();
      fireEvent.click(id("action"));
      expect(navigate).toHaveBeenCalledWith("/invoice/details/inv1", {
        replace: false,
        state: { rowData: expect.objectContaining({ invoiceId: "inv1" }), ts: expect.any(Number) },
      });
    });

    it("clicking the tenant loads the customer and navigates to the details page on 200", () => {
      const { store } = setup();
      fireEvent.click(id("action-2"));
      expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c1" } });
      expect(navigate).not.toHaveBeenCalled();
      updateState(
        store,
        buildState({
          UsersList: {
            CustomerdetailsgetStatuscode: 200,
            customerdetails: { customerId: "c1", customerCurrentStatus: "CHECK_IN" },
          },
        }),
      );
      expect(navigate).toHaveBeenCalledWith("/tenant/details/c1", {
        state: { customerId: "c1", IsOverView: true, totriggerBillTap: false, isBillWay: true },
      });
      expect(ofType(store, "CLEAR_CUSTOMER_DETAILS")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(500));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_CUSTOMER_DETAILS" });
    });

    it("a vacated tenant goes to the checkout details page", () => {
      const { store } = setup();
      fireEvent.click(id("action-2"));
      updateState(
        store,
        buildState({
          UsersList: {
            CustomerdetailsgetStatuscode: 200,
            customerdetails: { customerId: "c1", customerCurrentStatus: "VACATED" },
          },
        }),
      );
      expect(navigate).toHaveBeenCalledWith("/tenant/checkout/details/c1", { state: { isBillWay: true } });
    });

    it("a customer-details 200 without a tenant click does not navigate", () => {
      const { store } = setup();
      updateState(
        store,
        buildState({ UsersList: { CustomerdetailsgetStatuscode: 200, customerdetails: { customerId: "c1" } } }),
      );
      expect(navigate).not.toHaveBeenCalled();
    });

    // Current behaviour: a stale 200 already in the store navigates immediately on the click.
    it("navigates straight away when a 200 is already in the store", () => {
      setup(
        {},
        { UsersList: { CustomerdetailsgetStatuscode: 200, customerdetails: { customerId: "old" } } },
      );
      fireEvent.click(id("action-2"));
      expect(navigate).toHaveBeenCalledWith("/tenant/details/old", expect.anything());
    });
  });

  describe("action menu", () => {
    it("opens from the dots and toggles closed", () => {
      setup();
      expect(q("download-action")).not.toBeInTheDocument();
      openMenu();
      expect(id("download-action")).toBeInTheDocument();
      openMenu();
      expect(q("download-action")).not.toBeInTheDocument();
    });

    it("closes on an outside click, but not on a click inside", () => {
      setup();
      openMenu();
      fireEvent.mouseDown(id("download-action"));
      expect(id("download-action")).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(q("download-action")).not.toBeInTheDocument();
    });

    it("closes on scroll and resize", () => {
      setup();
      openMenu();
      fireEvent.scroll(window);
      expect(q("download-action")).not.toBeInTheDocument();
      openMenu();
      fireEvent(window, new Event("resize"));
      expect(q("download-action")).not.toBeInTheDocument();
    });

    it("pending rent invoice: Edit, Adjust with Retainer, Make Discount, Download, Record Payment, Delete", () => {
      setup();
      openMenu();
      expect(id("edit-btn")).toBeInTheDocument();
      expect(id("adjust-with-retainer-btn")).toBeInTheDocument();
      expect(id("make-discount-btn")).toBeInTheDocument();
      expect(id("download-action")).toBeInTheDocument();
      expect(id("record-payment-action")).toBeInTheDocument();
      expect(id("delete-action")).toBeInTheDocument();
      expect(q("apply-to-invoices-btn")).not.toBeInTheDocument();
      expect(q("unpaid-btn")).not.toBeInTheDocument();
      expect(q("refund-amount-action")).not.toBeInTheDocument();
    });

    it("hides Edit when canEdit is false", () => {
      setup({ canEdit: false });
      openMenu();
      expect(q("edit-btn")).not.toBeInTheDocument();
    });

    it("canRedeem shows 'Apply to Invoices' instead of 'Adjust with Retainer'", () => {
      setup({ canRedeem: true });
      openMenu();
      expect(id("apply-to-invoices-btn")).toBeInTheDocument();
      expect(q("adjust-with-retainer-btn")).not.toBeInTheDocument();
    });

    // Current behaviour: every non-redeemable invoice lists "Adjust with Retainer",
    // only disabled when canApplyFromAdvance is false.
    it("'Adjust with Retainer' is disabled without canApplyFromAdvance", () => {
      setup({ canApplyFromAdvance: false });
      openMenu();
      expect(id("adjust-with-retainer-btn")).toBeDisabled();
    });

    it("canUnpaid shows Unpaid", () => {
      setup({ canUnpaid: true });
      openMenu();
      expect(id("unpaid-btn")).toBeInTheDocument();
    });

    it.each([
      ["already discounted", { isDiscounted: true }],
      ["not pending", { paymentStatus: "Partial Payment" }],
      ["zero amount", { invoiceAmount: 0 }],
      ["other invoice type", { invoiceType: "EB" }],
    ])("no Make Discount when %s", (_label, overrides) => {
      setup(overrides);
      openMenu();
      expect(q("make-discount-btn")).not.toBeInTheDocument();
    });

    it.each(["Settlement", "Reassign-Rent"])("Make Discount is offered for %s", (type) => {
      setup({ invoiceType: type });
      openMenu();
      expect(id("make-discount-btn")).toBeInTheDocument();
    });

    it.each([
      ["paid", { paymentStatus: "Paid" }],
      ["cancelled", { paymentStatus: "Cancelled" }],
      ["no due amount", { dueAmount: 0 }],
      ["negative amount", { invoiceAmount: -500 }],
    ])("no Record Payment when %s", (_label, overrides) => {
      setup(overrides);
      openMenu();
      expect(q("record-payment-action")).not.toBeInTheDocument();
    });

    it("a negative invoice offers Refund Amount", () => {
      setup({ invoiceAmount: -500, paymentStatus: "Pending Refund" });
      openMenu();
      expect(id("refund-amount-action")).toBeInTheDocument();
    });

    it.each(["Refunded", "Cancelled"])("no Refund Amount when %s", (status) => {
      setup({ invoiceAmount: -500, paymentStatus: status });
      openMenu();
      expect(q("refund-amount-action")).not.toBeInTheDocument();
    });

    it.each(["Paid", "Cancelled"])("no Delete when %s", (status) => {
      setup({ paymentStatus: status });
      openMenu();
      expect(q("delete-action")).not.toBeInTheDocument();
    });
  });

  describe("menu actions", () => {
    it("Edit passes the item and closes the menu", () => {
      const { OnHandleshowEditform, item } = setup();
      openMenu();
      fireEvent.click(id("edit-btn"));
      expect(OnHandleshowEditform).toHaveBeenCalledWith(item);
      expect(q("download-action")).not.toBeInTheDocument();
    });

    it("Download passes the item", () => {
      const { OnHandleshowInvoicePdf, item } = setup();
      openMenu();
      fireEvent.click(id("download-action"));
      expect(OnHandleshowInvoicePdf).toHaveBeenCalledWith(item);
      expect(q("download-action")).not.toBeInTheDocument();
    });

    // Record Payment and Delete hand over the whole props object, not the item.
    it("Record Payment passes the row props", () => {
      const { OnHandleshowform, item } = setup();
      openMenu();
      fireEvent.click(id("record-payment-action"));
      expect(OnHandleshowform).toHaveBeenCalledWith(expect.objectContaining({ item, index: 0 }));
      expect(q("download-action")).not.toBeInTheDocument();
    });

    it("Delete passes the row props", () => {
      const { OnHandleshowDeleteform, item } = setup();
      openMenu();
      fireEvent.click(id("delete-action"));
      expect(OnHandleshowDeleteform).toHaveBeenCalledWith(expect.objectContaining({ item }));
    });

    it("Adjust with Retainer opens ApplyRetainerToInvoice with the item", () => {
      setup();
      openMenu();
      fireEvent.click(id("adjust-with-retainer-btn"));
      expect(screen.getByTestId("retainer-stub")).toHaveTextContent("retainer true inv1");
      expect(q("download-action")).not.toBeInTheDocument();
      fireEvent.click(screen.getByText("close-retainer"));
      expect(screen.queryByTestId("retainer-stub")).not.toBeInTheDocument();
    });

    it("Apply to Invoices opens the booking apply modal with label 'Advance'", () => {
      setup({ canRedeem: true });
      openMenu();
      fireEvent.click(id("apply-to-invoices-btn"));
      expect(screen.getByTestId("apply-booking-stub")).toHaveTextContent("apply true inv1 Advance");
      fireEvent.click(screen.getByText("close-apply"));
      expect(screen.queryByTestId("apply-booking-stub")).not.toBeInTheDocument();
    });

    it("Unpaid opens UnPaidInvoice with the item", () => {
      setup({ canUnpaid: true });
      openMenu();
      fireEvent.click(id("unpaid-btn"));
      expect(screen.getByTestId("unpaid-stub")).toHaveTextContent("unpaid true inv1");
      fireEvent.click(screen.getByText("close-unpaid"));
      expect(screen.queryByTestId("unpaid-stub")).not.toBeInTheDocument();
    });

    it("Make Discount opens DiscountInvoice and closes it on a 200", () => {
      const { store } = setup();
      openMenu();
      fireEvent.click(id("make-discount-btn"));
      expect(screen.getByTestId("discount-stub")).toHaveTextContent("discount true inv1");
      updateState(store, buildState({ InvoiceList: { makeInvoiceDiscountStatus: 200 } }));
      expect(screen.queryByTestId("discount-stub")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(0));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_INVOICE_DISCOUNT_REDUCER" });
    });

    it("DiscountInvoice closes from its handleClose", () => {
      setup();
      openMenu();
      fireEvent.click(id("make-discount-btn"));
      fireEvent.click(screen.getByText("close-discount"));
      expect(screen.queryByTestId("discount-stub")).not.toBeInTheDocument();
    });

    it("Refund Amount opens RefundAmount and a refund 200 closes it", () => {
      const { store } = setup({ invoiceAmount: -500, paymentStatus: "Pending Refund" });
      openMenu();
      fireEvent.click(id("refund-amount-action"));
      expect(screen.getByTestId("refund-stub")).toHaveTextContent("refund true inv1");
      updateState(store, buildState({ InvoiceList: { createRefundStatusCode: 200 } }));
      expect(screen.queryByTestId("refund-stub")).not.toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "REMOVE_CREATE_REFUND" });
    });

    it("RefundAmount closes from its handleClose", () => {
      setup({ invoiceAmount: -500, paymentStatus: "Pending Refund" });
      openMenu();
      fireEvent.click(id("refund-amount-action"));
      fireEvent.click(screen.getByText("close-refund"));
      expect(screen.queryByTestId("refund-stub")).not.toBeInTheDocument();
    });

    // Current behaviour: every mounted row clears the refund status on a 200,
    // even when its own refund form was never opened.
    it("clears REMOVE_CREATE_REFUND even without an open refund form", () => {
      const { store } = setup();
      updateState(store, buildState({ InvoiceList: { createRefundStatusCode: 200 } }));
      expect(ofType(store, "REMOVE_CREATE_REFUND")).toHaveLength(1);
    });
  });

  describe("permissions", () => {
    it("without update permission Edit, Unpaid, Make Discount and Apply are disabled", () => {
      const { OnHandleshowEditform } = setup({ canUnpaid: true }, { perms: { canUpdate: false } });
      openMenu();
      expect(id("edit-btn")).toBeDisabled();
      expect(id("unpaid-btn")).toBeDisabled();
      expect(id("make-discount-btn")).toBeDisabled();
      expect(id("adjust-with-retainer-btn")).toBeDisabled();
      fireEvent.click(id("edit-btn"));
      fireEvent.click(id("unpaid-btn"));
      expect(OnHandleshowEditform).not.toHaveBeenCalled();
      expect(screen.queryByTestId("unpaid-stub")).not.toBeInTheDocument();
    });

    it("without update permission 'Apply to Invoices' is disabled", () => {
      setup({ canRedeem: true }, { perms: { canUpdate: false } });
      openMenu();
      expect(id("apply-to-invoices-btn")).toBeDisabled();
    });

    it("without write permission Record Payment and Refund do nothing (menu stays open)", () => {
      const { OnHandleshowform } = setup({}, { perms: { canWrite: false } });
      openMenu();
      fireEvent.click(id("record-payment-action"));
      expect(OnHandleshowform).not.toHaveBeenCalled();
      expect(id("download-action")).toBeInTheDocument();
    });

    it("without write permission Refund Amount does nothing", () => {
      setup({ invoiceAmount: -500, paymentStatus: "Pending Refund" }, { perms: { canWrite: false } });
      openMenu();
      fireEvent.click(id("refund-amount-action"));
      expect(screen.queryByTestId("refund-stub")).not.toBeInTheDocument();
    });

    it("without delete permission Delete does nothing", () => {
      const { OnHandleshowDeleteform } = setup({}, { perms: { canDelete: false } });
      openMenu();
      fireEvent.click(id("delete-action"));
      expect(OnHandleshowDeleteform).not.toHaveBeenCalled();
    });

    it("without read permission Download does nothing", () => {
      const { OnHandleshowInvoicePdf } = setup({}, { perms: { canRead: false } });
      openMenu();
      fireEvent.click(id("download-action"));
      expect(OnHandleshowInvoicePdf).not.toHaveBeenCalled();
    });

    it("an inactive subscription blocks Download and every write action", () => {
      const { OnHandleshowInvoicePdf, OnHandleshowform, OnHandleshowDeleteform } = setup({}, { subscription: false });
      openMenu();
      expect(id("edit-btn")).toBeDisabled();
      fireEvent.click(id("download-action"));
      fireEvent.click(id("record-payment-action"));
      fireEvent.click(id("delete-action"));
      expect(OnHandleshowInvoicePdf).not.toHaveBeenCalled();
      expect(OnHandleshowform).not.toHaveBeenCalled();
      expect(OnHandleshowDeleteform).not.toHaveBeenCalled();
    });
  });
});
