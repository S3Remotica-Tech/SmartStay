/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import AdvanceInvoicePDF from "../../../Pages/PDF/AdvanceInvoicePDF";

const baseDetails = (over = {}) => ({
  emailId: "hostel@example.com",
  mobile: "9876543210",
  countryCode: "91",
  invoiceNumber: "ADV-001",
  invoiceDate: "01/01/2025",
  dueDate: "10/01/2025",
  configurations: {
    hostelLogo: "https://img/logo.png",
    address: "12 Main Street",
    signatureUrl: "https://img/sign.png",
    termAndCondition: "Deposit refundable",
    invoiceType: "Advance",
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
    invoicePeriod: "01 Jan - 31 Jan",
    paymentStatus: "Pending",
    totalAmount: 10000,
    paidAmount: 4000,
    balanceAmount: 6000,
    total1: 10000,
    total2: 0,
    invoiceItems: [{ description: "Security Deposit", amount: 10000 }],
    listDeductions: [],
  },
  accountDetails: {
    accountNo: "123456",
    ifscCode: "IFSC0001",
    bankName: "Test Bank",
    upiId: "pg@upi",
    qrCode: "https://img/qr.png",
  },
  ...over,
});

const renderPdf = (details) =>
  renderWithStore(<AdvanceInvoicePDF />, {
    preloadedState: { InvoiceList: { particularBillsDetails: details } },
  });

