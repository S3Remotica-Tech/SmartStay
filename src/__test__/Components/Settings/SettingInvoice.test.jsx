/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, waitFor, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import SettingInvoice from "../../../Pages/Settings/SettingInvoice";
import { permissionState } from "../../testUtils";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("react-toastify", () => ({ toast: { error: toastError } }));

// react-select as a list of buttons that renders the custom components the page hands over.
vi.mock("react-select", async () => {
  const React = await import("react");
  const components = {
    Option: ({ children }) => React.createElement("div", { "data-role": "option" }, children),
    SingleValue: ({ children }) => React.createElement("div", { "data-role": "single" }, children),
    DropdownIndicator: ({ children }) => React.createElement("div", { "data-role": "dd" }, children),
    GroupHeading: ({ children }) => React.createElement("div", { "data-role": "group" }, children),
  };
  const Select = ({ options = [], value, onChange, components: c = {} }) =>
    React.createElement(
      "div",
      null,
      React.createElement(
        "span",
        { "data-role": "value" },
        value && typeof value === "object" ? value.label : String(value ?? ""),
      ),
      value && typeof value === "object" && c.SingleValue
        ? React.createElement(c.SingleValue, { data: value })
        : null,
      c.DropdownIndicator ? React.createElement(c.DropdownIndicator, {}) : null,
      c.GroupHeading ? React.createElement(c.GroupHeading, { data: { label: "Group" } }) : null,
      c.IndicatorSeparator ? c.IndicatorSeparator() : null,
      options.map((o) =>
        React.createElement(
          "button",
          { key: o.value, type: "button", onClick: () => onChange(o) },
          c.Option ? React.createElement(c.Option, { data: o }) : o.label,
        ),
      ),
    );
  return { default: Select, components };
});

vi.mock("react-colorful", () => ({
  RgbaColorPicker: ({ color, onChange, ...rest }) => (
    <div data-testid={rest["data-testid"]} data-color={JSON.stringify(color)}>
      <button type="button" data-testid="picker-change" onClick={() => onChange({ r: 10, g: 20, b: 30, a: 0.5 })}>
        pick
      </button>
    </div>
  ),
}));

vi.mock("../../../Pages/BillsTemplates/AdvanceCustomizeSettings", () => ({
  default: ({ hostelid, BillsTemplateList, onTemplateChange }) => (
    <div data-testid="advance-customize" data-hostel={hostelid} data-template={BillsTemplateList?.templateId}>
      <button type="button" data-testid="advance-theme" onClick={() => onTemplateChange("theme-A")}>
        theme
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/BillsTemplates/ReceiptCustomize", () => ({
  default: ({ hostelid, BillsTemplateList, onTemplateReceiptChange }) => (
    <div data-testid="receipt-customize" data-hostel={hostelid} data-template={BillsTemplateList?.templateId}>
      <button type="button" data-testid="receipt-theme" onClick={() => onTemplateReceiptChange("theme-R")}>
        theme
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/BillsTemplates/SecurityDepositInvoice", () => ({
  default: ({ hostelid, BillsTemplateList, templateThemes }) => (
    <div data-testid="deposit-preview" data-hostel={hostelid} data-template={BillsTemplateList?.templateId} data-theme={templateThemes} />
  ),
}));
vi.mock("../../../Pages/BillsTemplates/RentalReceiptPdfTempate", () => ({
  default: ({ hostelid, BillsTemplateList, templateReceiptThemes }) => (
    <div data-testid="receipt-preview" data-hostel={hostelid} data-template={BillsTemplateList?.templateId} data-theme={templateReceiptThemes} />
  ),
}));
vi.mock("../../../Pages/Banking/AddNewAccount", () => ({
  default: ({ show, handleClose }) => (
    <div data-testid="add-new-account" data-show={String(show)}>
      <button type="button" data-testid="add-account-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Utils/PermissionDeniedMessage", () => ({
  default: () => <div data-testid="permission-denied">denied</div>,
}));

const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

const rental = (over = {}) => ({
  type: "RENTAL",
  typeId: "ty1",
  prefix: "INV",
  suffix: "100",
  gstPercentile: "10",
  invoiceTermsAndCondition: "Pay on time",
  invoiceNotes: "Thank you",
  invoiceTemplateColor: "rgba(10, 20, 30, 0.5)",
  qrCodeUrl: "https://cdn/qr.png",
  selectedBankId: null,
  accountNumber: "1234567890",
  ifscCode: "IFSC0001",
  bankName: "Axis",
  upiId: "pg@upi",
  ...over,
});

const tpl = (over = {}) => ({
  hostelId: "h1",
  templateId: "t1",
  mobile: "9876543210",
  emailId: "owner@pg.com",
  logo: "https://cdn/logo.png",
  signature: "https://cdn/sig.png",
  isLogoCustomized: false,
  isMobileCustomized: false,
  isMailIdCustomized: false,
  isSignatureCustomized: false,
  templates: [rental()],
  ...over,
});

const BANKS = [
  { bankId: "b1", displayName: "Main Account", bankName: "Axis", accountType: "BANK" },
  { bankId: "b2", displayName: "Petty Cash", cashAccountType: "Cash box", accountType: "CASH", isDefault: true },
  { bankingId: "b3", accountHolderName: "Holder Only", bankName: "HDFC", accountType: "BANK" },
];

// The server's answers are played through TEST_PATCH after the page is open.
const setup = ({
  perms = ALL,
  subscription = true,
  hostel = "h1",
  hostelid = "h1",
  hotel = {},
  usersList = {},
  slices = {},
} = {}) => {
  const dispatched = [];
  const perm = permissionState("Bills", perms, subscription);
  const handleFormPage = vi.fn();
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    {
      ...perm,
      login: { selectedHostel_Id: hostel },
      Settings: {},
      InvoiceList: {},
      bankingDetails: {},
      createAccount: {},
      ...slices,
      UsersList: {
        ...perm.UsersList,
        hotelDetailsinPg: { ...perm.UsersList.hotelDetailsinPg, ...hotel },
        ...usersList,
      },
    },
  );
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <SettingInvoice hostelid={hostelid} handleFormPage={handleFormPage} />
      </MemoryRouter>
    </Provider>,
  );
  const patch = (slice, values) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: values });
    });
  return { store, dispatched, patch, handleFormPage, ...utils };
};

const ofType = (list, type) => list.filter((a) => a.type === type);
const id = (suffix) => screen.getByTestId(`setting-invoice-${suffix}`);
const queryId = (suffix) => screen.queryByTestId(`setting-invoice-${suffix}`);
const spinner = (container) => container.querySelector(".animate-spin");
const file = (name = "a.png", type = "image/png") => new File(["x"], name, { type });

const loadTemplate = (patch, template = tpl()) =>
  patch("Settings", { SettingsBilltemplategetsuccessCode: 200, settingsBillsTemplateList: template });

// Template loaded, global (inherited) settings view opened.
const openGlobal = (opts = {}, template = tpl()) => {
  const utils = setup(opts);
  loadTemplate(utils.patch, template);
  fireEvent.click(id("edit-btn"));
  return utils;
};

// Template loaded, "Go to Templates" clicked.
const openForm = (opts = {}, template = tpl()) => {
  const utils = setup(opts);
  loadTemplate(utils.patch, template);
  fireEvent.click(id("go-to-templates-btn-2"));
  return utils;
};

