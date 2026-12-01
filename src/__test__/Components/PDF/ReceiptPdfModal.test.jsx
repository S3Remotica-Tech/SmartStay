/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import { permissionState } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

import ReceiptPdfModal from "../../../Pages/PDF/ReceiptPdfModal";

const baseDetails = {
  invoiceNumber: "INV-100",
  invoiceAmount: 12345,
  invoiceDate: "01 Jan 2026",
  hostelId: "hDetail",
  emailId: "pg@x.com",
  mobile: "9876543210",
  countryCode: "91",
  rentalPeriod: "Jan 2026",
  paymentStatus: "Paid",
  configurations: {
    receiptType: "Rent",
    hostelLogo: "https://img/logo.png",
    address: "12 Main Road",
    termAndCondition: "Terms here",
    receiptNotes: "Notes here",
    signatureUrl: "https://img/sign.png",
  },
  stayInfo: { hostelName: "Sunrise PG", floorName: "F1", roomName: "R2", bedName: "B3" },
  customerInfo: {
    fullName: "Ravi Kumar",
    customerMobileNo: "9000000001",
    countryCode: "91",
    fullAddress: "Tenant Addr",
  },
  receiptInfo: {
    receiptId: "rid-1",
    receiptNumber: "RCP-1",
    transactionDate: "02 Jan 2026",
    transactionTime: "10:30 AM",
    transactionId: "TXN-9",
    paidAmount: 12345,
  },
  accountDetails: { bankName: "HDFC" },
};

const makeStore = ({ details = baseDetails, perms, subscription = true, hostelId = "h1", invoice = {}, extra = {} } = {}) => {
  const p = permissionState(
    "Receipt",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...(perms || {}) },
    subscription,
  );
  const dispatched = [];
  const initial = {
    login: { selectedHostel_Id: hostelId },
    InvoiceList: { newReceiptchanges: details, ...invoice },
    UsersList: p.UsersList,
    AssetList: p.AssetList,
    createAccount: {},
    ...extra,
  };
  const store = createStore((state = initial, action) => {
    if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
    if (action.type === "TEST_PATCH") {
      return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
    }
    return state;
  });
  store.dispatched = dispatched;
  return store;
};

const setup = ({ rowData = { transactionId: "t1", paymentStatus: "Paid" }, ...opts } = {}) => {
  const store = makeStore(opts);
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <ReceiptPdfModal rowData={rowData} />
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...utils };
};

const patch = (store, slice, p) =>
  act(() => {
    store.dispatch({ type: "TEST_PATCH", slice, patch: p });
  });
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);

let openSpy;
beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockClear();
  openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ReceiptPdfModal header", () => {
  it("shows invoice number and the row payment status", () => {
    setup();
    expect(screen.getAllByText("INV-100").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Paid").length).toBeGreaterThan(0);
  });

  it("loads the receipts list for the selected hostel on mount", () => {
    const { store } = setup({ hostelId: "h77" });
    expect(ofType(store, "RECEIPTSLIST")).toEqual([{ type: "RECEIPTSLIST", payload: "h77" }]);
  });

  it("does not load the receipts list without a hostel", () => {
    const { store } = setup({ hostelId: null });
    expect(ofType(store, "RECEIPTSLIST")).toHaveLength(0);
  });

  it("close icon navigates back to the receipts list of the hostel", () => {
    setup({ hostelId: "h9" });
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-back-invoice-icon"));
    expect(navigate).toHaveBeenCalledWith("/receipts/h9");
  });

  it("re-renders the preview when rowData changes", () => {
    const store = makeStore();
    const ui = (rowData) => (
      <Provider store={store}>
        <MemoryRouter>
          <ReceiptPdfModal rowData={rowData} />
        </MemoryRouter>
      </Provider>
    );
    const { rerender } = render(ui({ transactionId: "a", paymentStatus: "Paid" }));
    rerender(ui({ transactionId: "b", paymentStatus: "Partial" }));
    expect(screen.getByText("Partial")).toBeInTheDocument();
  });
});

