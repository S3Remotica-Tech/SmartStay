/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

const pdfMocks = vi.hoisted(() => ({
  html2canvas: vi.fn(),
  save: vi.fn(),
}));

vi.mock("html2canvas", () => ({ default: pdfMocks.html2canvas }));
vi.mock("jspdf", () => ({
  default: vi.fn(() => ({ addImage: vi.fn(), addPage: vi.fn(), save: pdfMocks.save })),
}));

import BookingInvoice from "../../../Pages/Bookings/BookingInvoice";

// Shape of state.InvoiceList.particularBillsDetails (the only store data the screen reads).
const baseDetails = {
  invoiceNumber: "INV-101",
  invoiceDate: "01/11/2026",
  dueDate: "05/11/2026",
  emailId: "pg@example.com",
  mobile: "9000000000",
  countryCode: "91",
  invoiceType: "RENT",
  configurations: {
    templateColor: "#FF0000",
    hostelLogo: "https://cdn/logo.png",
    address: "12 Main Road, Chennai",
    invoiceType: "Rent",
    termAndCondition: "No refunds",
    signatureUrl: "https://cdn/sign.png",
  },
  stayInfo: { hostelName: "Sunrise PG", floorName: "Floor 1", roomName: "R1", bedName: "B1" },
  customerInfo: {
    fullName: "Asha",
    customerMobileNo: "9876543210",
    countryCode: "91",
    fullAddress: "5 Lake View",
    joiningDate: "01/10/2026",
  },
  invoiceInfo: {
    invoicePeriod: "Nov 2026",
    invoiceItems: [
      { invoiceNo: "R-1", description: "Room Rent", amount: 12000 },
      { invoiceNo: "E-1", description: "EB Charges", amount: "500" },
    ],
    subTotal: 12500,
    taxAmount: 0,
    taxPercentage: 0,
    totalAmount: 12500,
    paidAmount: 2500,
    balanceAmount: 10000,
    listDeductions: [],
  },
  accountDetails: {
    accountNo: "1234567890",
    ifscCode: "SBIN0001",
    bankName: "SBI",
    upiId: "pg@upi",
    qrCode: "https://cdn/qr.png",
  },
};

const withDetails = (over = {}) => ({
  ...baseDetails,
  ...over,
  configurations: { ...baseDetails.configurations, ...(over.configurations || {}) },
  invoiceInfo: { ...baseDetails.invoiceInfo, ...(over.invoiceInfo || {}) },
});

const setup = ({ details = baseDetails, props = {}, state } = {}) => {
  const handleClosed = vi.fn();
  const utils = renderWithStore(
    <BookingInvoice rowData={{ paymentStatus: "Paid" }} handleClosed={handleClosed} {...props} />,
    { preloadedState: state ?? { InvoiceList: { particularBillsDetails: details } } },
  );
  return { ...utils, handleClosed };
};

let errorSpy;
beforeEach(() => {
  pdfMocks.html2canvas.mockReset();
  pdfMocks.save.mockReset();
  // rowData's propType is declared as func (see report), so an object prop warns; keep output quiet.
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errorSpy.mockRestore();
});

describe("BookingInvoice - header", () => {
  it("dispatches nothing on mount or interaction (pure view of the store)", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("booking-invoice-share-action"));
    fireEvent.click(screen.getByTestId("booking-invoice-menu-click-action-whatsapp"));
    expect(store.dispatched).toEqual([]);
  });

  it("shows the invoice number in the header and the details block", () => {
    setup();
    expect(screen.getAllByText("INV-101")).toHaveLength(2);
  });

  it("shows Paid unless rowData.paymentStatus is Pending", () => {
    setup();
    expect(screen.getByText("Paid")).toBeInTheDocument();
    expect(screen.queryByText("Unpaid")).not.toBeInTheDocument();
  });

  it("shows Unpaid for a Pending row", () => {
    setup({ props: { rowData: { paymentStatus: "Pending" } } });
    expect(screen.getByText("Unpaid")).toBeInTheDocument();
    expect(screen.queryByText("Paid")).not.toBeInTheDocument();
  });

  it("shows Paid when no rowData is passed (how Booking.jsx renders it)", () => {
    // Suspicious: Booking.jsx renders <BookingInvoice /> without rowData, so the badge is always "Paid".
    setup({ props: { rowData: undefined } });
    expect(screen.getByText("Paid")).toBeInTheDocument();
  });

  it("calls handleClosed from the close icon", () => {
    const { handleClosed } = setup();
    fireEvent.click(screen.getByTestId("booking-invoice-back-invoice-icon"));
    expect(handleClosed).toHaveBeenCalledTimes(1);
  });
});