describe("AdvanceInvoicePDF", () => {
  // silence react-redux root-selector and react-router future-flag warnings
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders header, fixed title, bill-to and meta details", () => {
    renderPdf(baseDetails());
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByText("12 Main Street")).toBeInTheDocument();
    expect(screen.getByText("Security deposit(Advance) Invoice")).toBeInTheDocument();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("+91 9000000001")).toBeInTheDocument();
    expect(screen.getByText("Tenant Address")).toBeInTheDocument();
    expect(screen.getByText("ADV-001")).toBeInTheDocument();
    expect(screen.getByText("01/01/2025")).toBeInTheDocument();
    expect(screen.getByText("10/01/2025")).toBeInTheDocument();
    expect(screen.getByText("05/12/2024")).toBeInTheDocument();
    expect(screen.getByText(/Floor1/)).toBeInTheDocument();
    expect(screen.getByText(/R101/)).toBeInTheDocument();
    expect(screen.getByText(/- B2/)).toBeInTheDocument();
  });

  it("uses hostel logo when present, default logo otherwise", () => {
    const first = renderPdf(baseDetails());
    expect(screen.getByAltText("logo")).toHaveAttribute("src", "https://img/logo.png");
    expect(screen.getByAltText("logo")).toHaveStyle({ height: "50px" });
    first.unmount();

    renderPdf(baseDetails({ configurations: {} }));
    expect(screen.getByAltText("logo").getAttribute("src")).toContain("Group_Logo");
    expect(screen.getByAltText("logo")).toHaveStyle({ height: "25px" });
  });

  it("shows rental period only when configurations.invoiceType is Rent", () => {
    const first = renderPdf(baseDetails());
    expect(screen.queryByText("Rental Period :")).not.toBeInTheDocument();
    first.unmount();

    const d = baseDetails();
    d.configurations.invoiceType = "Rent";
    renderPdf(d);
    expect(screen.getByText("Rental Period :")).toBeInTheDocument();
    expect(screen.getByText("01 Jan - 31 Jan")).toBeInTheDocument();
  });

  it("hides null email, missing phone and 'undefined' customer phone", () => {
    const d = baseDetails({ emailId: "null", mobile: null });
    d.customerInfo.customerMobileNo = "undefined";
    renderPdf(d);
    expect(screen.queryByText("null")).not.toBeInTheDocument();
    expect(screen.queryByText(/\+91/)).not.toBeInTheDocument();
  });

  it("shows contact info in header and footer", () => {
    renderPdf(baseDetails());
    expect(screen.getAllByText("hostel@example.com")).toHaveLength(2);
    expect(screen.getAllByText("+91 9876543210")).toHaveLength(2);
  });

  it("renders items, en-IN amounts and the DESCRIPTION header", () => {
    const d = baseDetails();
    d.invoiceInfo.invoiceItems = [{ description: "Deposit", amount: 1234567 }];
    d.invoiceInfo.total1 = 1234567;
    renderPdf(d);
    expect(screen.getByText("DESCRIPTION")).toBeInTheDocument();
    expect(screen.getByText("Deposit")).toBeInTheDocument();
    // item amount and Total row both show the same figure
    expect(screen.getAllByText("₹ 12,34,567")).toHaveLength(2);
    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.queryByText("Deductions")).not.toBeInTheDocument();
  });

  it("Total falls back to 0 when total1 missing", () => {
    const d = baseDetails();
    delete d.invoiceInfo.total1;
    renderPdf(d);
    expect(screen.getByText("₹ 0")).toBeInTheDocument();
  });

  it("shows Refund header when total amount is not positive", () => {
    const d = baseDetails();
    d.invoiceInfo.totalAmount = 0;
    renderPdf(d);
    expect(screen.getByText("Refund")).toBeInTheDocument();
    expect(screen.queryByText("DESCRIPTION")).not.toBeInTheDocument();
  });

  it("renders deductions table with total and padding rows", () => {
    const d = baseDetails();
    d.invoiceInfo.listDeductions = [
      { type: "Damage", amount: 1500 },
      { type: "Cleaning", amount: 200 },
    ];
    d.invoiceInfo.total2 = 1700;
    const { container } = renderPdf(d);
    expect(screen.getByText("Deductions")).toBeInTheDocument();
    expect(screen.getByText("Damage")).toBeInTheDocument();
    expect(screen.getByText("₹ 1,500")).toBeInTheDocument();
    expect(screen.getByText("Cleaning")).toBeInTheDocument();
    expect(screen.getByText("Total Deductions")).toBeInTheDocument();
    expect(screen.getByText("₹ 1,700")).toBeInTheDocument();
    // 2 deductions - 1 item = 1 padding row of 2 cells
    const empty = [...container.querySelectorAll("td")].filter(
      (td) => td.textContent === " ",
    );
    expect(empty).toHaveLength(2);
  });

  it("Total Deductions falls back to 0 when total2 missing", () => {
    const d = baseDetails();
    d.invoiceInfo.listDeductions = [{ type: "Damage", amount: 10 }];
    delete d.invoiceInfo.total2;
    renderPdf(d);
    expect(screen.getByText("₹ 0")).toBeInTheDocument();
  });

  it("renders grand total, payment made and balance due", () => {
    renderPdf(baseDetails());
    expect(screen.getByText("Grand Total")).toBeInTheDocument();
    expect(screen.getByText("₹ 10000")).toBeInTheDocument();
    expect(screen.getByText("Payment Made")).toBeInTheDocument();
    expect(screen.getByText("₹ 4000")).toBeInTheDocument();
    expect(screen.getByText("Balance Due")).toBeInTheDocument();
    expect(screen.getByText("₹ 6000")).toBeInTheDocument();
  });

  it("totals default to zero when amounts missing", () => {
    const d = baseDetails();
    d.invoiceInfo = { invoiceItems: [], listDeductions: [] };
    renderPdf(d);
    expect(screen.getAllByText("₹ 0").length).toBeGreaterThanOrEqual(3);
  });

  it("renders account details, QR code, signature, and footer text", () => {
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
    expect(screen.getByText("Deposit refundable")).toBeInTheDocument();
  });

  it("omits QR code and signature when absent and blanks account fields", () => {
    const d = baseDetails({ accountDetails: {} });
    d.configurations.signatureUrl = null;
    renderPdf(d);
    expect(screen.queryByAltText("Barcode")).not.toBeInTheDocument();
    expect(screen.queryByAltText("Digital Signature")).not.toBeInTheDocument();
    expect(screen.queryByText("N/A")).not.toBeInTheDocument();
  });

  it.each([
    ["Pending", "text-[#F59E0B]"],
    ["Paid", "text-[#038C3D]"],
    ["Overdue", "text-[#DC2626]"],
    ["Cancelled", "text-[#6B7280]"],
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
    renderWithStore(<AdvanceInvoicePDF />, { preloadedState: {} });
    expect(screen.getByText("Security deposit(Advance) Invoice")).toBeInTheDocument();
    expect(screen.getByText("Refund")).toBeInTheDocument();
    expect(screen.getByText("Grand Total")).toBeInTheDocument();
  });
});
