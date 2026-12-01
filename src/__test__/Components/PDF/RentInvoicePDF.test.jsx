/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import RentInvoicePDF from "../../../Pages/PDF/RentInvoicePDF";

const baseDetails = (over = {}) => ({
  emailId: "hostel@example.com",
  mobile: "9876543210",
  countryCode: "91",
  invoiceNumber: "INV-001",
  invoiceDate: "01/01/2025",
  dueDate: "10/01/2025",
  configurations: {
    hostelLogo: "https://img/logo.png",
    address: "12 Main Street",
    signatureUrl: "https://img/sign.png",
    termAndCondition: "Pay on time",
  },
  stayInfo: {
    hostelName: "Sunrise PG",
    floorName: "Floor1",
    roomName: "R101",
    bedName: "B2",
  },
  customerInfo: {
    fullName: "John Doe",
    customerMobileNo: "9000000001",
    countryCode: "91",
    fullAddress: "Tenant Address",
    joiningDate: "05/12/2024",
  },
  invoiceInfo: {
    invoiceType: "RENT",
    invoicePeriod: "01 Jan - 31 Jan",
    paymentStatus: "Pending",
    totalAmount: 12000,
    invoiceAmount: 12500,
    discountAmount: 500,
    roundOffAmount: 0,
    paidAmount: 0,
    balanceAmount: 12000,
    invoiceItems: [
      { description: "Rent", amount: 10000 },
      { description: "Maintenance", amount: 2500 },
    ],
    listDeductions: [],
  },
  accountDetails: {
    accountNo: "123456",
    ifscCode: "IFSC0001",
    bankName: "Test Bank",
    upiId: "pg@upi",
    qrCode: "https://img/qr.png",
  },
  paymentHistory: [],
  ...over,
});

const renderPdf = (details) =>
  renderWithStore(<RentInvoicePDF />, {
    preloadedState: { InvoiceList: { particularBillsDetails: details } },
  });