describe("BookingInvoice - share menu", () => {
  it("toggles the share menu with the three options", () => {
    setup();
    expect(screen.queryByText("Send Mail")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("booking-invoice-share-action"));
    expect(screen.getByText("Send Mail")).toBeInTheDocument();
    expect(screen.getByText("Send SMS")).toBeInTheDocument();
    expect(screen.getByText("Send Whatsapp")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("booking-invoice-share-action"));
    expect(screen.queryByText("Send Mail")).not.toBeInTheDocument();
  });

  it.each(["mail", "sms", "whatsapp"])("closes the menu after choosing %s (no action wired)", (key) => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("booking-invoice-share-action"));
    fireEvent.click(screen.getByTestId(`booking-invoice-menu-click-action-${key}`));
    expect(screen.queryByText("Send Mail")).not.toBeInTheDocument();
    // Suspicious: every share option is a no-op (whatsapp body commented out).
    expect(store.dispatched).toEqual([]);
  });

  it("highlights the hovered option and swaps to its white icon", () => {
    setup();
    fireEvent.click(screen.getByTestId("booking-invoice-share-action"));
    const item = screen.getByTestId("booking-invoice-menu-click-action-sms");
    fireEvent.mouseEnter(item);
    expect(item).toHaveStyle({ backgroundColor: "rgba(30, 69, 225, 1)" });
    expect(screen.getByAltText("Send SMS").getAttribute("src")).toMatch(/message-white/);
    fireEvent.mouseLeave(item);
    expect(item).toHaveStyle({ backgroundColor: "#fff" });
    expect(screen.getByAltText("Send SMS").getAttribute("src")).toMatch(/message-text/);
  });
});

describe("BookingInvoice - download", () => {
  it("does nothing because cardRef is never attached to an element", async () => {
    // Suspicious: cardRef (BookingInvoice.jsx:60) is never set as a ref, so handleDownload returns at :86.
    setup();
    await act(async () => {
      fireEvent.click(screen.getByTestId("booking-invoice-download-action"));
    });
    expect(pdfMocks.html2canvas).not.toHaveBeenCalled();
    expect(pdfMocks.save).not.toHaveBeenCalled();
  });
});

describe("BookingInvoice - hostel, customer and meta", () => {
  it("renders hostel name, address and logo", () => {
    setup();
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByText("12 Main Road, Chennai")).toBeInTheDocument();
    const logo = screen.getByAltText("logo");
    expect(logo).toHaveAttribute("src", "https://cdn/logo.png");
    expect(logo).toHaveStyle({ height: "50px" });
  });

  it("falls back to the SmartStay logo when no hostel logo is configured", () => {
    setup({ details: withDetails({ configurations: { hostelLogo: "" } }) });
    const logo = screen.getByAltText("logo");
    expect(logo.getAttribute("src")).toMatch(/Group_Logo/);
    expect(logo).toHaveStyle({ height: "25px" });
  });

  it("renders the bill-to block", () => {
    setup();
    expect(screen.getByText(": Asha")).toBeInTheDocument();
    expect(screen.getByText(": +91 9876543210")).toBeInTheDocument();
    expect(screen.getByText(/Floor 1 , R1\s+-\s*B1/)).toBeInTheDocument();
    expect(screen.getByText(/5 Lake View/)).toBeInTheDocument();
  });

  it("blanks the phone when the mobile number is the string 'undefined'", () => {
    setup({ details: withDetails({ customerInfo: { ...baseDetails.customerInfo, customerMobileNo: "undefined" } }) });
    expect(screen.queryByText(/9876543210/)).not.toBeInTheDocument();
    expect(screen.queryByText(/\+91 undefined/)).not.toBeInTheDocument();
  });

  it("omits floor and room when missing", () => {
    setup({ details: withDetails({ stayInfo: { hostelName: "Sunrise PG", bedName: "B9" } }) });
    expect(screen.queryByText(/Floor 1/)).not.toBeInTheDocument();
    expect(screen.getByText(/-\s*B9/)).toBeInTheDocument();
  });

  it("renders invoice/due/joining dates and the rental period for Rent", () => {
    setup();
    expect(screen.getByText("01/11/2026")).toBeInTheDocument();
    expect(screen.getByText("05/11/2026")).toBeInTheDocument();
    expect(screen.getByText("01/10/2026")).toBeInTheDocument();
    expect(screen.getByText("Rental Period :")).toBeInTheDocument();
    expect(screen.getByText("Nov 2026")).toBeInTheDocument();
  });

  it("hides the rental period for non-Rent invoices", () => {
    setup({ details: withDetails({ configurations: { invoiceType: "EB" } }) });
    expect(screen.queryByText("Rental Period :")).not.toBeInTheDocument();
  });

  it("uses the template colour for headings, defaulting to brand blue", () => {
    const { unmount } = setup();
    expect(screen.getByText("Payment Bills")).toHaveStyle({ color: "#FF0000" });
    unmount();
    setup({ details: withDetails({ configurations: { templateColor: undefined } }) });
    expect(screen.getByText("Payment Bills")).toHaveStyle({ color: "#1E45E1" });
  });

  it("uses gradient text styling for a linear-gradient template colour", () => {
    setup({ details: withDetails({ configurations: { templateColor: "linear-gradient(red, blue)" } }) });
    const title = screen.getByText("Payment Bills");
    expect(title.style.color).toBe("");
    expect(title.style.background).toContain("linear-gradient");
  });
});