let blobCounter = 0;
beforeEach(() => {
  blobCounter = 0;
  // Known dev-only notices from the page itself: it selects the whole store, its propTypes
  // declare hostelid as a function (it is a string), and the mobile input starts out undefined.
  const NOISE = ["returned the root state", "Invalid prop `hostelid`", "uncontrolled input"];
  const quiet = (orig) => (...args) => {
    const text = args.map(String).join(" ");
    if (!NOISE.some((n) => text.includes(n))) orig(...args);
  };
  const origWarn = console.warn;
  const origError = console.error;
  vi.spyOn(console, "warn").mockImplementation(quiet(origWarn));
  vi.spyOn(console, "error").mockImplementation(quiet(origError));
  toastError.mockClear();
  window.matchMedia =
    window.matchMedia ||
    ((query) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  URL.createObjectURL = vi.fn(() => `blob:mock-${++blobCounter}`);
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("SettingInvoice", () => {
  describe("mount and permissions", () => {
    it("loads banking, template list and hostel details for the selected hostel and shows the spinner", () => {
      const { dispatched, container } = setup();
      expect(ofType(dispatched, "BANKINGLIST")[0].payload).toBe("h1");
      expect(ofType(dispatched, "GET_TEMPLATE_LIST")[0].payload).toBe("h1");
      expect(ofType(dispatched, "PARTICULAR_HOSTEL_DETAILS")[0].payload).toEqual({ hostel_id: "h1" });
      expect(spinner(container)).toBeInTheDocument();
    });

    it("loads nothing and shows no spinner without a selected hostel", () => {
      const { dispatched, container } = setup({ hostel: null });
      expect(ofType(dispatched, "BANKINGLIST")).toHaveLength(0);
      expect(ofType(dispatched, "GET_TEMPLATE_LIST")).toHaveLength(0);
      expect(spinner(container)).not.toBeInTheDocument();
    });

    it("reloads the data when another hostel is selected (and only once per hostel)", () => {
      const { dispatched, patch } = setup();
      patch("login", { selectedHostel_Id: "h2" });
      expect(ofType(dispatched, "BANKINGLIST").map((a) => a.payload)).toEqual(["h1", "h2"]);
      expect(ofType(dispatched, "PARTICULAR_HOSTEL_DETAILS")[1].payload).toEqual({ hostel_id: "h2" });
      patch("login", { selectedHostel_Id: "h2", other: 1 });
      expect(ofType(dispatched, "BANKINGLIST")).toHaveLength(2);
    });

    it("shows the permission-denied view when the user cannot read bills", () => {
      setup({ perms: { ...ALL, canRead: false }, hostel: null });
      expect(screen.getByText("Bill Template Manager")).toBeInTheDocument();
      expect(screen.getByTestId("permission-denied")).toBeInTheDocument();
      expect(queryId("edit-btn")).not.toBeInTheDocument();
      expect(screen.queryByText("Bill Templates")).not.toBeInTheDocument();
    });

    it("shows the list of bill-template cards when the user can read", () => {
      setup();
      expect(screen.getByText("Bill Templates")).toBeInTheDocument();
      expect(screen.getByText("Global Bill Setting")).toBeInTheDocument();
      expect(screen.getByText("Add your basic billing details here")).toBeInTheDocument();
      expect(screen.getByText("Templates")).toBeInTheDocument();
      expect(screen.queryByTestId("permission-denied")).not.toBeInTheDocument();
    });

    it("clears the spinner and stores the template list when the server answers 200", () => {
      const { patch, container } = setup();
      expect(spinner(container)).toBeInTheDocument();
      loadTemplate(patch);
      expect(spinner(container)).not.toBeInTheDocument();
    });
  });

  describe("Go to Templates", () => {
    it("is disabled until the global settings (mobile) exist", () => {
      setup();
      expect(id("go-to-templates-btn")).toBeDisabled();
      expect(queryId("go-to-templates-btn-2")).not.toBeInTheDocument();
    });

    it("shows the tooltip explaining why while the global settings are missing", async () => {
      setup();
      fireEvent.mouseOver(id("go-to-templates-btn").parentElement);
      expect(await screen.findByText(/Set the Global bill settings before entering the/)).toBeInTheDocument();
    });

    it("is enabled once the template list carries a mobile number", () => {
      const { patch } = setup();
      loadTemplate(patch);
      expect(id("go-to-templates-btn-2")).toBeEnabled();
      expect(queryId("go-to-templates-btn")).not.toBeInTheDocument();
    });

    it("warns with a toast and stays on the list when no hostel is selected", () => {
      const { patch, handleFormPage } = setup({ hostel: null });
      loadTemplate(patch);
      fireEvent.click(id("go-to-templates-btn-2"));
      expect(toastError).toHaveBeenCalledTimes(1);
      expect(toastError.mock.calls[0][0]).toBe("Please add a hostel before adding Invoice information.");
      expect(handleFormPage).not.toHaveBeenCalled();
      expect(screen.getByText("Bill Templates")).toBeInTheDocument();
    });

    it("opens the template form, tells the parent and refreshes the template list", () => {
      const { dispatched, handleFormPage } = openForm();
      expect(handleFormPage).toHaveBeenCalledWith(true);
      expect(ofType(dispatched, "GET_TEMPLATE_LIST")).toHaveLength(2);
      expect(screen.getByText("Customize Bill Templates")).toBeInTheDocument();
      expect(screen.getByText("Global Bill Settings")).toBeInTheDocument();
      // card list is hidden while the form is open
      expect(screen.queryByText("Bill Templates")).not.toBeInTheDocument();
    });

    it("closes the form with the back arrow and returns to the list", () => {
      const { handleFormPage } = openForm();
      fireEvent.click(id("leftarrow-img"));
      expect(handleFormPage).toHaveBeenLastCalledWith(false);
      expect(screen.getByText("Bill Templates")).toBeInTheDocument();
      expect(screen.queryByText("Customize Bill Templates")).not.toBeInTheDocument();
    });
  });

  describe("global bill settings view", () => {
    it("opens from the Edit button and goes back with the arrow", () => {
      setup();
      fireEvent.click(id("edit-btn"));
      expect(screen.getByText("Bill Template Manager")).toBeInTheDocument();
      expect(screen.getByText(/Add your basic billing details here. These will appear on/)).toBeInTheDocument();
      fireEvent.click(id("leftarrow-img-2"));
      expect(screen.getByText("Bill Templates")).toBeInTheDocument();
    });

    it("pre-fills the fields from the loaded template", () => {
      openGlobal();
      expect(id("9876543210-input-2")).toHaveValue("9876543210");
      expect(id("example-email-com-input")).toHaveValue("owner@pg.com");
      expect(screen.getByAltText("logo-preview")).toHaveAttribute("src", "https://cdn/logo.png");
      expect(screen.getByAltText("uploaded-signature")).toHaveAttribute("src", "https://cdn/sig.png");
      expect(id("hostel-pg-logo-checkbox")).not.toBeChecked();
      expect(id("contact-number-checkbox")).not.toBeChecked();
      expect(id("e-mail-address-checkbox")).not.toBeChecked();
      expect(id("digital-signature-upload-checkbox")).not.toBeChecked();
    });

    it("pre-ticks the customize checkboxes from the template flags", () => {
      openGlobal(
        {},
        tpl({ isLogoCustomized: true, isMobileCustomized: true, isMailIdCustomized: true, isSignatureCustomized: true }),
      );
      expect(id("hostel-pg-logo-checkbox")).toBeChecked();
      expect(id("contact-number-checkbox")).toBeChecked();
      expect(id("e-mail-address-checkbox")).toBeChecked();
      expect(id("digital-signature-upload-checkbox")).toBeChecked();
    });

    it("shows the empty states when the template has no logo or signature", () => {
      openGlobal({}, tpl({ logo: null, signature: null }));
      expect(screen.queryByAltText("logo-preview")).not.toBeInTheDocument();
      expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
    });

    it("labels the save button Update when a mobile exists and Save otherwise", () => {
      openGlobal();
      expect(id("save-template-btn-2")).toHaveTextContent("Update");
    });

    it("labels the save button Save before any global settings exist", () => {
      const { patch } = setup();
      fireEvent.click(id("edit-btn"));
      patch("Settings", { SettingsBilltemplategetsuccessCode: 200, settingsBillsTemplateList: tpl({ mobile: "" }) });
      expect(id("save-template-btn-2")).toHaveTextContent("Save");
    });

    it("toggles every customize checkbox", () => {
      openGlobal();
      ["hostel-pg-logo", "contact-number", "e-mail-address", "digital-signature-upload"].forEach((name) => {
        const box = id(`${name}-checkbox`);
        fireEvent.click(box);
        expect(box).toBeChecked();
        fireEvent.click(box);
        expect(box).not.toBeChecked();
      });
    });

    it("keeps only digits in the mobile field and validates its length", () => {
      openGlobal();
      const input = id("9876543210-input-2");
      fireEvent.change(input, { target: { value: "98a76" } });
      expect(input).toHaveValue("9876");
      expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
      fireEvent.change(input, { target: { value: "9876543210" } });
      expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
      fireEvent.change(input, { target: { value: "98765432101" } });
      expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
      fireEvent.change(input, { target: { value: "" } });
      expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
    });

    it("lowercases the email and validates its format", () => {
      openGlobal();
      const input = id("example-email-com-input");
      fireEvent.change(input, { target: { value: "Bad@Mail" } });
      expect(input).toHaveValue("bad@mail");
      expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
      fireEvent.change(input, { target: { value: "Good@Mail.COM" } });
      expect(input).toHaveValue("good@mail.com");
      expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
      fireEvent.change(input, { target: { value: "x" } });
      fireEvent.change(input, { target: { value: "" } });
      expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
    });

    it("accepts only image files for the logo", () => {
      openGlobal();
      fireEvent.change(id("file-change-file"), { target: { files: [file("a.txt", "text/plain")] } });
      expect(screen.getByText("Please select a valid PNG or image file.")).toBeInTheDocument();
      expect(screen.getByAltText("logo-preview")).toHaveAttribute("src", "https://cdn/logo.png");

      fireEvent.change(id("file-change-file"), { target: { files: [file()] } });
      expect(screen.queryByText("Please select a valid PNG or image file.")).not.toBeInTheDocument();
      expect(screen.getByAltText("logo-preview")).toHaveAttribute("src", "blob:mock-1");
    });

    it("revokes the previous logo preview URL when the preview changes", () => {
      openGlobal();
      fireEvent.change(id("file-change-file"), { target: { files: [file()] } });
      fireEvent.change(id("file-change-file"), { target: { files: [file("b.png")] } });
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
    });

    it("reports an invalid file for an empty logo selection (cancelled dialog)", () => {
      openGlobal();
      fireEvent.change(id("file-change-file"), { target: { files: [] } });
      expect(screen.getByText("Please select a valid PNG or image file.")).toBeInTheDocument();
    });

    it("removes a local (blob) logo preview with the hover trash and does not call the server", () => {
      const { dispatched } = openGlobal();
      fireEvent.change(id("file-change-file"), { target: { files: [file()] } });
      fireEvent.mouseEnter(screen.getByAltText("logo-preview").parentElement);
      fireEvent.click(id("action-4"));
      expect(screen.queryByAltText("logo-preview")).not.toBeInTheDocument();
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")).toHaveLength(0);
    });

    it("deletes a stored logo on the server and clears the preview", () => {
      const { dispatched } = openGlobal();
      fireEvent.mouseEnter(screen.getByAltText("logo-preview").parentElement);
      fireEvent.click(id("action-4"));
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")[0].payload).toEqual({
        hostelId: "h1",
        templateId: "t1",
        type: "LOGO",
      });
      expect(screen.queryByAltText("logo-preview")).not.toBeInTheDocument();
    });

    it("skips the server call for a stored logo when the template has no hostelId", () => {
      const { dispatched } = openGlobal({}, tpl({ hostelId: undefined }));
      fireEvent.mouseEnter(screen.getByAltText("logo-preview").parentElement);
      fireEvent.click(id("action-4"));
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")).toHaveLength(0);
      expect(screen.queryByAltText("logo-preview")).not.toBeInTheDocument();
    });

    it("hides the logo trash again on mouse leave", () => {
      openGlobal();
      const wrap = screen.getByAltText("logo-preview").parentElement;
      fireEvent.mouseEnter(wrap);
      expect(queryId("action-4")).toBeInTheDocument();
      fireEvent.mouseLeave(wrap);
      expect(queryId("action-4")).not.toBeInTheDocument();
    });

    it("does nothing when the logo trash is clicked without delete permission", () => {
      const { dispatched } = openGlobal({ perms: { ...ALL, canDelete: false } });
      fireEvent.mouseEnter(screen.getByAltText("logo-preview").parentElement);
      fireEvent.click(id("action-4"));
      expect(screen.getByAltText("logo-preview")).toBeInTheDocument();
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")).toHaveLength(0);
    });

    it("previews a chosen signature and demands Done before saving", () => {
      const { dispatched } = openGlobal();
      fireEvent.change(id("file-signature-change-file"), { target: { files: [file("s.png")] } });
      expect(screen.getByAltText("uploaded-signature")).toHaveAttribute("src", "blob:mock-1");
      fireEvent.click(id("save-template-btn-2"));
      expect(screen.getByText("Please click Done after selecting a signature")).toBeInTheDocument();
      expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);

      fireEvent.click(id("done-btn"));
      expect(screen.queryByText("Please click Done after selecting a signature")).not.toBeInTheDocument();
      fireEvent.click(id("save-template-btn-2"));
      expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(1);
    });

    it("ignores an empty signature selection", () => {
      openGlobal();
      fireEvent.change(id("file-signature-change-file"), { target: { files: [] } });
      expect(screen.getByAltText("uploaded-signature")).toHaveAttribute("src", "https://cdn/sig.png");
    });

    it("asks for a signature file when Done is pressed without one", () => {
      openGlobal({}, tpl({ signature: null }));
      fireEvent.click(id("done-btn"));
      expect(screen.getByText("Please select a signature file.")).toBeInTheDocument();
    });

    it("clears the signature (stored or local) with Clear and does nothing when there is none", () => {
      openGlobal();
      fireEvent.click(id("clear-btn"));
      expect(screen.queryByAltText("uploaded-signature")).not.toBeInTheDocument();
      expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
      // nothing left to clear
      fireEvent.click(id("clear-btn"));
      expect(screen.getByText("No signature uploaded")).toBeInTheDocument();

      fireEvent.change(id("file-signature-change-file"), { target: { files: [file("s.png")] } });
      expect(screen.getByAltText("uploaded-signature")).toBeInTheDocument();
      fireEvent.click(id("clear-btn"));
      expect(screen.queryByAltText("uploaded-signature")).not.toBeInTheDocument();
    });

    it("hides a signature image that fails to load", () => {
      openGlobal();
      const img = screen.getByAltText("uploaded-signature");
      fireEvent.error(img);
      expect(img.style.display).toBe("none");
    });

    it("deletes a stored signature on the server from the hover trash", () => {
      const { dispatched } = openGlobal();
      fireEvent.mouseEnter(screen.getByAltText("uploaded-signature").parentElement);
      fireEvent.click(id("action-5"));
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")[0].payload).toEqual({
        hostelId: "h1",
        templateId: "t1",
        type: "SIGNATURE",
      });
      expect(screen.queryByAltText("uploaded-signature")).not.toBeInTheDocument();
    });

    it("removes a local signature without calling the server", () => {
      const { dispatched } = openGlobal();
      fireEvent.change(id("file-signature-change-file"), { target: { files: [file("s.png")] } });
      const wrap = screen.getByAltText("uploaded-signature").parentElement;
      fireEvent.mouseEnter(wrap);
      fireEvent.click(id("action-5"));
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")).toHaveLength(0);
      expect(screen.queryByAltText("uploaded-signature")).not.toBeInTheDocument();
    });

    it("does not delete the signature without delete permission and hides the trash on leave", () => {
      const { dispatched } = openGlobal({ perms: { ...ALL, canDelete: false } });
      const wrap = screen.getByAltText("uploaded-signature").parentElement;
      fireEvent.mouseEnter(wrap);
      fireEvent.click(id("action-5"));
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")).toHaveLength(0);
      fireEvent.mouseLeave(wrap);
      expect(queryId("action-5")).not.toBeInTheDocument();
    });

    it("skips the signature server call when the template has no hostelId", () => {
      const { dispatched } = openGlobal({}, tpl({ hostelId: undefined }));
      fireEvent.mouseEnter(screen.getByAltText("uploaded-signature").parentElement);
      fireEvent.click(id("action-5"));
      expect(ofType(dispatched, "DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA")).toHaveLength(0);
    });

    it("reset empties every field and flag", () => {
      openGlobal({}, tpl({ isLogoCustomized: true, isMobileCustomized: true }));
      fireEvent.change(id("9876543210-input-2"), { target: { value: "98" } });
      fireEvent.click(id("reset-btn"));
      expect(id("9876543210-input-2")).toHaveValue("");
      expect(id("example-email-com-input")).toHaveValue("");
      expect(screen.queryByAltText("logo-preview")).not.toBeInTheDocument();
      expect(screen.queryByAltText("uploaded-signature")).not.toBeInTheDocument();
      expect(id("hostel-pg-logo-checkbox")).not.toBeChecked();
      expect(id("contact-number-checkbox")).not.toBeChecked();
      expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
    });

    it("reports no changes when nothing differs from the loaded values", () => {
      const { dispatched } = openGlobal();
      fireEvent.click(id("save-template-btn-2"));
      expect(screen.getByText("No changes detected.")).toBeInTheDocument();
      expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
    });

    it("clears the no-changes message when any field is edited", () => {
      openGlobal();
      fireEvent.click(id("save-template-btn-2"));
      fireEvent.change(id("9876543210-input-2"), { target: { value: "9876543211" } });
      expect(screen.queryByText("No changes detected.")).not.toBeInTheDocument();
    });

    it("refuses to save with an invalid mobile number", () => {
      const { dispatched } = openGlobal();
      fireEvent.change(id("9876543210-input-2"), { target: { value: "123" } });
      fireEvent.click(id("save-template-btn-2"));
      expect(screen.getByText("Please enter a valid mobile number")).toBeInTheDocument();
      expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
    });

    it("refuses to save with an invalid email", () => {
      const { dispatched } = openGlobal();
      fireEvent.change(id("example-email-com-input"), { target: { value: "nope" } });
      fireEvent.click(id("save-template-btn-2"));
      expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
      expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
    });

    it("saves the edited global settings, shows the spinner and then refreshes on success", () => {
      const { dispatched, patch, container } = openGlobal();
      fireEvent.change(id("9876543210-input-2"), { target: { value: "9000000001" } });
      fireEvent.change(id("example-email-com-input"), { target: { value: "new@pg.com" } });
      fireEvent.click(id("hostel-pg-logo-checkbox"));
      fireEvent.click(id("contact-number-checkbox"));
      fireEvent.click(id("e-mail-address-checkbox"));
      fireEvent.click(id("digital-signature-upload-checkbox"));
      fireEvent.click(id("save-template-btn-2"));

      expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload).toEqual({
        hostelId: "h1",
        mobile: "9000000001",
        email: "new@pg.com",
        isMobileCustomized: true,
        isEmailCustomized: true,
        isLogoCustomized: true,
        isSignatureCustomized: true,
        hostelLogo: "https://cdn/logo.png",
        billSignature: "https://cdn/sig.png",
      });
      expect(spinner(container)).toBeInTheDocument();

      const before = ofType(dispatched, "GET_TEMPLATE_LIST").length;
      patch("Settings", { settingGlobalAddStatusCode: 200 });
      expect(spinner(container)).not.toBeInTheDocument();
      expect(ofType(dispatched, "GET_TEMPLATE_LIST")).toHaveLength(before + 1);
      // the save / reset buttons disappear after a successful save
      expect(queryId("save-template-btn-2")).not.toBeInTheDocument();
      expect(queryId("reset-btn")).not.toBeInTheDocument();
    });

    it("shows the save buttons again after editing following a successful save", () => {
      const { patch } = openGlobal();
      patch("Settings", { settingGlobalAddStatusCode: 200 });
      expect(queryId("save-template-btn-2")).not.toBeInTheDocument();
      fireEvent.change(id("9876543210-input-2"), { target: { value: "9000000001" } });
      expect(id("save-template-btn-2")).toBeInTheDocument();
      expect(id("reset-btn")).toBeInTheDocument();
    });

    it("sends the chosen logo and signature files in the save payload", () => {
      const { dispatched } = openGlobal();
      const logo = file("logo.png");
      const sig = file("sig.png");
      fireEvent.change(id("file-change-file"), { target: { files: [logo] } });
      fireEvent.change(id("file-signature-change-file"), { target: { files: [sig] } });
      fireEvent.click(id("done-btn"));
      fireEvent.click(id("save-template-btn-2"));
      const payload = ofType(dispatched, "ADDGLOBALSETTING")[0].payload;
      expect(payload.hostelLogo).toBe(logo);
      expect(payload.billSignature).toBe(sig);
    });

    it("does not dispatch a save when the template has no templateId", () => {
      const { dispatched, container } = openGlobal({}, tpl({ templateId: undefined }));
      fireEvent.change(id("9876543210-input-2"), { target: { value: "9000000001" } });
      fireEvent.click(id("save-template-btn-2"));
      expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
      expect(spinner(container)).not.toBeInTheDocument();
    });

    it("disables saving, resetting and uploading without write permission", () => {
      openGlobal({ perms: { ...ALL, canWrite: false } });
      expect(id("save-template-btn-2")).toBeDisabled();
      expect(id("reset-btn")).toBeDisabled();
      expect(id("file-change-file")).toBeDisabled();
      expect(id("file-signature-change-file")).toBeDisabled();
      // the label click is swallowed
      fireEvent.click(id("file-action"));
      fireEvent.click(id("file-action-2"));
    });

    it("disables saving when the subscription is inactive", () => {
      openGlobal({ subscription: false });
      expect(id("save-template-btn-2")).toBeDisabled();
    });

    it("clicking the choose-file labels is allowed with write permission", () => {
      openGlobal();
      fireEvent.click(id("file-action"));
      fireEvent.click(id("file-action-2"));
      expect(id("file-change-file")).toBeEnabled();
    });
  });

  describe("template form (rental invoice tab)", () => {
    const FLAGGED = (over = {}) =>
      tpl({
        isLogoCustomized: true,
        isMobileCustomized: true,
        isMailIdCustomized: true,
        isSignatureCustomized: true,
        templates: [
          rental({
            invoiceLogoUrl: "https://cdn/inv-logo.png",
            invoiceMobileNumber: "9111111111",
            invoiceMailId: "inv@pg.com",
            invoiceSignatureUrl: "https://cdn/inv-sig.png",
            isSignatureCustomized: true,
            isMobileCustomized: true,
            isMailIdCustomized: true,
          }),
        ],
        ...over,
      });

    const editAnyway = async () => {
      fireEvent.click(id("editicon-img"));
      fireEvent.click(await screen.findByTestId("setting-invoice-edit-anyway-btn"));
      await waitFor(() => expect(screen.queryByText("Override Global Value?")).not.toBeInTheDocument());
    };

    it("fills the form from the rental template", () => {
      openForm();
      expect(id("prefix-input")).toHaveValue("INV");
      expect(id("suffix-input")).toHaveValue("100");
      expect(id("preview-input")).toHaveValue("INV-100");
      expect(id("add-the-tax-payable-gst-in-input")).toHaveValue("10");
      expect(id("add-notes-textarea")).toHaveValue("Thank you");
      expect(id("add-t-c-textarea")).toHaveValue("Pay on time");
      expect(JSON.parse(id("color-change-input").dataset.color)).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
      expect(id("input")).toHaveValue("#0A141E");
      expect(id("input-2")).toHaveValue("10");
      expect(id("input-3")).toHaveValue("20");
      expect(id("input-4")).toHaveValue("30");
      expect(id("input-5")).toHaveValue("50");
      expect(screen.getByAltText("QR Preview")).toHaveAttribute("src", "https://cdn/qr.png");
    });

    it("hides the inherited section when nothing is customised, shows it otherwise", () => {
      const first = openForm();
      expect(screen.queryByText("Inherited Global Details")).not.toBeInTheDocument();
      first.unmount();
      openForm({}, FLAGGED());
      expect(screen.getByText("Inherited Global Details")).toBeInTheDocument();
      expect(screen.getByText("Hostel/PG Logo")).toBeInTheDocument();
      expect(screen.getByText("Contact Number")).toBeInTheDocument();
      expect(screen.getByText("E-Mail Address")).toBeInTheDocument();
      expect(screen.getByText("Digital Signature Upload")).toBeInTheDocument();
    });

    it("fills the inherited values from the template customisations", () => {
      openForm({}, FLAGGED());
      expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://cdn/inv-logo.png");
      expect(id("9876543210-input")).toHaveValue("9111111111");
      expect(id("abc-gmail-com-input")).toHaveValue("inv@pg.com");
      expect(screen.getByAltText("signature")).toHaveAttribute("src", "https://cdn/inv-sig.png");
      expect(id("file-upload-hostel-file")).toBeDisabled();
      expect(id("9876543210-input")).toBeDisabled();
      expect(id("abc-gmail-com-input")).toBeDisabled();
      expect(id("rental-signature-change-file")).toBeDisabled();
    });

    it("falls back to the global values when the template has no customised ones", () => {
      openForm(
        {},
        tpl({
          isLogoCustomized: true,
          isMobileCustomized: true,
          isMailIdCustomized: true,
          isSignatureCustomized: true,
          templates: [rental()],
        }),
      );
      expect(id("9876543210-input")).toHaveValue("9876543210");
      expect(id("abc-gmail-com-input")).toHaveValue("owner@pg.com");
      // no stored invoice logo/signature: the empty-state placeholders show
      expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
      expect(screen.getAllByAltText("upload").length).toBeGreaterThan(0);
      expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
    });

    it("uses the global logo and signature when they are not customised", () => {
      openForm();
      expect(screen.getByAltText("logo")).toHaveAttribute("src", "https://cdn/logo.png");
      expect(screen.getByAltText("Digital Signature")).toHaveAttribute("src", "https://cdn/sig.png");
    });

    it("falls back to the default logo when none exists", () => {
      openForm({}, tpl({ logo: null, signature: null }));
      expect(screen.getByAltText("logo")).toBeInTheDocument();
      expect(screen.queryByAltText("Digital Signature")).not.toBeInTheDocument();
    });

    it("asks before overriding and can be cancelled", async () => {
      openForm({}, FLAGGED());
      fireEvent.click(id("editicon-img"));
      expect(await screen.findByText("Override Global Value?")).toBeInTheDocument();
      expect(screen.getByText(/You’re changing this field only for this/)).toBeInTheDocument();
      fireEvent.click(id("cancel-btn"));
      await waitFor(() => expect(screen.queryByText("Override Global Value?")).not.toBeInTheDocument());
      expect(id("9876543210-input")).toBeDisabled();
    });

    it("unlocks the inherited fields after Edit Anyway", async () => {
      openForm({}, FLAGGED());
      await editAnyway();
      expect(id("9876543210-input")).toBeEnabled();
      expect(id("abc-gmail-com-input")).toBeEnabled();
      expect(id("file-upload-hostel-file")).toBeEnabled();
      expect(id("rental-signature-change-file")).toBeEnabled();
    });

    it("keeps only digits in the invoice contact number and validates the length", async () => {
      openForm({}, FLAGGED());
      await editAnyway();
      const input = id("9876543210-input");
      fireEvent.change(input, { target: { value: "98x7" } });
      expect(input).toHaveValue("987");
      expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
      fireEvent.change(input, { target: { value: "9876543210" } });
      expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
      fireEvent.change(input, { target: { value: "12345678901" } });
      expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
      fireEvent.change(input, { target: { value: "" } });
      expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
    });

    it("lowercases and validates the invoice email", async () => {
      openForm({}, FLAGGED());
      await editAnyway();
      const input = id("abc-gmail-com-input");
      fireEvent.change(input, { target: { value: "Bad@x" } });
      expect(input).toHaveValue("bad@x");
      expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
      fireEvent.change(input, { target: { value: "ok@x.in" } });
      expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
      fireEvent.change(input, { target: { value: "bad" } });
      fireEvent.change(input, { target: { value: "" } });
      expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
    });

    it("previews a chosen invoice logo and ignores non-images", async () => {
      openForm({}, FLAGGED());
      await editAnyway();
      fireEvent.change(id("file-upload-hostel-file"), { target: { files: [file("a.txt", "text/plain")] } });
      expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://cdn/inv-logo.png");
      fireEvent.change(id("file-upload-hostel-file"), { target: { files: [file("a.png")] } });
      await waitFor(() => expect(screen.getByAltText("Preview").getAttribute("src")).toMatch(/^data:/));
    });

    it("ignores a logo selection until Edit Anyway is confirmed", () => {
      openForm({}, FLAGGED());
      fireEvent.change(id("file-upload-hostel-file"), { target: { files: [file("a.png")] } });
      expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://cdn/inv-logo.png");
    });

    it("deletes a stored invoice logo on the server", () => {
      const { dispatched } = openForm({}, FLAGGED());
      fireEvent.click(id("action"));
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")[0].payload).toEqual({
        hostelId: "h1",
        templateId: "t1",
        templateTypeId: "ty1",
        type: "INVOICE-LOGO",
      });
    });

    it("skips the server call for the invoice logo when the template has no hostelId", () => {
      const { dispatched } = openForm({}, FLAGGED({ hostelId: undefined }));
      fireEvent.click(id("action"));
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    });

    it("removes a locally chosen invoice logo without calling the server", async () => {
      const { dispatched } = openForm({}, FLAGGED());
      await editAnyway();
      fireEvent.change(id("file-upload-hostel-file"), { target: { files: [file("a.png")] } });
      await waitFor(() => expect(screen.getByAltText("Preview").getAttribute("src")).toMatch(/^data:/));
      fireEvent.click(id("action"));
      expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    });

    it("shows and hides the logo, signature and QR hover controls", () => {
      openForm({}, FLAGGED());
      const logoWrap = screen.getByAltText("Preview").parentElement;
      const overlay = logoWrap.querySelector(".qr-overlay");
      const trash = logoWrap.querySelector(".qr-trash");
      fireEvent.mouseEnter(logoWrap);
      expect(trash.style.display).toBe("flex");
      expect(overlay.style.display).toBe("block");
      fireEvent.mouseLeave(logoWrap);
      expect(trash.style.display).toBe("none");
      expect(overlay.style.display).toBe("none");

      const sigWrap = screen.getByAltText("signature").parentElement;
      fireEvent.mouseEnter(sigWrap);
      expect(sigWrap.querySelector(".qr-trash").style.display).toBe("flex");
      fireEvent.mouseLeave(sigWrap);
      expect(sigWrap.querySelector(".qr-trash").style.display).toBe("none");

      const qrWrap = screen.getByAltText("QR Preview").parentElement;
      fireEvent.mouseEnter(qrWrap);
      expect(qrWrap.querySelector(".qr-trash").style.display).toBe("flex");
      fireEvent.mouseLeave(qrWrap);
      expect(qrWrap.querySelector(".qr-trash").style.display).toBe("none");
    });

    it("deletes a stored invoice signature on the server", () => {
      const { dispatched } = openForm({}, FLAGGED());
      fireEvent.click(id("action-2"));
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")[0].payload).toEqual({
        hostelId: "h1",
        templateId: "t1",
        templateTypeId: "ty1",
        type: "INVOICE-SIGNATURE",
      });
    });

    it("skips the invoice signature server call without a hostelId", () => {
      const { dispatched } = openForm({}, FLAGGED({ hostelId: undefined }));
      fireEvent.click(id("action-2"));
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    });

    it("previews a chosen invoice signature and removes it locally (revoking the blob URL)", async () => {
      const { dispatched } = openForm({}, FLAGGED());
      await editAnyway();
      fireEvent.change(id("rental-signature-change-file"), { target: { files: [file("s.png")] } });
      expect(screen.getByAltText("signature")).toHaveAttribute("src", "blob:mock-1");
      fireEvent.click(id("action-2"));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
      expect(screen.queryByAltText("signature")).not.toBeInTheDocument();
      expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    });

    it("ignores an empty invoice signature selection", async () => {
      openForm({}, FLAGGED());
      await editAnyway();
      fireEvent.change(id("rental-signature-change-file"), { target: { files: [] } });
      expect(screen.getByAltText("signature")).toHaveAttribute("src", "https://cdn/inv-sig.png");
    });

    it("restricts the prefix to letters, the suffix to digits and updates the preview", () => {
      openForm();
      fireEvent.change(id("prefix-input"), { target: { value: "IN-V1 x" } });
      expect(id("prefix-input")).toHaveValue("INV x");
      fireEvent.change(id("suffix-input"), { target: { value: "a1b2" } });
      expect(id("suffix-input")).toHaveValue("12");
      expect(id("preview-input")).toHaveValue("INV x-12");
      expect(screen.getByText("#INV x-12")).toBeInTheDocument();
    });

    it("formats the tax to one decimal point of digits", () => {
      openForm();
      const tax = id("add-the-tax-payable-gst-in-input");
      fireEvent.change(tax, { target: { value: "12.5.6" } });
      expect(tax).toHaveValue("12.56");
      fireEvent.change(tax, { target: { value: "abc" } });
      expect(tax).toHaveValue("");
    });

    it("edits the notes and terms", () => {
      openForm();
      fireEvent.change(id("add-notes-textarea"), { target: { value: "New note" } });
      fireEvent.change(id("add-t-c-textarea"), { target: { value: "New terms" } });
      expect(id("add-notes-textarea")).toHaveValue("New note");
      expect(id("add-t-c-textarea")).toHaveValue("New terms");
      expect(screen.getByText("New terms", { selector: "p" })).toBeInTheDocument();
      // clearing is allowed (there is no required-field validation on these)
      fireEvent.change(id("add-notes-textarea"), { target: { value: "" } });
      fireEvent.change(id("add-t-c-textarea"), { target: { value: "" } });
      expect(id("add-notes-textarea")).toHaveValue("");
    });

    it("renders the invoice preview with GST rows, totals and account details", () => {
      openForm();
      expect(screen.getByText("GST (10%)")).toBeInTheDocument();
      expect(screen.getByText("OTHERS")).toBeInTheDocument();
      expect(screen.getByText("₹8,000")).toBeInTheDocument();
      expect(screen.getByText("₹950")).toBeInTheDocument();
      expect(screen.getByText("₹8,950")).toBeInTheDocument();
      expect(screen.getByText("₹ 9845")).toBeInTheDocument();
      expect(screen.getByText("#INV-100")).toBeInTheDocument();
      expect(screen.getByText("Account No : 1234567890")).toBeInTheDocument();
      expect(screen.getByText("IFSC Code : IFSC0001")).toBeInTheDocument();
      expect(screen.getByText("Bank Name: Axis")).toBeInTheDocument();
      expect(screen.getByText("UPI Details : pg@upi")).toBeInTheDocument();
      expect(screen.getByText("Pay on time", { selector: "p" })).toBeInTheDocument();
      expect(screen.getByText("Authorized Signature")).toBeInTheDocument();
    });

    it("hides the GST table and uses the plain total when there is no tax", () => {
      openForm(
        {},
        tpl({
          templates: [rental({ gstPercentile: "", accountNumber: "", ifscCode: "", bankName: "", upiId: "", qrCodeUrl: null })],
        }),
      );
      expect(screen.queryByText("OTHERS")).not.toBeInTheDocument();
      expect(screen.getByText("₹ 8950")).toBeInTheDocument();
      expect(screen.getAllByText(/N\/A/)).toHaveLength(4);
      expect(screen.queryByAltText("QR Code")).not.toBeInTheDocument();
      expect(screen.getAllByAltText("upload").length).toBeGreaterThan(0);
    });

    it("shows the QR code in the preview when one is stored", () => {
      openForm();
      expect(screen.getByAltText("QR Code")).toHaveAttribute("src", "https://cdn/qr.png");
    });

    it("renders the hostel name and address in the preview", () => {
      openForm({
        hotel: {
          name: "Sunrise PG",
          street: "1 Main",
          area: "Area",
          landmark: "Near X",
          city: "Chennai",
          state: "TN",
          pinCode: "600001",
        },
      });
      expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
      expect(screen.getByText("1 Main, Area, Near X")).toBeInTheDocument();
      expect(screen.getByText("Chennai, TN - 600001")).toBeInTheDocument();
    });

    it("omits empty address lines in the preview", () => {
      openForm({ hotel: { name: "Sunrise PG" } });
      expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
      expect(screen.queryByText(/ - \d{6}/)).not.toBeInTheDocument();
    });

    it("previews a chosen QR image and can remove it locally", () => {
      const { dispatched } = openForm();
      fireEvent.change(id("qr-image-change-file"), { target: { files: [file("qr.png")] } });
      expect(screen.getByAltText("QR Preview")).toHaveAttribute("src", "blob:mock-1");
      fireEvent.click(id("action-3"));
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
      expect(screen.queryByAltText("QR Preview")).not.toBeInTheDocument();
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    });

    it("ignores an empty QR selection", () => {
      openForm();
      fireEvent.change(id("qr-image-change-file"), { target: { files: [] } });
      expect(screen.getByAltText("QR Preview")).toHaveAttribute("src", "https://cdn/qr.png");
    });

    it("deletes a stored QR code on the server", () => {
      const { dispatched } = openForm();
      fireEvent.click(id("action-3"));
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")[0].payload).toEqual({
        hostelId: "h1",
        templateId: "t1",
        templateTypeId: "ty1",
        type: "QRCODE",
      });
    });

    it("skips the QR server call without a hostelId", () => {
      const { dispatched } = openForm({}, tpl({ hostelId: undefined }));
      fireEvent.click(id("action-3"));
      expect(ofType(dispatched, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    });

    describe("theme colour", () => {
      it("uses the default blue when the template colour is a plain value or empty", () => {
        const first = openForm({}, tpl({ templates: [rental({ invoiceTemplateColor: "#123456" })] }));
        expect(JSON.parse(id("color-change-input").dataset.color)).toEqual({ r: 30, g: 69, b: 225, a: 1 });
        expect(id("input")).toHaveValue("#1E45E1");
        first.unmount();
        openForm({}, tpl({ templates: [rental({ invoiceTemplateColor: "" })] }));
        expect(id("input")).toHaveValue("#1E45E1");
      });

      it("keeps the default when an rgba colour cannot be parsed", () => {
        openForm({}, tpl({ templates: [rental({ invoiceTemplateColor: "rgba(oops)" })] }));
        expect(id("input")).toHaveValue("#1E45E1");
      });

      it("updates the swatches when the picker changes", () => {
        openForm({}, tpl({ templates: [rental({ invoiceTemplateColor: "" })] }));
        fireEvent.click(screen.getByTestId("picker-change"));
        expect(id("input")).toHaveValue("#0A141E");
        expect(id("input-2")).toHaveValue("10");
        expect(id("input-5")).toHaveValue("50");
      });

      it("selects a preset colour", () => {
        openForm();
        fireEvent.click(id("color-action-0"));
        expect(id("input")).toHaveValue("#F44336");
        expect(id("input-2")).toHaveValue("244");
        expect(id("input-3")).toHaveValue("67");
        expect(id("input-4")).toHaveValue("54");
        expect(id("input-5")).toHaveValue("100");
      });

      it("renders all 18 preset swatches", () => {
        openForm();
        for (let i = 0; i < 18; i += 1) expect(id(`color-action-${i}`)).toBeInTheDocument();
        expect(queryId("color-action-18")).not.toBeInTheDocument();
      });
    });

    describe("bank selection", () => {
      it("has no Add button and no options before any bank is loaded", () => {
        openForm();
        expect(queryId("add-btn")).not.toBeInTheDocument();
        expect(within(id("bank-select")).queryAllByRole("button")).toHaveLength(0);
        expect(within(id("payment-method-select")).queryAllByRole("button")).toHaveLength(0);
      });

      it("lists the banks with their label, sub label and type and defaults to the default bank", () => {
        const { patch } = openForm();
        patch("bankingDetails", { getBankingSuccessCode: 200, newBankingList: BANKS });
        const select = within(id("bank-select"));
        expect(select.getAllByRole("button")).toHaveLength(3);
        expect(select.getByText("Main Account")).toBeInTheDocument();
        expect(select.getByText("Axis")).toBeInTheDocument();
        expect(select.getByText("Petty Cash")).toBeInTheDocument();
        expect(select.getByText("Cash box")).toBeInTheDocument();
        expect(select.getByText("Holder Only")).toBeInTheDocument();
        expect(select.getByText("HDFC")).toBeInTheDocument();
        expect(select.getAllByText("BANK")).toHaveLength(2);
        expect(select.getByText("CASH")).toBeInTheDocument();
        expect(select.getByText("Group")).toBeInTheDocument();
        expect(id("add-btn")).toBeInTheDocument();
        // default bank (isDefault) is the initial value
        expect(id("bank-select").querySelector('[data-role="value"]')).toHaveTextContent("b2");
      });

      it("falls back to the first bank when none is the default", () => {
        const { patch } = openForm();
        patch("bankingDetails", { bankingList: { listBanks: [BANKS[0], BANKS[2]] } });
        expect(id("bank-select").querySelector('[data-role="value"]')).toHaveTextContent("b1");
      });

      it("treats a missing newBankingList as empty", () => {
        const { patch } = openForm();
        patch("bankingDetails", { getBankingSuccessCode: 200 });
        expect(queryId("add-btn")).not.toBeInTheDocument();
      });

      it("clears the banking list reducer 200ms after it was read", () => {
        vi.useFakeTimers();
        const { patch, dispatched } = setup();
        patch("bankingDetails", { getBankingSuccessCode: 200, newBankingList: BANKS });
        expect(ofType(dispatched, "REMOVE_BANKING_LIST_REDUCER")).toHaveLength(0);
        act(() => {
          vi.advanceTimersByTime(200);
        });
        expect(ofType(dispatched, "REMOVE_BANKING_LIST_REDUCER")).toHaveLength(1);
      });

      it("shows the chosen bank with its single-value rendering and sends its id on save", () => {
        const { patch, dispatched } = openForm();
        patch("bankingDetails", { getBankingSuccessCode: 200, newBankingList: BANKS });
        fireEvent.click(within(id("bank-select")).getByText("Main Account"));
        expect(id("bank-select").querySelector('[data-role="value"]')).toHaveTextContent("Main Account");
        expect(id("bank-select").querySelector('[data-role="single"]')).toBeInTheDocument();
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.bankId).toBe("b1");
      });

      it("uses bankingId and the account holder name for banks without bankId/displayName", () => {
        const { patch, dispatched } = openForm();
        patch("bankingDetails", { getBankingSuccessCode: 200, newBankingList: BANKS });
        fireEvent.click(within(id("bank-select")).getByText("Holder Only"));
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.bankId).toBe("b3");
      });

      it("pins the current behaviour: the auto-selected default bank is a plain id so bankId is not sent", () => {
        // BUG: the effect stores bank.bankId (a string) but the save reads selectedBank?.value.
        const { patch, dispatched } = openForm();
        patch("bankingDetails", { getBankingSuccessCode: 200, newBankingList: BANKS });
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.bankId).toBeUndefined();
      });

      it("opens and closes the add-account modal", () => {
        const { patch } = openForm();
        patch("bankingDetails", { getBankingSuccessCode: 200, newBankingList: BANKS });
        expect(screen.queryByTestId("add-new-account")).not.toBeInTheDocument();
        fireEvent.click(id("add-btn"));
        expect(screen.getByTestId("add-new-account")).toHaveAttribute("data-show", "true");
        fireEvent.click(screen.getByTestId("add-account-close"));
        expect(screen.queryByTestId("add-new-account")).not.toBeInTheDocument();
      });

      it("closes the add-account modal and reloads the banks after one was added", () => {
        vi.useFakeTimers();
        const { patch, dispatched } = openForm();
        patch("bankingDetails", { getBankingSuccessCode: 200, newBankingList: BANKS });
        fireEvent.click(id("add-btn"));
        const before = ofType(dispatched, "BANKINGLIST").length;
        patch("bankingDetails", { statusCodeForAddBanking: 200 });
        expect(screen.queryByTestId("add-new-account")).not.toBeInTheDocument();
        expect(ofType(dispatched, "BANKINGLIST")).toHaveLength(before + 1);
        expect(ofType(dispatched, "BANKINGLIST").at(-1).payload).toBe("h1");
        expect(ofType(dispatched, "CLEAR_ADD_USER_BANKING")).toHaveLength(0);
        act(() => {
          vi.advanceTimersByTime(1000);
        });
        expect(ofType(dispatched, "CLEAR_ADD_USER_BANKING")).toHaveLength(1);
      });

      it("reloads the banks through the saga after an account was created", () => {
        const { patch, dispatched } = setup();
        patch("bankingDetails", { statusCodeForCreateBanking: 201 });
        expect(ofType(dispatched, "BANKING_LIST_SAGA")[0].payload).toEqual({ hostelId: "h1" });
        expect(ofType(dispatched, "REMOVE_ADD_BANKING_REDUCER")).toHaveLength(1);
      });
    });

    describe("saving the rental template", () => {
      it("dispatches the full template payload and shows the spinner", () => {
        const { dispatched, container } = openForm();
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "REMOVE_ERROR_GLOBAL_SETTINGS")).toHaveLength(1);
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload).toEqual({
          hostelId: "h1",
          templateTypeId: "ty1",
          mobile: "9876543210",
          email: "owner@pg.com",
          invoicePhoneNumber: "9876543210",
          invoiceMailId: "owner@pg.com",
          isMobileCustomized: false,
          isEmailCustomized: false,
          isLogoCustomized: false,
          isSignatureCustomized: false,
          hostelLogo: "https://cdn/logo.png",
          billSignature: "https://cdn/sig.png",
          invLogo: "https://cdn/logo.png",
          invSign: "https://cdn/sig.png",
          qrCode: "https://cdn/qr.png",
          prefix: "INV",
          suffix: "100",
          gstPercentile: "10",
          invoiceNotes: "Thank you",
          invoiceTermsAndCondition: "Pay on time",
          invoiceTemplateColor: "rgba(10, 20, 30, 0.5)",
        });
        expect(spinner(container)).toBeInTheDocument();
      });

      it("sends the edited form values", () => {
        const { dispatched } = openForm();
        fireEvent.change(id("prefix-input"), { target: { value: "BILL" } });
        fireEvent.change(id("suffix-input"), { target: { value: "7" } });
        fireEvent.change(id("add-the-tax-payable-gst-in-input"), { target: { value: "5" } });
        fireEvent.change(id("add-notes-textarea"), { target: { value: "n" } });
        fireEvent.change(id("add-t-c-textarea"), { target: { value: "t" } });
        fireEvent.change(id("qr-image-change-file"), { target: { files: [file("qr.png")] } });
        fireEvent.click(id("save-template-btn"));
        const payload = ofType(dispatched, "ADDGLOBALSETTING")[0].payload;
        expect(payload).toMatchObject({
          prefix: "BILL",
          suffix: "7",
          gstPercentile: "5",
          invoiceNotes: "n",
          invoiceTermsAndCondition: "t",
        });
        expect(payload.qrCode).toBeInstanceOf(File);
      });

      it("sends the picked rgba colour", () => {
        const { dispatched } = openForm({}, tpl({ templates: [rental({ invoiceTemplateColor: "" })] }));
        fireEvent.click(screen.getByTestId("picker-change"));
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.invoiceTemplateColor).toBe("rgba(10, 20, 30, 0.5)");
      });

      it("sends the default gradient colour when no colour was picked", () => {
        const { dispatched } = openForm({}, tpl({ templates: [rental({ invoiceTemplateColor: "#123456" })] }));
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.invoiceTemplateColor).toBe("#1E45E1");
      });

      it("pins the current behaviour: choosing a preset swatch does not switch off the gradient", () => {
        // BUG: the preset click calls setColor only (not setUseGradient(false)), so the
        // preview/payload keep the default gradient colour after a preset was chosen.
        const { dispatched } = openForm({}, tpl({ templates: [rental({ invoiceTemplateColor: "#123456" })] }));
        fireEvent.click(id("color-action-0"));
        expect(id("input")).toHaveValue("#F44336");
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.invoiceTemplateColor).toBe("#1E45E1");
      });

      it("sends a preset colour once the template colour was already rgba", () => {
        const { dispatched } = openForm();
        fireEvent.click(id("color-action-0"));
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.invoiceTemplateColor).toBe("rgba(244, 67, 54, 1)");
      });

      it("sends the customised invoice values and flags", () => {
        const { dispatched } = openForm({}, FLAGGED());
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload).toMatchObject({
          invoicePhoneNumber: "9111111111",
          invoiceMailId: "inv@pg.com",
          isMobileCustomized: true,
          isEmailCustomized: true,
          isLogoCustomized: true,
          isSignatureCustomized: true,
          invLogo: "https://cdn/inv-logo.png",
          invSign: "https://cdn/inv-sig.png",
        });
      });

      it("sends a newly chosen invoice logo file", async () => {
        const { dispatched } = openForm({}, FLAGGED());
        await editAnyway();
        const logo = file("new.png");
        fireEvent.change(id("file-upload-hostel-file"), { target: { files: [logo] } });
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.invLogo).toBe(logo);
      });

      it("refuses to save a short invoice contact number", async () => {
        const { dispatched } = openForm({}, FLAGGED());
        await editAnyway();
        fireEvent.change(id("9876543210-input"), { target: { value: "123" } });
        fireEvent.click(id("save-template-btn"));
        expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
        expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
      });

      it("saves with a full 10-digit invoice contact number", async () => {
        const { dispatched } = openForm({}, FLAGGED());
        await editAnyway();
        fireEvent.change(id("9876543210-input"), { target: { value: "9222222222" } });
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.invoicePhoneNumber).toBe("9222222222");
      });

      it("saves with an empty invoice contact number (it is optional)", async () => {
        const { dispatched } = openForm({}, FLAGGED());
        await editAnyway();
        fireEvent.change(id("9876543210-input"), { target: { value: "" } });
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(1);
      });

      it("refuses to save an invalid invoice email", async () => {
        const { dispatched } = openForm({}, FLAGGED());
        await editAnyway();
        fireEvent.change(id("abc-gmail-com-input"), { target: { value: "bad" } });
        fireEvent.click(id("save-template-btn"));
        expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
        expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
      });

      it("saves with a valid or an empty invoice email", async () => {
        const { dispatched } = openForm({}, FLAGGED());
        await editAnyway();
        fireEvent.change(id("abc-gmail-com-input"), { target: { value: "ok@pg.com" } });
        fireEvent.click(id("save-template-btn"));
        fireEvent.change(id("abc-gmail-com-input"), { target: { value: "" } });
        fireEvent.click(id("save-template-btn"));
        const sent = ofType(dispatched, "ADDGLOBALSETTING");
        expect(sent).toHaveLength(2);
        expect(sent[0].payload.invoiceMailId).toBe("ok@pg.com");
        expect(sent[1].payload.invoiceMailId).toBe("");
      });

      it("pins the current behaviour: a newly chosen invoice signature can never be saved", async () => {
        // BUG: the "Done" step for the invoice signature is commented out, so
        // isRentalSignatureConfirmed never becomes true and the save is always refused
        // (when the template has no stored invoice signature).
        const { dispatched } = openForm(
          {},
          FLAGGED({
            templates: [rental({ isSignatureCustomized: true, invoiceSignatureUrl: null })],
          }),
        );
        await editAnyway();
        fireEvent.change(id("rental-signature-change-file"), { target: { files: [file("s.png")] } });
        fireEvent.click(id("save-template-btn"));
        expect(screen.getByText("Please click Done after selecting a signature")).toBeInTheDocument();
        expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
      });

      it("allows saving a replacement signature when the template already stores one", async () => {
        const { dispatched } = openForm({}, FLAGGED());
        await editAnyway();
        const sig = file("s.png");
        fireEvent.change(id("rental-signature-change-file"), { target: { files: [sig] } });
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")[0].payload.invSign).toBe(sig);
      });

      it("does not dispatch when the template has no type id", () => {
        const { dispatched, container } = openForm({}, tpl({ templates: [rental({ typeId: undefined })] }));
        fireEvent.click(id("save-template-btn"));
        expect(ofType(dispatched, "ADDGLOBALSETTING")).toHaveLength(0);
        expect(spinner(container)).not.toBeInTheDocument();
      });

      it("disables the save button without write permission", () => {
        openForm({ perms: { ...ALL, canWrite: false } });
        expect(id("save-template-btn")).toBeDisabled();
      });

      it("hides the spinner when the server reports an error or a network error", () => {
        const { container, patch } = openForm();
        fireEvent.click(id("save-template-btn"));
        expect(spinner(container)).toBeInTheDocument();
        patch("Settings", { errorGlobalSettings: "boom" });
        expect(spinner(container)).not.toBeInTheDocument();

        fireEvent.click(id("save-template-btn"));
        expect(spinner(container)).toBeInTheDocument();
        patch("createAccount", { networkError: true });
        expect(spinner(container)).not.toBeInTheDocument();
      });
    });

    describe("tabs", () => {
      it("shows the three tab buttons and starts on the rental invoice", () => {
        openForm();
        ["Bills", "Security Deposit", "Receipt"].forEach((label) => expect(screen.getByText(label)).toBeInTheDocument());
        expect(id("selected-tab-btn-rental_invoice").className).toContain("bg-[#1E45E1]");
        expect(id("selected-tab-btn-security_deposit_invoice").className).not.toContain("bg-[#1E45E1]");
      });

      it("switches to the security deposit customiser and preview and passes the theme along", () => {
        openForm({ hostelid: "H9" });
        fireEvent.click(id("selected-tab-btn-security_deposit_invoice"));
        expect(screen.getByTestId("advance-customize")).toHaveAttribute("data-hostel", "H9");
        expect(screen.getByTestId("advance-customize")).toHaveAttribute("data-template", "t1");
        expect(screen.getByTestId("deposit-preview")).toHaveAttribute("data-hostel", "H9");
        expect(queryId("prefix-input")).not.toBeInTheDocument();
        expect(screen.queryByText("Payment Bills")).not.toBeInTheDocument();
        fireEvent.click(screen.getByTestId("advance-theme"));
        expect(screen.getByTestId("deposit-preview")).toHaveAttribute("data-theme", "theme-A");
      });

      it("switches to the receipt customiser and preview and passes the theme along", () => {
        openForm({ hostelid: "H9" });
        fireEvent.click(id("selected-tab-btn-rental_receipt"));
        expect(screen.getByTestId("receipt-customize")).toHaveAttribute("data-hostel", "H9");
        expect(screen.getByTestId("receipt-customize")).toHaveAttribute("data-template", "t1");
        expect(screen.getByTestId("receipt-preview")).toHaveAttribute("data-hostel", "H9");
        fireEvent.click(screen.getByTestId("receipt-theme"));
        expect(screen.getByTestId("receipt-preview")).toHaveAttribute("data-theme", "theme-R");
      });

      it("keeps the rental form values when switching away and back", () => {
        openForm();
        fireEvent.change(id("prefix-input"), { target: { value: "ZZ" } });
        fireEvent.click(id("selected-tab-btn-rental_receipt"));
        fireEvent.click(id("selected-tab-btn-rental_invoice"));
        expect(id("prefix-input")).toHaveValue("ZZ");
      });
    });
  });

  describe("status-code effects", () => {
    const advance = (ms) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      });

    it("stops the spinner on an access restriction error and clears it after 100ms", () => {
      vi.useFakeTimers();
      const { patch, dispatched, container } = setup();
      expect(spinner(container)).toBeInTheDocument();
      patch("UsersList", { accessRestrictionError: true });
      expect(spinner(container)).not.toBeInTheDocument();
      advance(99);
      expect(ofType(dispatched, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(0);
      advance(1);
      expect(ofType(dispatched, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(1);
    });

    it("clears the template-list status 1s after a 200", () => {
      vi.useFakeTimers();
      const { patch, dispatched } = setup();
      loadTemplate(patch);
      advance(999);
      expect(ofType(dispatched, "CLEAR_GET_TEMPLATELIST_STATUS_CODE")).toHaveLength(0);
      advance(1);
      expect(ofType(dispatched, "CLEAR_GET_TEMPLATELIST_STATUS_CODE")).toHaveLength(1);
    });

    it("refreshes the list and clears the add-template status after a template was added", () => {
      vi.useFakeTimers();
      const { patch, dispatched } = setup();
      const before = ofType(dispatched, "GET_TEMPLATE_LIST").length;
      patch("Settings", { settingsBillsAddTemplateSucesscode: 200 });
      expect(ofType(dispatched, "GET_TEMPLATE_LIST")).toHaveLength(before + 1);
      expect(ofType(dispatched, "GET_TEMPLATE_LIST").at(-1).payload).toBe("h1");
      advance(1000);
      expect(ofType(dispatched, "CLEAR_ADD_BILLS_TEMPLATE_STATUS_CODE")).toHaveLength(1);
    });

    it("clears the global-save status 1s after a successful save", () => {
      vi.useFakeTimers();
      const { patch, dispatched } = setup();
      patch("Settings", { settingGlobalAddStatusCode: 200 });
      expect(ofType(dispatched, "CLEAR_ADD_GLOBAL_SETTINGS")).toHaveLength(0);
      advance(1000);
      expect(ofType(dispatched, "CLEAR_ADD_GLOBAL_SETTINGS")).toHaveLength(1);
    });

    it("resets the form fields and clears the status on an invoice-get error (201)", () => {
      vi.useFakeTimers();
      const { patch, dispatched, container } = openForm();
      expect(id("prefix-input")).toHaveValue("INV");
      patch("Settings", { settingsInvoicegetErrorStatuscode: 201 });
      expect(id("prefix-input")).toHaveValue("");
      expect(id("suffix-input")).toHaveValue("");
      expect(id("add-the-tax-payable-gst-in-input")).toHaveValue("");
      expect(spinner(container)).not.toBeInTheDocument();
      advance(1000);
      expect(ofType(dispatched, "CLEAR_ERROR_SETTINGS_GETINVOICE_STATUS_CODE")).toHaveLength(1);
    });

    it("clears the add-invoice success status after 1s", () => {
      vi.useFakeTimers();
      const { patch, dispatched } = setup();
      patch("Settings", { settingsAddInvoiceSucesscode: 200 });
      advance(1000);
      expect(ofType(dispatched, "CLEAR_ADDINVOICE_SETTINGS_STATUS_CODE")).toHaveLength(1);
    });

    it("clears the invoice-settings status after 1s", () => {
      vi.useFakeTimers();
      const { patch, dispatched } = setup();
      patch("InvoiceList", { invoiceSettingsStatusCode: 200 });
      advance(1000);
      expect(ofType(dispatched, "CLEAR_INVOICE_SETTINS_STATUSCODE")).toHaveLength(1);
    });

    it("reloads the templates and clears the delete statuses after an image was deleted (204)", () => {
      vi.useFakeTimers();
      const { patch, dispatched } = setup();
      const before = ofType(dispatched, "GET_TEMPLATE_LIST").length;
      patch("UsersList", { templatesImagesDeleteStatusCode: 204 });
      expect(ofType(dispatched, "GET_TEMPLATE_LIST")).toHaveLength(before + 1);
      advance(100);
      expect(ofType(dispatched, "REMOVE_DELETE_TEMPLATES_IMAGES")).toHaveLength(1);
      expect(ofType(dispatched, "REMOVE_DELETE_GLOBAL_TEMPLATES_IMAGES_REDUCER")).toHaveLength(1);
    });

    it("does the same after a global image was deleted (204)", () => {
      vi.useFakeTimers();
      const { patch, dispatched } = setup();
      const before = ofType(dispatched, "GET_TEMPLATE_LIST").length;
      patch("UsersList", { templatesGlobalImagesDeleteStatusCode: 204 });
      expect(ofType(dispatched, "GET_TEMPLATE_LIST")).toHaveLength(before + 1);
      advance(100);
      expect(ofType(dispatched, "REMOVE_DELETE_GLOBAL_TEMPLATES_IMAGES_REDUCER")).toHaveLength(1);
    });

    it("stops the save spinner on a network error and clears it after 3s", () => {
      vi.useFakeTimers();
      const { patch, dispatched, container } = openGlobal();
      fireEvent.change(id("9876543210-input-2"), { target: { value: "9000000001" } });
      fireEvent.click(id("save-template-btn-2"));
      expect(spinner(container)).toBeInTheDocument();
      patch("createAccount", { networkError: true });
      expect(spinner(container)).not.toBeInTheDocument();
      advance(2999);
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      advance(1);
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });
});
