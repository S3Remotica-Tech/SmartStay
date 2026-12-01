/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import FinalSettlementInvoicePDF from "../../../Pages/PDF/FinalSettlementInvoicePDF";

const fullDetails = (over = {}) => ({
  headerInfo: {
    emailId: "hostel@example.com",
    phoneNumber: "9876543210",
    countryCode: "91",
  },
  configInfo: {
    hostelLogo: "https://img/logo.png",
    address: "12 Main Street",
    signatureUrl: "https://img/sign.png",
    termAndCondition: "Settle within 7 days",
    templateColor: "#FF0000",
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
    invoiceNo: "FS-001",
    invoiceDate: "01/02/2025",
    dueDate: "10/02/2025",
    totalRefundable: 5000,
    totalPayable: 1200,
    discountAmount: 100,
    finalAmount: 3800,
    status: "PENDING",
  },
  unpaidInvoiceInfo: {
    unpaidInvoiceItems: [
      { invoiceNumber: "INV-1", pendingAmount: 1234567 },
      { invoiceNumber: "INV-2", pendingAmount: 500 },
    ],
    unpaidInvoiceTotalAmount: 1235067,
  },
  currentMonthEbInfo: {
    ebItemsList: [
      { floorName: "F1", roomName: "R1", bedName: "B1", totalAmount: 300, consumption: 30 },
      { totalAmount: 50, consumption: 5 },
    ],
    currentMonthEbAmount: 350,
  },
  advanceItems: {
    label: "Security Deposit",
    paidAmount: 10000,
    redeemedList: [
      { invoiceId: 1, invoiceNumber: "ADV-R1", redeemedAmount: 2000 },
      { invoiceNumber: "ADV-R2", redeemedAmount: 500 },
    ],
    availableAdvanceBalance: 7500,
  },
  additionalAdvanceItems: {
    additionalAdvanceItems: [{ invoiceId: 2, invoiceNumber: "AA-1", amount: 800 }],
    balanceAmount: 800,
  },
  retainerInfo: {
    retainerItems: [{ invoiceId: 3, invoiceNo: "RET-1", appliedAmount: 600 }],
    totalRetainerAmount: 600,
  },
  bookingItems: {
    label: "Booking Advance",
    paidAmount: 1500,
    redeemedList: [{ invoiceId: 4, invoiceNumber: "BK-1", redeemedAmount: 1500 }],
    availableAdvanceBalance: 0,
  },
  currentMonthRentInfo: {
    currentMonthPayableAmount: 2500,
    currentMonthPaidAmount: 5000,
    listBreakup: [
      { noOfDays: 10, totalRent: 3000, floorName: "F1", roomName: "R1", bedName: "B1", rentPerDay: 300 },
    ],
    listCurrentMonthOtherItems: [{ item: "cleaning", amount: 200 }],
  },
  walletInfo: {
    walletItems: [{ name: "refund wallet", amount: 150 }],
    totalWalletAmount: 150,
  },
  deductionsInfo: {
    paidAmount: 400,
    pendingAmount: 250,
    listDeductions: [{ item: "damage", amount: 650 }],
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
  renderWithStore(<FinalSettlementInvoicePDF />, {
    preloadedState: { InvoiceList: { particularBillsDetails: details } },
  });

describe("FinalSettlementInvoicePDF", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("header and customer", () => {
    it("renders hostel, title, customer, stay and invoice meta", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Final Settlement Invoice")).toBeInTheDocument();
      expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
      expect(screen.getByText("12 Main Street")).toBeInTheDocument();
      expect(screen.getByText("hostel@example.com")).toBeInTheDocument();
      expect(screen.getByText("+91 9876543210")).toBeInTheDocument();
      expect(screen.getByText("Billed to:")).toBeInTheDocument();
      expect(screen.getByText("John Doe")).toBeInTheDocument();
      expect(screen.getByText("+91 9000000001")).toBeInTheDocument();
      expect(screen.getByText("Tenant Address")).toBeInTheDocument();
      expect(screen.getByText(/Floor1,/)).toBeInTheDocument();
      expect(screen.getByText(/R101/)).toBeInTheDocument();
      expect(screen.getByText(/- B2/)).toBeInTheDocument();
      expect(screen.getByText("FS-001")).toBeInTheDocument();
      expect(screen.getByText("01/02/2025")).toBeInTheDocument();
      expect(screen.getByText("10/02/2025")).toBeInTheDocument();
      expect(screen.getByText("05/12/2024")).toBeInTheDocument();
    });

    it("shows custom logo or default logo", () => {
      const first = renderPdf(fullDetails());
      expect(screen.getByAltText("logo")).toHaveAttribute("src", "https://img/logo.png");
      expect(screen.getByAltText("logo")).toHaveStyle({ height: "50px" });
      first.unmount();

      renderPdf(fullDetails({ configInfo: {} }));
      expect(screen.getByAltText("logo").getAttribute("src")).toContain("Group_Logo");
      expect(screen.getByAltText("logo")).toHaveStyle({ height: "25px" });
    });

    it("hides phone numbers that are missing or the string 'undefined'", () => {
      const d = fullDetails({ headerInfo: { emailId: "a@b.c" } });
      d.customerInfo.customerMobileNo = "undefined";
      renderPdf(d);
      expect(screen.queryByText(/\+91/)).not.toBeInTheDocument();
    });

    it("applies a solid template colour to headings", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Billed to:")).toHaveStyle({ color: "rgb(255, 0, 0)" });
      expect(screen.getByText("ACCOUNT DETAILS")).toHaveStyle({ color: "rgb(255, 0, 0)" });
    });

    it("falls back to the default blue when no template colour is set", () => {
      const d = fullDetails();
      delete d.configInfo.templateColor;
      renderPdf(d);
      expect(screen.getByText("Billed to:")).toHaveStyle({ color: "rgb(30, 69, 225)" });
    });

    it("renders gradient template colours with background-clip text", () => {
      const d = fullDetails();
      d.configInfo.templateColor = "linear-gradient(90deg, #f00, #00f)";
      renderPdf(d);
      const el = screen.getByText("Billed to:");
      expect(el.style.background).toContain("linear-gradient");
      expect(el.style.webkitTextFillColor).toBe("transparent");
    });
  });

  describe("settlement line items", () => {
    it("lists unpaid invoices with en-IN amounts and total", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Unpaid Invoices")).toBeInTheDocument();
      expect(screen.getByText("INV-1 - ₹ 12,34,567")).toBeInTheDocument();
      expect(screen.getByText("INV-2 - ₹ 500")).toBeInTheDocument();
      expect(screen.getByText("₹ 1235067")).toBeInTheDocument();
    });

    it("omits unpaid, electricity, advance, booking, additional advance and rent blocks when absent", () => {
      renderPdf({
        stayInfo: {},
        customerInfo: {},
        invoiceInfo: {},
      });
      expect(screen.queryByText("Unpaid Invoices")).not.toBeInTheDocument();
      expect(screen.queryByText("Electricity Bill")).not.toBeInTheDocument();
      expect(screen.queryByText("Additional Advance")).not.toBeInTheDocument();
      expect(screen.queryByText("Payable Rent")).not.toBeInTheDocument();
      expect(screen.queryByText("Refundable Rent")).not.toBeInTheDocument();
      expect(screen.queryByText("Deductions")).not.toBeInTheDocument();
      // always-present blocks
      expect(screen.getByText("Retainer Invoice")).toBeInTheDocument();
      expect(screen.getByText("Wallet")).toBeInTheDocument();
      expect(screen.getByText("Discount")).toBeInTheDocument();
    });

    it("unpaid total falls back to 0", () => {
      renderPdf(fullDetails({ unpaidInvoiceInfo: { unpaidInvoiceItems: [] } }));
      expect(screen.getByText("Unpaid Invoices")).toBeInTheDocument();
      expect(screen.getAllByText("₹ 0").length).toBeGreaterThanOrEqual(1);
    });

    it("renders electricity bill items and total", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Electricity Bill")).toBeInTheDocument();
      expect(screen.getByText(/F1 R1B1/)).toHaveTextContent("₹ 300 (30 Units)");
      expect(screen.getByText(/₹ 50 \(5 Units\)/)).toBeInTheDocument();
      expect(screen.getByText("₹ 350")).toBeInTheDocument();
    });

    it("renders the advance block with redeemed invoices and balance", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Security Deposit")).toBeInTheDocument();
      expect(screen.getByText("Total Paid : ₹ 10000")).toBeInTheDocument();
      expect(screen.getByText("ADV-R1 - ₹ 2000")).toBeInTheDocument();
      expect(screen.getByText("ADV-R2 - ₹ 500")).toBeInTheDocument();
      expect(screen.getByText("₹ 7500")).toBeInTheDocument();
    });

    it("advance balance falls back to 0", () => {
      const d = fullDetails();
      delete d.advanceItems.availableAdvanceBalance;
      d.bookingItems.availableAdvanceBalance = 0;
      renderPdf(d);
      expect(screen.getAllByText("₹ 0").length).toBeGreaterThanOrEqual(2);
    });

    it("renders additional advance items", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Additional Advance")).toBeInTheDocument();
      expect(screen.getByText("AA-1 - ₹ 800")).toBeInTheDocument();
      expect(screen.getAllByText("₹ 800").length).toBeGreaterThanOrEqual(1);
    });

    it("renders retainer invoices and total", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("RET-1 - ₹ 600")).toBeInTheDocument();
      expect(screen.getByText("₹ 600")).toBeInTheDocument();
    });

    it("retainer block shows 0 when there is no retainer info", () => {
      const d = fullDetails();
      delete d.retainerInfo;
      renderPdf(d);
      expect(screen.getByText("Retainer Invoice")).toBeInTheDocument();
      expect(screen.queryByText(/RET-1/)).not.toBeInTheDocument();
    });

    it("renders the booking block", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Booking Advance")).toBeInTheDocument();
      expect(screen.getByText(/Total Paid :\s+₹ 1500/)).toBeInTheDocument();
      expect(screen.getByText("BK-1 - ₹ 1500")).toBeInTheDocument();
    });

    it("renders payable rent with breakup and other items", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Payable Rent")).toBeInTheDocument();
      expect(screen.getByText(/Last Rent Paid/)).toHaveTextContent("Last Rent Paid ₹ 5000");
      expect(
        screen.getByText(/Current Stay Days \(Rent\) - 10 Days/),
      ).toHaveTextContent("₹ 3000 F1 - R1 - B1 - (10 days × ₹300)");
      expect(screen.getByText("cleaning - ₹ 200")).toBeInTheDocument();
      expect(screen.getByText("₹ 2500")).toBeInTheDocument();
    });

    it("renders refundable rent with a green dot when payable is negative", () => {
      const d = fullDetails();
      d.currentMonthRentInfo.currentMonthPayableAmount = -1500;
      const { container } = renderPdf(d);
      expect(screen.getByText("Refundable Rent")).toBeInTheDocument();
      expect(screen.queryByText("Payable Rent")).not.toBeInTheDocument();
      expect(screen.getByText("₹ -1500")).toBeInTheDocument();
      const p = screen.getByText("₹ -1500");
      expect(p.querySelector(".bg-\\[\\#00A32E\\]")).not.toBeNull();
      expect(container).toBeTruthy();
    });

    it("rent payable falls back to 0 with no dot", () => {
      const { container } = renderPdf({
        stayInfo: {},
        customerInfo: {},
        invoiceInfo: {},
        currentMonthRentInfo: { currentMonthPaidAmount: 10 },
      });
      expect(screen.getByText("Payable Rent")).toBeInTheDocument();
      // only the always-present retainer block has a dot
      expect(container.querySelectorAll("span.rounded-full")).toHaveLength(1);
    });

    it("renders wallet items and total", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("refund wallet")).toBeInTheDocument();
      expect(screen.getByText("₹150")).toBeInTheDocument();
    });

    it("wallet total falls back to 0", () => {
      renderPdf(fullDetails({ walletInfo: undefined }));
      expect(screen.getAllByText("₹0").length).toBeGreaterThanOrEqual(2); // wallet + discount
    });

    it("renders the fixed zero discount row", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Discount")).toBeInTheDocument();
    });

    it("renders deductions with paid and pending amounts", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Deductions")).toBeInTheDocument();
      expect(screen.getByText("Total Paid : ₹ 400")).toBeInTheDocument();
      expect(screen.getByText("damage")).toBeInTheDocument();
      expect(screen.getByText("₹ 650")).toBeInTheDocument();
      expect(screen.getAllByText("₹250")).toHaveLength(1);
    });
  });

  describe("totals", () => {
    it("shows refundable, recoverable, tax, non-refundable deductions and discount", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Total Refundable")).toBeInTheDocument();
      expect(screen.getByText("₹ 5000")).toBeInTheDocument();
      expect(screen.getByText("Total Recoverable")).toBeInTheDocument();
      expect(screen.getByText("₹ 1200")).toBeInTheDocument();
      expect(screen.getByText("Tax-GST (0%)")).toBeInTheDocument();
      expect(screen.getByText("Deductions- Non Refundable")).toBeInTheDocument();
      expect(screen.getByText("₹ 250")).toBeInTheDocument();
      expect(screen.getByText("Discount Applied")).toBeInTheDocument();
      expect(screen.getByText("₹ 100")).toBeInTheDocument();
    });

    it("non-refundable deductions fall back to 0", () => {
      renderPdf(fullDetails({ deductionsInfo: undefined }));
      expect(screen.getByText("Deductions- Non Refundable")).toBeInTheDocument();
    });

    it("payable settlements show 'Total Outstanding Payable' with Tenant -> Admin", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("Total Outstanding Payable")).toBeInTheDocument();
      expect(screen.getByText("Tenant → Admin")).toBeInTheDocument();
      expect(screen.getByText("₹ 3,800")).toBeInTheDocument();
      expect(screen.queryByText(/Rounded off/)).not.toBeInTheDocument();
    });

    it("negative final amount is a refund Admin -> Tenant", () => {
      const d = fullDetails();
      d.invoiceInfo.finalAmount = -4500;
      renderPdf(d);
      expect(screen.getByText("Total Refund Amount")).toBeInTheDocument();
      expect(screen.getByText("Admin → Tenant")).toBeInTheDocument();
      expect(screen.getByText("₹ -4,500")).toBeInTheDocument();
    });

    it("shows the rounded-off original when the final amount has decimals", () => {
      const d = fullDetails();
      d.invoiceInfo.finalAmount = 1234.56;
      renderPdf(d);
      expect(screen.getByText("₹ 1,235")).toBeInTheDocument();
      expect(screen.getByText(/Rounded off/)).toHaveTextContent("(Rounded off) ₹ 1,234.56");
    });

    it("missing final amount renders 0 and counts as payable", () => {
      const d = fullDetails();
      delete d.invoiceInfo.finalAmount;
      renderPdf(d);
      expect(screen.getByText("Total Outstanding Payable")).toBeInTheDocument();
      expect(screen.getAllByText("₹ 0").length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("footer", () => {
    it("renders account details, QR, signature, T&C and thank-you", () => {
      renderPdf(fullDetails());
      expect(screen.getByText("123456")).toBeInTheDocument();
      expect(screen.getByText("IFSC0001")).toBeInTheDocument();
      expect(screen.getByText("Test Bank")).toBeInTheDocument();
      expect(screen.getByText("pg@upi")).toBeInTheDocument();
      expect(screen.getByAltText("Barcode")).toHaveAttribute("src", "https://img/qr.png");
      expect(screen.getByAltText("Digital Signature")).toHaveAttribute("src", "https://img/sign.png");
      expect(screen.getByText("Scan QR for Payment")).toBeInTheDocument();
      expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
      expect(screen.getByText("Settle within 7 days")).toBeInTheDocument();
      expect(screen.getByText("Thanks for the business.")).toBeInTheDocument();
    });

    it("uses N/A for missing bank details and hides QR and signature", () => {
      const d = fullDetails({ accountDetails: undefined });
      d.configInfo.signatureUrl = "";
      renderPdf(d);
      expect(screen.getAllByText("N/A")).toHaveLength(4);
      expect(screen.queryByAltText("Barcode")).not.toBeInTheDocument();
      expect(screen.queryByAltText("Digital Signature")).not.toBeInTheDocument();
    });

    it.each([
      ["PENDING", "text-[#F59E0B]"],
      ["PAID", "text-[#038C3D]"],
      ["OVERDUE", "text-[#DC2626]"],
      ["CANCELLED", "text-[#6B7280]"],
    ])("status %s uses colour class %s", (status, cls) => {
      const d = fullDetails();
      d.invoiceInfo.status = status;
      renderPdf(d);
      expect(screen.getByText(status).className).toContain(cls);
    });

    it("renders without any data in the store", () => {
      renderWithStore(<FinalSettlementInvoicePDF />, { preloadedState: {} });
      expect(screen.getByText("Final Settlement Invoice")).toBeInTheDocument();
      expect(screen.getByText("Total Outstanding Payable")).toBeInTheDocument();
    });
  });
});
