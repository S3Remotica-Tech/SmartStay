/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
// The banking form is imported but never opened (bankaccountform is never set true).
vi.mock("../../../Pages/Banking/BankingAddForm", () => ({
  default: () => <div data-testid="banking-add-form-stub" />,
}));

import SecurityDepositInvoice from "../../../Pages/BillsTemplates/SecurityDepositInvoice";

const BRAND = "#1E45E1";
const DEFAULT_TERMS =
  "Tenants must pay all dues on or before the due date, maintain cleanliness, and follow PG rules; failure may lead to penalties or termination of stay.";

const advanceTemplate = (over = {}) => ({
  type: "ADVANCE",
  typeId: 2,
  prefix: "SD",
  suffix: "001",
  invoiceLogoUrl: "https://cdn/sd-logo.png",
  invoiceMobileNumber: "9111111111",
  invoiceMailId: "sd@pg.in",
  invoiceSignatureUrl: "https://cdn/sd-sign.png",
  invoiceTermsAndCondition: "Deposit refundable on exit",
  qrCodeUrl: "https://cdn/sd-qr.png",
  invoiceTemplateColor: "",
  accountNumber: "1234567890",
  ifscCode: "SBIN0001",
  bankName: "SBI",
  upiId: "pg@upi",
  ...over,
});

const list = (over = {}, tpl = {}) => ({
  hostelId: 5,
  mobile: "9000000000",
  emailId: "pg@example.com",
  logo: "https://cdn/global-logo.png",
  signature: "https://cdn/global-sign.png",
  isLogoCustomized: false,
  isSignatureCustomized: false,
  isMailIdCustomized: false,
  isMobileCustomized: false,
  templates: [{ type: "RENTAL", typeId: 3 }, advanceTemplate(tpl)],
  ...over,
});

const hostel = {
  name: "Sunrise PG",
  street: "12 Main Road",
  area: "Adyar",
  landmark: "",
  city: "Chennai",
  state: "TN",
  pinCode: 600020,
};