describe("ReceiptPdfModal download", () => {
  it("dispatches RECEIPTPDF with the row transaction id and shows a spinner", () => {
    const { store, container } = setup({ hostelId: "h1" });
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action"));
    expect(ofType(store, "RECEIPTPDF")).toEqual([
      { type: "RECEIPTPDF", payload: { transactionId: "t1", hostelId: "h1" } },
    ]);
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("falls back to receiptInfo.receiptId when the row has no transaction id", () => {
    const { store } = setup({ rowData: { paymentStatus: "Paid" } });
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action"));
    expect(ofType(store, "RECEIPTPDF")[0].payload.transactionId).toBe("rid-1");
  });

  it("does nothing when neither id is available", () => {
    const { store, container } = setup({
      rowData: { paymentStatus: "Paid" },
      details: { ...baseDetails, receiptInfo: { ...baseDetails.receiptInfo, receiptId: undefined } },
    });
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action"));
    expect(ofType(store, "RECEIPTPDF")).toHaveLength(0);
    expect(container.querySelector(".animate-spin")).toBeNull();
  });

  it("is blocked without read permission", () => {
    const { store } = setup({ perms: { canRead: false } });
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action"));
    expect(ofType(store, "RECEIPTPDF")).toHaveLength(0);
    expect(screen.getByTestId("receipt-pdf-modal-action").className).toContain("cursor-not-allowed");
  });

  it("is blocked with an inactive subscription", () => {
    const { store } = setup({ subscription: false });
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action"));
    expect(ofType(store, "RECEIPTPDF")).toHaveLength(0);
  });

  it("opens the returned pdf in a new tab on 200 and clears the status", () => {
    const { store, container } = setup();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action"));
    patch(store, "InvoiceList", { ReceiptPDF: "https://pdf/r.pdf", statusCodeForReceiptPDf: 200 });
    expect(openSpy).toHaveBeenCalledWith("https://pdf/r.pdf", "_blank");
    expect(ofType(store, "CLEAR_RECEIPT_PDF_STATUS_CODE")).toHaveLength(1);
    expect(container.querySelector(".animate-spin")).toBeNull();
  });

  it("ignores non-200 pdf status codes", () => {
    const { store } = setup();
    patch(store, "InvoiceList", { statusCodeForReceiptPDf: 500 });
    expect(openSpy).not.toHaveBeenCalled();
  });

  it.each([
    ["InvoiceList", { pdfErrorMessage: "boom" }],
    ["createAccount", { networkError: "net" }],
    ["InvoiceList", { sharePdfError: "share" }],
  ])("stops the spinner and clears errors on %s %j", (slice, p) => {
    const { store, container } = setup();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action"));
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    patch(store, slice, p);
    expect(container.querySelector(".animate-spin")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(ofType(store, "REMOVE_PDF_ERROR")).toHaveLength(1);
    expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    expect(ofType(store, "REMOVE_SHARE_PDF_ERROR")).toHaveLength(1);
  });
});

describe("ReceiptPdfModal share menu", () => {
  it("toggles the menu with three entries", () => {
    setup();
    expect(screen.queryByTestId("receipt-pdf-modal-action-2-mail")).toBeNull();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
    expect(screen.getByText("Send Mail")).toBeInTheDocument();
    expect(screen.getByText("Send SMS")).toBeInTheDocument();
    expect(screen.getByText("Send Whatsapp")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
    expect(screen.queryByText("Send Mail")).toBeNull();
  });

  it("outside mousedown does NOT close the menu (source bug: modalRef is never attached)", () => {
    setup();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
    fireEvent.mouseDown(document.body);
    expect(screen.getByText("Send Mail")).toBeInTheDocument();
  });

  it("whatsapp dispatches WHATSAPPSHAREPDFRECEIPT, closes menu, shows spinner", () => {
    const { store, container } = setup();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action-2-whatsapp"));
    expect(ofType(store, "WHATSAPPSHAREPDFRECEIPT")).toEqual([
      { type: "WHATSAPPSHAREPDFRECEIPT", payload: { hostelId: "hDetail", transactionId: "rid-1" } },
    ]);
    expect(screen.queryByText("Send Whatsapp")).toBeNull();
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("mail and sms only close the menu (no dispatch)", () => {
    const { store } = setup();
    for (const key of ["mail", "sms"]) {
      fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
      fireEvent.click(screen.getByTestId(`receipt-pdf-modal-action-2-${key}`));
      expect(screen.queryByText("Send Mail")).toBeNull();
    }
    expect(ofType(store, "WHATSAPPSHAREPDFRECEIPT")).toHaveLength(0);
  });

  it("menu items are disabled without permission", () => {
    const { store } = setup({ perms: { canRead: false } });
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
    const item = screen.getByTestId("receipt-pdf-modal-action-2-whatsapp");
    expect(item.className).toContain("cursor-not-allowed");
    fireEvent.mouseEnter(item);
    fireEvent.click(item);
    expect(ofType(store, "WHATSAPPSHAREPDFRECEIPT")).toHaveLength(0);
    expect(screen.getByText("Send Whatsapp")).toBeInTheDocument();
  });

  it("hover highlights an enabled item and unhover resets it", () => {
    setup();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
    const item = screen.getByTestId("receipt-pdf-modal-action-2-sms");
    fireEvent.mouseEnter(item);
    expect(item.className).toContain("bg-[#1E45E1]");
    fireEvent.mouseLeave(item);
    expect(item.className).not.toContain("bg-[#1E45E1]");
  });

  it("stops the spinner and clears the flag when the share succeeds", () => {
    const { store, container } = setup();
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-share-action"));
    fireEvent.click(screen.getByTestId("receipt-pdf-modal-action-2-whatsapp"));
    patch(store, "InvoiceList", { shareReceiptPdfSuccess: 200 });
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(ofType(store, "REMOVE_WHATSAPP_SHARE_PDF_RECEIPT")).toHaveLength(1);
  });
});

describe("ReceiptPdfModal receipt content", () => {
  it("renders business, customer and receipt details", () => {
    setup();
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByText("12 Main Road")).toBeInTheDocument();
    expect(screen.getAllByText("pg@x.com").length).toBe(2);
    expect(screen.getAllByText("+91 9876543210").length).toBe(2);
    expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
    expect(screen.getByText("+91 9000000001")).toBeInTheDocument();
    expect(screen.getByText("Tenant Addr")).toBeInTheDocument();
    expect(screen.getByText(/F1,/)).toBeInTheDocument();
    expect(screen.getByText(/- B3/)).toBeInTheDocument();
    for (const t of ["RCP-1", "02 Jan 2026", "10:30 AM", "HDFC", "TXN-9", "Jan 2026"]) {
      expect(screen.getByText(t)).toBeInTheDocument();
    }
    expect(screen.getByText("Rental Period :")).toBeInTheDocument();
    expect(screen.getByText("Terms here")).toBeInTheDocument();
    expect(screen.getByText("Notes here")).toBeInTheDocument();
    expect(screen.getByAltText("Digital Signature").getAttribute("src")).toBe("https://img/sign.png");
    expect(screen.getByAltText("logo").getAttribute("src")).toBe("https://img/logo.png");
  });

  it("uses fallbacks: default logo, no signature, no rental period, hidden null email/mobile", () => {
    setup({
      details: {
        ...baseDetails,
        emailId: "null",
        mobile: "",
        rentalPeriod: undefined,
        configurations: { ...baseDetails.configurations, hostelLogo: "", signatureUrl: "" },
        customerInfo: { ...baseDetails.customerInfo, customerMobileNo: "undefined" },
        stayInfo: { hostelName: "X", bedName: "B3" },
      },
    });
    expect(screen.getByAltText("logo").getAttribute("src")).toContain("Group_Logo");
    expect(screen.queryByAltText("Digital Signature")).toBeNull();
    expect(screen.queryByText("Rental Period :")).toBeNull();
    expect(screen.queryByText("pg@x.com")).toBeNull();
    expect(screen.queryByText(/\+91 9876543210/)).toBeNull();
    expect(screen.queryByText(/\+91 9000000001/)).toBeNull();
    expect(screen.queryByText(/F1,/)).toBeNull();
  });

  it("renders without any receipt data (defaults to final settlement)", () => {
    setup({ details: null });
    expect(screen.getByText("Final Settlement Receipt")).toBeInTheDocument();
    expect(screen.getByText("TOTAL REFUNDED AMOUNT")).toBeInTheDocument();
    expect(screen.getByText("Zero Rupees Only")).toBeInTheDocument();
  });

  const withType = (receiptType, extra = {}) => ({
    ...baseDetails,
    ...extra,
    configurations: { ...baseDetails.configurations, receiptType },
  });

  it("Rent: title, rent table, payment image", () => {
    setup({ details: withType("Rent") });
    expect(screen.getByText("Rental Receipt")).toBeInTheDocument();
    expect(screen.getByText("INVOICE NO.")).toBeInTheDocument();
    expect(screen.getByText("INV DATE")).toBeInTheDocument();
    expect(screen.getByText("01 Jan 2026")).toBeInTheDocument();
    expect(screen.getAllByText(/₹\s*12,345/).length).toBe(2);
    expect(screen.getByText("TOTAL PAID AMOUNT")).toBeInTheDocument();
    const img = screen.getByAltText("Payment Receipt");
    expect(img.getAttribute("src")).toContain("PaymentReceived");
  });

  it("Booking: title, deposit label, deductions table and booking image", () => {
    setup({ details: withType("Booking") });
    expect(screen.getByText("Booking Receipt", { selector: "h5" })).toBeInTheDocument();
    expect(screen.getAllByText("Security Deposit (Advance)").length).toBe(1);
    expect(screen.getByText("Security Deposit (Advance) - Deductions")).toBeInTheDocument();
    expect(screen.getByText(/Rs\.\s*12,345/)).toBeInTheDocument();
    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.getByAltText("Booking Receipt").getAttribute("src")).toContain("Maskgroup");
  });

  it("Booking refunded uses the cancelled image", () => {
    setup({ details: withType("Booking", { paymentStatus: "Refunded" }) });
    expect(screen.getByAltText("Booking Receipt").getAttribute("src")).toContain("BookingCancelled");
  });

  it("Advance: security deposit title/table; image follows amount sign", () => {
    setup({ details: withType("Advance") });
    expect(screen.getByText("Security Deposit Receipt", { selector: "h5" })).toBeInTheDocument();
    expect(screen.getByText("Security Deposit (Advance)")).toBeInTheDocument();
    expect(screen.getByText("Security Deposit (Advance) - Deductions")).toBeInTheDocument();
    expect(screen.getByAltText("Security Deposit Receipt").getAttribute("src")).toContain("PaymentReceived");
  });

  it("Advance with non-positive amount shows the refund image", () => {
    setup({ details: withType("Advance", { invoiceAmount: 0 }) });
    expect(screen.getByAltText("Security Deposit Receipt").getAttribute("src")).toContain("Refund");
    expect(screen.getByText("TOTAL REFUNDED AMOUNT")).toBeInTheDocument();
  });

  it("Settlement with positive amount: Tenant -> Owner, generic table", () => {
    setup({ details: withType("Settlement") });
    expect(screen.getByText("Final Settlement Receipt", { selector: "h5" })).toBeInTheDocument();
    expect(
      screen.getByText((_, el) => el.tagName === "SPAN" && /^Tenant[ ]*Owner$/.test(el.textContent)),
    ).toBeInTheDocument();
    expect(
      screen.queryByText((_, el) => el.tagName === "SPAN" && /^Owner[ ]*Tenant$/.test(el.textContent)),
    ).toBeNull();
    expect(screen.getByText("S.NO")).toBeInTheDocument();
    expect(screen.getByText("Settlement", { selector: "td" })).toBeInTheDocument();
    expect(screen.getByText(/Rs\.\s*12,345/)).toBeInTheDocument();
  });

  it("Settlement with negative amount: Owner -> Tenant and refund wording", () => {
    setup({ details: withType("Settlement", { invoiceAmount: -500 }) });
    expect(
      screen.getByText((_, el) => el.tagName === "SPAN" && /^Owner[ ]*Tenant$/.test(el.textContent)),
    ).toBeInTheDocument();
    expect(screen.getByText("TOTAL REFUNDED AMOUNT")).toBeInTheDocument();
    expect(screen.getByAltText("Final Settlement Receipt").getAttribute("src")).toContain("Refund");
  });

  it("receipt type config lookup is trimmed/case-insensitive but the title compare is strict", () => {
    setup({ details: withType("  rent ") });
    expect(screen.getByAltText("Payment Receipt")).toBeInTheDocument();
    expect(screen.getByText("Final Settlement Receipt", { selector: "h5" })).toBeInTheDocument();
  });
});

describe("ReceiptPdfModal amount in words", () => {
  const words = (paidAmount) => {
    setup({
      details: { ...baseDetails, receiptInfo: { ...baseDetails.receiptInfo, paidAmount } },
    });
  };

  it.each([
    [0, "Zero Rupees Only"],
    [5, "Five Rupees Only."],
    [19, "Nineteen Rupees Only."],
    [20, "Twenty Rupees Only."],
    [45, "Forty Five Rupees Only."],
    [100, "One Hundred Rupees Only."],
    [1500, "One Thousand Five Hundred Rupees Only."],
    [12345, "Twelve Thousand Three Hundred and Forty Five Rupees Only."],
    [250000, "Two Lakh Fifty Thousand Rupees Only."],
    [12345678, "One Crore Twenty Three Lakh Forty Five Thousand Six Hundred and Seventy Eight Rupees Only."],
    [1000000000, "Overflow"],
  ])("%s -> %s", (amount, text) => {
    words(amount);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("shows the raw paid amount next to the rupee sign", () => {
    words(1500);
    expect(screen.getByText(/₹\s*1500/)).toBeInTheDocument();
  });
});

describe("ReceiptPdfModal preview scaling", () => {
  it("recomputes the zoom from the container width on resize", () => {
    const { container } = setup();
    const preview = container.querySelector(".relative.flex-1");
    Object.defineProperty(preview, "clientWidth", { configurable: true, value: 834 });
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    // (834 - 40) / 794 = 1
    expect(container.querySelector('[style*="scale(1)"]')).toBeInTheDocument();
  });

  it("removes the resize listener on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = setup();
    unmount();
    expect(remove.mock.calls.some(([n]) => n === "resize")).toBe(true);
  });
});
