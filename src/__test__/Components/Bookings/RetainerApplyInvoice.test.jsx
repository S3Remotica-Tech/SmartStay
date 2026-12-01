/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import RetainerApplyInvoice from "../../../Pages/Bookings/RetainerApplyInvoice";
import { renderWithStore } from "../../testUtils";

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

const initializeRedeem = {
  customerInfo: {
    fullName: "Priya S",
    initials: "PS",
    floorName: "First",
    roomName: "R1",
    bedName: "B1",
  },
  advanceInfo: { advanceInvoiceNumber: "ADV-9", advanceBalanceAmount: 5000 },
  listInvoices: [
    { invoiceId: "i1", invoiceNumber: "INV-1", invoiceType: "Rent", dueDate: "01/11/2026", pendingAmount: 3000 },
    { invoiceId: "i2", invoiceNumber: "INV-2", invoiceType: "EB", dueDate: "05/11/2026", pendingAmount: 2500 },
  ],
};

const buildState = ({ Booking = {}, createAccount = {}, hostelId = "h1" } = {}) => ({
  login: { selectedHostel_Id: hostelId },
  createAccount,
  Booking: { initializeRedeem, ...Booking },
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

// Props as passed by Booking.jsx, BookingPdfModal.jsx and TenantRetainerInvoice.jsx:
// show, handleClose, advanceDetails (the advance/retainer invoice row).
const setup = (props = {}, stateOpts = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <RetainerApplyInvoice show handleClose={handleClose} advanceDetails={{ invoiceId: "adv1" }} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const input = (i) => screen.getByTestId(`retainer-apply-invoice-apply-amount-change-input-${i}`);
const amount = (i, v) => fireEvent.change(input(i), { target: { value: v } });
const submitBtn = () => screen.getByTestId("retainer-apply-invoice-apply-submit-btn");
const submit = () => fireEvent.click(submitBtn());
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const totals = () => [
  screen.getByText("Amount Applied").nextSibling.textContent.trim(),
  screen.getByText("Available Balance").nextSibling.textContent.trim(),
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("RetainerApplyInvoice", () => {
  describe("loading and rendering", () => {
    it("initialises the redeem for the hostel and advance invoice on mount", () => {
      const { store } = setup();
      expect(store.dispatched).toContainEqual({
        type: "REDEEM_ADVANCE_INITIALIZE_SAGA",
        payload: { hostelId: "h1", advanceInvoiceId: "adv1" },
      });
    });

    it("does not initialise without a selected hostel", () => {
      const { store } = setup({}, { hostelId: "" });
      expect(ofType(store, "REDEEM_ADVANCE_INITIALIZE_SAGA")).toHaveLength(0);
    });

    // Current behaviour: no advanceDetails still dispatches, with an undefined id.
    it("dispatches with an undefined advance id when advanceDetails is missing", () => {
      const { store } = setup({ advanceDetails: undefined });
      expect(ofType(store, "REDEEM_ADVANCE_INITIALIZE_SAGA")[0].payload).toEqual({
        hostelId: "h1",
        advanceInvoiceId: undefined,
      });
    });

    // Current behaviour: hooks run before `if (!show)`, so it loads while hidden.
    it("renders nothing when hidden but still initialises", () => {
      const { store } = setup({ show: false });
      expect(screen.queryByText("Apply Retainer to Invoice")).not.toBeInTheDocument();
      expect(ofType(store, "REDEEM_ADVANCE_INITIALIZE_SAGA")).toHaveLength(1);
    });

    it("shows the tenant, retainer amount and pending invoices", () => {
      setup();
      expect(screen.getByText("Apply Retainer to Invoice")).toBeInTheDocument();
      expect(screen.getByText("Priya S")).toBeInTheDocument();
      expect(screen.getByText("PS")).toBeInTheDocument();
      expect(screen.getByText("First")).toBeInTheDocument();
      expect(screen.getByText(/R1 -\s*B1/)).toBeInTheDocument();
      expect(screen.getByText("ADV-9")).toBeInTheDocument();
      expect(screen.getByText("₹ 5,000")).toBeInTheDocument();
      expect(screen.getByText("INV-1")).toBeInTheDocument();
      expect(screen.getByText("INV-2")).toBeInTheDocument();
      expect(screen.getByText("Rent")).toBeInTheDocument();
      expect(screen.getByText("01/11/2026")).toBeInTheDocument();
      expect(screen.getByText("₹3000")).toBeInTheDocument();
      expect(screen.getByText("₹2500")).toBeInTheDocument();
      expect(totals()).toEqual(["₹ 0.00", "₹ 5000.00"]);
      expect(input(0)).toHaveValue(null);
    });

    it("shows the profile picture when set, 'NA' without initials", () => {
      const { container, unmount } = setup(
        {},
        { Booking: { initializeRedeem: { ...initializeRedeem, customerInfo: { profilePic: "https://x/p.png" } } } },
      );
      expect(container.querySelector('img[src="https://x/p.png"]')).not.toBeNull();
      unmount();
      setup({}, { Booking: { initializeRedeem: { ...initializeRedeem, customerInfo: {} } } });
      expect(screen.getByText("NA")).toBeInTheDocument();
    });

    it("shows zero amounts and an empty-table message when nothing is loaded", () => {
      setup({}, { Booking: { initializeRedeem: undefined } });
      expect(screen.getByText("₹ 0")).toBeInTheDocument();
      // Current behaviour: colSpan 6 although the table has 5 columns.
      expect(screen.getByText("No pending invoices found")).toHaveAttribute("colspan", "6");
      expect(totals()).toEqual(["₹ 0.00", "₹ 0.00"]);
    });

    // The breakdown block (Advance/Rent/EB/Booking/General) is unreachable: its toggle
    // button is commented out and showRetainerBreakdown is never set to true.
    it("never shows the retainer breakdown", () => {
      setup();
      expect(screen.queryByText("General")).not.toBeInTheDocument();
    });
  });

  describe("amounts", () => {
    it("typing an amount updates the totals and clears the apply error", () => {
      const { store } = setup();
      amount(0, "1200");
      expect(input(0)).toHaveValue(1200);
      expect(totals()).toEqual(["₹ 1200.00", "₹ 3800.00"]);
      expect(store.dispatched).toContainEqual({ type: "REMOVE_ERROR_APPLY_INVOICE" });
    });

    it("rejects decimals with 'Only numbers are allowed'", () => {
      setup();
      amount(0, "1.5");
      expect(screen.getByText("Only numbers are allowed")).toBeInTheDocument();
      expect(input(0)).toHaveValue(null);
    });

    it("caps an amount at the invoice's pending amount", () => {
      setup();
      amount(0, "4000");
      expect(screen.getByText("Cannot exceed invoice balance")).toBeInTheDocument();
      expect(input(0)).toHaveValue(3000);
    });

    // Message text has a double space in source: "Total exceeds retainer  amount".
    it("caps the total at the retainer balance", () => {
      setup();
      amount(0, "3000");
      amount(1, "2500");
      expect(screen.getByText("Total exceeds retainer amount")).toBeInTheDocument();
      expect(input(1)).toHaveValue(2000);
      expect(totals()).toEqual(["₹ 5000.00", "₹ 0.00"]);
    });

    it("typing again clears the previous error", () => {
      setup();
      amount(0, "1.5");
      amount(0, "10");
      expect(screen.queryByText("Only numbers are allowed")).not.toBeInTheDocument();
    });

    it("re-typing an amount replaces it", () => {
      setup();
      amount(0, "100");
      amount(0, "300");
      expect(totals()).toEqual(["₹ 300.00", "₹ 4700.00"]);
    });

    it("clearing an input removes that amount", () => {
      setup();
      amount(0, "200");
      amount(0, "");
      expect(totals()).toEqual(["₹ 0.00", "₹ 5000.00"]);
    });

    // Current behaviour: a 0 amount is stored but displayed as an empty input.
    it("a zero amount shows as empty", () => {
      setup();
      amount(0, "0");
      expect(input(0)).toHaveValue(null);
    });
  });

  describe("submit", () => {
    it("nothing entered -> 'Please enter at least one amount'", () => {
      const { store } = setup();
      submit();
      expect(screen.getByText("Please enter at least one amount")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "REMOVE_ERROR_APPLY_INVOICE" });
      expect(ofType(store, "APPLY_INVOICE_SAGA")).toHaveLength(0);
    });

    it("a total above a since-reduced balance -> 'Applied amount exceeds booking amount'", () => {
      const { store } = setup();
      amount(0, "1000");
      updateState(
        store,
        buildState({
          Booking: {
            initializeRedeem: {
              ...initializeRedeem,
              advanceInfo: { ...initializeRedeem.advanceInfo, advanceBalanceAmount: 500 },
            },
          },
        }),
      );
      submit();
      expect(screen.getByText("Applied amount exceeds booking amount")).toBeInTheDocument();
      expect(ofType(store, "APPLY_INVOICE_SAGA")).toHaveLength(0);
    });

    it("dispatches APPLY_INVOICE_SAGA with the list items and shows Applying...", () => {
      const { store } = setup();
      amount(0, "1000");
      amount(1, "500");
      submit();
      expect(store.dispatched).toContainEqual({
        type: "APPLY_INVOICE_SAGA",
        payload: {
          hostelId: "h1",
          invoiceId: "adv1",
          listItems: [
            { invoiceId: "i1", amount: 1000 },
            { invoiceId: "i2", amount: 500 },
          ],
        },
      });
      expect(submitBtn()).toHaveTextContent("Applying...");
      expect(submitBtn()).toBeDisabled();
    });

    // Current behaviour: a 0 entry stays in the list sent to the API.
    it("keeps zero entries in the list items", () => {
      const { store } = setup();
      amount(0, "0");
      amount(1, "100");
      submit();
      expect(ofType(store, "APPLY_INVOICE_SAGA")[0].payload.listItems).toEqual([
        { invoiceId: "i1", amount: 0 },
        { invoiceId: "i2", amount: 100 },
      ]);
    });

    it("closes on a 201", () => {
      const { store, handleClose } = setup();
      amount(0, "100");
      submit();
      updateState(store, buildState({ Booking: { applyinvoiceSuccessCode: 201 } }));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("does not close on a 200", () => {
      const { store, handleClose } = setup();
      updateState(store, buildState({ Booking: { applyinvoiceSuccessCode: 200 } }));
      expect(handleClose).not.toHaveBeenCalled();
    });

    // Current behaviour: applyinvoiceSuccessCode is never cleared here, so a stale
    // 201 left in the store closes the drawer as soon as it opens.
    it("a stale 201 closes it on mount", () => {
      const { handleClose } = setup({}, { Booking: { applyinvoiceSuccessCode: 201 } });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("shows the server error, re-enables Apply and clears the network error", () => {
      const { store } = setup();
      amount(0, "100");
      submit();
      updateState(store, buildState({ Booking: { applyRedeemError: "Invoice already paid" } }));
      expect(screen.getByText("Invoice already paid")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
      expect(submitBtn()).toBeEnabled();
      expect(submitBtn()).toHaveTextContent("Apply");
    });

    it("a network error re-enables Apply", () => {
      const { store } = setup();
      amount(0, "100");
      submit();
      updateState(store, buildState({ createAccount: { networkError: "Network Error" } }));
      expect(submitBtn()).toBeEnabled();
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    });
  });

  describe("closing", () => {
    it("the close button and Cancel call handleClose", () => {
      const { handleClose } = setup();
      fireEvent.click(screen.getByTestId("retainer-apply-invoice-close-btn"));
      fireEvent.click(screen.getByTestId("retainer-apply-invoice-cancel-btn"));
      expect(handleClose).toHaveBeenCalledTimes(2);
    });

    it("unmounting clears the apply error", () => {
      const { store, unmount } = setup();
      const before = ofType(store, "REMOVE_ERROR_APPLY_INVOICE").length;
      unmount();
      expect(ofType(store, "REMOVE_ERROR_APPLY_INVOICE")).toHaveLength(before + 1);
    });
  });
});