describe("BookingInvoice - title", () => {
  it.each([
    [{ invoiceType: "SETTLEMENT" }, "Final Settlement Invoice"],
    [{ configurations: { invoiceType: "Advance" } }, "Security Deposit"],
    [{ configurations: { invoiceType: "Rent" } }, "Payment Bills"],
    [{ configurations: { invoiceType: "EB" } }, "Invoice"],
  ])("%o -> %s", (over, title) => {
    // Note: SETTLEMENT is read from pdfDetails.invoiceType, the others from configurations.invoiceType (:475-479).
    setup({ details: withDetails(over) });
    expect(screen.getByRole("heading", { level: 5 })).toHaveTextContent(title);
  });
});

describe("BookingInvoice - default (Rent/other) payment summary", () => {
  it("lists invoice items and totals without tax", () => {
    setup();
    expect(screen.getByText("INV NO")).toBeInTheDocument();
    expect(screen.getByText("R-1")).toBeInTheDocument();
    expect(screen.getByText("Room Rent")).toBeInTheDocument();
    expect(screen.getByText("₹ 12,000")).toBeInTheDocument();
    expect(screen.getByText("E-1")).toBeInTheDocument();
    expect(screen.getByText("₹ 500")).toBeInTheDocument();
    expect(screen.getByText("₹ 12,500")).toBeInTheDocument();
    expect(screen.queryByText("OTHERS")).not.toBeInTheDocument();
    expect(screen.queryByText(/GST/)).not.toBeInTheDocument();
  });

  it("shows grand total, payment made and balance due", () => {
    setup();
    expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 12500");
    expect(screen.getByText("Payment Made").nextSibling).toHaveTextContent("₹ 2500");
    expect(screen.getByText("Balance Due").nextSibling).toHaveTextContent("₹ 10000");
  });

  it("adds the GST column when taxAmount > 0", () => {
    setup({ details: withDetails({ invoiceInfo: { taxAmount: 900, taxPercentage: 18, totalAmount: 13400 } }) });
    expect(screen.getByText("OTHERS")).toBeInTheDocument();
    expect(screen.getByText("GST (18%)")).toBeInTheDocument();
    expect(screen.getByText("₹ 900.00")).toBeInTheDocument();
    expect(screen.getByText("₹ 900")).toBeInTheDocument();
    expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 13400");
  });

  it("shows zeros when invoice info is missing", () => {
    setup({ details: { ...baseDetails, invoiceInfo: undefined } });
    expect(screen.getByText("Total").nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText("Payment Made").nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText("Balance Due").nextSibling).toHaveTextContent("₹ 0");
  });
});

describe("BookingInvoice - Advance payment summary", () => {
  const advance = (items) =>
    withDetails({
      configurations: { invoiceType: "Advance" },
      invoiceInfo: { invoiceItems: items, subTotal: 8000, totalAmount: 8000, paidAmount: 3000, balanceAmount: 5000 },
    });

  it("renders deposit rows, total and balances", () => {
    setup({ details: advance([{ amount: 5000 }, { amount: 3000 }]) });
    expect(screen.getByText("S.NO")).toBeInTheDocument();
    // Suspicious: S.NO is hard-coded "1" and the description hard-coded for every row (:894, :906).
    expect(screen.getAllByText("1")).toHaveLength(2);
    expect(screen.getAllByText("Security Deposit (Advance)")).toHaveLength(2);
    // Rows use "Rs." while the totals use "₹" (:918).
    expect(screen.getByText("Rs. 5,000")).toBeInTheDocument();
    expect(screen.getByText("Rs. 3,000")).toBeInTheDocument();
    expect(screen.getByText("₹ 8000", { selector: "td" })).toBeInTheDocument();
    expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 8000");
    expect(screen.getByText("Payment Made").nextSibling).toHaveTextContent("₹ 3000");
    expect(screen.getByText("Balance Due").nextSibling).toHaveTextContent("₹ 5000");
    expect(screen.queryByText("INV NO")).not.toBeInTheDocument();
  });

  it("prints a string amount unformatted", () => {
    setup({ details: advance([{ amount: "5000" }]) });
    expect(screen.getByText("Rs. 5000")).toBeInTheDocument();
  });
});

