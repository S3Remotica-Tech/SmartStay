/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { Routes, Route, useLocation } from "react-router-dom";
import { renderWithStore } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));

// The retainer-invoice PDF pane is stubbed; it only receives rowData.
vi.mock("../../../Pages/Bookings/BookingPdfModal", () => ({
  default: ({ rowData }) => (
    <div data-testid="booking-pdf-stub">{`row:${rowData === "" ? "empty" : String(rowData)}`}</div>
  ),
}));

import BookingsPdfDetails from "../../../Pages/Bookings/BookingsPdfDetails";

const retainers = [
  {
    invoiceId: 11,
    customerName: "Priya S",
    initials: "PS",
    profilePic: "0",
    invoiceAmount: 5000,
    invoiceNumber: "RET-1",
    invoiceDate: "01/11/2026",
    status: "Pending",
  },
  {
    invoiceId: 12,
    customerName: "Ravi K",
    initials: "RK",
    profilePic: "https://img/ravi.png",
    invoiceAmount: 1200,
    invoiceNumber: "",
    invoiceDate: "",
    status: "Paid",
  },
  { invoiceId: 13, customerName: "C", status: "Partial Payment" },
  { invoiceId: 14, customerName: "D", initials: "D", status: "Refunded" },
  { invoiceId: 15, customerName: "E", initials: "E", status: "Partially Refunded" },
  { invoiceId: 16, customerName: "F", initials: "F", status: "Pending Refund" },
  { invoiceId: 17, customerName: "G", initials: "G", status: "Cancelled" },
  { invoiceId: 18, customerName: "H", initials: "H", status: "Unknown" },
  { invoiceId: 19, customerName: "I", initials: "I" },
];

const buildState = ({ hostelId = 5, list = retainers } = {}) => ({
  login: { selectedHostel_Id: hostelId },
  Booking: { getAllRetainerList: list },
});

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="location">{`${loc.pathname}|${JSON.stringify(loc.state)}`}</div>;
}

const setup = ({ route = "/retainer-invoice/details/12", ...stateOpts } = {}) =>
  renderWithStore(
    <>
      <Routes>
        <Route path="/retainer-invoice/details/:invoiceId" element={<BookingsPdfDetails />} />
        <Route path="/retainer-invoice/details" element={<BookingsPdfDetails />} />
      </Routes>
      <LocationProbe />
    </>,
    { preloadedState: buildState(stateOpts), route },
  );

const tid = (id) => screen.getByTestId(id);
const row = (id) => tid(`bookings-pdf-details-selected-invoice-id-action-${id}`);
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const SELECTED = "bg-[#F7F8FC]";

