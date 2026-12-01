/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const { navigate, params } = vi.hoisted(() => ({ navigate: vi.fn(), params: { current: {} } }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
  useParams: () => params.current,
}));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));

// The PDF pane (download / print / share / record payment live there) is stubbed.
vi.mock("../../../Pages/PDF/BillPDFModalNew", () => ({
  default: ({ rowData, isReportsInvoiceRegisterWay, isTenantWay }) => (
    <div data-testid="bill-pdf-stub">
      {`row:${rowData?.invoiceId ?? "none"}|reports:${String(isReportsInvoiceRegisterWay)}|tenant:${String(isTenantWay)}`}
    </div>
  ),
}));

import { toast } from "react-toastify";
import BillsPdfDetails from "../../../Pages/Bills/BillsPdfDetails";

const bills = [
  {
    invoiceId: 1,
    customerName: "Priya S",
    initials: "PS",
    profilePic: "0",
    invoiceAmount: 5000,
    invoiceNumber: "INV-1",
    invoiceDate: "01/11/2026",
    status: "Pending",
  },
  {
    invoiceId: 2,
    customerName: "Ravi K",
    initials: "RK",
    profilePic: "https://img/ravi.png",
    invoiceAmount: 1200,
    invoiceNumber: "",
    invoiceDate: "02/11/2026",
    status: "Paid",
  },
  { invoiceId: 3, customerName: "C", initials: "C", status: "Partial Payment" },
  { invoiceId: 4, customerName: "D", initials: "D", status: "Refunded" },
  { invoiceId: 5, customerName: "E", initials: "E", status: "Partially Refunded" },
  { invoiceId: 6, customerName: "F", initials: "F", status: "Pending Refund" },
  { invoiceId: 7, customerName: "G", initials: "G", status: "Cancelled" },
  { invoiceId: 8, customerName: "H", initials: "H", status: "Unknown" },
];

const buildState = ({ InvoiceList = {}, login = {}, canWrite = true } = {}) => ({
  ...permissionState("Invoice", {
    canRead: true,
    canWrite,
    canUpdate: true,
    canDelete: true,
  }),
  login: { selectedHostel_Id: 5, ...login },
  InvoiceList: { getAllBillsList: bills, ...InvoiceList },
});

const setup = ({ routeState, invoiceId, ...stateOpts } = {}) => {
  params.current = invoiceId ? { invoiceId } : {};
  return renderWithStore(<BillsPdfDetails />, {
    preloadedState: buildState(stateOpts),
    route: routeState ? { pathname: "/invoice/details", state: routeState } : "/invoice/details",
  });
};

