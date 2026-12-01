/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
// Not imported by BookingPdfModal today; mocked so a future import cannot pull in canvas code.
vi.mock("../../../Utils/ExportPdf", () => ({ default: vi.fn(), exportPdf: vi.fn() }));
vi.mock("html2canvas", () => ({ default: vi.fn() }));
vi.mock("jspdf", () => ({ default: vi.fn(), jsPDF: vi.fn() }));

// Child dialogs are stubbed; they expose their props and a close button.
vi.mock("../../../Pages/Bookings/ApplyInvoices", () => ({
  default: ({ show, handleClose, advanceDetails }) => (
    <div data-testid="apply-booking-stub">
      {`show:${String(show)}|adv:${advanceDetails?.invoiceId}`}
      <button data-testid="apply-booking-stub-close" onClick={handleClose}>close</button>
    </div>
  ),
}));
vi.mock("../../../Pages/Bookings/RetainerApplyInvoice", () => ({
  default: ({ show, handleClose, advanceDetails }) => (
    <div data-testid="retainer-apply-stub">
      {`show:${String(show)}|adv:${advanceDetails?.invoiceId}`}
      <button data-testid="retainer-apply-stub-close" onClick={handleClose}>close</button>
    </div>
  ),
}));

import BookingPdfModal from "../../../Pages/Bookings/BookingPdfModal";

const details = (over = {}, info = {}) => ({
  hostelId: 5,
  invoiceId: 77,
  invoiceNumber: "RET-77",
  invoiceDate: "01/11/2026",
  dueDate: "10/11/2026",
  emailId: "pg@example.com",
  mobile: "9876543210",
  countryCode: "91",
  configurations: {
    hostelLogo: "https://img/logo.png",
    address: "12 Main Road, Chennai",
    signatureUrl: "https://img/sign.png",
    termAndCondition: "No refunds",
  },
  stayInfo: { hostelName: "Sunrise PG", floorName: "Floor 1", roomName: "R101", bedName: "B2" },
  customerInfo: {
    fullName: "Priya S",
    customerMobileNo: "9000000001",
    countryCode: "91",
    fullAddress: "45 Lake View",
  },
  accountDetails: {
    accountNo: "123456",
    ifscCode: "IFSC0001",
    bankName: "Axis",
    upiId: "pg@upi",
    qrCode: "https://img/qr.png",
  },
  paymentHistory: [
    { date: "02/11/2026", transactionReferenceId: "TXN-1", bankAccount: "Cash", amount: 2000 },
    { paidDate: "03/11/2026", referenceNumber: "REF-2", bankAccount: "UPI", amount: 500 },
    { bankAccount: "Card", amount: 100 },
  ],
  invoiceInfo: {
    status: "PENDING",
    paymentStatus: "Pending",
    invoiceType: "ADVANCE",
    canRedeem: true,
    invoiceItems: [
      { description: "Advance", amount: 150000 },
      { description: "Misc" },
    ],
    subTotal: 150000,
    totalAmount: 150000,
    paidAmount: 2600,
    discountAmount: 0,
    balanceAmount: 147400,
    detailedDescription: "Booking advance",
    paidBy: "Priya",
    amountSettled: {
      redeemdList: [{ redeemedOn: "05/11/2026", invoiceNo: "INV-9", amount: 700 }],
    },
    ...info,
  },
  ...over,
});

const buildState = ({
  pdf = details(),
  InvoiceList = {},
  Booking = {},
  createAccount = {},
  canUpdateInvoice = true,
  canReadBooking = true,
  subscription = true,
  hostelId = 5,
} = {}) => ({
  login: { selectedHostel_Id: hostelId },
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: [
        { moduleName: "Invoice", canRead: true, canWrite: true, canUpdate: canUpdateInvoice, canDelete: true },
        { moduleName: "Booking", canRead: canReadBooking, canWrite: true, canUpdate: true, canDelete: true },
      ],
    },
  },
  UsersList: { hotelDetailsinPg: { isSubscriptionActive: subscription } },
  InvoiceList: { particularBillsDetails: pdf, ...InvoiceList },
  Booking,
  createAccount,
});