describe("BookingInvoice - Settlement payment summary", () => {
  const settlement = (info) =>
    withDetails({
      invoiceType: "SETTLEMENT",
      invoiceInfo: {
        invoiceItems: [
          { description: "Advance Refund", amount: "10000" },
          { description: "Rent Refund", amount: 1500 },
        ],
        subTotal: 11500,
        totalAmount: 9500,
        ...info,
      },
    });

  it("lists refunds, deductions and totals", () => {
    setup({
      details: settlement({
        listDeductions: [
          { type: "Damage", amount: "1500" },
          { type: "Cleaning", amount: 500 },
        ],
      }),
    });
    expect(screen.getByText("Refund")).toBeInTheDocument();
    expect(screen.getByText("Advance Refund")).toBeInTheDocument();
    expect(screen.getByText("Advance Refund").nextSibling).toHaveTextContent("₹ 10000");
    expect(screen.getByText("Rent Refund").nextSibling).toHaveTextContent("₹ 1500");
    expect(screen.getByText("Damage").nextSibling).toHaveTextContent("₹ 1500");
    expect(screen.getByText("Cleaning").nextSibling).toHaveTextContent("₹ 500");
    expect(screen.getByText("Total").nextSibling).toHaveTextContent("₹ 11500");
    // Deductions are summed with Number() so string amounts count.
    expect(screen.getByText("Total Deductions").nextSibling).toHaveTextContent("₹ 2000");
    expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 9500");
    expect(screen.queryByText("Payment Made")).not.toBeInTheDocument();
    expect(screen.queryByText("Balance Due")).not.toBeInTheDocument();
  });

  it("shows No Deductions and a zero deduction total when the list is empty", () => {
    setup({ details: settlement({ listDeductions: [] }) });
    expect(screen.getByText("No Deductions")).toBeInTheDocument();
    expect(screen.getByText("Total Deductions").nextSibling).toHaveTextContent("₹ 0");
  });

  it("crashes into the error boundary when listDeductions is missing", () => {
    // Suspicious: `listDeductions.length` is not optional-chained (:668).
    setup({ details: settlement({ listDeductions: undefined }) });
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
  });
});

describe("BookingInvoice - account, terms and footer", () => {
  it("renders account details, QR, terms, signature and contact", () => {
    setup();
    expect(screen.getByText("1234567890")).toBeInTheDocument();
    expect(screen.getByText("SBIN0001")).toBeInTheDocument();
    expect(screen.getByText("SBI")).toBeInTheDocument();
    expect(screen.getByText("pg@upi")).toBeInTheDocument();
    expect(screen.getByAltText("Barcode")).toHaveAttribute("src", "https://cdn/qr.png");
    expect(screen.getByText("No refunds")).toBeInTheDocument();
    expect(screen.getByAltText("Digital Signature")).toHaveAttribute("src", "https://cdn/sign.png");
    expect(screen.getByText("pg@example.com")).toBeInTheDocument();
    expect(screen.getByText("+91 9000000000")).toBeInTheDocument();
  });

  it("falls back to N/A and hides QR/signature/contact when missing", () => {
    setup({
      details: withDetails({
        accountDetails: {},
        mobile: "",
        configurations: { signatureUrl: "" },
      }),
    });
    expect(screen.getAllByText("N/A")).toHaveLength(4);
    expect(screen.queryByAltText("Barcode")).not.toBeInTheDocument();
    expect(screen.queryByAltText("Digital Signature")).not.toBeInTheDocument();
    expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
    expect(screen.getByText(/^Contact:/).querySelector("span")).toHaveTextContent("");
  });

  it("renders with an empty store without crashing", () => {
    setup({ state: {} });
    expect(screen.getByRole("heading", { level: 5 })).toHaveTextContent("Invoice");
    expect(screen.getAllByText("N/A")).toHaveLength(4);
    expect(screen.getByText("Grand Total").nextSibling).toHaveTextContent("₹ 0");
  });
});
