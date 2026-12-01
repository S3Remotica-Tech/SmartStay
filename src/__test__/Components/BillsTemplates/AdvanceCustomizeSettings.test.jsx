/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));

// Colour picker -> a native input whose value is "r,g,b,a".
vi.mock("react-colorful", () => ({
  RgbaColorPicker: ({ color, onChange, "data-testid": testId }) => (
    <input
      data-testid={testId}
      value={`${color.r},${color.g},${color.b},${color.a}`}
      onChange={(e) => {
        const [r, g, b, a] = e.target.value.split(",").map(Number);
        onChange({ r, g, b, a });
      }}
    />
  ),
}));

vi.mock("react-bootstrap/Modal", () => {
  const Modal = ({ show, children, "data-testid": testId }) =>
    show ? (
      <div role="dialog" data-testid={testId}>
        {children}
      </div>
    ) : null;
  const Part = function ModalPart({ children }) {
    return <div>{children}</div>;
  };
  Modal.Header = Part;
  Modal.Title = Part;
  Modal.Body = Part;
  Modal.Footer = Part;
  return { default: Modal };
});
vi.mock("react-bootstrap/Button", () => ({
  default: ({ children, ...rest }) => <button {...rest}>{children}</button>,
}));

vi.mock("../../../Pages/Banking/BankingAddForm", () => ({
  default: ({ showForm, setShowForm, edit }) => (
    <div data-testid="banking-add-form-stub">
      form {String(showForm)} edit {String(edit)}
      <button data-testid="banking-add-form-stub-close" onClick={setShowForm}>
        close
      </button>
    </div>
  ),
}));

import AdvanceCustomizeSettings from "../../../Pages/BillsTemplates/AdvanceCustomizeSettings";

const DEFAULT_GRADIENT = "linear-gradient(to right, rgba(18, 50, 180, 1), rgba(72, 104, 234, 1))";
const DEFAULT_NOTES = '"Your comfort is our priority – See you again at Smart Stay!"';
const DEFAULT_TERMS =
  "Tenants must pay all dues on or before the due date, maintain cleanliness, and follow PG rules; failure may lead to penalties or termination of stay.";

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
});

