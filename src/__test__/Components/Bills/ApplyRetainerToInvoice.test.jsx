/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import ApplyRetainerToInvoice from "../../../Pages/Bills/ApplyRetainerToInvoice";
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

const retainerInvoice = {
  customerInfo: {
    fullName: "Priya S",
    initials: "PS",
    floorName: "First",
    roomName: "R1",
    bedName: "B1",
  },
  currentInvoiceInfo: { invoiceId: "inv1", invoiceType: "RENT", invoiceNumber: "INV-1", pendingAmount: 1000 },
  advanceInfo: [
    {
      invoiceId: "r1",
      invoiceType: "Advance",
      invoiceNumber: "ADV-1",
      dueDate: "01/01/2025",
      invoiceAmount: 5000,
      availableBalance: 600,
    },
    {
      invoiceId: "r2",
      invoiceType: "Booking",
      invoiceNumber: "BK-1",
      dueDate: "02/01/2025",
      invoiceAmount: 3000,
      availableBalance: 800,
    },
  ],
};

const buildState = ({ Booking = {}, createAccount = {}, hostelId = "h1" } = {}) => ({
  login: { selectedHostel_Id: hostelId },
  createAccount,
  Booking: { getRetainerInvoice: retainerInvoice, ...Booking },
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (props = {}, stateOpts = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <ApplyRetainerToInvoice show handleClose={handleClose} retainerDetails={{ invoiceId: "inv1" }} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const check = (rid) => fireEvent.click(screen.getByTestId(`apply-retainer-to-invoice-checkbox-change-checkbox-${rid}`));
const amountInput = (rid) => screen.getByTestId(`apply-retainer-to-invoice-apply-amount-change-input-${rid}`);
const amount = (rid, v) => fireEvent.change(amountInput(rid), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByTestId("apply-retainer-to-invoice-apply-submit-btn"));
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const totals = () => [
  screen.getByText("Amount Applied").nextSibling.textContent.trim(),
  screen.getByText("Available Balance").nextSibling.textContent.trim(),
];

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ApplyRetainerToInvoice", () => {
  describe("loading and rendering", () => {
    it("loads the retainer invoices for the hostel on mount", () => {
      const { store } = setup();
      expect(store.dispatched).toContainEqual({
        type: "GET_RETAINER_INVOICE_SAGA",
        payload: { hostelId: "h1", invoiceId: "inv1" },
      });
    });

    it("does not load without a selected hostel", () => {
      const { store } = setup({}, { hostelId: "" });
      expect(ofType(store, "GET_RETAINER_INVOICE_SAGA")).toHaveLength(0);
    });

    // Current behaviour: the fetch is dispatched even while hidden (hooks run before `if (!show)`).
    it("renders nothing when hidden but still loads", () => {
      const { store } = setup({ show: false });
      expect(screen.queryByText("Adjust with Retainer Invoice")).not.toBeInTheDocument();
      expect(ofType(store, "GET_RETAINER_INVOICE_SAGA")).toHaveLength(1);
    });

    it("shows the tenant, current invoice and retainer rows", () => {
      setup();
      expect(screen.getByText("Adjust with Retainer Invoice")).toBeInTheDocument();
      expect(screen.getByText("Priya S")).toBeInTheDocument();
      expect(screen.getByText("PS")).toBeInTheDocument();
      expect(screen.getByText("First")).toBeInTheDocument();
      expect(screen.getByText(/R1 -\s*B1/)).toBeInTheDocument();
      expect(screen.getByText(/rent\s+Amount/)).toBeInTheDocument(); // lower-cased, CSS capitalises
      expect(screen.getByText("₹ 1000")).toBeInTheDocument();
      expect(screen.getByText("INV-1")).toBeInTheDocument();
      expect(screen.getByText("ADV-1")).toBeInTheDocument();
      expect(screen.getByText("BK-1")).toBeInTheDocument();
      expect(screen.getByText("₹5000")).toBeInTheDocument();
      expect(screen.getByText("₹600")).toBeInTheDocument();
      expect(screen.getByText("01/01/2025")).toBeInTheDocument();
    });

    it("shows the profile picture when set, 'NA' without initials", () => {
      const { container, unmount } = setup(
        {},
        { Booking: { getRetainerInvoice: { ...retainerInvoice, customerInfo: { profilePic: "https://x/p.png" } } } },
      );
      expect(container.querySelector('img[src="https://x/p.png"]')).not.toBeNull();
      unmount();
      setup({}, { Booking: { getRetainerInvoice: { ...retainerInvoice, customerInfo: {} } } });
      expect(screen.getByText("NA")).toBeInTheDocument();
    });

    it("shows a zero amount and an empty-table message when nothing is loaded", () => {
      setup({}, { Booking: { getRetainerInvoice: undefined } });
      expect(screen.getByText("₹ 0")).toBeInTheDocument();
      // Current behaviour: colSpan is 6 although the table has 7 columns.
      expect(screen.getByText("No pending invoices found")).toHaveAttribute("colspan", "6");
      // Current behaviour: without advanceInfo the reduce yields undefined -> "₹ NaN".
      expect(totals()).toEqual(["₹ 0.00", "₹ NaN"]);
    });

    it("rows start unselected with disabled amount inputs", () => {
      setup();
      expect(screen.getByTestId("apply-retainer-to-invoice-checkbox-change-checkbox-r1")).not.toBeChecked();
      expect(amountInput("r1")).toBeDisabled();
    });
  });

  describe("selecting and amounts", () => {
    it("checking a row enables its input and adds its balance to the available total", () => {
      setup();
      check("r1");
      expect(amountInput("r1")).toBeEnabled();
      expect(amountInput("r2")).toBeDisabled();
      expect(totals()).toEqual(["₹ 0.00", "₹ 600.00"]);
    });

    it("typing an amount updates the totals", () => {
      setup();
      check("r1");
      amount("r1", "250");
      expect(amountInput("r1")).toHaveValue(250);
      expect(totals()).toEqual(["₹ 250.00", "₹ 350.00"]);
    });

    it("typing clears the apply error in the store", () => {
      const { store } = setup();
      check("r1");
      amount("r1", "10");
      expect(store.dispatched).toContainEqual({ type: "REMOVE_ERROR_APPLY_INVOICE" });
    });

    it("rejects decimals with 'Only numbers are allowed'", () => {
      setup();
      check("r1");
      amount("r1", "1.5");
      expect(screen.getByText("Only numbers are allowed")).toBeInTheDocument();
      expect(amountInput("r1")).toHaveValue(null);
    });

    it("caps an amount at the retainer's available balance", () => {
      setup();
      check("r1");
      amount("r1", "900");
      expect(screen.getByText("Cannot exceed invoice balance")).toBeInTheDocument();
      expect(amountInput("r1")).toHaveValue(600);
    });

    it("caps the total at the current invoice's pending amount", () => {
      setup();
      check("r1");
      check("r2");
      amount("r1", "600");
      amount("r2", "700");
      expect(screen.getByText("Total exceeds invoice amount")).toBeInTheDocument();
      expect(amountInput("r2")).toHaveValue(400);
      expect(totals()).toEqual(["₹ 1000.00", "₹ 400.00"]);
    });

    it("clearing an input removes that amount", () => {
      setup();
      check("r1");
      amount("r1", "200");
      amount("r1", "");
      expect(totals()).toEqual(["₹ 0.00", "₹ 600.00"]);
    });

    // Current behaviour: a 0 amount is stored but displayed as an empty input.
    it("a zero amount shows as empty", () => {
      setup();
      check("r1");
      amount("r1", "0");
      expect(amountInput("r1")).toHaveValue(null);
    });

    it("unchecking a row drops its amount", () => {
      setup();
      check("r1");
      amount("r1", "200");
      check("r1");
      expect(amountInput("r1")).toBeDisabled();
      expect(amountInput("r1")).toHaveValue(null);
      expect(totals()).toEqual(["₹ 0.00", "₹ 0.00"]);
    });

    it("an invoice id not in the list is ignored", () => {
      const { store } = setup(
        {},
        {
          Booking: {
            getRetainerInvoice: { ...retainerInvoice, advanceInfo: [{ invoiceId: "r1", availableBalance: 600 }] },
          },
        },
      );
      check("r1");
      amount("r1", "100");
      expect(ofType(store, "REMOVE_ERROR_APPLY_INVOICE").length).toBeGreaterThan(0);
      expect(totals()).toEqual(["₹ 100.00", "₹ 500.00"]);
    });
  });

  describe("submit", () => {
    it("nothing entered -> 'Please enter at least one amount'", () => {
      const { store } = setup();
      submit();
      expect(screen.getByText("Please enter at least one amount")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "REMOVE_ERROR_APPLY_INVOICE" });
      expect(ofType(store, "APPLY_RETAINER_SAGA")).toHaveLength(0);
    });

    it("a total above a since-reduced pending amount -> 'Applied amount exceeds booking amount'", () => {
      const { store } = setup();
      check("r1");
      amount("r1", "500");
      updateState(
        store,
        buildState({
          Booking: {
            getRetainerInvoice: {
              ...retainerInvoice,
              currentInvoiceInfo: { ...retainerInvoice.currentInvoiceInfo, pendingAmount: 300 },
            },
          },
        }),
      );
      submit();
      expect(screen.getByText("Applied amount exceeds booking amount")).toBeInTheDocument();
      expect(ofType(store, "APPLY_RETAINER_SAGA")).toHaveLength(0);
    });

    it("dispatches APPLY_RETAINER_SAGA with the breakup and shows Applying...", () => {
      const { store } = setup();
      check("r1");
      check("r2");
      amount("r1", "600");
      amount("r2", "150");
      submit();
      expect(store.dispatched).toContainEqual({
        type: "APPLY_RETAINER_SAGA",
        payload: {
          hostelId: "h1",
          invoiceId: "inv1",
          appliedAmount: "",
          redeemedOn: "",
          comments: "",
          retainersBreakup: [
            { invoiceId: "r1", amount: 600 },
            { invoiceId: "r2", amount: 150 },
          ],
        },
      });
      const btn = screen.getByTestId("apply-retainer-to-invoice-apply-submit-btn");
      expect(btn).toHaveTextContent("Applying...");
      expect(btn).toBeDisabled();
    });

    // Current behaviour: a 0 entry stays in the breakup sent to the API.
    it("keeps zero entries in the breakup", () => {
      const { store } = setup();
      check("r1");
      check("r2");
      amount("r1", "0");
      amount("r2", "100");
      submit();
      expect(ofType(store, "APPLY_RETAINER_SAGA")[0].payload.retainersBreakup).toEqual([
        { invoiceId: "r1", amount: 0 },
        { invoiceId: "r2", amount: 100 },
      ]);
    });

    it("closes on a 200", () => {
      const { store, handleClose } = setup();
      check("r1");
      amount("r1", "100");
      submit();
      updateState(store, buildState({ Booking: { applyRetainerSuccessCode: 200 } }));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    // Current behaviour: the component never clears applyRetainerSuccessCode, so a
    // stale 200 left in the store closes the drawer as soon as it opens.
    it("a stale 200 closes it on mount", () => {
      const { handleClose } = setup({}, { Booking: { applyRetainerSuccessCode: 200 } });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("shows the server error, re-enables Apply and clears the network error", () => {
      const { store } = setup();
      check("r1");
      amount("r1", "100");
      submit();
      updateState(store, buildState({ Booking: { applyRedeemError: "Retainer already used" } }));
      expect(screen.getByText("Retainer already used")).toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
      const btn = screen.getByTestId("apply-retainer-to-invoice-apply-submit-btn");
      expect(btn).toBeEnabled();
      expect(btn).toHaveTextContent("Apply");
    });

    it("a network error re-enables Apply", () => {
      const { store } = setup();
      check("r1");
      amount("r1", "100");
      submit();
      updateState(store, buildState({ createAccount: { networkError: "Network Error" } }));
      expect(screen.getByTestId("apply-retainer-to-invoice-apply-submit-btn")).toBeEnabled();
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    });
  });

  describe("closing", () => {
    it("the close button and Cancel call handleClose", () => {
      const { handleClose } = setup();
      fireEvent.click(screen.getByTestId("apply-retainer-to-invoice-close-btn"));
      fireEvent.click(screen.getByTestId("apply-retainer-to-invoice-cancel-btn"));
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
