/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { Routes, Route, useLocation } from "react-router-dom";
import { renderWithStore } from "../../testUtils";

// The PDF card (html2canvas/jsPDF, download/print/share) is stubbed; it only receives rowData.
vi.mock("../../../Pages/PDF/ReceiptPdfModal", () => ({
  default: ({ rowData }) => (
    <div data-testid="receipt-pdf-card">card {rowData ? rowData.transactionId : "none"}</div>
  ),
}));

import ReceiptPdfDetails from "../../../Pages/Receipt/ReceiptPdfDetails";

const scrollIntoView = vi.fn();
beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});

const receipts = [
  {
    transactionId: 101,
    fullName: "Ravi",
    initials: "RV",
    profilePic: "0",
    paidAmount: 1500,
    invoiceNumber: "INV-1",
    invoiceType: "Rent",
    paidAt: "05 Jan 2026",
    paymentStatus: "Paid",
  },
  {
    transactionId: 102,
    fullName: "",
    initials: "MK",
    profilePic: "https://img/p.png",
    paidAmount: 0,
    invoiceNumber: "INV-2",
    invoiceType: "EB",
    paidAt: "06 Jan 2026",
    paymentStatus: "Partial",
  },
];

const buildState = ({ hostelId = "h1", ReceiptList = receipts } = {}) => ({
  login: { selectedHostel_Id: hostelId },
  InvoiceList: { ReceiptList },
});

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

const setup = ({ route = "/receipts/details/101", ...stateOpts } = {}) =>
  renderWithStore(
    <>
      <Routes>
        <Route path="/receipts/details/:receiptId" element={<ReceiptPdfDetails />} />
        <Route path="/receipts/details" element={<ReceiptPdfDetails />} />
      </Routes>
      <LocationProbe />
    </>,
    { preloadedState: buildState(stateOpts), route },
  );

const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const row = (id) => screen.getByTestId(`receipt-pdf-details-selected-invoice-id-action-${id}`);

beforeEach(() => {
  vi.useFakeTimers();
  scrollIntoView.mockClear();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe("ReceiptPdfDetails", () => {
  describe("loading", () => {
    it("loads the receipt from the route param", () => {
      const { store } = setup();
      expect(ofType(store, "RECEIPTPDF_NEWCHANGES")).toEqual([
        { type: "RECEIPTPDF_NEWCHANGES", payload: { hostelId: "h1", transactionId: "101" } },
      ]);
    });

    it("does not load without a receipt id", () => {
      const { store } = setup({ route: "/receipts/details" });
      expect(ofType(store, "RECEIPTPDF_NEWCHANGES")).toHaveLength(0);
    });

    it("does not load without a selected hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(ofType(store, "RECEIPTPDF_NEWCHANGES")).toHaveLength(0);
    });
  });

  describe("list", () => {
    it("renders each receipt with its details", () => {
      setup();
      expect(screen.getByText("Receipts")).toBeInTheDocument();
      const first = row(101);
      expect(first).toHaveTextContent("Ravi");
      expect(first).toHaveTextContent("₹ 1500");
      expect(first).toHaveTextContent("INV-1");
      expect(first).toHaveTextContent("Rent");
      expect(first).toHaveTextContent("05 Jan 2026");
      expect(first).toHaveTextContent("Paid");
      expect(first).toHaveTextContent("RV"); // profilePic "0" -> initials
    });

    it("falls back for missing name/amount and shows the profile picture", () => {
      setup();
      const second = row(102);
      expect(second).toHaveTextContent("Unnamed");
      expect(second).toHaveTextContent("₹ 0");
      expect(second.querySelector("img")).toHaveAttribute("src", "https://img/p.png");
      expect(second).not.toHaveTextContent("MK");
    });

    it("highlights the receipt from the route param", () => {
      setup();
      expect(row(101)).toHaveClass("bg-[#F7F8FC]");
      expect(row(102)).toHaveClass("bg-white");
    });

    it("renders an empty list without receipts", () => {
      const { container } = setup({ ReceiptList: null });
      expect(container.querySelector('[data-testid^="receipt-pdf-details-selected-invoice-id-action-"]')).toBeNull();
      expect(screen.getByTestId("receipt-pdf-card")).toHaveTextContent("card none");
    });

    it("has a disabled search box", () => {
      setup();
      expect(screen.getByTestId("receipt-pdf-details-search-input")).toBeDisabled();
    });
  });

  describe("pdf card", () => {
    it("passes nothing to the card when opened by URL only", () => {
      setup();
      // rowDatas starts as "" so the card gets an empty value until a row is clicked.
      expect(screen.getByTestId("receipt-pdf-card")).toHaveTextContent("card none");
    });

    it("passes the router state row to the card and scrolls it into view", () => {
      setup({ route: { pathname: "/receipts/details/102", state: { rowData: receipts[1] } } });
      expect(screen.getByTestId("receipt-pdf-card")).toHaveTextContent("card 102");
      expect(row(102)).toHaveClass("bg-[#F7F8FC]");
      expect(scrollIntoView).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(100));
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    });
  });

  describe("selecting a receipt", () => {
    it("navigates to the receipt, highlights it and shows it in the card", () => {
      setup();
      fireEvent.click(row(102));
      expect(screen.getByTestId("location")).toHaveTextContent("/receipts/details/102");
      expect(row(102)).toHaveClass("bg-[#F7F8FC]");
      expect(row(101)).toHaveClass("bg-white");
      expect(screen.getByTestId("receipt-pdf-card")).toHaveTextContent("card 102");
    });

    it("loads the clicked receipt twice (click handler + route param effect)", () => {
      const { store } = setup();
      fireEvent.click(row(102));
      const loads = ofType(store, "RECEIPTPDF_NEWCHANGES").slice(1);
      // Possible duplicate API call: both the handler and the receiptId effect dispatch.
      expect(loads).toEqual([
        { type: "RECEIPTPDF_NEWCHANGES", payload: { hostelId: "h1", transactionId: 102 } },
        { type: "RECEIPTPDF_NEWCHANGES", payload: { hostelId: "h1", transactionId: "102" } },
      ]);
    });
  });
});