const scrollIntoView = vi.fn();
beforeAll(() => {
  Element.prototype.scrollIntoView = scrollIntoView;
});
beforeEach(() => {
  vi.useFakeTimers();
  scrollIntoView.mockClear();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe("BookingsPdfDetails", () => {
  describe("initial load", () => {
    it("loads the retainer list and the invoice from the route param", () => {
      const { store } = setup();
      expect(ofType(store, "ALL_RETAINER_INVOICE_SAGA")).toEqual([
        { type: "ALL_RETAINER_INVOICE_SAGA", payload: { hostelId: 5 } },
      ]);
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toEqual([
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 5, invoiceId: "12" } },
      ]);
    });

    it("loads no invoice without an invoice id", () => {
      const { store } = setup({ route: "/retainer-invoice/details" });
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toHaveLength(0);
      expect(ofType(store, "ALL_RETAINER_INVOICE_SAGA")).toHaveLength(1);
    });

    it("loads nothing without a hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(store.dispatched).toEqual([]);
    });

    it("falls back to route-state rowData.invoiceId when there is no param", () => {
      const { store } = setup({
        route: { pathname: "/retainer-invoice/details", state: { rowData: { invoiceId: 13 } } },
      });
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toEqual([
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 5, invoiceId: 13 } },
      ]);
    });

    it("the route param wins over rowData.invoiceId", () => {
      const { store } = setup({
        route: { pathname: "/retainer-invoice/details/11", state: { rowData: { invoiceId: 13 } } },
      });
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")[0].payload.invoiceId).toBe("11");
    });

    it("an id-valued rowData highlights and scrolls but is not loaded", () => {
      // Suspicious: rowData is used as an id for highlight/scroll (selectedInvoiceId,
      // invoiceRefs[rowData]) but as an object for loading (rowData?.invoiceId), so a
      // plain id in route state never triggers GETPARTICULARBILLSDETAILS.
      const { store } = setup({
        route: { pathname: "/retainer-invoice/details", state: { rowData: 13 } },
      });
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toHaveLength(0);
      expect(row(13).className).toContain(SELECTED);
      expect(scrollIntoView).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(100));
      expect(scrollIntoView).toHaveBeenCalledTimes(1);
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
    });

    it("an object rowData is loaded but never highlighted", () => {
      // Suspicious: selectedInvoiceId becomes the object, String(obj) never matches a row id.
      setup({
        route: { pathname: "/retainer-invoice/details", state: { rowData: { invoiceId: 13 } } },
      });
      expect(row(13).className).not.toContain(SELECTED);
      act(() => vi.advanceTimersByTime(100));
      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("highlights the invoice from the route param without scrolling", () => {
      setup();
      expect(row(12).className).toContain(SELECTED);
      expect(row(11).className).toContain("bg-white");
      act(() => vi.advanceTimersByTime(100));
      expect(scrollIntoView).not.toHaveBeenCalled();
    });
  });

  describe("rendering", () => {
    it("shows the header, search box and each retainer's details", () => {
      setup();
      expect(screen.getByText("Retainer Invoice")).toBeInTheDocument();
      expect(tid("bookings-pdf-details-search-change-input")).toHaveAttribute("placeholder", "Search...");
      const first = row(11);
      // name appears twice: label + hover tooltip
      expect(screen.getAllByText("Priya S")).toHaveLength(2);
      expect(first).toHaveTextContent("₹ 5000");
      expect(first).toHaveTextContent("RET-1");
      expect(first).toHaveTextContent("01/11/2026");
      expect(first).toHaveTextContent("PS");
      expect(first.querySelector("img")).toBeNull();
    });

    it("shows the profile picture, '-' for a missing number and hides an empty date", () => {
      setup();
      const second = row(12);
      expect(second.querySelector("img")).toHaveAttribute("src", "https://img/ravi.png");
      expect(second).not.toHaveTextContent("RK");
      expect(second).toHaveTextContent("-");
    });

    it("falls back to NA initials", () => {
      setup();
      expect(row(13)).toHaveTextContent("NA");
    });

    it("renders a badge for every known status and none for unknown/missing ones", () => {
      setup();
      const badge = (id) => row(id).querySelector("span.rounded-full")?.textContent;
      expect(badge(11)).toBe("Pending");
      expect(badge(12)).toBe("Paid");
      expect(badge(13)).toBe("Partial Payment");
      expect(badge(14)).toBe("Refunded");
      expect(badge(15)).toBe("Partially Refunded");
      expect(badge(16)).toBe("Pending Refund");
      expect(badge(17)).toBe("Cancelled");
      expect(badge(18)).toBeUndefined();
      expect(badge(19)).toBeUndefined();
    });

    it("shows the empty state when the list is empty", () => {
      // Suspicious: the retainer-invoice page says "No Bills available".
      setup({ list: [] });
      expect(screen.getByText("No Bills available")).toBeInTheDocument();
    });

    it("shows the empty state when the list is missing", () => {
      setup({ list: null });
      expect(screen.getByText("No Bills available")).toBeInTheDocument();
    });

    it("the PDF pane gets an empty rowData when opened by URL only", () => {
      setup();
      expect(tid("booking-pdf-stub")).toHaveTextContent("row:empty");
    });

    it("the PDF pane gets the route-state rowData", () => {
      setup({ route: { pathname: "/retainer-invoice/details", state: { rowData: 13 } } });
      expect(tid("booking-pdf-stub")).toHaveTextContent("row:13");
    });
  });

  describe("selecting a retainer", () => {
    it("navigates to it, highlights it and hands its id to the PDF pane", () => {
      vi.setSystemTime(new Date("2026-11-30T10:00:00Z"));
      setup();
      fireEvent.click(row(11));
      expect(tid("location")).toHaveTextContent(
        `/retainer-invoice/details/11|{"ts":${Date.now()}}`,
      );
      expect(row(11).className).toContain(SELECTED);
      expect(row(12).className).toContain("bg-white");
      expect(tid("booking-pdf-stub")).toHaveTextContent("row:11");
    });

    it("loads the clicked invoice twice (click handler + route param effect)", () => {
      const { store } = setup();
      fireEvent.click(row(11));
      // Suspicious: duplicate API call — the handler dispatches with the numeric id and
      // the invoiceId param effect dispatches again with the string id.
      expect(ofType(store, "GETPARTICULARBILLSDETAILS").slice(1)).toEqual([
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 5, invoiceId: 11 } },
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 5, invoiceId: "11" } },
      ]);
      expect(ofType(store, "ALL_RETAINER_INVOICE_SAGA")).toHaveLength(1);
    });

    it("without a hostel the click navigates but loads nothing", () => {
      const { store } = setup({ hostelId: "" });
      fireEvent.click(row(11));
      expect(tid("location")).toHaveTextContent("/retainer-invoice/details/11");
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toHaveLength(0);
    });
  });

  describe("search", () => {
    it("dispatches immediately on every keystroke with a trimmed searchKey", () => {
      const { store } = setup();
      const input = tid("bookings-pdf-details-search-change-input");
      fireEvent.change(input, { target: { value: " Pri " } });
      expect(input).toHaveValue(" Pri ");
      expect(ofType(store, "ALL_RETAINER_INVOICE_SAGA")[1]).toEqual({
        type: "ALL_RETAINER_INVOICE_SAGA",
        payload: { hostelId: 5, filters: { searchKey: "Pri" } },
      });
      fireEvent.change(input, { target: { value: " Priya" } });
      expect(ofType(store, "ALL_RETAINER_INVOICE_SAGA")).toHaveLength(3);
    });

    it("a blank search sends searchKey undefined", () => {
      const { store } = setup();
      fireEvent.change(tid("bookings-pdf-details-search-change-input"), { target: { value: "   " } });
      expect(ofType(store, "ALL_RETAINER_INVOICE_SAGA")[1].payload).toEqual({
        hostelId: 5,
        filters: { searchKey: undefined },
      });
    });

    it("searches even without a hostel", () => {
      // Suspicious: no hostel guard (and no debounce) in handleSearchChange.
      const { store } = setup({ hostelId: "" });
      fireEvent.change(tid("bookings-pdf-details-search-change-input"), { target: { value: "a" } });
      expect(ofType(store, "ALL_RETAINER_INVOICE_SAGA")).toEqual([
        { type: "ALL_RETAINER_INVOICE_SAGA", payload: { hostelId: "", filters: { searchKey: "a" } } },
      ]);
    });
  });
});