let blobCount = 0;
beforeEach(() => {
  blobCount = 0;
  URL.createObjectURL = vi.fn(() => `blob:mock-${++blobCount}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  vi.useRealTimers();
});

const advanceTemplate = (over = {}) => ({
  type: "ADVANCE",
  typeId: 3,
  prefix: "ADV",
  suffix: "100",
  invoiceTermsAndCondition: "T&C text",
  gstPercentile: "18",
  selectedBankId: 11,
  qrCodeUrl: "https://cdn/qr.png",
  invoiceNotes: "Thanks",
  invoiceTemplateColor: "",
  ...over,
});

const billsList = (over = {}, tplOver = {}) => ({
  hostelId: 5,
  templateId: 77,
  mobile: "9000000000",
  emailId: "owner@pg.com",
  isMobileCustomized: false,
  isMailIdCustomized: false,
  isLogoCustomized: false,
  isSignatureCustomized: false,
  logo: "https://cdn/hostel-logo.png",
  signature: "https://cdn/hostel-sign.png",
  templates: [{ type: "RENTAL", typeId: 1, prefix: "RENT" }, advanceTemplate(tplOver)],
  ...over,
});

const allCustomized = {
  isMobileCustomized: true,
  isMailIdCustomized: true,
  isLogoCustomized: true,
  isSignatureCustomized: true,
};

const buildState = ({
  login = {},
  Settings = {},
  bankingDetails = {},
  UsersList = {},
  perm = { canRead: true, canWrite: true, canUpdate: true, canDelete: true },
  subscriptionActive = true,
} = {}) => {
  const p = permissionState("Bills", perm, subscriptionActive);
  return {
    login: { selectedHostel_Id: 5, ...login },
    Settings: { ...Settings },
    bankingDetails: { ...bankingDetails },
    AssetList: p.AssetList,
    UsersList: { ...p.UsersList, ...UsersList },
  };
};

const setup = ({ list = billsList(), onTemplateChange = vi.fn(), ...stateOpts } = {}) => {
  const r = renderWithStore(
    <AdvanceCustomizeSettings hostelid={5} BillsTemplateList={list} onTemplateChange={onTemplateChange} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...r, onTemplateChange, list };
};

// Swap the store state in place (the component reads status codes from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const f = (name) => screen.getByTestId(`advance-customize-settings-${name}`);
const qf = (name) => screen.queryByTestId(`advance-customize-settings-${name}`);
const type = (name, value) => fireEvent.change(f(name), { target: { value } });
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const save = () => fireEvent.click(f("save-template-btn"));
const lastPreview = (fn) => fn.mock.lastCall[0];
const pngFile = (name = "a.png") => new File(["img"], name, { type: "image/png" });
const upload = (name, file) => fireEvent.change(f(name), { target: { files: [file] } });
const editAnyway = () => {
  fireEvent.click(f("editicon-img"));
  fireEvent.click(f("edit-anyway-btn"));
};
const savedPayload = (store) => ofType(store, "ADDGLOBALSETTING")[0].payload;

const basePayload = {
  hostelId: 5,
  templateTypeId: 3,
  mobile: "9000000000",
  email: "owner@pg.com",
  invoicePhoneNumber: "9000000000",
  invoiceMailId: "owner@pg.com",
  isMobileCustomized: false,
  isEmailCustomized: false,
  isLogoCustomized: false,
  isSignatureCustomized: false,
  hostelLogo: "https://cdn/hostel-logo.png",
  billSignature: "https://cdn/hostel-sign.png",
  // `logoFlag && url && url` evaluates to `false` when the flag is off.
  invLogo: false,
  invSign: false,
  qrCode: "https://cdn/qr.png",
  prefix: "ADV",
  suffix: "100",
  gstPercentile: "18",
  invoiceNotes: "Thanks",
  invoiceTermsAndCondition: "T&C text",
  bankId: 11,
  invoiceTemplateColor: DEFAULT_GRADIENT,
};

describe("AdvanceCustomizeSettings - initial render", () => {
  it("renders defaults when there is no ADVANCE template", () => {
    const { store, onTemplateChange, container } = setup({ list: { templates: [{ type: "RENTAL", typeId: 1 }] } });

    expect(screen.queryByText("Inherited Global Details")).not.toBeInTheDocument();
    expect(screen.getByText("Form Specific Details")).toBeInTheDocument();
    expect(f("prefix-input")).toHaveValue("");
    expect(f("suffix-input")).toHaveValue("");
    expect(f("preview-input")).toHaveValue("-");
    expect(f("add-the-tax-payable-gst-in-input")).toHaveValue("");
    expect(f("add-notes-textarea")).toHaveValue(DEFAULT_NOTES);
    expect(f("add-t-c-textarea")).toHaveValue(DEFAULT_TERMS);
    expect(f("input")).toHaveValue("#1E45E1");
    expect(f("input-2")).toHaveValue("30");
    expect(f("input-3")).toHaveValue("69");
    expect(f("input-4")).toHaveValue("225");
    expect(f("input-5")).toHaveValue("100");
    expect(screen.getByText("No Bank accounts are there!")).toBeInTheDocument();
    expect(screen.queryByAltText("QR Preview")).not.toBeInTheDocument();
    expect(container.querySelector(".animate-spin")).toBeNull();

    expect(lastPreview(onTemplateChange)).toEqual({
      logoPreview: null,
      mobilenum: "",
      email: "",
      signaturePreview: null,
      prefix: "",
      suffix: "",
      tax: "",
      qrImage: null,
      notes: DEFAULT_NOTES,
      terms: DEFAULT_TERMS,
      color: { r: 30, g: 69, b: 225, a: 1 },
    });
    expect(store.dispatched).toHaveLength(0);
  });

  it("renders defaults when BillsTemplateList is null", () => {
    setup({ list: null });
    expect(f("preview-input")).toHaveValue("-");
  });

  it("Save without an ADVANCE template throws after clearing the global error", () => {
    const { store } = setup({ list: { templates: [{ type: "RENTAL", typeId: 1 }] } });
    const errors = [];
    const onError = (e) => {
      e.preventDefault();
      errors.push(e.error);
    };
    window.addEventListener("error", onError);
    try {
      save();
    } finally {
      window.removeEventListener("error", onError);
    }
    // React dev reports the handler error more than once (replay), all the same TypeError.
    expect(errors.length).toBeGreaterThan(0);
    errors.forEach((err) => {
      expect(err).toBeInstanceOf(TypeError);
      expect(err.message).toMatch(/isSignatureCustomized/);
    });
    // Suspicious: handleSaveTemplate reads securityDepositInvoiceTemplate.isSignatureCustomized
    // without optional chaining, so Save crashes when the ADVANCE template is missing.
    expect(store.dispatched.map((a) => a.type)).toEqual(["REMOVE_ERROR_GLOBAL_SETTINGS"]);
  });

  it("prefills the form from the ADVANCE template and reports the preview", () => {
    const { onTemplateChange } = setup();

    expect(f("prefix-input")).toHaveValue("ADV");
    expect(f("suffix-input")).toHaveValue("100");
    expect(f("preview-input")).toHaveValue("ADV-100");
    expect(f("add-the-tax-payable-gst-in-input")).toHaveValue("18");
    expect(f("add-notes-textarea")).toHaveValue("Thanks");
    expect(f("add-t-c-textarea")).toHaveValue("T&C text");
    expect(screen.getByAltText("QR Preview")).toHaveAttribute("src", "https://cdn/qr.png");

    expect(lastPreview(onTemplateChange)).toEqual({
      logoPreview: false,
      mobilenum: "9000000000",
      email: "owner@pg.com",
      signaturePreview: false,
      prefix: "ADV",
      suffix: "100",
      tax: "18",
      qrImage: "https://cdn/qr.png",
      notes: "Thanks",
      terms: "T&C text",
      color: { r: 30, g: 69, b: 225, a: 1 },
    });
  });

  it("empty template fields fall back to empty strings (notes/terms defaults are replaced)", () => {
    const list = billsList(
      {},
      {
        prefix: undefined,
        suffix: undefined,
        invoiceTermsAndCondition: undefined,
        gstPercentile: undefined,
        qrCodeUrl: undefined,
        invoiceNotes: undefined,
      },
    );
    setup({ list });
    expect(f("prefix-input")).toHaveValue("");
    expect(f("add-notes-textarea")).toHaveValue("");
    expect(f("add-t-c-textarea")).toHaveValue("");
    expect(screen.queryByAltText("QR Preview")).not.toBeInTheDocument();
  });

  it("parses an rgba template colour into the colour fields and saves it back", () => {
    const { store } = setup({ list: billsList({}, { invoiceTemplateColor: "rgba(10, 20, 30, 0.5)" }) });
    expect(f("input")).toHaveValue("#0A141E");
    expect(f("input-2")).toHaveValue("10");
    expect(f("input-3")).toHaveValue("20");
    expect(f("input-4")).toHaveValue("30");
    expect(f("input-5")).toHaveValue("50");
    save();
    expect(savedPayload(store).invoiceTemplateColor).toBe("rgba(10, 20, 30, 0.5)");
  });

  it("keeps the default colour and gradient for a malformed rgba or a gradient theme", () => {
    const { store, unmount } = setup({ list: billsList({}, { invoiceTemplateColor: "rgba(10,20,30)" }) });
    expect(f("input")).toHaveValue("#1E45E1");
    save();
    expect(savedPayload(store).invoiceTemplateColor).toBe(DEFAULT_GRADIENT);
    unmount();

    const second = setup({ list: billsList({}, { invoiceTemplateColor: "linear-gradient(red, blue)" }) });
    save();
    expect(savedPayload(second.store).invoiceTemplateColor).toBe(DEFAULT_GRADIENT);
  });

  it("shows the inherited section only for the customised fields", () => {
    const { unmount } = setup({ list: billsList({ isMobileCustomized: true }) });
    expect(screen.getByText("Inherited Global Details")).toBeInTheDocument();
    expect(screen.getByText("Contact Number")).toBeInTheDocument();
    expect(screen.queryByText("E-Mail Address")).not.toBeInTheDocument();
    expect(screen.queryByText("Hostel/PG Logo")).not.toBeInTheDocument();
    expect(screen.queryByText("Digital Signature Upload")).not.toBeInTheDocument();
    // Not customised on the template -> falls back to the hostel mobile.
    expect(f("9876543210-input")).toHaveValue("9000000000");
    unmount();

    setup({
      list: billsList(allCustomized, {
        invoiceLogoUrl: "https://cdn/inv-logo.png",
        invoiceSignatureUrl: "https://cdn/inv-sign.png",
        invoiceMobileNumber: "9123456789",
        invoiceMailId: "inv@pg.com",
      }),
    });
    expect(screen.getByText("E-Mail Address")).toBeInTheDocument();
    expect(screen.getByText("Hostel/PG Logo")).toBeInTheDocument();
    expect(screen.getByText("Digital Signature Upload")).toBeInTheDocument();
    expect(f("9876543210-input")).toHaveValue("9123456789");
    expect(f("abc-gmail-com-input")).toHaveValue("inv@pg.com");
    expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://cdn/inv-logo.png");
    expect(screen.getByAltText("signature")).toHaveAttribute("src", "https://cdn/inv-sign.png");
  });

  it("shows the empty logo / signature placeholders when nothing is uploaded", () => {
    setup({ list: billsList({ isLogoCustomized: true, isSignatureCustomized: true }) });
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
    expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
    expect(screen.getByText("Must be in PNG Format (600px × 300px)")).toBeInTheDocument();
  });

  it("inherited inputs stay disabled until 'Edit Anyway' is confirmed; Cancel keeps them locked", () => {
    setup({ list: billsList(allCustomized) });
    const locked = () => {
      expect(f("9876543210-input")).toBeDisabled();
      expect(f("select")).toBeDisabled();
      expect(f("abc-gmail-com-input")).toBeDisabled();
      expect(f("file-upload-hostel-file")).toBeDisabled();
      expect(f("file-signature-change-file")).toBeDisabled();
    };
    locked();
    expect(qf("override-global-value-you-modal")).not.toBeInTheDocument();

    fireEvent.click(f("editicon-img"));
    expect(f("override-global-value-you-modal")).toBeInTheDocument();
    expect(screen.getByText("Override Global Value?")).toBeInTheDocument();
    expect(screen.getByText(/changing this field only for this bill/)).toBeInTheDocument();

    fireEvent.click(f("cancel-btn"));
    expect(qf("override-global-value-you-modal")).not.toBeInTheDocument();
    locked();

    editAnyway();
    expect(qf("override-global-value-you-modal")).not.toBeInTheDocument();
    expect(f("9876543210-input")).toBeEnabled();
    expect(f("select")).toBeEnabled();
    expect(f("abc-gmail-com-input")).toBeEnabled();
    expect(f("file-upload-hostel-file")).toBeEnabled();
    expect(f("file-signature-change-file")).toBeEnabled();
  });
});

describe("AdvanceCustomizeSettings - editing", () => {
  it("prefix keeps letters/spaces, suffix keeps digits, and the preview follows", () => {
    const { onTemplateChange } = setup();
    type("prefix-input", "AB1-c d");
    type("suffix-input", "4a5-6");
    expect(f("prefix-input")).toHaveValue("ABc d");
    expect(f("suffix-input")).toHaveValue("456");
    expect(f("preview-input")).toHaveValue("ABc d-456");
    expect(lastPreview(onTemplateChange)).toMatchObject({ prefix: "ABc d", suffix: "456" });
  });

  it("tax keeps digits and only the first decimal point", () => {
    const { onTemplateChange } = setup();
    type("add-the-tax-payable-gst-in-input", "1a2.5.6%");
    expect(f("add-the-tax-payable-gst-in-input")).toHaveValue("12.56");
    expect(lastPreview(onTemplateChange).tax).toBe("12.56");
  });

  it("notes and terms are editable (no validation messages ever appear)", () => {
    const { onTemplateChange } = setup();
    type("add-notes-textarea", "");
    type("add-t-c-textarea", "");
    // Clearing them shows nothing: notes/terms/prefix/suffix/tax error states are never set.
    expect(document.querySelector(".text-field-error")).toBeNull();
    type("add-notes-textarea", "See you");
    type("add-t-c-textarea", "Pay on time");
    expect(lastPreview(onTemplateChange)).toMatchObject({ notes: "See you", terms: "Pay on time" });
  });

  it("validates the contact number as it is typed", () => {
    const { onTemplateChange } = setup({ list: billsList({ isMobileCustomized: true }) });
    editAnyway();

    type("9876543210-input", "98a76");
    expect(f("9876543210-input")).toHaveValue("9876");
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();

    type("9876543210-input", "9876543210");
    expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
    expect(lastPreview(onTemplateChange).mobilenum).toBe("9876543210");

    type("9876543210-input", "98765432101");
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();

    type("9876543210-input", "");
    expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
  });

  it("validates the e-mail as it is typed and lower-cases it", () => {
    const { onTemplateChange } = setup({ list: billsList({ isMailIdCustomized: true }) });
    editAnyway();

    type("abc-gmail-com-input", "Bad@Mail.io");
    expect(f("abc-gmail-com-input")).toHaveValue("bad@mail.io");
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();

    type("abc-gmail-com-input", "Good@Mail.IN");
    expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
    expect(lastPreview(onTemplateChange).email).toBe("good@mail.in");

    type("abc-gmail-com-input", "x");
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
    type("abc-gmail-com-input", "");
    expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
  });

  it("the colour picker updates hex/RGBA fields, the preview and the saved colour", () => {
    const { onTemplateChange, store } = setup();
    type("color-change-input", "255,0,128,0.25");
    expect(f("input")).toHaveValue("#FF0080");
    expect(f("input-2")).toHaveValue("255");
    expect(f("input-3")).toHaveValue("0");
    expect(f("input-4")).toHaveValue("128");
    expect(f("input-5")).toHaveValue("25");
    expect(lastPreview(onTemplateChange).color).toEqual({ r: 255, g: 0, b: 128, a: 0.25 });
    save();
    expect(savedPayload(store).invoiceTemplateColor).toBe("rgba(255, 0, 128, 0.25)");
  });

  it("a preset swatch sets the colour but Save still sends the default gradient", () => {
    const { onTemplateChange, store } = setup();
    fireEvent.click(f("color-action-0"));
    expect(f("input")).toHaveValue("#F44336");
    expect(f("input-5")).toHaveValue("100");
    expect(lastPreview(onTemplateChange).color).toEqual({ r: 244, g: 67, b: 54, a: 1 });
    save();
    // Suspicious: the preset onClick never calls setUseGradient(false), so the picked
    // preset colour is shown in the preview but not saved.
    expect(savedPayload(store).invoiceTemplateColor).toBe(DEFAULT_GRADIENT);
  });

  it("renders all 18 preset swatches", () => {
    setup();
    for (let i = 0; i < 18; i += 1) expect(f(`color-action-${i}`)).toBeInTheDocument();
    expect(qf("color-action-18")).not.toBeInTheDocument();
  });
});

describe("AdvanceCustomizeSettings - bank accounts", () => {
  const listBanks = [
    { bankingId: 11, bankId: 901, bankName: "HDFC", accountHolderName: "Ravi", isDefault: true },
    { bankingId: 12, bankName: "", accountHolderName: "" },
  ];

  it("loads banks from the store, then clears the banking list after 200ms", () => {
    vi.useFakeTimers();
    const { store } = setup({ bankingDetails: { bankingList: { listBanks } } });
    expect(screen.getByText("HDFC")).toBeInTheDocument();
    expect(screen.getByText(/Ravi \/ Savings/)).toBeInTheDocument();
    expect(screen.getByText("Bank Name")).toBeInTheDocument();
    expect(screen.getByText(/Beneficiary \/ Savings/)).toBeInTheDocument();
    expect(screen.queryByText("No Bank accounts are there!")).not.toBeInTheDocument();

    expect(ofType(store, "CLEAR_BANKING_LIST")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(200));
    expect(ofType(store, "CLEAR_BANKING_LIST")).toHaveLength(1);
  });

  it("default-bank selection uses bank.bankId while the radios use bankingId", () => {
    const { store } = setup({ bankingDetails: { bankingList: { listBanks } } });
    // Suspicious: the effect picks `defaultBank.bankId` (901) and overrides the template's
    // selectedBankId (11), so no radio is shown as checked.
    expect(f("bank-radio-11")).not.toBeChecked();
    expect(f("bank-radio-12")).not.toBeChecked();
    save();
    expect(savedPayload(store).bankId).toBe(901);
  });

  it("clicking a bank row or radio selects it and it is saved", () => {
    const { store } = setup({ bankingDetails: { bankingList: { listBanks } } });
    fireEvent.click(f("savings-a-c-action-12"));
    expect(f("bank-radio-12")).toBeChecked();
    fireEvent.click(f("bank-radio-11"));
    expect(f("bank-radio-11")).toBeChecked();
    expect(f("bank-radio-12")).not.toBeChecked();
    save();
    expect(savedPayload(store).bankId).toBe(11);
  });

  it("opens and closes the add-bank form from the list header", () => {
    setup({ bankingDetails: { bankingList: { listBanks } } });
    expect(screen.queryByTestId("banking-add-form-stub")).not.toBeInTheDocument();
    fireEvent.click(f("add-btn"));
    expect(screen.getByTestId("banking-add-form-stub")).toHaveTextContent("form true edit false");
    fireEvent.click(screen.getByTestId("banking-add-form-stub-close"));
    expect(screen.queryByTestId("banking-add-form-stub")).not.toBeInTheDocument();
  });

  it("opens the add-bank form from the empty state", () => {
    setup();
    expect(qf("add-btn")).not.toBeInTheDocument();
    fireEvent.click(f("add-btn-2"));
    expect(screen.getByTestId("banking-add-form-stub")).toBeInTheDocument();
  });

  it("after a bank is added: closes the form, reloads banks, clears the status after 1s", () => {
    vi.useFakeTimers();
    const { store } = setup();
    fireEvent.click(f("add-btn-2"));
    updateState(store, buildState({ bankingDetails: { statusCodeForAddBanking: 200 } }));

    expect(screen.queryByTestId("banking-add-form-stub")).not.toBeInTheDocument();
    expect(ofType(store, "BANKING_LIST_SAGA")).toEqual([{ type: "BANKING_LIST_SAGA", payload: { hostelId: 5 } }]);
    act(() => vi.advanceTimersByTime(999));
    expect(ofType(store, "CLEAR_ADD_USER_BANKING")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1));
    expect(ofType(store, "CLEAR_ADD_USER_BANKING")).toHaveLength(1);
  });
});

describe("AdvanceCustomizeSettings - QR code", () => {
  it("uploads a QR locally, previews it, and the File is saved", () => {
    const { store, onTemplateChange } = setup({ list: billsList({}, { qrCodeUrl: undefined }) });
    const file = pngFile("qr.png");
    upload("qr-image-change-file", file);
    expect(URL.createObjectURL).toHaveBeenCalledWith(file);
    expect(screen.getByAltText("QR Preview")).toHaveAttribute("src", "blob:mock-1");
    expect(lastPreview(onTemplateChange).qrImage).toBe("blob:mock-1");
    save();
    expect(savedPayload(store).qrCode).toBe(file);
  });

  it("ignores an empty file selection", () => {
    setup({ list: billsList({}, { qrCodeUrl: undefined }) });
    upload("qr-image-change-file", undefined);
    expect(screen.queryByAltText("QR Preview")).not.toBeInTheDocument();
  });

  it("removing a local QR clears the preview but the File is still saved", () => {
    const { store } = setup({ list: billsList({}, { qrCodeUrl: undefined }) });
    const file = pngFile("qr.png");
    upload("qr-image-change-file", file);
    fireEvent.click(f("action-3"));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
    expect(screen.queryByAltText("QR Preview")).not.toBeInTheDocument();
    expect(ofType(store, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    save();
    // Suspicious: handleLocalRemoveQr only clears the preview URL, not the File.
    expect(savedPayload(store).qrCode).toBe(file);
  });

  it("removing a server QR asks the API to delete it", () => {
    const { store } = setup();
    fireEvent.click(f("action-3"));
    expect(ofType(store, "DELETETEMPLATESIMAGES")).toEqual([
      {
        type: "DELETETEMPLATESIMAGES",
        payload: { hostelId: 5, templateId: 77, templateTypeId: 3, type: "QRCODE" },
      },
    ]);
    // Preview stays until the template list reloads.
    expect(screen.getByAltText("QR Preview")).toBeInTheDocument();
  });

  it("does nothing on server QR removal without a hostelId", () => {
    const { store } = setup({ list: billsList({ hostelId: undefined }) });
    fireEvent.click(f("action-3"));
    expect(ofType(store, "DELETETEMPLATESIMAGES")).toHaveLength(0);
  });

  it("toggles the trash overlay on hover", () => {
    setup();
    const trash = f("action-3");
    const wrapper = trash.parentElement;
    fireEvent.mouseEnter(wrapper);
    expect(trash.style.display).toBe("flex");
    fireEvent.mouseLeave(wrapper);
    expect(trash.style.display).toBe("none");
  });
});

describe("AdvanceCustomizeSettings - hostel logo", () => {
  const logoList = (tpl = {}) => billsList({ isLogoCustomized: true }, tpl);

  it("ignores a logo upload until 'Edit Anyway'", async () => {
    setup({ list: logoList() });
    upload("file-upload-hostel-file", pngFile());
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });

  it("uploads a logo after 'Edit Anyway', previews it as a data URL and saves the File", async () => {
    const { store, onTemplateChange } = setup({ list: logoList() });
    editAnyway();
    const file = pngFile("logo.png");
    upload("file-upload-hostel-file", file);
    const img = await screen.findByAltText("Preview");
    expect(img.getAttribute("src")).toMatch(/^data:image\/png/);
    expect(lastPreview(onTemplateChange).logoPreview).toMatch(/^data:image\/png/);
    save();
    expect(savedPayload(store).invLogo).toBe(file);
  });

  it("ignores non-image files", async () => {
    setup({ list: logoList() });
    editAnyway();
    upload("file-upload-hostel-file", new File(["x"], "a.pdf", { type: "application/pdf" }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });

  it("removing a local logo clears the preview but the File is still saved", async () => {
    const { store } = setup({ list: logoList() });
    editAnyway();
    const file = pngFile("logo.png");
    upload("file-upload-hostel-file", file);
    await screen.findByAltText("Preview");
    fireEvent.click(f("action"));
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
    expect(ofType(store, "DELETETEMPLATESIMAGES")).toHaveLength(0);
    save();
    // Suspicious: handleLocalDeleteLogo leaves hostel_logo set.
    expect(savedPayload(store).invLogo).toBe(file);
  });

  it("removing a server logo asks the API to delete it", () => {
    const { store } = setup({ list: logoList({ invoiceLogoUrl: "https://cdn/inv-logo.png" }) });
    fireEvent.click(f("action"));
    expect(ofType(store, "DELETETEMPLATESIMAGES")).toEqual([
      {
        type: "DELETETEMPLATESIMAGES",
        payload: { hostelId: 5, templateId: 77, templateTypeId: 3, type: "INVOICE-LOGO" },
      },
    ]);
  });

  it("toggles the logo trash overlay on hover", () => {
    setup({ list: logoList({ invoiceLogoUrl: "https://cdn/inv-logo.png" }) });
    const trash = f("action");
    fireEvent.mouseEnter(trash.parentElement);
    expect(trash.style.display).toBe("flex");
    fireEvent.mouseLeave(trash.parentElement);
    expect(trash.style.display).toBe("none");
  });
});

describe("AdvanceCustomizeSettings - digital signature", () => {
  const signList = (tpl = {}) => billsList({ isSignatureCustomized: true }, tpl);

  it("uploads a signature, previews it and reports it", () => {
    const { onTemplateChange } = setup({ list: signList() });
    editAnyway();
    upload("file-signature-change-file", pngFile("sign.png"));
    expect(screen.getByAltText("signature")).toHaveAttribute("src", "blob:mock-1");
    expect(lastPreview(onTemplateChange).signaturePreview).toBe("blob:mock-1");
  });

  it("blocks Save when the template requires a confirmed signature (no Done button exists)", () => {
    const { store } = setup({ list: signList({ isSignatureCustomized: true }) });
    editAnyway();
    upload("file-signature-change-file", pngFile("sign.png"));
    save();
    // Suspicious: isSignatureConfirmed is never set true (handleSignatureDone is commented out),
    // so a new signature on a template without a saved one can never be saved.
    expect(screen.getByText("Please click Done after selecting a signature")).toBeInTheDocument();
    expect(ofType(store, "ADDGLOBALSETTING")).toHaveLength(0);
    expect(ofType(store, "REMOVE_ERROR_GLOBAL_SETTINGS")).toHaveLength(1);

    // Re-selecting a file clears the message.
    upload("file-signature-change-file", pngFile("sign2.png"));
    expect(screen.queryByText("Please click Done after selecting a signature")).not.toBeInTheDocument();
  });

  it("saves a new signature File when the template already has a saved one", () => {
    const { store } = setup({
      list: signList({ isSignatureCustomized: true, invoiceSignatureUrl: "https://cdn/inv-sign.png" }),
    });
    editAnyway();
    const file = pngFile("sign.png");
    upload("file-signature-change-file", file);
    save();
    expect(savedPayload(store).invSign).toBe(file);
  });

  it("saves the existing signature URL when nothing new is picked", () => {
    const { store } = setup({
      list: signList({ isSignatureCustomized: true, invoiceSignatureUrl: "https://cdn/inv-sign.png" }),
    });
    save();
    expect(savedPayload(store).invSign).toBe("https://cdn/inv-sign.png");
  });

  it("removing a local signature clears the preview but the File is still saved", () => {
    const { store } = setup({ list: signList() });
    editAnyway();
    const file = pngFile("sign.png");
    upload("file-signature-change-file", file);
    fireEvent.click(f("action-2"));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
    expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
    save();
    // Suspicious: handleLocalDeleteSignature leaves `signature` set.
    expect(savedPayload(store).invSign).toBe(file);
  });

  it("removing a server signature asks the API to delete it", () => {
    const { store } = setup({ list: signList({ invoiceSignatureUrl: "https://cdn/inv-sign.png" }) });
    fireEvent.click(f("action-2"));
    expect(ofType(store, "DELETETEMPLATESIMAGES")).toEqual([
      {
        type: "DELETETEMPLATESIMAGES",
        payload: { hostelId: 5, templateId: 77, templateTypeId: 3, type: "INVOICE-SIGNATURE" },
      },
    ]);
  });

  it("toggles the signature trash overlay on hover", () => {
    setup({ list: signList({ invoiceSignatureUrl: "https://cdn/inv-sign.png" }) });
    const trash = f("action-2");
    fireEvent.mouseEnter(trash.parentElement);
    expect(trash.style.display).toBe("flex");
    fireEvent.mouseLeave(trash.parentElement);
    expect(trash.style.display).toBe("none");
  });

  it("after an image delete (204) reloads templates and clears the status after 100ms", () => {
    vi.useFakeTimers();
    const { store } = setup();
    updateState(store, buildState({ UsersList: { templatesImagesDeleteStatusCode: 204 } }));
    expect(ofType(store, "GET_TEMPLATE_LIST")).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 5 }]);
    act(() => vi.advanceTimersByTime(100));
    expect(ofType(store, "REMOVE_DELETE_TEMPLATES_IMAGES")).toHaveLength(1);
  });
});

describe("AdvanceCustomizeSettings - save", () => {
  it("dispatches ADDGLOBALSETTING with the prefilled values and shows the spinner", () => {
    const { store, container } = setup();
    save();
    expect(store.dispatched.map((a) => a.type)).toEqual(["REMOVE_ERROR_GLOBAL_SETTINGS", "ADDGLOBALSETTING"]);
    expect(savedPayload(store)).toEqual(basePayload);
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("sends the edited values", () => {
    const { store } = setup();
    type("prefix-input", "DEP");
    type("suffix-input", "7");
    type("add-the-tax-payable-gst-in-input", "5.5");
    type("add-notes-textarea", "N");
    type("add-t-c-textarea", "T");
    type("color-change-input", "1,2,3,1");
    save();
    expect(savedPayload(store)).toEqual({
      ...basePayload,
      prefix: "DEP",
      suffix: "7",
      gstPercentile: "5.5",
      invoiceNotes: "N",
      invoiceTermsAndCondition: "T",
      invoiceTemplateColor: "rgba(1, 2, 3, 1)",
    });
  });

  it("sends the customised contact/e-mail and the hostel-level flags", () => {
    const { store } = setup({
      list: billsList(allCustomized, {
        isMobileCustomized: true,
        isMailIdCustomized: true,
        invoiceMobileNumber: "9123456789",
        invoiceMailId: "inv@pg.com",
      }),
    });
    editAnyway();
    type("9876543210-input", "9888877777");
    type("abc-gmail-com-input", "new@pg.org");
    save();
    expect(savedPayload(store)).toMatchObject({
      mobile: "9000000000",
      email: "owner@pg.com",
      invoicePhoneNumber: "9888877777",
      invoiceMailId: "new@pg.org",
      isMobileCustomized: true,
      isEmailCustomized: true,
      isLogoCustomized: true,
      isSignatureCustomized: true,
      // The country-code <select> is uncontrolled and never sent.
    });
    expect(savedPayload(store)).not.toHaveProperty("countryCode");
  });

  it("blocks Save on a short mobile when the template is mobile-customised", () => {
    const { store } = setup({ list: billsList({ isMobileCustomized: true }, { isMobileCustomized: true }) });
    editAnyway();
    type("9876543210-input", "98765");
    save();
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    expect(ofType(store, "ADDGLOBALSETTING")).toHaveLength(0);
  });

  it("does not validate the mobile on Save when only the hostel flag is set", () => {
    const { store } = setup({ list: billsList({ isMobileCustomized: true }) });
    editAnyway();
    type("9876543210-input", "98765");
    save();
    // Suspicious: save-time validation reads the template's isMobileCustomized, not the
    // hostel-level flag that renders the field, so an invalid number is saved.
    expect(savedPayload(store).invoicePhoneNumber).toBe("98765");
  });

  it("shows the e-mail error on Save but still saves", () => {
    const { store } = setup({
      list: billsList({ isMailIdCustomized: true }, { isMailIdCustomized: true, invoiceMailId: "bad@mail" }),
    });
    expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
    save();
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
    // Suspicious: the e-mail branch sets the error but never returns.
    expect(savedPayload(store).invoiceMailId).toBe("bad@mail");
  });

  it("does not dispatch without a selected hostel", () => {
    const { store } = setup({ login: { selectedHostel_Id: "" } });
    save();
    expect(ofType(store, "ADDGLOBALSETTING")).toHaveLength(0);
    expect(ofType(store, "REMOVE_ERROR_GLOBAL_SETTINGS")).toHaveLength(1);
  });

  it("on success (settingGlobalAddStatusCode 200): hides the spinner, reloads templates, clears after 1s", () => {
    vi.useFakeTimers();
    const { store, container } = setup();
    save();
    updateState(store, buildState({ Settings: { settingGlobalAddStatusCode: 200 } }));
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(ofType(store, "GET_TEMPLATE_LIST")).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 5 }]);
    act(() => vi.advanceTimersByTime(999));
    expect(ofType(store, "CLEAR_ADD_GLOBAL_SETTINGS")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1));
    expect(ofType(store, "CLEAR_ADD_GLOBAL_SETTINGS")).toHaveLength(1);
  });

  it("on a server error (errorGlobalSettings) hides the spinner without reloading", () => {
    const { store, container } = setup();
    save();
    updateState(store, buildState({ Settings: { errorGlobalSettings: "Something went wrong" } }));
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(ofType(store, "GET_TEMPLATE_LIST")).toHaveLength(0);
    // The error text itself is not rendered by this component.
    expect(screen.queryByText("Something went wrong")).not.toBeInTheDocument();
  });

  it("on bills-template add success (200) reloads templates and clears the code after 1s", () => {
    vi.useFakeTimers();
    const { store } = setup();
    updateState(store, buildState({ Settings: { settingsBillsAddTemplateSucesscode: 200 } }));
    expect(ofType(store, "GET_TEMPLATE_LIST")).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 5 }]);
    act(() => vi.advanceTimersByTime(1000));
    expect(ofType(store, "CLEAR_ADD_BILLS_TEMPLATE_STATUS_CODE")).toHaveLength(1);
  });

  it("on a template-list error (500) clears the error code after 500ms", () => {
    vi.useFakeTimers();
    const { store } = setup();
    updateState(store, buildState({ Settings: { SettingsBilltemplategetErrorCode: 500 } }));
    act(() => vi.advanceTimersByTime(499));
    expect(ofType(store, "CLEAR_ERROR_TEMPLATELIST_STATUS_CODE")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1));
    expect(ofType(store, "CLEAR_ERROR_TEMPLATELIST_STATUS_CODE")).toHaveLength(1);
  });

  it("disables Save without Bills write permission", () => {
    const { store } = setup({ perm: { canRead: true, canWrite: false } });
    expect(f("save-template-btn")).toBeDisabled();
    expect(f("save-template-btn").className).toContain("opacity-50");
    save();
    expect(store.dispatched).toHaveLength(0);
  });

  it("disables Save when the subscription is inactive", () => {
    setup({ subscriptionActive: false });
    expect(f("save-template-btn")).toBeDisabled();
  });
});