const tid = (id) => screen.getByTestId(id);
const row = (id) => tid(`bills-pdf-details-selected-invoice-id-action-${id}`);
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});
beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  toast.error.mockReset();
  Element.prototype.scrollIntoView.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("BillsPdfDetails", () => {
  describe("initial load", () => {
    it("loads the bill list and the bill from the route param", () => {
      const { store } = setup({ invoiceId: "2" });
      expect(ofType(store, "ALL_BILLS_LIST_SAGA")).toEqual([
        { type: "ALL_BILLS_LIST_SAGA", payload: { hostelId: 5 } },
      ]);
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toEqual([
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 5, invoiceId: "2" } },
      ]);
      expect(ofType(store, "INVOICESLISTFILTER")).toHaveLength(0);
    });

    it("falls back to the route-state rowData invoice id", () => {
      const { store } = setup({ routeState: { rowData: { invoiceId: 3 } } });
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toEqual([
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 5, invoiceId: 3 } },
      ]);
    });

    it("the route param wins over rowData", () => {
      const { store } = setup({ invoiceId: "1", routeState: { rowData: { invoiceId: 3 } } });
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")[0].payload.invoiceId).toBe("1");
    });

    it("loads no bill without an invoice id", () => {
      const { store } = setup();
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toHaveLength(0);
      expect(ofType(store, "ALL_BILLS_LIST_SAGA")).toHaveLength(1);
    });

    it("loads nothing without a hostel", () => {
      const { store } = setup({ invoiceId: "2", login: { selectedHostel_Id: "" } });
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toHaveLength(0);
      expect(ofType(store, "ALL_BILLS_LIST_SAGA")).toHaveLength(0);
    });

    it("coming from the invoice register also loads the invoice filter list", () => {
      const { store } = setup({ invoiceId: "2", routeState: { isReportsInvoiceRegisterWay: true } });
      expect(ofType(store, "INVOICESLISTFILTER")).toEqual([
        { type: "INVOICESLISTFILTER", payload: { hostelId: 5 } },
      ]);
    });

    it("highlights and scrolls to the selected bill after 100ms", () => {
      setup({ invoiceId: "2" });
      expect(row(2).className).toContain("bg-[#F7F8FC]");
      expect(row(1).className).not.toContain("bg-[#F7F8FC]");
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(100));
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "center",
      });
    });
  });

  describe("rendering", () => {
    it("shows the header, search and each bill's details", () => {
      setup();
      expect(screen.getByText("Bills")).toBeInTheDocument();
      expect(tid("bills-pdf-details-search-change-input")).toHaveAttribute("placeholder", "Search...");
      // name appears twice: label + hover tooltip
      expect(screen.getAllByText("Priya S")).toHaveLength(2);
      expect(screen.getByText("₹ 5000")).toBeInTheDocument();
      expect(screen.getByText("INV-1")).toBeInTheDocument();
      expect(screen.getByText("01/11/2026")).toBeInTheDocument();
    });

    it("missing invoice number falls back to 0.00", () => {
      // Suspicious: an amount-style fallback ("0.00") is shown for an empty invoice number.
      setup();
      expect(row(2)).toHaveTextContent("0.00");
    });

    it("shows a profile picture or the initials ('0' means no picture)", () => {
      setup();
      expect(row(1).querySelector("img")).toBeNull();
      expect(row(1)).toHaveTextContent("PS");
      expect(row(2).querySelector("img")).toHaveAttribute("src", "https://img/ravi.png");
    });

    it("renders a badge for every known status and none for unknown ones", () => {
      setup();
      const badge = (id) => row(id).querySelector("span.rounded-full")?.textContent;
      expect(badge(1)).toBe("Pending");
      expect(badge(2)).toBe("Paid");
      expect(badge(3)).toBe("Partial Payment");
      expect(badge(4)).toBe("Refunded");
      expect(badge(5)).toBe("Partially Refunded");
      expect(badge(6)).toBe("Pending Refund");
      expect(badge(7)).toBe("Cancelled");
      expect(badge(8)).toBeUndefined();
    });

    it("shows the empty state when there are no bills", () => {
      setup({ InvoiceList: { getAllBillsList: [] } });
      expect(screen.getByText("No bills available")).toBeInTheDocument();
    });

    it("shows the empty state when the list is missing", () => {
      setup({ InvoiceList: { getAllBillsList: undefined } });
      expect(screen.getByText("No bills available")).toBeInTheDocument();
    });

    it("passes the route-state flags and rowData to the PDF pane", () => {
      setup({
        routeState: { rowData: { invoiceId: 3 }, isReportsInvoiceRegisterWay: true, isTenantWay: false },
      });
      expect(tid("bill-pdf-stub")).toHaveTextContent("row:3|reports:true|tenant:false");
    });

    it("the PDF pane has no rowData by default", () => {
      setup();
      expect(tid("bill-pdf-stub")).toHaveTextContent("row:none|reports:undefined|tenant:undefined");
    });
  });

  describe("selecting a bill", () => {
    it("navigates to the bill, loads it and hands it to the PDF pane", () => {
      vi.setSystemTime(new Date("2026-11-30T10:00:00Z"));
      const { store } = setup();
      fireEvent.click(row(2));
      expect(navigate).toHaveBeenCalledWith("/invoice/details/2", {
        replace: false,
        state: { ts: Date.now() },
      });
      // Suspicious: the click dispatches the load itself; once the URL param
      // changes the param effect dispatches it again (double fetch in the app).
      expect(ofType(store, "GETPARTICULARBILLSDETAILS")).toEqual([
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 5, invoiceId: 2 } },
      ]);
      expect(row(2).className).toContain("bg-[#F7F8FC]");
      expect(tid("bill-pdf-stub")).toHaveTextContent("row:2");
    });

    it("route-state rowData keeps priority over a clicked bill", () => {
      // Suspicious: `rowData || rowDatas` — when the page was opened with
      // rowData, clicking another bill still passes the original rowData.
      setup({ routeState: { rowData: { invoiceId: 3 } } });
      fireEvent.click(row(1));
      expect(tid("bill-pdf-stub")).toHaveTextContent("row:3");
      expect(row(1).className).toContain("bg-[#F7F8FC]");
    });
  });

  describe("create bill", () => {
    it("navigates to /create-invoice", () => {
      const { store } = setup();
      fireEvent.click(tid("bills-pdf-details-manual-show-btn"));
      expect(navigate).toHaveBeenCalledWith("/create-invoice");
      expect(ofType(store, "USERROOMAVAILABLEFALSE")).toHaveLength(1);
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("is disabled without write permission", () => {
      setup({ canWrite: false });
      expect(tid("bills-pdf-details-manual-show-btn")).toBeDisabled();
    });

    it("toasts without a hostel", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      fireEvent.click(tid("bills-pdf-details-manual-show-btn"));
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a hostel before adding bill information.",
        expect.objectContaining({ hideProgressBar: true, autoClose: 1500 }),
      );
      expect(navigate).not.toHaveBeenCalled();
      expect(ofType(store, "USERROOMAVAILABLEFALSE")).toHaveLength(0);
    });
  });

  describe("search", () => {
    it("debounces 500ms and keeps the existing filters", () => {
      const { store } = setup({ InvoiceList: { invoiceFilters: { status: "Paid" } } });
      const input = tid("bills-pdf-details-search-change-input");
      fireEvent.change(input, { target: { value: "Pr" } });
      fireEvent.change(input, { target: { value: " Priya " } });
      expect(input).toHaveValue(" Priya ");
      act(() => vi.advanceTimersByTime(499));
      expect(ofType(store, "ALL_BILLS_LIST_SAGA")).toHaveLength(1);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "ALL_BILLS_LIST_SAGA")).toHaveLength(2);
      expect(ofType(store, "ALL_BILLS_LIST_SAGA")[1]).toEqual({
        type: "ALL_BILLS_LIST_SAGA",
        payload: { hostelId: 5, filters: { status: "Paid", search: "Priya" } },
      });
    });

    it("a blank search sends search undefined", () => {
      const { store } = setup();
      fireEvent.change(tid("bills-pdf-details-search-change-input"), { target: { value: "   " } });
      act(() => vi.advanceTimersByTime(500));
      expect(ofType(store, "ALL_BILLS_LIST_SAGA")[1].payload).toEqual({
        hostelId: 5,
        filters: { search: undefined },
      });
    });
  });
});
