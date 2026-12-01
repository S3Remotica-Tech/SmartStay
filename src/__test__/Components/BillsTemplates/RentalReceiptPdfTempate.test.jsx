/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, act, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { renderWithStore } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
// Not imported by the template today; mocked so a future import cannot pull in canvas code.
vi.mock("../../../Utils/ExportPdf", () => ({ default: vi.fn(), exportPdf: vi.fn() }));
vi.mock("html2canvas", () => ({ default: vi.fn() }));
vi.mock("jspdf", () => ({ default: vi.fn(), jsPDF: vi.fn() }));

import RentalReceiptPdfTemplate from "../../../Pages/BillsTemplates/RentalReceiptPdfTempate";

const DEFAULT_NOTES = '"Your comfort is our priority – See you again at Smart Stay!"';
const DEFAULT_TERMS =
  "Tenants must pay all dues on or before the due date, maintain cleanliness, and follow PG rules; failure may lead to penalties or termination of stay.";
const GREEN = "rgb(0, 163, 46)";

const rentalTemplate = (over = {}) => ({
  id: 3,
  type: "RENTAL",
  typeId: 3,
  receiptLogoUrl: "https://img/custom-logo.png",
  receiptMobileNumber: "9111111111",
  receiptMailId: "custom@pg.com",
  receiptSignatureUrl: "https://img/custom-sign.png",
  receiptNotes: "Thanks for staying",
  receiptTermsAndCondition: "Pay by the 5th",
  receiptTemplateColor: "rgba(10, 20, 30, 0.5)",
  ...over,
});

const billsList = (over = {}, tpl = {}) => ({
  templates: [{ id: 1, type: "INVOICE" }, rentalTemplate(tpl)],
  mobile: "9000000000",
  emailId: "pg@example.com",
  logo: "https://img/global-logo.png",
  signature: "https://img/global-sign.png",
  isLogoCustomized: false,
  isSignatureCustomized: false,
  isMailIdCustomized: false,
  isMobileCustomized: false,
  ...over,
});

const hostel = {
  name: "Sunrise PG",
  street: "12 Main Road",
  area: "Adyar",
  landmark: "Near Park",
  city: "Chennai",
  state: "Tamil Nadu",
  pinCode: 600020,
};

const buildState = ({ Settings = {}, hotel = hostel, hostelId = 5 } = {}) => ({
  login: { selectedHostel_Id: hostelId },
  UsersList: { hotelDetailsinPg: hotel },
  Settings,
});

const setup = ({ props = {}, ...stateOpts } = {}) =>
  renderWithStore(<RentalReceiptPdfTemplate {...props} />, {
    preloadedState: buildState(stateOpts),
  });

const rerenderWith = (utils, props) =>
  utils.rerender(
    <Provider store={utils.store}>
      <MemoryRouter>
        <RentalReceiptPdfTemplate {...props} />
      </MemoryRouter>
    </Provider>,
  );