const buildState = ({ Settings = {}, bankingDetails = {}, hotel = hostel } = {}) => ({
  login: { selectedHostel_Id: 5 },
  Settings,
  bankingDetails,
  UsersList: { hotelDetailsinPg: hotel },
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = ({ billsList = list(), templateThemes, stateOpts } = {}) =>
  renderWithStore(
    <SecurityDepositInvoice hostelid={5} BillsTemplateList={billsList} templateThemes={templateThemes} />,
    { preloadedState: buildState(stateOpts) },
  );

const title = () => screen.getByRole("heading", { level: 5 });
const footerValue = (label) => screen.getByText(new RegExp(`^${label}:`)).querySelector("span");

let errorSpy;
beforeEach(() => {
  // templateThemes.color is declared as a string but used as {r,g,b,a}; keep prop-type noise quiet.
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errorSpy.mockRestore();
  vi.useRealTimers();
});

describe("SecurityDepositInvoice - header", () => {
  it("dispatches nothing on mount and never opens the banking form", () => {
    const { store } = setup();
    expect(store.dispatched).toEqual([]);
    // Dead code: bankaccountform / BankingAddForm can never be shown (:40, :1052).
    expect(screen.queryByTestId("banking-add-form-stub")).not.toBeInTheDocument();
  });

  it("renders the hostel name and a two-line address", () => {
    setup();
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    const address = screen.getByText(/12 Main Road, Adyar/);
    expect(address).toHaveTextContent("12 Main Road, AdyarChennai, TN - 600020");
    expect(address.querySelectorAll("br")).toHaveLength(2);
  });

  it("drops empty address lines", () => {
    setup({ stateOpts: { hotel: { name: "Only Name", city: "Pune" } } });
    const address = screen.getByText("Pune");
    expect(address.querySelectorAll("br")).toHaveLength(1);
  });

  it("renders the pin code alone when city/state are missing", () => {
    setup({ stateOpts: { hotel: { name: "X", pinCode: 123 } } });
    expect(screen.getByText("- 123")).toBeInTheDocument();
  });

  it("renders without hostel details", () => {
    setup({ stateOpts: { hotel: undefined } });
    expect(title()).toHaveTextContent("Security Deposit");
  });

  it("uses the global logo when the logo is not customised", () => {
    setup();
    expect(screen.getByAltText("logo")).toHaveAttribute("src", "https://cdn/global-logo.png");
  });

  it("uses the template logo when customised", () => {
    setup({ billsList: list({ isLogoCustomized: true }) });
    expect(screen.getByAltText("logo")).toHaveAttribute("src", "https://cdn/sd-logo.png");
  });

  it("falls back to the SmartStay logo when no logo is available", () => {
    setup({ billsList: list({ logo: "" }) });
    expect(screen.getByAltText("logo").getAttribute("src")).toMatch(/Group_Logo/);
  });

  it("shows the SmartStay logo when there is no ADVANCE template even if a global logo exists", () => {
    // Suspicious: global logo/mobile/email/signature fallbacks are only applied inside
    // `if (securityDepositInvoiceTemplate)` (:140-200), so without an ADVANCE template they are ignored.
    setup({ billsList: list({ templates: [] }) });
    expect(screen.getByAltText("logo").getAttribute("src")).toMatch(/Group_Logo/);
    expect(footerValue("Email")).toHaveTextContent("");
    expect(footerValue("Contact")).toHaveTextContent("");
    expect(screen.queryByAltText("signature")).not.toBeInTheDocument();
  });
});

describe("SecurityDepositInvoice - bill details (static sample)", () => {
  it("renders hard-coded sample tenant, dates and amounts", () => {
    // Note: this is a preview with fixed placeholder data, not real invoice values (:448-661, :743-798).
    setup();
    expect(title()).toHaveTextContent("Security Deposit");
    expect(screen.getByText("Bill to:")).toBeInTheDocument();
    expect(screen.getByText("Mr. Muthuraja M")).toBeInTheDocument();
    expect(screen.getByText("+91 9876543210")).toBeInTheDocument();
    expect(screen.getByText("No 103 - 02")).toBeInTheDocument();
    expect(screen.getByText(/9, 8th Main Rd, Someshwara Nagar/)).toBeInTheDocument();
    expect(screen.getAllByText("31 March 2024")).toHaveLength(2);
    expect(screen.getByText("05 Jan 2024")).toBeInTheDocument();
    expect(screen.getByText("Rent Period :")).toBeInTheDocument();
    expect(screen.getByText("Mar - June 2024")).toBeInTheDocument();
  });

  it("renders the payment summary table", () => {
    setup();
    expect(screen.getByText("Payment Summary")).toBeInTheDocument();
    expect(screen.getByText("INV NO")).toBeInTheDocument();
    expect(screen.getByText("DESCRIPTION")).toBeInTheDocument();
    expect(screen.getByText("AMOUNT / INR")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("Security Deposit (Advance)")).toBeInTheDocument();
    // Row uses "Rs." while the total uses "₹".
    expect(screen.getByText("Rs. 5000")).toBeInTheDocument();
    expect(screen.getByText("Total").nextSibling).toHaveTextContent("₹5000");
  });

  it("shows the invoice number from prefix and suffix", () => {
    setup();
    expect(screen.getByText("#SD-001")).toBeInTheDocument();
  });

  it("shows a bare '#-' when prefix and suffix are missing", () => {
    // Suspicious: the separator is always rendered (:551).
    setup({ billsList: list({}, { prefix: undefined, suffix: null }) });
    expect(screen.getByText("#-")).toBeInTheDocument();
  });
});

describe("SecurityDepositInvoice - account, QR, terms, signature, footer", () => {
  it("renders account details from the ADVANCE template", () => {
    setup();
    expect(screen.getByText("ACCOUNT DETAILS")).toBeInTheDocument();
    expect(screen.getByText("Account No : 1234567890")).toBeInTheDocument();
    expect(screen.getByText("IFSC Code : SBIN0001")).toBeInTheDocument();
    expect(screen.getByText("Bank Name: SBI")).toBeInTheDocument();
    expect(screen.getByText("UPI Details : pg@upi")).toBeInTheDocument();
  });

  it("falls back to '-' for missing bank fields", () => {
    setup({ billsList: list({}, { accountNumber: "", ifscCode: null, bankName: undefined, upiId: "" }) });
    expect(screen.getByText("Account No : -")).toBeInTheDocument();
    expect(screen.getByText("IFSC Code : -")).toBeInTheDocument();
    expect(screen.getByText("Bank Name: -")).toBeInTheDocument();
    expect(screen.getByText("UPI Details : -")).toBeInTheDocument();
  });

  it("shows the QR image when configured", () => {
    const { container } = setup();
    expect(screen.getByAltText("QR Code")).toHaveAttribute("src", "https://cdn/sd-qr.png");
    expect(container.querySelector("svg[style*='height: 89']")).toBeNull();
  });

  it("shows a placeholder QR icon in the theme colour when none is configured", () => {
    const { container } = setup({ billsList: list({}, { qrCodeUrl: "" }) });
    expect(screen.queryByAltText("QR Code")).not.toBeInTheDocument();
    const icon = container.querySelector("svg[style*='height: 89']");
    expect(icon).not.toBeNull();
    expect(icon).toHaveStyle({ color: BRAND });
  });

  it("renders terms from the template", () => {
    setup();
    expect(screen.getByText("Terms and Conditions")).toBeInTheDocument();
    expect(screen.getByText("Deposit refundable on exit")).toBeInTheDocument();
  });

  it("blanks the terms when the template has none, and keeps the default with no template", () => {
    const a = setup({ billsList: list({}, { invoiceTermsAndCondition: "" }) });
    expect(screen.queryByText(DEFAULT_TERMS)).not.toBeInTheDocument();
    expect(screen.getByText("Terms and Conditions").nextSibling).toHaveTextContent("");
    a.unmount();
    setup({ billsList: list({ templates: [] }) });
    expect(screen.getByText(DEFAULT_TERMS)).toBeInTheDocument();
  });

  it("uses the global signature unless customised", () => {
    const a = setup();
    expect(screen.getByAltText("signature")).toHaveAttribute("src", "https://cdn/global-sign.png");
    a.unmount();
    setup({ billsList: list({ isSignatureCustomized: true }) });
    expect(screen.getByAltText("signature")).toHaveAttribute("src", "https://cdn/sd-sign.png");
    expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
  });

  it("hides the signature image when none is available", () => {
    setup({ billsList: list({ signature: "" }) });
    expect(screen.queryByAltText("signature")).not.toBeInTheDocument();
    expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
  });

  it("shows the global email and contact unless customised", () => {
    const a = setup();
    expect(footerValue("Email")).toHaveTextContent("pg@example.com");
    expect(footerValue("Contact")).toHaveTextContent("9000000000");
    a.unmount();
    setup({ billsList: list({ isMailIdCustomized: true, isMobileCustomized: true }) });
    expect(footerValue("Email")).toHaveTextContent("sd@pg.in");
    expect(footerValue("Contact")).toHaveTextContent("9111111111");
  });

  it("falls back to global email/contact when customised values are empty", () => {
    setup({
      billsList: list({ isMailIdCustomized: true, isMobileCustomized: true }, { invoiceMailId: "", invoiceMobileNumber: "" }),
    });
    expect(footerValue("Email")).toHaveTextContent("pg@example.com");
    expect(footerValue("Contact")).toHaveTextContent("9000000000");
  });

  it("renders empty footer values when nothing is available", () => {
    setup({ billsList: list({ emailId: undefined, mobile: undefined }) });
    expect(footerValue("Email")).toHaveTextContent("");
    expect(footerValue("Contact")).toHaveTextContent("");
  });
});

describe("SecurityDepositInvoice - template colour", () => {
  const themed = () => [
    title(),
    screen.getByText("Bill to:"),
    screen.getByText("Payment Summary"),
    screen.getByText("ACCOUNT DETAILS"),
    screen.getByText("Terms and Conditions"),
  ];

  it("defaults every heading and divider to brand blue", () => {
    const { container } = setup();
    themed().forEach((el) => expect(el).toHaveStyle({ color: BRAND }));
    const rules = container.querySelectorAll("hr");
    expect(rules).toHaveLength(2);
    rules.forEach((hr) => expect(hr.style.background).toBe("rgb(30, 69, 225)"));
  });

  it("applies an rgba template colour", () => {
    const { container } = setup({ billsList: list({}, { invoiceTemplateColor: "rgba(200, 10, 20, 0.5)" }) });
    themed().forEach((el) => expect(el).toHaveStyle({ color: "rgba(200, 10, 20, 0.5)" }));
    container.querySelectorAll("hr").forEach((hr) => expect(hr.style.background).toBe("rgba(200, 10, 20, 0.5)"));
  });

  it("ignores a non-rgba template colour (hex/gradient)", () => {
    // Note: only rgba(...) strings are honoured (:179); anything else shows brand blue.
    setup({ billsList: list({}, { invoiceTemplateColor: "#FF0000" }) });
    expect(title()).toHaveStyle({ color: BRAND });
  });

  it("keeps brand blue for an unparsable rgba string", () => {
    setup({ billsList: list({}, { invoiceTemplateColor: "rgba(1,2)" }) });
    expect(title()).toHaveStyle({ color: BRAND });
  });
});

describe("SecurityDepositInvoice - templateThemes (live preview from the customize form)", () => {
  const themes = {
    logoPreview: "data:image/png;base64,LOGO",
    signaturePreview: "blob:sign",
    mobilenum: "9333333333",
    email: "live@pg.com",
    prefix: "LV",
    suffix: "77",
    qrImage: "blob:qr",
    terms: "Live terms",
    color: { r: 0, g: 128, b: 0, a: 1 },
  };

  it("overrides every field and the colour", () => {
    setup({ templateThemes: themes });
    expect(screen.getByAltText("logo")).toHaveAttribute("src", "data:image/png;base64,LOGO");
    expect(screen.getByAltText("signature")).toHaveAttribute("src", "blob:sign");
    expect(screen.getByAltText("QR Code")).toHaveAttribute("src", "blob:qr");
    expect(screen.getByText("#LV-77")).toBeInTheDocument();
    expect(screen.getByText("Live terms")).toBeInTheDocument();
    expect(footerValue("Email")).toHaveTextContent("live@pg.com");
    expect(footerValue("Contact")).toHaveTextContent("9333333333");
    expect(title()).toHaveStyle({ color: "rgba(0, 128, 0, 1)" });
  });

  it("only overrides the truthy fields", () => {
    setup({ templateThemes: { prefix: "", email: "only@pg.com" } });
    expect(screen.getByText("#SD-001")).toBeInTheDocument();
    expect(footerValue("Email")).toHaveTextContent("only@pg.com");
    expect(footerValue("Contact")).toHaveTextContent("9000000000");
    expect(title()).toHaveStyle({ color: BRAND });
  });

  it("applies themes even without an ADVANCE template", () => {
    setup({ billsList: list({ templates: [] }), templateThemes: { email: "t@pg.com", terms: "T" } });
    expect(footerValue("Email")).toHaveTextContent("t@pg.com");
    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it("treats an empty-string templateThemes (SettingInvoice's initial value) as no override", () => {
    setup({ templateThemes: "" });
    expect(footerValue("Email")).toHaveTextContent("pg@example.com");
    expect(title()).toHaveStyle({ color: BRAND });
  });

  it("cannot apply a string color even though the propTypes declare one", () => {
    // Suspicious: propTypes say templateThemes.color is a string (:1093) but the code reads color.r/g/b/a,
    // producing the invalid "rgba(undefined, undefined, undefined, undefined)".
    setup({ templateThemes: { color: "#FF0000" } });
    expect(title()).not.toHaveStyle({ color: "#FF0000" });
  });
});

describe("SecurityDepositInvoice - store follow-ups", () => {
  beforeEach(() => vi.useFakeTimers());

  it("refetches banks after a bank is added and clears the code after 1s", () => {
    const { store } = setup();
    updateState(store, buildState({ bankingDetails: { statusCodeForAddBanking: 200 } }));
    expect(store.dispatched).toEqual([{ type: "BANKING_LIST_SAGA", payload: { hostelId: 5 } }]);
    act(() => vi.advanceTimersByTime(999));
    expect(store.dispatched).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(store.dispatched[1]).toEqual({ type: "CLEAR_ADD_USER_BANKING" });
  });

  it("refetches templates on add-template success and clears it after 1s", () => {
    const { store } = setup();
    updateState(store, buildState({ Settings: { settingsBillsAddTemplateSucesscode: 200 } }));
    expect(store.dispatched).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 5 }]);
    act(() => vi.advanceTimersByTime(1000));
    expect(store.dispatched[1]).toEqual({ type: "CLEAR_ADD_BILLS_TEMPLATE_STATUS_CODE" });
  });

  it("refetches templates on global-settings success and clears it after 1s", () => {
    // Note: the receipt form clears the same code after 1s too, so both may dispatch the clear.
    const { store } = setup();
    updateState(store, buildState({ Settings: { settingGlobalAddStatusCode: 200 } }));
    expect(store.dispatched).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 5 }]);
    act(() => vi.advanceTimersByTime(1000));
    expect(store.dispatched[1]).toEqual({ type: "CLEAR_ADD_GLOBAL_SETTINGS" });
  });

  it("clears a template-list 500 error after 500ms", () => {
    const { store } = setup();
    updateState(store, buildState({ Settings: { SettingsBilltemplategetErrorCode: 500 } }));
    expect(store.dispatched).toEqual([]);
    act(() => vi.advanceTimersByTime(500));
    expect(store.dispatched).toEqual([{ type: "CLEAR_ERROR_TEMPLATELIST_STATUS_CODE" }]);
  });

  it("ignores other status codes", () => {
    const { store } = setup();
    updateState(
      store,
      buildState({
        bankingDetails: { statusCodeForAddBanking: 400 },
        Settings: { settingsBillsAddTemplateSucesscode: 201, settingGlobalAddStatusCode: 400, SettingsBilltemplategetErrorCode: 404 },
      }),
    );
    act(() => vi.advanceTimersByTime(2000));
    expect(store.dispatched).toEqual([]);
  });
});