describe("RentInvoicePDF", () => {
  // silence react-redux root-selector and react-router future-flag warnings
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders header, title, bill-to and meta details", () => {
    renderPdf(baseDetails());
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByText("12 Main Street")).toBeInTheDocument();
    expect(screen.getByText("Rent Invoice")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("+91 9000000001")).toBeInTheDocument();
    expect(screen.getByText("Tenant Address")).toBeInTheDocument();
    expect(screen.getByText("INV-001")).toBeInTheDocument();
    expect(screen.getByText("01/01/2025")).toBeInTheDocument();
    expect(screen.getByText("10/01/2025")).toBeInTheDocument();
    expect(screen.getByText("05/12/2024")).toBeInTheDocument();
    expect(screen.getByText(/Floor1/)).toBeInTheDocument();
    expect(screen.getByText(/R101/)).toBeInTheDocument();
    expect(screen.getByText(/- B2/)).toBeInTheDocument();
  });

  it("shows hostel logo when provided, default logo otherwise", () => {
    const { unmount } = renderPdf(baseDetails());
    let logo = screen.getByAltText("logo");
    expect(logo).toHaveAttribute("src", "https://img/logo.png");
    expect(logo).toHaveStyle({ height: "50px" });
    unmount();

    renderPdf(baseDetails({ configurations: { address: "x" } }));
    logo = screen.getByAltText("logo");
    expect(logo.getAttribute("src")).toContain("Group_Logo");
    expect(logo).toHaveStyle({ height: "25px" });
  });

  it("formats invoice type title (underscores, case)", () => {
    const d = baseDetails();
    d.invoiceInfo.invoiceType = "ADVANCE_PAYMENT";
    renderPdf(d);
    expect(screen.getByText("Advance payment Invoice")).toBeInTheDocument();
  });

  it("shows rental period only for RENT invoices", () => {
    const { unmount } = renderPdf(baseDetails());
    expect(screen.getByText("Rental Period :")).toBeInTheDocument();
    expect(screen.getByText("01 Jan - 31 Jan")).toBeInTheDocument();
    unmount();

    const d = baseDetails();
    d.invoiceInfo.invoiceType = "ADVANCE";
    renderPdf(d);
    expect(screen.queryByText("Rental Period :")).not.toBeInTheDocument();
  });

  it("hides email 'null' and missing phone numbers", () => {
    const d = baseDetails({ emailId: "null", mobile: "" });
    d.customerInfo.customerMobileNo = "undefined";
    renderPdf(d);
    expect(screen.queryByText("null")).not.toBeInTheDocument();
    expect(screen.queryByText("+91 9876543210")).not.toBeInTheDocument();
    expect(screen.queryByText(/undefined/)).not.toBeInTheDocument();
  });

  it("shows header and footer contact info", () => {
    renderPdf(baseDetails());
    expect(screen.getAllByText("hostel@example.com")).toHaveLength(2);
    expect(screen.getAllByText("+91 9876543210")).toHaveLength(2);
  });

  it("renders invoice items with en-IN formatting and DESCRIPTION header", () => {
    const d = baseDetails();
    d.invoiceInfo.invoiceItems = [{ description: "Rent", amount: 1234567 }];
    renderPdf(d);
    expect(screen.getByText("DESCRIPTION")).toBeInTheDocument();
    expect(screen.getByText("Rent")).toBeInTheDocument();
    expect(screen.getByText("₹ 12,34,567")).toBeInTheDocument();
    expect(screen.queryByText("Deductions")).not.toBeInTheDocument();
  });

  it("shows Refund header when total amount is not positive", () => {
    const d = baseDetails();
    d.invoiceInfo.totalAmount = -100;
    renderPdf(d);
    expect(screen.getByText("Refund")).toBeInTheDocument();
    expect(screen.queryByText("DESCRIPTION")).not.toBeInTheDocument();
  });

  it("renders deductions table and pads left table with empty rows", () => {
    const d = baseDetails();
    d.invoiceInfo.invoiceItems = [{ description: "Rent", amount: 100 }];
    d.invoiceInfo.listDeductions = [
      { type: "Damage", amount: 1500 },
      { type: "Cleaning", amount: 200 },
      { type: "Late", amount: 50 },
    ];
    d.invoiceInfo.total2 = 1750;
    const { container } = renderPdf(d);
    expect(screen.getByText("Deductions")).toBeInTheDocument();
    expect(screen.getByText("Damage")).toBeInTheDocument();
    expect(screen.getByText("₹ 1,500")).toBeInTheDocument();
    expect(screen.getByText("Total Deductions")).toBeInTheDocument();
    expect(screen.getByText("₹ 1,750")).toBeInTheDocument();
    // 3 deductions - 1 item = 2 empty padding rows (2 cells each)
    const empty = [...container.querySelectorAll("td")].filter(
      (td) => td.textContent === " ",
    );
    expect(empty).toHaveLength(4);
  });

  it("Total Deductions falls back to 0 when total2 missing", () => {
    const d = baseDetails();
    d.invoiceInfo.listDeductions = [{ type: "Damage", amount: 10 }];
    renderPdf(d);
    expect(screen.getByText("₹ 0")).toBeInTheDocument();
  });

  it("renders totals, discount and amount in words", () => {
    renderPdf(baseDetails());
    expect(screen.getByText("Sub Total")).toBeInTheDocument();
    expect(screen.getByText("₹ 12500")).toBeInTheDocument();
    expect(screen.getByText("Discount Applied")).toBeInTheDocument();
    expect(screen.getByText("₹ 500")).toBeInTheDocument();
    expect(screen.getByText("Invoice Total")).toBeInTheDocument();
    expect(screen.getByText("Rupees Twelve Thousand Only")).toBeInTheDocument();
  });

  it("shows the struck-through original amount only when round off is non-zero", () => {
    const first = renderPdf(baseDetails());
    expect(first.container.querySelector(".line-through")).toBeNull();
    first.unmount();

    const d = baseDetails();
    d.invoiceInfo.roundOffAmount = 0.5;
    const r = renderPdf(d);
    expect(r.container.querySelector(".line-through").textContent).toBe("₹ 12500");
  });

  it("pins current behaviour: undefined roundOffAmount counts as non-zero (NaN !== 0)", () => {
    const d = baseDetails();
    delete d.invoiceInfo.roundOffAmount;
    const { container } = renderPdf(d);
    expect(container.querySelector(".line-through")).not.toBeNull();
  });

  it.each([
    [0, "Rupees Zero Only"],
    [7, "Rupees Seven Only"],
    [19, "Rupees Nineteen Only"],
    [45, "Rupees Forty Five Only"],
    [100, "Rupees One Hundred Only"],
    [123, "Rupees One Hundred Twenty Three Only"],
    [2500, "Rupees Two Thousand Five Hundred Only"],
    [100000, "Rupees One Lakh Only"],
    [1234567, "Rupees Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Only"],
    [10000000, "Rupees One Crore Only"],
    [-250, "Rupees Two Hundred Fifty Only"],
    [99.9, "Rupees Ninety Nine Only"],
  ])("amount in words for %s", (amount, words) => {
    const d = baseDetails();
    d.invoiceInfo.totalAmount = amount;
    renderPdf(d);
    expect(screen.getByText(words)).toBeInTheDocument();
  });

  it("does not render payment summary for pending invoices", () => {
    renderPdf(baseDetails());
    expect(screen.queryByText("Payment Summary")).not.toBeInTheDocument();
    expect(screen.queryByText("Payment History")).not.toBeInTheDocument();
  });

  it("does not render payment summary when payment status is missing", () => {
    const d = baseDetails();
    delete d.invoiceInfo.paymentStatus;
    renderPdf(d);
    expect(screen.queryByText("Payment Summary")).not.toBeInTheDocument();
  });

  it("renders payment summary and history for paid invoices", () => {
    const d = baseDetails();
    d.invoiceInfo.paymentStatus = "  PAID ";
    d.invoiceInfo.paidAmount = 12000;
    d.invoiceInfo.balanceAmount = 0;
    d.paymentHistory = [
      { date: "02/01/2025", referenceNumber: "RC-1", bankAccount: "HDFC", amount: 5000 },
      { date: "03/01/2025", referenceNumber: "RC-2", bankAccount: "Cash", amount: 7000.5 },
    ];
    renderPdf(d);
    expect(screen.getByText("Payment Summary")).toBeInTheDocument();
    expect(screen.getByText("paid")).toBeInTheDocument();
    expect(screen.getByText("Amount received")).toBeInTheDocument();
    expect(screen.getByText("Balance Due")).toBeInTheDocument();
    expect(screen.getByText("Payment History")).toBeInTheDocument();
    expect(screen.getByText("RC-1")).toBeInTheDocument();
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    expect(screen.getByText("₹5,000.00")).toBeInTheDocument();
    expect(screen.getByText("₹7,000.50")).toBeInTheDocument();
    expect(screen.getByText("Total received")).toBeInTheDocument();
    expect(screen.getByText("₹12,000.50")).toBeInTheDocument();
  });

  it("uses dashes for missing payment fields and zero total when no history", () => {
    const d = baseDetails();
    d.invoiceInfo.paymentStatus = "Partially Paid";
    d.paymentHistory = [{}];
    renderPdf(d);
    expect(screen.getAllByText("-")).toHaveLength(3);
    expect(screen.getAllByText("₹0.00")).toHaveLength(2);
  });

  it("handles missing paymentHistory array for paid invoices", () => {
    const d = baseDetails();
    d.invoiceInfo.paymentStatus = "Paid";
    delete d.paymentHistory;
    renderPdf(d);
    expect(screen.getByText("Total received")).toBeInTheDocument();
    expect(screen.getByText("₹0.00")).toBeInTheDocument();
  });

  it("renders account details, QR code and signature", () => {
    renderPdf(baseDetails());
    expect(screen.getByText("123456")).toBeInTheDocument();
    expect(screen.getByText("IFSC0001")).toBeInTheDocument();
    expect(screen.getByText("Test Bank")).toBeInTheDocument();
    expect(screen.getByText("pg@upi")).toBeInTheDocument();
    expect(screen.getByAltText("Barcode")).toHaveAttribute("src", "https://img/qr.png");
    expect(screen.getByAltText("Digital Signature")).toHaveAttribute("src", "https://img/sign.png");
    expect(screen.getByText("Scan QR for Payment")).toBeInTheDocument();
    expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
    expect(screen.getByText("Thanks for your stay.")).toBeInTheDocument();
  });

  it("omits QR code and signature when absent", () => {
    const d = baseDetails({ accountDetails: {} });
    d.configurations.signatureUrl = "";
    renderPdf(d);
    expect(screen.queryByAltText("Barcode")).not.toBeInTheDocument();
    expect(screen.queryByAltText("Digital Signature")).not.toBeInTheDocument();
  });

  it("renders terms and conditions", () => {
    renderPdf(baseDetails());
    expect(screen.getByText("Pay on time")).toBeInTheDocument();
  });

  it.each([
    ["Pending", "text-[#F59E0B]"],
    ["Paid", "text-[#038C3D]"],
    ["Overdue", "text-[#DC2626]"],
    ["Other", "text-[#6B7280]"],
  ])("status %s uses colour class %s", (status, cls) => {
    const d = baseDetails();
    d.invoiceInfo.paymentStatus = status;
    renderPdf(d);
    const el = screen
      .getAllByText(status)
      .find((n) => n.tagName === "SPAN" && n.className.includes("text-sm"));
    expect(el.className).toContain(cls);
  });

  it("renders without any data in the store", () => {
    renderWithStore(<RentInvoicePDF />, { preloadedState: {} });
    expect(screen.getByRole("heading", { level: 5 })).toHaveTextContent(/^Invoice$/);
    expect(screen.getByText("Rupees Zero Only")).toBeInTheDocument();
    expect(screen.getByText("Refund")).toBeInTheDocument();
  });

  it("uses full width table when there are no deductions", () => {
    const { container } = renderPdf(baseDetails());
    expect(container.querySelector(".md\\:col-span-12")).not.toBeNull();
    within(container).getByText("Maintenance");
  });
});