const setup = ({ rowData = "", ...stateOpts } = {}) =>
  renderWithStore(<BookingPdfModal rowData={rowData} />, { preloadedState: buildState(stateOpts) });

// Swap the store state in place (the card reacts to status codes in it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const tid = (id) => screen.getByTestId(id);
const qid = (id) => screen.queryByTestId(id);
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const spinner = (container) => container.querySelector(".animate-spin");
const statusBadge = (container) =>
  container.querySelector("span.rounded-full.text-\\[10px\\]");

let openSpy;
beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("BookingPdfModal", () => {
  describe("rendering", () => {
    it("renders the retainer invoice header, parties and stay details", () => {
      const { store } = setup();
      expect(screen.getAllByText("RET-77")).toHaveLength(2); // header + Invoice :
      expect(screen.getByText("Retainer Invoice")).toBeInTheDocument();
      expect(screen.getByAltText("logo")).toHaveAttribute("src", "https://img/logo.png");
      expect(screen.getAllByText("pg@example.com")).toHaveLength(2); // header + footer
      expect(screen.getAllByText("+91 9876543210")).toHaveLength(2);
      expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
      expect(screen.getByText("12 Main Road, Chennai")).toBeInTheDocument();
      expect(screen.getByText("Priya S")).toBeInTheDocument();
      expect(screen.getByText("+91 9000000001")).toBeInTheDocument();
      expect(screen.getByText("45 Lake View")).toBeInTheDocument();
      expect(screen.getByText(/Floor 1/).textContent).toMatch(/Floor 1\s+R101\s+- B2/);
      expect(screen.getByText("01/11/2026")).toBeInTheDocument();
      expect(screen.getByText("10/11/2026")).toBeInTheDocument();
      // nothing is dispatched on mount
      expect(store.dispatched).toEqual([]);
    });

    it("renders line items with en-IN formatting, but the summary unformatted", () => {
      setup();
      expect(screen.getByText("Advance")).toBeInTheDocument();
      expect(screen.getByText("Advance").nextSibling).toHaveTextContent("₹ 1,50,000");
      expect(screen.getByText("Misc").nextSibling).toHaveTextContent("₹ 0");
      expect(screen.getByText("Total").nextSibling).toHaveTextContent("₹ 1,50,000");
      // Suspicious: Grand Total / Balance Due skip toLocaleString unlike the table rows.
      expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 150000");
      expect(screen.getByText("Payment Made").nextSibling).toHaveTextContent("₹ 2600");
      expect(screen.getByText("Discount Applied").nextSibling).toHaveTextContent("₹ 0");
      expect(screen.getAllByText("Balance Due")[0].nextSibling).toHaveTextContent("₹ 147400");
    });

    it("renders account details, QR, signature, T&C, notes and payer", () => {
      setup();
      expect(screen.getByText("123456")).toBeInTheDocument();
      expect(screen.getByText("IFSC0001")).toBeInTheDocument();
      expect(screen.getByText("Axis")).toBeInTheDocument();
      expect(screen.getByText("pg@upi")).toBeInTheDocument();
      expect(screen.getByAltText("Barcode")).toHaveAttribute("src", "https://img/qr.png");
      expect(screen.getByAltText("Digital Signature")).toHaveAttribute("src", "https://img/sign.png");
      expect(screen.getByText("No refunds")).toBeInTheDocument();
      expect(tid("booking-pdf-modal-description-notes-textarea")).toHaveValue("Booking advance");
      expect(screen.getByText("Received from :").textContent).toContain("Priya");
    });

    it("falls back for missing logo, email 'null', contact, QR, signature and notes", () => {
      const { container } = setup({
        pdf: details(
          {
            emailId: "null",
            mobile: "",
            configurations: {},
            accountDetails: {},
            customerInfo: { fullName: "X", customerMobileNo: "undefined" },
          },
          { detailedDescription: "" },
        ),
      });
      expect(screen.getByAltText("logo")).toHaveStyle({ height: "25px" });
      expect(screen.getByAltText("logo").getAttribute("src")).not.toBe("https://img/logo.png");
      expect(container.textContent).not.toContain("null");
      expect(container.textContent).not.toContain("+undefined");
      expect(screen.queryByAltText("Barcode")).toBeNull();
      expect(screen.queryByAltText("Digital Signature")).toBeNull();
      expect(qid("booking-pdf-modal-description-notes-textarea")).toBeNull();
    });

    it("does not crash before the invoice details have loaded", () => {
      // particularBillsDetails is null until GETPARTICULARBILLSDETAILS returns.
      setup({ pdf: null });
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.queryByText(/Something went wrong/)).toBeNull();
    });

    it("renders with an empty details object", () => {
      const { container } = setup({ pdf: {} });
      expect(statusBadge(container)).toBeNull();
      expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 0");
    });
  });

  describe("status badge", () => {
    const badgeFor = (info) => {
      const { container, unmount } = setup({ pdf: details({}, info) });
      const el = statusBadge(container);
      const out = el ? { text: el.textContent, cls: el.className } : null;
      unmount();
      return out;
    };

    it("maps backend status codes to labels and colours", () => {
      expect(badgeFor({ status: "PENDING", paymentStatus: undefined }).text).toBe("Pending");
      expect(badgeFor({ status: "CANCELLED" }).text).toBe("Cancelled");
      expect(badgeFor({ status: "Cancelled" }).cls).toContain("bg-[#F3F4F6]");
      expect(badgeFor({ status: "PENDING REFUND" }).cls).toContain("bg-[#FFF7ED]");
      expect(badgeFor({ status: "PARTIAL_REFUND" }).text).toBe("Partially Refunded");
      expect(badgeFor({ status: "REFUNDED" }).text).toBe("Refunded");
      expect(badgeFor({ status: "PAID", paymentStatus: "Pending" })).toEqual({
        text: "Paid",
        cls: expect.stringContaining("bg-[#ECFDF5]"),
      });
    });

    it("uses paymentStatus for unmapped statuses and a grey style for unknown labels", () => {
      expect(badgeFor({ status: "OTHER", paymentStatus: "Partial Payment" })).toEqual({
        text: "Partial Payment",
        cls: expect.stringContaining("bg-[#FFF1F1]"),
      });
      expect(badgeFor({ status: "WEIRD", paymentStatus: undefined })).toEqual({
        text: "WEIRD",
        cls: expect.stringContaining("bg-gray-100"),
      });
      expect(badgeFor({ status: undefined, paymentStatus: undefined })).toBeNull();
    });

    it("colours the footer status from paymentStatus", () => {
      const footer = (paymentStatus) => {
        const { unmount } = setup({ pdf: details({}, { status: "X", paymentStatus }) });
        const cls = screen.getByText("Status :").querySelector("span").className;
        unmount();
        return cls;
      };
      expect(footer("Pending")).toContain("text-[#F59E0B]");
      expect(footer("Paid")).toContain("text-[#038C3D]");
      expect(footer("Overdue")).toContain("text-[#DC2626]");
      expect(footer("Other")).toContain("text-[#6B7280]");
    });
  });

  describe("download", () => {
    it("requests the PDF, shows the spinner, then opens it when it arrives", () => {
      const { store, container } = setup({ rowData: 77 });
      expect(spinner(container)).toBeNull();
      fireEvent.click(tid("booking-pdf-modal-download-action"));
      expect(ofType(store, "INVOICEPDF")).toEqual([
        { type: "INVOICEPDF", payload: { hostelId: 5, invoiceId: 77 } },
      ]);
      expect(spinner(container)).not.toBeNull();

      updateState(store, {
        ...buildState(),
        InvoiceList: {
          particularBillsDetails: details(),
          statusCodeForPDf: 200,
          invoicePDF: "https://files/ret-77.pdf",
        },
      });
      expect(openSpy).toHaveBeenCalledWith("https://files/ret-77.pdf", "_blank");
      expect(ofType(store, "CLEAR_INVOICE_PDF_STATUS_CODE")).toHaveLength(1);
      expect(spinner(container)).toBeNull();
    });

    it("falls back to rowData as the hostelId when details lack one", () => {
      // Suspicious: rowData is an invoice id here, yet it is sent as hostelId.
      const { store } = setup({ rowData: 77, pdf: details({ hostelId: undefined }) });
      fireEvent.click(tid("booking-pdf-modal-download-action"));
      expect(ofType(store, "INVOICEPDF")[0].payload).toEqual({ hostelId: 77, invoiceId: 77 });
    });

    it("does nothing without rowData or a hostelId", () => {
      const { store, container } = setup({ pdf: details({ hostelId: undefined }) });
      fireEvent.click(tid("booking-pdf-modal-download-action"));
      expect(store.dispatched).toEqual([]);
      expect(spinner(container)).toBeNull();
    });

    it("a 200 status without a URL neither opens nor clears", () => {
      const { store } = setup({
        InvoiceList: { statusCodeForPDf: 200, invoicePDF: "" },
      });
      expect(openSpy).not.toHaveBeenCalled();
      expect(ofType(store, "CLEAR_INVOICE_PDF_STATUS_CODE")).toHaveLength(0);
    });

    it("a network error hides the spinner and clears the error after 300ms", () => {
      const { store, container } = setup({ rowData: 77 });
      fireEvent.click(tid("booking-pdf-modal-download-action"));
      updateState(store, { ...buildState(), createAccount: { networkError: "Network down" } });
      expect(spinner(container)).toBeNull();
      act(() => vi.advanceTimersByTime(299));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });

  describe("share", () => {
    it("toggles the share menu", () => {
      setup();
      expect(qid("booking-pdf-modal-action-mail")).toBeNull();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      expect(tid("booking-pdf-modal-action-mail")).toHaveTextContent("Send Mail");
      expect(tid("booking-pdf-modal-action-sms")).toHaveTextContent("Send SMS");
      expect(tid("booking-pdf-modal-action-whatsapp")).toHaveTextContent("Send Whatsapp");
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      expect(qid("booking-pdf-modal-action-mail")).toBeNull();
    });

    it("WhatsApp requests the share PDF and shows the spinner; success clears it after 100ms", () => {
      const { store, container } = setup();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.click(tid("booking-pdf-modal-action-whatsapp"));
      expect(store.dispatched).toEqual([
        { type: "REMOVE_SHARE_PDF_ERROR" },
        { type: "GETSHAREPDF", payload: { hostelId: 5, invoiceId: 77 } },
      ]);
      expect(qid("booking-pdf-modal-action-mail")).toBeNull();
      expect(spinner(container)).not.toBeNull();

      updateState(store, {
        ...buildState(),
        InvoiceList: { particularBillsDetails: details(), sharePdfSuccess: true },
      });
      expect(spinner(container)).toBeNull();
      act(() => vi.advanceTimersByTime(99));
      expect(ofType(store, "REMOVE_GET_SHARE_PDF")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "REMOVE_GET_SHARE_PDF")).toHaveLength(1);
    });

    it("a share error hides the spinner", () => {
      const { store, container } = setup();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.click(tid("booking-pdf-modal-action-whatsapp"));
      updateState(store, {
        ...buildState(),
        InvoiceList: { particularBillsDetails: details(), sharePdfError: "failed" },
      });
      expect(spinner(container)).toBeNull();
    });

    it("Mail and SMS only clear the share error and close the menu", () => {
      // Suspicious: Send Mail / Send SMS have no implementation.
      const { store, container } = setup();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.click(tid("booking-pdf-modal-action-mail"));
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.click(tid("booking-pdf-modal-action-sms"));
      expect(store.dispatched).toEqual([
        { type: "REMOVE_SHARE_PDF_ERROR" },
        { type: "REMOVE_SHARE_PDF_ERROR" },
      ]);
      expect(spinner(container)).toBeNull();
      expect(qid("booking-pdf-modal-action-mail")).toBeNull();
    });

    it("highlights a menu item on hover", () => {
      setup();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.mouseEnter(tid("booking-pdf-modal-action-sms"));
      expect(tid("booking-pdf-modal-action-sms").className).toContain("bg-[#1E45E1]");
      fireEvent.mouseLeave(tid("booking-pdf-modal-action-sms"));
      expect(tid("booking-pdf-modal-action-sms").className).toContain("bg-white");
    });

    it.each([
      ["no subscription", { subscription: false }],
      ["no Booking read permission", { canReadBooking: false }],
    ])("menu items are disabled with %s", (_label, opts) => {
      const { store } = setup(opts);
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      const wa = tid("booking-pdf-modal-action-whatsapp");
      expect(wa.className).toContain("cursor-not-allowed");
      fireEvent.click(wa);
      expect(store.dispatched).toEqual([]);
      expect(tid("booking-pdf-modal-action-whatsapp")).toBeInTheDocument();
    });

    it("mousedown outside closes the menu", () => {
      setup();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.mouseDown(document.body);
      expect(qid("booking-pdf-modal-action-mail")).toBeNull();
    });

    it("mousedown on a menu item other than the last counts as outside", () => {
      // Suspicious: the single modalRef is attached to every menu item, so it ends up on
      // the last one (WhatsApp); pressing Mail/SMS closes the menu on mousedown.
      setup();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.mouseDown(tid("booking-pdf-modal-action-whatsapp"));
      expect(tid("booking-pdf-modal-action-whatsapp")).toBeInTheDocument();
      fireEvent.mouseDown(tid("booking-pdf-modal-action-mail"));
      expect(qid("booking-pdf-modal-action-mail")).toBeNull();
    });
  });

  describe("close", () => {
    it("navigates back to the retainer invoice list", () => {
      setup({ hostelId: 9 });
      fireEvent.click(tid("booking-pdf-modal-back-invoice-icon"));
      expect(navigate).toHaveBeenCalledWith("/retainer-invoice/9");
    });
  });

  describe("payments panel", () => {
    it("is closed initially and opens on Payments Made with the history table", () => {
      setup();
      expect(screen.queryByText("REF NO")).toBeNull();
      expect(tid("booking-pdf-modal-payments-made-action").className).toContain("text-[#1E45E1]");
      fireEvent.click(tid("booking-pdf-modal-payments-made-action"));
      expect(screen.getByText("REF NO")).toBeInTheDocument();
      expect(screen.getByText("TXN-1")).toBeInTheDocument();
      expect(screen.getByText("02/11/2026")).toBeInTheDocument();
      expect(screen.getByText("REF-2")).toBeInTheDocument();
      expect(screen.getByText("03/11/2026")).toBeInTheDocument();
      expect(screen.getByText("Card").parentElement).toHaveTextContent("--Card₹100● Paid");
      expect(screen.getByText("₹2000")).toBeInTheDocument();
      expect(screen.getAllByText("● Paid")).toHaveLength(3);
      expect(screen.getByText("₹147400")).toBeInTheDocument();
    });

    it("hides the history table when there are no payments but keeps the balance", () => {
      setup({ pdf: details({ paymentHistory: [] }) });
      fireEvent.click(tid("booking-pdf-modal-payments-made-action"));
      expect(screen.queryByText("REF NO")).toBeNull();
      expect(screen.getByText("₹147400")).toBeInTheDocument();
    });

    it("the adjusted-invoices tab lists redemptions from amountSettled", () => {
      setup();
      fireEvent.click(tid("booking-pdf-modal-retainer-adjusted-invoices-action"));
      expect(tid("booking-pdf-modal-retainer-adjusted-invoices-action").className).toContain(
        "text-[#1E45E1]",
      );
      expect(screen.getByText("AMOUNT APPLIED")).toBeInTheDocument();
      expect(screen.getByText("INV-9")).toBeInTheDocument();
      expect(screen.getByText("05/11/2026")).toBeInTheDocument();
      expect(screen.getByText("700")).toBeInTheDocument();
      expect(screen.queryByText("REF NO")).toBeNull();
    });

    it("falls back to retainerApplied redemptions, '-' placeholders and No Data Found", () => {
      const { unmount } = setup({
        pdf: details({}, { amountSettled: undefined, retainerApplied: { redeemdList: [{ amount: 50 }] } }),
      });
      fireEvent.click(tid("booking-pdf-modal-retainer-adjusted-invoices-action"));
      expect(screen.getByText("50").parentElement).toHaveTextContent("--50");
      unmount();

      setup({ pdf: details({}, { amountSettled: undefined }) });
      fireEvent.click(tid("booking-pdf-modal-retainer-adjusted-invoices-action"));
      expect(screen.getByText("No Data Found")).toBeInTheDocument();
    });

    it("the arrow toggles the panel", () => {
      setup();
      fireEvent.click(tid("booking-pdf-modal-is-open-payment-icon-2"));
      expect(screen.getByText("REF NO")).toBeInTheDocument();
      fireEvent.click(tid("booking-pdf-modal-is-open-payment-icon"));
      expect(screen.queryByText("REF NO")).toBeNull();
      expect(tid("booking-pdf-modal-is-open-payment-icon-2")).toBeInTheDocument();
    });

    it("the arrow also closes the share menu", () => {
      setup();
      fireEvent.click(tid("booking-pdf-modal-share-action"));
      fireEvent.click(tid("booking-pdf-modal-is-open-payment-icon-2"));
      expect(qid("booking-pdf-modal-action-mail")).toBeNull();
    });
  });

  describe("apply to invoices", () => {
    it("an ADVANCE invoice opens ApplyBookingModal with the details and closes it", () => {
      setup();
      expect(qid("booking-pdf-modal-apply-to-invoices-btn-2")).toBeNull();
      expect(qid("apply-booking-stub")).toBeNull();
      fireEvent.click(tid("booking-pdf-modal-apply-to-invoices-btn"));
      expect(tid("apply-booking-stub")).toHaveTextContent("show:true|adv:77");
      expect(qid("retainer-apply-stub")).toBeNull();
      fireEvent.click(tid("apply-booking-stub-close"));
      expect(qid("apply-booking-stub")).toBeNull();
    });

    it("other invoice types open RetainerApplyInvoice with the details and close it", () => {
      setup({ pdf: details({}, { invoiceType: "BOOKING" }) });
      expect(qid("booking-pdf-modal-apply-to-invoices-btn")).toBeNull();
      fireEvent.click(tid("booking-pdf-modal-apply-to-invoices-btn-2"));
      expect(tid("retainer-apply-stub")).toHaveTextContent("show:true|adv:77");
      expect(qid("apply-booking-stub")).toBeNull();
      fireEvent.click(tid("retainer-apply-stub-close"));
      expect(qid("retainer-apply-stub")).toBeNull();
    });

    it.each([
      ["redeem is not available", { pdf: details({}, { canRedeem: false }) }],
      ["no Invoice update permission", { canUpdateInvoice: false }],
      ["no subscription", { subscription: false }],
    ])("the button is disabled when %s", (_label, opts) => {
      // Note: gated by the "Invoice" module permission, not "Booking".
      setup(opts);
      expect(tid("booking-pdf-modal-apply-to-invoices-btn")).toBeDisabled();
      fireEvent.click(tid("booking-pdf-modal-apply-to-invoices-btn"));
      expect(qid("apply-booking-stub")).toBeNull();
    });

    it("a 201 apply result reloads the invoice and clears the apply status", () => {
      const { store } = setup({ hostelId: 9 });
      updateState(store, {
        ...buildState({ hostelId: 9 }),
        Booking: { applyinvoiceSuccessCode: 201 },
      });
      expect(store.dispatched).toEqual([
        { type: "GETPARTICULARBILLSDETAILS", payload: { hostelId: 9, invoiceId: 77 } },
        { type: "REMOVE_APPLY_INVOICE_REDUCER" },
      ]);
    });

    it("other apply status codes are ignored", () => {
      const { store } = setup({ Booking: { applyinvoiceSuccessCode: 200 } });
      expect(store.dispatched).toEqual([]);
    });
  });
});