// Swap the store state in place (the template reacts to status codes in it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const title = () => screen.getByText("Payment Receipt");
const dividers = (container) => container.querySelectorAll("hr");
const footerValue = (label) => screen.getByText(new RegExp(`^${label}:`)).querySelector("span");

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("RentalReceiptPdfTemplate", () => {
  describe("defaults without a RENTAL template", () => {
    it("renders the default logo, notes, terms, green theme and empty contact", () => {
      const { store, container } = setup();
      expect(screen.getByAltText("upload")).toBeInTheDocument();
      expect(screen.queryByAltText("Preview")).toBeNull();
      expect(screen.getByText(DEFAULT_NOTES)).toBeInTheDocument();
      expect(screen.getByText(DEFAULT_TERMS)).toBeInTheDocument();
      expect(screen.queryByAltText("Digital Signature")).toBeNull();
      expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
      expect(footerValue("Email").textContent).toBe("");
      expect(footerValue("Contact").textContent).toBe("");
      expect(title()).toHaveStyle({ color: GREEN });
      expect(screen.getByText("Receipt to:")).toHaveStyle({ color: GREEN });
      expect(screen.getByText("Terms and Conditions")).toHaveStyle({ color: GREEN });
      dividers(container).forEach((hr) => expect(hr.style.background).toContain(GREEN));
      expect(dividers(container)).toHaveLength(2);
      expect(store.dispatched).toEqual([]);
    });

    it("ignores a template list without a RENTAL entry", () => {
      setup({ props: { BillsTemplateList: billsList({ templates: [{ id: 1, type: "INVOICE" }] }) } });
      expect(screen.getByAltText("upload")).toBeInTheDocument();
      expect(screen.getByText(DEFAULT_NOTES)).toBeInTheDocument();
      expect(footerValue("Email").textContent).toBe("");
    });

    it("renders the hostel name and address lines from the store", () => {
      setup();
      expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
      const addr = screen.getByText(/12 Main Road/);
      expect(addr.innerHTML).toBe(
        "12 Main Road, Adyar, Near Park<br>Chennai, Tamil Nadu - 600020<br>",
      );
    });

    it("skips empty address parts and lines", () => {
      const { unmount } = setup({ hotel: { name: "X", city: "Madurai" } });
      expect(screen.getByText("Madurai").innerHTML).toBe("Madurai<br>");
      unmount();

      // Only a pin code still produces a line starting with " - ".
      setup({ hotel: { name: "Y", pinCode: 600001 } });
      expect(screen.getByText(/600001/).innerHTML).toBe(" - 600001<br>");
    });

    it("renders without hostel details", () => {
      const { container } = setup({ hotel: undefined });
      expect(title()).toBeInTheDocument();
      expect(container.textContent).not.toContain("undefined");
    });
  });

  describe("static sample content", () => {
    it("shows hard-coded sample tenant, receipt numbers, amounts and invoice row", () => {
      // Suspicious: the preview never reads tenant/receipt data; everything below is
      // hard-coded sample text, including a "Security Deposit (Advance)" label on a rental receipt.
      setup({ props: { BillsTemplateList: billsList() } });
      expect(screen.getByText("Mr. Muthuraja M")).toBeInTheDocument();
      expect(screen.getByText("+91 9876543210")).toBeInTheDocument();
      expect(screen.getByText("No 103 - 02")).toBeInTheDocument();
      expect(screen.getByText(/9, 8th Main Rd, Someshwara Nagar/)).toBeInTheDocument();
      expect(screen.getByText("Receipt No :").nextSibling).toHaveTextContent("#SSR001");
      expect(screen.getByText("Invoice Ref :").nextSibling).toHaveTextContent("#324515");
      expect(screen.getByText("Date :").nextSibling).toHaveTextContent("31 March 2024");
      expect(screen.getByText("Payment Mode :").nextSibling).toHaveTextContent("UPI / Net Banking");
      expect(screen.getByText(/TOTAL PAID AMOUNT/)).toHaveTextContent("Security Deposit (Advance)");
      expect(screen.getByText("₹ 5000")).toBeInTheDocument();
      expect(screen.getByText("Five Thousand Rupees only")).toBeInTheDocument();
      expect(screen.getByAltText("payment received")).toBeInTheDocument();
      const headers = screen.getAllByRole("columnheader").map((th) => th.textContent);
      expect(headers).toEqual(["INVOICE NO.", "INV DATE", "INVOICE AMOUNT", "PAYMENT AMOUNT"]);
      const cells = screen.getAllByRole("cell").map((td) => td.textContent);
      expect(cells).toEqual(["INV-501", "03-11-2025", "₹ 3000", "₹ 3000"]);
    });

    it("never shows the loading spinner or the full-view overlay", () => {
      // Suspicious: setLoading(true) and setShowFullView(true) only exist in commented-out code,
      // so the spinner and the whole full-view block (incl. its unwired zoom/download/print
      // buttons) are unreachable.
      const { container } = setup({ props: { BillsTemplateList: billsList() } });
      expect(container.querySelector('[style*="spin"]')).toBeNull();
      expect(screen.queryByTestId("rental-receipt-pdf-tempate-show-full-view-action")).toBeNull();
      expect(screen.queryByTestId("rental-receipt-pdf-tempate-btn-5")).toBeNull();
      expect(screen.queryByRole("button")).toBeNull();
    });
  });

  describe("RENTAL template from BillsTemplateList", () => {
    it("uses global logo, mobile, email and signature when nothing is customised", () => {
      setup({ props: { BillsTemplateList: billsList() } });
      expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://img/global-logo.png");
      expect(screen.queryByAltText("upload")).toBeNull();
      expect(footerValue("Email")).toHaveTextContent("pg@example.com");
      expect(footerValue("Contact")).toHaveTextContent("9000000000");
      expect(screen.getByAltText("Digital Signature")).toHaveAttribute(
        "src",
        "https://img/global-sign.png",
      );
      expect(screen.getByText("Thanks for staying")).toBeInTheDocument();
      expect(screen.getByText("Pay by the 5th")).toBeInTheDocument();
    });

    it("uses the template's own values when each field is customised", () => {
      setup({
        props: {
          BillsTemplateList: billsList({
            isLogoCustomized: true,
            isSignatureCustomized: true,
            isMailIdCustomized: true,
            isMobileCustomized: true,
          }),
        },
      });
      expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://img/custom-logo.png");
      expect(footerValue("Email")).toHaveTextContent("custom@pg.com");
      expect(footerValue("Contact")).toHaveTextContent("9111111111");
      expect(screen.getByAltText("Digital Signature")).toHaveAttribute(
        "src",
        "https://img/custom-sign.png",
      );
    });

    it("customised mobile/email fall back to the global value when the template has none", () => {
      setup({
        props: {
          BillsTemplateList: billsList(
            { isMailIdCustomized: true, isMobileCustomized: true },
            { receiptMobileNumber: "", receiptMailId: null },
          ),
        },
      });
      expect(footerValue("Email")).toHaveTextContent("pg@example.com");
      expect(footerValue("Contact")).toHaveTextContent("9000000000");
    });

    it("customised logo/signature without a template value show the default logo and no signature", () => {
      // Unlike mobile/email, logo and signature do not fall back to the global value.
      setup({
        props: {
          BillsTemplateList: billsList(
            { isLogoCustomized: true, isSignatureCustomized: true },
            { receiptLogoUrl: undefined, receiptSignatureUrl: undefined },
          ),
        },
      });
      expect(screen.getByAltText("upload")).toBeInTheDocument();
      expect(screen.queryByAltText("Digital Signature")).toBeNull();
    });

    it("blank global values leave the fields empty", () => {
      setup({
        props: {
          BillsTemplateList: billsList({ mobile: undefined, emailId: undefined, logo: undefined, signature: undefined }),
        },
      });
      expect(screen.getByAltText("upload")).toBeInTheDocument();
      expect(footerValue("Email").textContent).toBe("");
      expect(footerValue("Contact").textContent).toBe("");
      expect(screen.queryByAltText("Digital Signature")).toBeNull();
    });

    it("missing notes/terms on the template wipe the defaults to empty", () => {
      // Suspicious: a RENTAL template without notes/terms blanks the preview instead of
      // keeping the built-in default copy.
      setup({
        props: {
          BillsTemplateList: billsList({}, { receiptNotes: undefined, receiptTermsAndCondition: "" }),
        },
      });
      expect(screen.queryByText(DEFAULT_NOTES)).toBeNull();
      expect(screen.queryByText(DEFAULT_TERMS)).toBeNull();
      expect(screen.getByText("Terms and Conditions").nextSibling.textContent).toBe("");
    });
  });

  describe("template colour", () => {
    const colourFor = (receiptTemplateColor) => {
      const { unmount, container } = setup({
        props: { BillsTemplateList: billsList({}, { receiptTemplateColor }) },
      });
      const out = { title: title().style.color, hr: dividers(container)[0].style.background };
      unmount();
      return out;
    };

    it("an rgba theme replaces the green gradient everywhere", () => {
      const { container } = setup({ props: { BillsTemplateList: billsList() } });
      expect(title()).toHaveStyle({ color: "rgba(10, 20, 30, 0.5)" });
      expect(screen.getByText("Receipt to:")).toHaveStyle({ color: "rgba(10, 20, 30, 0.5)" });
      dividers(container).forEach((hr) =>
        expect(hr.style.background).toContain("rgba(10, 20, 30, 0.5)"),
      );
    });

    it("parses compact rgba strings and integer alpha", () => {
      expect(colourFor("rgba(1,2,3,1)").title).toBe("rgb(1, 2, 3)");
    });

    it.each([
      ["a hex colour", "#FF0000"],
      ["an empty string", ""],
      ["whitespace", "   "],
      ["undefined", undefined],
      ["an unparseable rgba", "rgba(1, 2, 3)"],
    ])("%s keeps the default green", (_label, value) => {
      const out = colourFor(value);
      expect(out.title).toBe(GREEN);
      expect(out.hr).toContain(GREEN);
    });
  });

  describe("templateReceiptThemes overrides", () => {
    const themes = {
      logoPreview: "blob:logo",
      mobilenum: "9222222222",
      email: "live@pg.com",
      signaturePreview: "blob:sign",
      notes: "Live notes",
      terms: "Live terms",
      color: { r: 200, g: 0, b: 0, a: 1 },
    };

    it("overrides the template values with the live customisation", () => {
      setup({ props: { BillsTemplateList: billsList(), templateReceiptThemes: themes } });
      expect(screen.getByAltText("Preview")).toHaveAttribute("src", "blob:logo");
      expect(footerValue("Email")).toHaveTextContent("live@pg.com");
      expect(footerValue("Contact")).toHaveTextContent("9222222222");
      expect(screen.getByAltText("Digital Signature")).toHaveAttribute("src", "blob:sign");
      expect(screen.getByText("Live notes")).toBeInTheDocument();
      expect(screen.getByText("Live terms")).toBeInTheDocument();
      expect(title()).toHaveStyle({ color: "rgb(200, 0, 0)" });
    });

    it("applies without a template list and turns off the gradient", () => {
      const { container } = setup({ props: { templateReceiptThemes: { color: { r: 1, g: 2, b: 3, a: 0.4 } } } });
      expect(title()).toHaveStyle({ color: "rgba(1, 2, 3, 0.4)" });
      expect(dividers(container)[1].style.background).toContain("rgba(1, 2, 3, 0.4)");
      // other fields keep their defaults
      expect(screen.getByText(DEFAULT_NOTES)).toBeInTheDocument();
      expect(screen.getByAltText("upload")).toBeInTheDocument();
    });

    it("falsy theme fields keep the template values", () => {
      setup({
        props: {
          BillsTemplateList: billsList(),
          templateReceiptThemes: { logoPreview: "", email: "", notes: "", color: null, mobilenum: "9333333333" },
        },
      });
      expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://img/global-logo.png");
      expect(footerValue("Email")).toHaveTextContent("pg@example.com");
      expect(footerValue("Contact")).toHaveTextContent("9333333333");
      expect(screen.getByText("Thanks for staying")).toBeInTheDocument();
      expect(title()).toHaveStyle({ color: "rgba(10, 20, 30, 0.5)" });
    });

    it("an empty string or object (SettingInvoice's initial value) changes nothing", () => {
      const { unmount } = setup({ props: { BillsTemplateList: billsList(), templateReceiptThemes: "" } });
      expect(footerValue("Email")).toHaveTextContent("pg@example.com");
      unmount();
      setup({ props: { templateReceiptThemes: {} } });
      expect(screen.getByText(DEFAULT_NOTES)).toBeInTheDocument();
    });

    it("a string colour (as the propTypes declare) is ignored and the stale green stays", () => {
      // Suspicious: propTypes say color is a string, but the code reads color.r/g/b/a, so it
      // builds "rgba(undefined, …)", which the DOM rejects; the first-render green remains.
      setup({ props: { templateReceiptThemes: { color: "rgba(1, 2, 3, 1)" } } });
      expect(dividers(document.body)[0].style.background).toContain(GREEN);
      expect(title().style.color).toBe(GREEN);
    });

    it("reapplies when the props change", () => {
      const utils = setup({ props: { BillsTemplateList: billsList() } });
      expect(footerValue("Email")).toHaveTextContent("pg@example.com");
      rerenderWith(utils, { BillsTemplateList: billsList(), templateReceiptThemes: { email: "new@pg.com" } });
      expect(footerValue("Email")).toHaveTextContent("new@pg.com");
      // clearing the overrides re-runs the template branch and restores its values
      rerenderWith(utils, { BillsTemplateList: billsList(), templateReceiptThemes: {} });
      expect(footerValue("Email")).toHaveTextContent("pg@example.com");
    });

    it("without a template, clearing the overrides does not revert them", () => {
      const utils = setup({ props: { templateReceiptThemes: { notes: "Temp", color: { r: 1, g: 1, b: 1, a: 1 } } } });
      expect(screen.getByText("Temp")).toBeInTheDocument();
      rerenderWith(utils, { templateReceiptThemes: {} });
      expect(screen.getByText("Temp")).toBeInTheDocument();
      expect(title()).toHaveStyle({ color: "rgb(1, 1, 1)" });
    });
  });

  describe("status-code follow-ups", () => {
    it("a 200 add-template code reloads the template list and clears it after 1s", () => {
      const { store } = setup({ hostelId: 9 });
      updateState(store, buildState({ hostelId: 9, Settings: { settingsBillsAddTemplateSucesscode: 200 } }));
      expect(store.dispatched).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 9 }]);
      act(() => vi.advanceTimersByTime(999));
      expect(ofType(store, "CLEAR_ADD_BILLS_TEMPLATE_STATUS_CODE")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_ADD_BILLS_TEMPLATE_STATUS_CODE")).toHaveLength(1);
    });

    it("a 200 global-settings code clears it after 1s", () => {
      const { store } = setup({ Settings: { settingGlobalAddStatusCode: 200 } });
      expect(store.dispatched).toEqual([]);
      act(() => vi.advanceTimersByTime(999));
      expect(ofType(store, "CLEAR_ADD_GLOBAL_SETTINGS")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toEqual([{ type: "CLEAR_ADD_GLOBAL_SETTINGS" }]);
    });

    it("a 500 template-list error clears it after 500ms", () => {
      const { store } = setup({ Settings: { SettingsBilltemplategetErrorCode: 500 } });
      act(() => vi.advanceTimersByTime(499));
      expect(store.dispatched).toEqual([]);
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toEqual([{ type: "CLEAR_ERROR_TEMPLATELIST_STATUS_CODE" }]);
    });

    it("other codes are ignored", () => {
      const { store } = setup({
        Settings: {
          settingsBillsAddTemplateSucesscode: 201,
          settingGlobalAddStatusCode: 400,
          SettingsBilltemplategetErrorCode: 404,
        },
      });
      act(() => vi.advanceTimersByTime(2000));
      expect(store.dispatched).toEqual([]);
    });

    it("crashes when the Settings slice is missing", () => {
      // Suspicious: effect deps read state.Settings.<code> without optional chaining.
      expect(() =>
        render(
          <Provider store={{ getState: () => ({ login: {}, UsersList: {} }), subscribe: () => () => {}, dispatch: vi.fn() }}>
            <RentalReceiptPdfTemplate />
          </Provider>,
        ),
      ).toThrow(TypeError);
    });
  });

  describe("fade-in observer", () => {
    it("creates a new IntersectionObserver on every render (effect has no deps)", () => {
      // Suspicious: the effect has no dependency array and never disconnects.
      const ctor = vi.fn();
      const Original = globalThis.IntersectionObserver;
      class Spy {
        constructor(...args) {
          ctor(...args);
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      }
      globalThis.IntersectionObserver = Spy;
      try {
        const utils = setup();
        const afterMount = ctor.mock.calls.length;
        expect(afterMount).toBeGreaterThanOrEqual(1);
        expect(ctor.mock.calls[0][1]).toEqual({ threshold: 0.5 });
        rerenderWith(utils, { templateReceiptThemes: { notes: "again" } });
        expect(ctor.mock.calls.length).toBeGreaterThan(afterMount);
      } finally {
        globalThis.IntersectionObserver = Original;
      }
    });
  });
});
