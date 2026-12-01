/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import FinalSettlementOldPDF from "../../../Pages/PDF/FinalSettlementOldPDF";

const baseDetails = ({ invoiceType, configType, ...over } = {}) => ({
  invoiceType,
  emailId: "hostel@example.com",
  mobile: "9876543210",
  countryCode: "91",
  invoiceNumber: "INV-100",
  invoiceDate: "01/03/2025",
  dueDate: "10/03/2025",
  configurations: {
    hostelLogo: "https://img/logo.png",
    address: "12 Main Street",
    signatureUrl: "https://img/sign.png",
    termAndCondition: "Be nice",
    templateColor: "#00FF00",
    invoiceType: configType,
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
    invoicePeriod: "01 Mar - 31 Mar",
    totalAmount: 9000,
    paidAmount: 3000,
    balanceAmount: 6000,
    discountAmount: 250,
    isDiscounted: true,
    subTotal: 9000,
    taxAmount: 0,
    taxPercentage: 0,
    invoiceItems: [
      { description: "Rent", amount: 8000 },
      { description: "Electricity", amount: 1000 },
    ],
    listDeductions: [
      { type: "Damage", amount: 1500 },
      { type: "Cleaning", amount: 500 },
    ],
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

const settlement = (over) => baseDetails({ invoiceType: "SETTLEMENT", ...over });
const advance = (over) => baseDetails({ configType: "Advance", ...over });
const regular = (over) => baseDetails({ configType: "Rent", ...over });

const renderPdf = (details) =>
  renderWithStore(<FinalSettlementOldPDF />, {
    preloadedState: { InvoiceList: { particularBillsDetails: details } },
  });

const title = () => screen.getByRole("heading", { level: 5 });

describe("FinalSettlementOldPDF", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("header, title and meta", () => {
    it("renders hostel info and bill-to details", () => {
      renderPdf(regular());
      expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
      expect(screen.getByText("12 Main Street")).toBeInTheDocument();
      expect(screen.getByText("Bill to:")).toBeInTheDocument();
      expect(screen.getByText(": John Doe")).toBeInTheDocument();
      expect(screen.getByText(/\+91 9000000001/)).toBeInTheDocument();
      expect(screen.getByText(": Tenant Address")).toBeInTheDocument();
      expect(screen.getByText(/: Floor1,/)).toBeInTheDocument();
      expect(screen.getByText(/R101/)).toBeInTheDocument();
      expect(screen.getByText(/- B2/)).toBeInTheDocument();
      expect(screen.getByText("INV-100")).toBeInTheDocument();
      expect(screen.getByText("01/03/2025")).toBeInTheDocument();
      expect(screen.getByText("10/03/2025")).toBeInTheDocument();
      expect(screen.getByText("05/12/2024")).toBeInTheDocument();
    });

    it("shows custom or default logo", () => {
      const first = renderPdf(regular());
      expect(screen.getByAltText("logo")).toHaveAttribute("src", "https://img/logo.png");
      expect(screen.getByAltText("logo")).toHaveStyle({ height: "50px" });
      first.unmount();

      const d = regular();
      d.configurations.hostelLogo = "";
      renderPdf(d);
      expect(screen.getByAltText("logo").getAttribute("src")).toContain("Group_Logo");
      expect(screen.getByAltText("logo")).toHaveStyle({ height: "25px" });
    });

    it.each([
      ["settlement", settlement, "Final Settlement Invoice"],
      ["advance", advance, "Security Deposit"],
      ["rent", regular, "Payment Bills"],
      ["other", () => baseDetails({ configType: "Booking" }), "Invoice"],
    ])("title for %s invoices", (_name, build, expected) => {
      renderPdf(build());
      expect(title()).toHaveTextContent(new RegExp(`^${expected}$`));
    });

    it("settlement title wins over a Rent configuration type", () => {
      renderPdf(baseDetails({ invoiceType: "SETTLEMENT", configType: "Rent" }));
      expect(title()).toHaveTextContent("Final Settlement Invoice");
    });

    it("shows rental period for rent invoices only", () => {
      const first = renderPdf(regular());
      expect(screen.getByText("Rental Period :")).toBeInTheDocument();
      expect(screen.getByText("01 Mar - 31 Mar")).toBeInTheDocument();
      first.unmount();

      const second = renderPdf(advance());
      expect(screen.queryByText("Rental Period :")).not.toBeInTheDocument();
      second.unmount();

      renderPdf(baseDetails({ invoiceType: "SETTLEMENT", configType: "Rent" }));
      expect(screen.queryByText("Rental Period :")).not.toBeInTheDocument();
    });

    it("hides the customer phone when missing or 'undefined'", () => {
      const d = regular();
      d.customerInfo.customerMobileNo = "undefined";
      renderPdf(d);
      expect(screen.queryByText(/9000000001/)).not.toBeInTheDocument();
    });

    it("applies solid template colours to headings and gradients with text clip", () => {
      const first = renderPdf(regular());
      expect(screen.getByText("Bill to:")).toHaveStyle({ color: "rgb(0, 255, 0)" });
      first.unmount();

      const d = regular();
      d.configurations.templateColor = "linear-gradient(90deg, #f00, #00f)";
      renderPdf(d);
      const el = screen.getByText("Bill to:");
      expect(el.style.background).toContain("linear-gradient");
      expect(el.style.webkitTextFillColor).toBe("transparent");
    });

    it("falls back to the default blue without a template colour", () => {
      const d = regular();
      delete d.configurations.templateColor;
      renderPdf(d);
      expect(screen.getByText("Bill to:")).toHaveStyle({ color: "rgb(30, 69, 225)" });
    });
  });

  describe("settlement layout", () => {
    it("renders payment items, totals and the deductions table", () => {
      renderPdf(settlement());
      expect(screen.getByText("Payment Summary")).toBeInTheDocument();
      expect(screen.getByText("Payment")).toBeInTheDocument();
      expect(screen.getByText("Rent")).toBeInTheDocument();
      expect(screen.getByText("₹ 8,000")).toBeInTheDocument();
      expect(screen.getByText("Deductions")).toBeInTheDocument();
      expect(screen.getByText("Damage")).toBeInTheDocument();
      expect(screen.getByText("₹ 1,500")).toBeInTheDocument();
      expect(screen.getByText("Total Deductions")).toBeInTheDocument();
      // deductions total is summed from the list: 1500 + 500
      expect(screen.getByText("₹ 2,000")).toBeInTheDocument();
      // sub total
      expect(screen.getByText("₹ 9,000")).toBeInTheDocument();
    });

    it("shows Refund header when total amount is not positive", () => {
      const d = settlement();
      d.invoiceInfo.totalAmount = -10;
      renderPdf(d);
      expect(screen.getByText("Refund")).toBeInTheDocument();
      expect(screen.queryByText("Payment")).not.toBeInTheDocument();
    });

    it("renders grand total, payment made, discount and balance", () => {
      renderPdf(settlement());
      expect(screen.getByText("Grand Total")).toBeInTheDocument();
      expect(screen.getByText("₹ 9000")).toBeInTheDocument();
      expect(screen.getByText("Payment Made")).toBeInTheDocument();
      expect(screen.getByText("₹ 3000")).toBeInTheDocument();
      expect(screen.getByText("Discount Applied")).toBeInTheDocument();
      expect(screen.getByText("₹ 250")).toBeInTheDocument();
      expect(screen.getByText("Balance Due")).toBeInTheDocument();
      expect(screen.getByText("₹ 6000")).toBeInTheDocument();
    });

    it("hides the discount row when the invoice is not discounted", () => {
      const d = settlement();
      d.invoiceInfo.isDiscounted = false;
      renderPdf(d);
      expect(screen.queryByText("Discount Applied")).not.toBeInTheDocument();
    });

    it("shows 'No Deductions' with a zero total when the list is empty", () => {
      const d = settlement();
      d.invoiceInfo.listDeductions = [];
      renderPdf(d);
      expect(screen.getByText("No Deductions")).toBeInTheDocument();
      expect(screen.getByText("₹ 0")).toBeInTheDocument();
    });

    it("treats non-numeric deduction amounts as 0 in the total", () => {
      const d = settlement();
      d.invoiceInfo.listDeductions = [
        { type: "A", amount: 100 },
        { type: "B", amount: undefined },
      ];
      renderPdf(d);
      expect(screen.getByText("₹ 100", { selector: "span.text-\\[\\#2D2D2D\\]" })).toBeInTheDocument();
    });

    it("pads the items table when there are more deductions than items", () => {
      const d = settlement();
      d.invoiceInfo.invoiceItems = [{ description: "Rent", amount: 1 }];
      d.invoiceInfo.listDeductions = [
        { type: "A", amount: 1 },
        { type: "B", amount: 1 },
        { type: "C", amount: 1 },
      ];
      const { container } = renderPdf(d);
      const empty = [...container.querySelectorAll("td")].filter((td) => td.textContent === " ");
      expect(empty).toHaveLength(4);
    });

    it("totals fall back to zero when amounts are absent", () => {
      renderPdf(settlement({ invoiceInfo: { invoiceItems: [], listDeductions: [] } }));
      expect(screen.getAllByText("₹ 0").length).toBeGreaterThanOrEqual(5);
    });
  });

  describe("advance layout", () => {
    it("renders items, deductions and totals without a discount row", () => {
      renderPdf(advance());
      expect(screen.getByText("Payment")).toBeInTheDocument();
      expect(screen.getByText("Electricity")).toBeInTheDocument();
      expect(screen.getByText("Total Deductions")).toBeInTheDocument();
      expect(screen.getByText("₹ 2,000")).toBeInTheDocument();
      expect(screen.getByText("Grand Total")).toBeInTheDocument();
      expect(screen.getByText("₹ 3000")).toBeInTheDocument();
      expect(screen.getByText("₹ 6000")).toBeInTheDocument();
      expect(screen.queryByText("Discount Applied")).not.toBeInTheDocument();
      expect(screen.queryByText("S.NO")).not.toBeInTheDocument();
    });

    it("shows Refund and No Deductions variants", () => {
      const d = advance();
      d.invoiceInfo.totalAmount = 0;
      d.invoiceInfo.listDeductions = [];
      renderPdf(d);
      expect(screen.getByText("Refund")).toBeInTheDocument();
      expect(screen.getByText("No Deductions")).toBeInTheDocument();
    });

    it("pads the items table when deductions outnumber items", () => {
      const d = advance();
      d.invoiceInfo.invoiceItems = [];
      const { container } = renderPdf(d);
      const empty = [...container.querySelectorAll("td")].filter((td) => td.textContent === " ");
      expect(empty).toHaveLength(4);
    });
  });

  describe("regular (rent) layout", () => {
    it("renders numbered items with description, amount and sub total", () => {
      renderPdf(regular());
      expect(screen.getByText("S.NO")).toBeInTheDocument();
      expect(screen.getByText("DESCRIPTION")).toBeInTheDocument();
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText("Rent")).toBeInTheDocument();
      expect(screen.getByText("₹ 8,000")).toBeInTheDocument();
      expect(screen.getByText("Total")).toBeInTheDocument();
      expect(screen.getByText("₹ 9,000")).toBeInTheDocument();
      expect(screen.queryByText("OTHERS")).not.toBeInTheDocument();
    });

    it("without tax, the total label is centred in a full-width table", () => {
      const { container } = renderPdf(regular());
      expect(container.querySelector(".col-span-12.md\\:col-span-6")).toBeNull();
      expect(screen.getByText("Total").className).toContain("text-center");
    });

    it("with tax, shows the GST table and left-aligns the total", () => {
      const d = regular();
      d.invoiceInfo.taxAmount = 1620.5;
      d.invoiceInfo.taxPercentage = 18;
      renderPdf(d);
      expect(screen.getByText("OTHERS")).toBeInTheDocument();
      expect(screen.getByText(/GST \(18/)).toBeInTheDocument();
      // GST row: min 2 fraction digits; Total row: default formatting
      expect(screen.getByText("₹ 1,620.50")).toBeInTheDocument();
      expect(screen.getByText("₹ 1,620.5")).toBeInTheDocument();
      expect(screen.getAllByText("Total")[0].className).toContain("text-left");
    });

    it("renders grand total, payments, discount (always) and balance", () => {
      const d = regular();
      d.invoiceInfo.isDiscounted = false;
      renderPdf(d);
      expect(screen.getByText("Grand Total")).toBeInTheDocument();
      expect(screen.getByText("₹ 9000")).toBeInTheDocument();
      expect(screen.getByText("Payment Made")).toBeInTheDocument();
      expect(screen.getByText("Discount Applied")).toBeInTheDocument();
      expect(screen.getByText("₹ 250")).toBeInTheDocument();
      expect(screen.getByText("Balance Due")).toBeInTheDocument();
    });

    it("totals fall back to zero when amounts are absent", () => {
      renderPdf(regular({ invoiceInfo: { invoiceItems: [] } }));
      expect(screen.getAllByText("₹ 0").length).toBeGreaterThanOrEqual(5);
    });

    it("other invoice types also use the regular layout", () => {
      renderPdf(baseDetails({ configType: "Booking" }));
      expect(screen.getByText("S.NO")).toBeInTheDocument();
    });
  });

  describe("footer", () => {
    it("renders account details, QR, signature and terms", () => {
      renderPdf(regular());
      expect(screen.getByText("ACCOUNT DETAILS")).toBeInTheDocument();
      expect(screen.getByText("123456")).toBeInTheDocument();
      expect(screen.getByText("IFSC0001")).toBeInTheDocument();
      expect(screen.getByText("Test Bank")).toBeInTheDocument();
      expect(screen.getByText("pg@upi")).toBeInTheDocument();
      expect(screen.getByAltText("Barcode")).toHaveAttribute("src", "https://img/qr.png");
      expect(screen.getByAltText("Digital Signature")).toHaveAttribute("src", "https://img/sign.png");
      expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
      expect(screen.getByText("Terms and Conditions")).toBeInTheDocument();
      const terms = screen.getByText("Be nice");
      expect(terms.parentElement.className).toContain("bg-[#F5F7FFBD]");
    });

    it("uses N/A for missing bank details and hides QR and signature", () => {
      const d = regular({ accountDetails: undefined });
      d.configurations.signatureUrl = "";
      d.configurations.termAndCondition = "";
      renderPdf(d);
      expect(screen.getAllByText("N/A")).toHaveLength(4);
      expect(screen.queryByAltText("Barcode")).not.toBeInTheDocument();
      expect(screen.queryByAltText("Digital Signature")).not.toBeInTheDocument();
      expect(screen.getByText("Terms and Conditions").parentElement.className).toContain("bg-[#FFFFFF]");
    });

    it("renders email and contact in the footer", () => {
      renderPdf(regular());
      expect(screen.getByText("hostel@example.com")).toBeInTheDocument();
      expect(screen.getByText("+91 9876543210")).toBeInTheDocument();
    });

    it("pins current behaviour: a 'null' email string is shown as-is (no filtering unlike RentInvoicePDF)", () => {
      renderPdf(regular({ emailId: "null", mobile: "" }));
      expect(screen.getByText("null")).toBeInTheDocument();
      expect(screen.queryByText(/\+91 9876/)).not.toBeInTheDocument();
    });

    it("renders without any data in the store", () => {
      renderWithStore(<FinalSettlementOldPDF />, { preloadedState: {} });
      expect(title()).toHaveTextContent(/^Invoice$/);
      expect(screen.getByText("S.NO")).toBeInTheDocument();
    });
  });
});
