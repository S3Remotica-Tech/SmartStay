/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, waitForElementToBeRemoved } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));

// react-colorful -> a button that reports a fixed colour and prints the colour it was given.
vi.mock("react-colorful", () => ({
  RgbaColorPicker: ({ color, onChange, "data-testid": testId }) => (
    <button type="button" data-testid={testId} onClick={() => onChange({ r: 10, g: 20, b: 30, a: 0.5 })}>
      {JSON.stringify(color)}
    </button>
  ),
}));

import ReceiptCustomize from "../../../Pages/BillsTemplates/ReceiptCustomize";

const DEFAULT_GRADIENT = "linear-gradient(to right, rgba(0,163, 46, 1), rgba(0, 163, 46, 1))";
const DEFAULT_NOTES = '"Your comfort is our priority – See you again at Smart Stay!"';
const DEFAULT_TERMS =
  "Tenants must pay all dues on or before the due date, maintain cleanliness, and follow PG rules; failure may lead to penalties or termination of stay.";

class FileReaderStub {
  readAsDataURL() {
    this.result = "data:image/png;base64,TEST";
    this.onloadend();
  }
}

let revokeSpy;
beforeAll(() => {
  window.FileReader = FileReaderStub;
  global.FileReader = FileReaderStub;
  URL.createObjectURL = vi.fn(() => "blob:sig-1");
  URL.revokeObjectURL = vi.fn();
  revokeSpy = URL.revokeObjectURL;
});

const rentalTemplate = (over = {}) => ({
  type: "RENTAL",
  typeId: 3,
  receiptNotes: "Thanks for staying",
  receiptTermsAndCondition: "Pay on time",
  receiptTemplateColor: "",
  ...over,
});

const plainList = (over = {}, tpl = {}) => ({
  hostelId: 5,
  templateId: 9,
  mobile: "9000000000",
  emailId: "pg@example.com",
  isMobileCustomized: false,
  isMailIdCustomized: false,
  isLogoCustomized: false,
  isSignatureCustomized: false,
  templates: [{ type: "ADVANCE", typeId: 1 }, rentalTemplate(tpl)],
  ...over,
});

// Every inherited block on, with customised values on the RENTAL template.
const customizedList = (over = {}, tpl = {}) =>
  plainList(
    { isMobileCustomized: true, isMailIdCustomized: true, isLogoCustomized: true, isSignatureCustomized: true, ...over },
    {
      receiptLogoUrl: "https://cdn/r-logo.png",
      receiptMobileNumber: "9111111111",
      receiptMailId: "custom@pg.in",
      receiptSignatureUrl: "https://cdn/r-sign.png",
      ...tpl,
    },
  );

const buildState = ({ login = {}, Settings = {}, UsersList = {}, perms, subscription = true } = {}) => {
  const p = permissionState("Bills", perms, subscription);
  return {
    login: { selectedHostel_Id: 5, ...login },
    Settings,
    AssetList: p.AssetList,
    UsersList: { ...p.UsersList, ...UsersList },
  };
};

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = ({ list = plainList(), stateOpts = {} } = {}) => {
  const onTemplateReceiptChange = vi.fn();
  const utils = renderWithStore(
    <ReceiptCustomize hostelid={5} BillsTemplateList={list} onTemplateReceiptChange={onTemplateReceiptChange} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, onTemplateReceiptChange, list };
};

const notesBox = () => screen.getByTestId("receipt-customize-add-notes-textarea");
const termsBox = () => screen.getByTestId("receipt-customize-add-t-c-textarea");
const saveBtn = () => screen.getByTestId("receipt-customize-save-template-btn");
const mobileInput = () => screen.getByTestId("receipt-customize-9876543210-input");
const emailInput = () => screen.getByTestId("receipt-customize-abc-gmail-com-input");
const logoFile = () => screen.getByTestId("receipt-customize-file-upload-hostel-file");
const signFile = () => screen.getByTestId("receipt-customize-file-signature-change-file");
const colourInputs = () =>
  ["input", "input-2", "input-3", "input-4", "input-5"].map((s) => screen.getByTestId(`receipt-customize-${s}`).value);
const saved = (store) => store.dispatched.filter((a) => a.type === "ADDGLOBALSETTING");
const lastChange = (fn) => fn.mock.calls[fn.mock.calls.length - 1][0];

const editAnyway = () => {
  fireEvent.click(screen.getByTestId("receipt-customize-editicon-img"));
  fireEvent.click(screen.getByTestId("receipt-customize-edit-anyway-btn"));
};

let errorSpy;
beforeEach(() => {
  // notes can become undefined (controlled -> uncontrolled) and templateThemes shapes differ; keep output quiet.
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  URL.createObjectURL.mockClear();
  revokeSpy.mockClear();
});
afterEach(() => {
  errorSpy.mockRestore();
  vi.useRealTimers();
});

describe("ReceiptCustomize - prefill", () => {
  it("keeps the built-in defaults when there is no RENTAL template", () => {
    const { onTemplateReceiptChange, store } = setup({ list: plainList({ templates: [] }) });
    expect(notesBox()).toHaveValue(DEFAULT_NOTES);
    expect(termsBox()).toHaveValue(DEFAULT_TERMS);
    expect(colourInputs()).toEqual(["#00A32E", "0", "163", "46", "100"]);
    expect(lastChange(onTemplateReceiptChange)).toEqual({
      logoPreview: null,
      mobilenum: "",
      email: "",
      signaturePreview: null,
      notes: DEFAULT_NOTES,
      terms: DEFAULT_TERMS,
      color: { r: 0, g: 163, b: 46, a: 1 },
    });
    expect(store.dispatched).toEqual([]);
  });

  it("prefills notes/terms from the RENTAL template and reports global contact values", () => {
    const { onTemplateReceiptChange } = setup();
    expect(notesBox()).toHaveValue("Thanks for staying");
    expect(termsBox()).toHaveValue("Pay on time");
    expect(lastChange(onTemplateReceiptChange)).toEqual({
      // Note: `flag && url && url` yields false (not null) when not customised (:335-366).
      logoPreview: false,
      mobilenum: "9000000000",
      email: "pg@example.com",
      signaturePreview: false,
      notes: "Thanks for staying",
      terms: "Pay on time",
      color: { r: 0, g: 163, b: 46, a: 1 },
    });
  });

  it("hides the Inherited Global Details card when nothing is customised", () => {
    setup();
    expect(screen.queryByText("Inherited Global Details")).not.toBeInTheDocument();
    expect(screen.queryByTestId("receipt-customize-editicon-img")).not.toBeInTheDocument();
  });

  it("prefills the customised logo, contact, email and signature", () => {
    const { onTemplateReceiptChange } = setup({ list: customizedList() });
    expect(screen.getByText("Inherited Global Details")).toBeInTheDocument();
    expect(screen.getByAltText("Preview")).toHaveAttribute("src", "https://cdn/r-logo.png");
    expect(mobileInput()).toHaveValue("9111111111");
    expect(emailInput()).toHaveValue("custom@pg.in");
    expect(screen.getByAltText("signature")).toHaveAttribute("src", "https://cdn/r-sign.png");
    expect(lastChange(onTemplateReceiptChange)).toMatchObject({
      logoPreview: "https://cdn/r-logo.png",
      mobilenum: "9111111111",
      email: "custom@pg.in",
      signaturePreview: "https://cdn/r-sign.png",
    });
  });

  it("falls back to the global mobile/email when the template has none", () => {
    setup({ list: customizedList({}, { receiptMobileNumber: "", receiptMailId: null }) });
    expect(mobileInput()).toHaveValue("9000000000");
    expect(emailInput()).toHaveValue("pg@example.com");
  });

  it("shows only the customised blocks", () => {
    setup({ list: plainList({ isMobileCustomized: true }) });
    expect(screen.getByText("Contact Number")).toBeInTheDocument();
    expect(screen.queryByText("Hostel/PG Logo")).not.toBeInTheDocument();
    expect(screen.queryByText("E-Mail Address")).not.toBeInTheDocument();
    expect(screen.queryByText("Digital Signature Upload")).not.toBeInTheDocument();
  });

  it("shows placeholders when a customised logo/signature has no URL", () => {
    setup({ list: customizedList({}, { receiptLogoUrl: "", receiptSignatureUrl: "" }) });
    expect(screen.getByAltText("upload")).toBeInTheDocument();
    expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
    expect(screen.queryByTestId("receipt-customize-action")).not.toBeInTheDocument();
    expect(screen.queryByTestId("receipt-customize-action-2")).not.toBeInTheDocument();
  });

  it("parses an rgba template colour into the picker fields", () => {
    const { onTemplateReceiptChange } = setup({ list: plainList({}, { receiptTemplateColor: "rgba(10, 20, 30, 0.5)" }) });
    expect(colourInputs()).toEqual(["#0A141E", "10", "20", "30", "50"]);
    expect(lastChange(onTemplateReceiptChange).color).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
  });

  it("ignores a non-rgba template colour and keeps the default", () => {
    const { store } = setup({ list: plainList({}, { receiptTemplateColor: "#123456" }) });
    expect(colourInputs()).toEqual(["#00A32E", "0", "163", "46", "100"]);
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptTemplateColor).toBe(DEFAULT_GRADIENT);
  });

  it("sets terms to empty but notes to undefined when the template has neither", () => {
    // Suspicious: setNotes(receiptNotes) has no fallback (:367) - the textarea keeps showing the
    // default text (controlled -> uncontrolled) while Save sends receiptNotes: undefined.
    const { store } = setup({ list: plainList({}, { receiptNotes: undefined, receiptTermsAndCondition: undefined }) });
    expect(termsBox()).toHaveValue("");
    expect(notesBox()).toHaveValue(DEFAULT_NOTES);
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptNotes).toBeUndefined();
    expect(saved(store)[0].payload.receiptTermsAndCondition).toBe("");
  });
});

describe("ReceiptCustomize - override modal", () => {
  it("keeps the inherited fields disabled until Edit Anyway", () => {
    setup({ list: customizedList() });
    expect(screen.getByTestId("receipt-customize-select")).toBeDisabled();
    expect(mobileInput()).toBeDisabled();
    expect(emailInput()).toBeDisabled();
    expect(logoFile()).toBeDisabled();
    expect(signFile()).toBeDisabled();
    expect(screen.getAllByText("Choose file")[0]).toHaveClass("cursor-not-allowed");
  });

  it("opens the confirmation and closes it on Cancel without enabling anything", async () => {
    setup({ list: customizedList() });
    fireEvent.click(screen.getByTestId("receipt-customize-editicon-img"));
    expect(screen.getByText("Override Global Value?")).toBeInTheDocument();
    expect(screen.getByText(/only for this bill/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("receipt-customize-cancel-btn"));
    await waitForElementToBeRemoved(() => screen.queryByText("Override Global Value?"));
    expect(mobileInput()).toBeDisabled();
  });

  it("enables every inherited field on Edit Anyway", async () => {
    setup({ list: customizedList() });
    editAnyway();
    await waitForElementToBeRemoved(() => screen.queryByText("Override Global Value?"));
    expect(screen.getByTestId("receipt-customize-select")).toBeEnabled();
    expect(mobileInput()).toBeEnabled();
    expect(emailInput()).toBeEnabled();
    expect(logoFile()).toBeEnabled();
    expect(signFile()).toBeEnabled();
    expect(screen.getAllByText("Choose file")[0]).toHaveClass("text-[#1E45E1]");
  });

  it("re-opening then cancelling the modal disables the fields again", async () => {
    setup({ list: customizedList() });
    editAnyway();
    await waitForElementToBeRemoved(() => screen.queryByText("Override Global Value?"));
    fireEvent.click(screen.getByTestId("receipt-customize-editicon-img"));
    fireEvent.click(screen.getByTestId("receipt-customize-cancel-btn"));
    expect(mobileInput()).toBeDisabled();
    expect(logoFile()).toBeDisabled();
  });

  it("ignores a logo upload after the modal is re-opened (fields still enabled)", () => {
    // Suspicious: handleShowContactNumberForm resets allowImageUpload but not allowEditFields (:140-143),
    // so the logo input looks enabled while uploads are silently dropped.
    setup({ list: customizedList({}, { receiptLogoUrl: "" }) });
    editAnyway();
    fireEvent.click(screen.getByTestId("receipt-customize-editicon-img"));
    expect(logoFile()).toBeEnabled();
    fireEvent.change(logoFile(), { target: { files: [new File(["x"], "l.png", { type: "image/png" })] } });
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });
});

describe("ReceiptCustomize - contact and email", () => {
  it("strips non-digits and validates the mobile length", () => {
    const { onTemplateReceiptChange } = setup({ list: customizedList() });
    editAnyway();
    fireEvent.change(mobileInput(), { target: { value: "98a76" } });
    expect(mobileInput()).toHaveValue("9876");
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    fireEvent.change(mobileInput(), { target: { value: "98765 43210" } });
    expect(mobileInput()).toHaveValue("9876543210");
    expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
    expect(lastChange(onTemplateReceiptChange).mobilenum).toBe("9876543210");
    fireEvent.change(mobileInput(), { target: { value: "" } });
    expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
  });

  it("flags more than 10 digits (maxLength is bypassed by paste/programmatic input)", () => {
    setup({ list: customizedList() });
    editAnyway();
    fireEvent.change(mobileInput(), { target: { value: "123456789012" } });
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
  });

  it("lower-cases and validates the email", () => {
    const { onTemplateReceiptChange } = setup({ list: customizedList() });
    editAnyway();
    fireEvent.change(emailInput(), { target: { value: "Bad@Mail" } });
    expect(emailInput()).toHaveValue("bad@mail");
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
    fireEvent.change(emailInput(), { target: { value: "New@PG.ORG" } });
    expect(emailInput()).toHaveValue("new@pg.org");
    expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
    expect(lastChange(onTemplateReceiptChange).email).toBe("new@pg.org");
    fireEvent.change(emailInput(), { target: { value: "x@y.io" } });
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
    fireEvent.change(emailInput(), { target: { value: "" } });
    expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
  });

  it("offers country codes that are never read", () => {
    // Suspicious: the country-code <select> is uncontrolled and not part of the payload (:596).
    const { store } = setup({ list: customizedList() });
    editAnyway();
    const select = screen.getByTestId("receipt-customize-select");
    expect([...select.options].map((o) => o.value)).toEqual(["+91", "+1", "+44", "+971"]);
    fireEvent.change(select, { target: { value: "+44" } });
    fireEvent.click(saveBtn());
    expect(JSON.stringify(saved(store)[0].payload)).not.toContain("+44");
  });
});

describe("ReceiptCustomize - logo", () => {
  it("uploads a PNG as a data-URL preview and reports it", () => {
    const { onTemplateReceiptChange, store } = setup({ list: customizedList({}, { receiptLogoUrl: "" }) });
    editAnyway();
    const file = new File(["x"], "logo.png", { type: "image/png" });
    fireEvent.change(logoFile(), { target: { files: [file] } });
    expect(screen.getByAltText("Preview")).toHaveAttribute("src", "data:image/png;base64,TEST");
    expect(lastChange(onTemplateReceiptChange).logoPreview).toBe("data:image/png;base64,TEST");
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptLogo).toBe(file);
  });

  it("ignores non-image files and uploads before Edit Anyway", () => {
    setup({ list: customizedList({}, { receiptLogoUrl: "" }) });
    fireEvent.change(logoFile(), { target: { files: [new File(["x"], "l.png", { type: "image/png" })] } });
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
    editAnyway();
    fireEvent.change(logoFile(), { target: { files: [new File(["x"], "a.pdf", { type: "application/pdf" })] } });
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });

  it("shows the trash overlay on hover", () => {
    setup({ list: customizedList() });
    const trash = screen.getByTestId("receipt-customize-action");
    const wrapper = trash.parentElement;
    fireEvent.mouseEnter(wrapper);
    expect(trash.style.display).toBe("flex");
    expect(wrapper.querySelector(".qr-overlay").style.display).toBe("block");
    fireEvent.mouseLeave(wrapper);
    expect(trash.style.display).toBe("none");
  });

  it("deletes a saved logo on the server", () => {
    const { store } = setup({ list: customizedList() });
    fireEvent.click(screen.getByTestId("receipt-customize-action"));
    expect(store.dispatched).toEqual([
      {
        type: "DELETETEMPLATESIMAGES",
        payload: { hostelId: 5, templateId: 9, templateTypeId: 3, type: "RECEIPT-LOGO" },
      },
    ]);
    // Preview stays until the list is refetched.
    expect(screen.getByAltText("Preview")).toBeInTheDocument();
  });

  it("does nothing for a saved logo when the list has no hostelId", () => {
    const { store } = setup({ list: customizedList({ hostelId: undefined }) });
    fireEvent.click(screen.getByTestId("receipt-customize-action"));
    expect(store.dispatched).toEqual([]);
  });

  it("clears a freshly uploaded logo locally but still sends the file", () => {
    // Suspicious: handleLocalDeleteLogo only clears the preview (:426-428); hostel_logo is still saved.
    const { store } = setup({ list: customizedList({}, { receiptLogoUrl: "" }) });
    editAnyway();
    const file = new File(["x"], "logo.png", { type: "image/png" });
    fireEvent.change(logoFile(), { target: { files: [file] } });
    fireEvent.click(screen.getByTestId("receipt-customize-action"));
    expect(screen.getByAltText("upload")).toBeInTheDocument();
    expect(store.dispatched.filter((a) => a.type === "DELETETEMPLATESIMAGES")).toEqual([]);
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptLogo).toBe(file);
  });
});

describe("ReceiptCustomize - signature", () => {
  it("previews a chosen signature via an object URL", () => {
    const { onTemplateReceiptChange } = setup({ list: customizedList({}, { receiptSignatureUrl: "" }) });
    editAnyway();
    const file = new File(["s"], "sign.png", { type: "image/png" });
    fireEvent.change(signFile(), { target: { files: [file] } });
    expect(URL.createObjectURL).toHaveBeenCalledWith(file);
    expect(screen.getByAltText("signature")).toHaveAttribute("src", "blob:sig-1");
    expect(lastChange(onTemplateReceiptChange).signaturePreview).toBe("blob:sig-1");
  });

  it("ignores an empty file selection", () => {
    setup({ list: customizedList({}, { receiptSignatureUrl: "" }) });
    editAnyway();
    fireEvent.change(signFile(), { target: { files: [] } });
    expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
  });

  it("deletes a saved signature on the server", () => {
    const { store } = setup({ list: customizedList() });
    fireEvent.click(screen.getByTestId("receipt-customize-action-2"));
    expect(store.dispatched).toEqual([
      {
        type: "DELETETEMPLATESIMAGES",
        payload: { hostelId: 5, templateId: 9, templateTypeId: 3, type: "RECEIPT-SIGNATURE" },
      },
    ]);
  });

  it("does nothing for a saved signature without hostelId", () => {
    const { store } = setup({ list: customizedList({ hostelId: undefined }) });
    fireEvent.click(screen.getByTestId("receipt-customize-action-2"));
    expect(store.dispatched).toEqual([]);
  });

  it("clears a local signature, revoking its URL, but still sends the file", () => {
    // Suspicious: local delete clears only the preview (:443-449); `signature` is still saved.
    const { store } = setup({ list: customizedList({ isSignatureCustomized: true }, { receiptSignatureUrl: "", isSignatureCustomized: false }) });
    editAnyway();
    const file = new File(["s"], "sign.png", { type: "image/png" });
    fireEvent.change(signFile(), { target: { files: [file] } });
    fireEvent.click(screen.getByTestId("receipt-customize-action-2"));
    expect(revokeSpy).toHaveBeenCalledWith("blob:sig-1");
    expect(screen.getByText("No signature uploaded")).toBeInTheDocument();
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptSign).toBe(file);
  });

  it("blocks Save after choosing a new signature when the template flags it customised", () => {
    // Suspicious: Save demands a "Done" click, but the Done handler is commented out (:130-138, :244-246),
    // so a new signature can never be saved while template.isSignatureCustomized && no receiptSignatureUrl.
    const { store } = setup({
      list: customizedList({}, { receiptSignatureUrl: "", isSignatureCustomized: true }),
    });
    editAnyway();
    fireEvent.change(signFile(), { target: { files: [new File(["s"], "s.png", { type: "image/png" })] } });
    fireEvent.click(saveBtn());
    expect(screen.getByText("Please click Done after selecting a signature")).toBeInTheDocument();
    expect(store.dispatched).toEqual([{ type: "REMOVE_ERROR_GLOBAL_SETTINGS" }]);
    // Choosing another file clears the message.
    fireEvent.change(signFile(), { target: { files: [new File(["t"], "t.png", { type: "image/png" })] } });
    expect(screen.queryByText("Please click Done after selecting a signature")).not.toBeInTheDocument();
  });

  it("does not block Save when the template already has a signature URL", () => {
    const { store } = setup({ list: customizedList({}, { isSignatureCustomized: true }) });
    editAnyway();
    const file = new File(["s"], "s.png", { type: "image/png" });
    fireEvent.change(signFile(), { target: { files: [file] } });
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptSign).toBe(file);
  });
});

describe("ReceiptCustomize - notes, terms and theme", () => {
  it("edits notes and terms and reports them", () => {
    const { onTemplateReceiptChange, store } = setup();
    fireEvent.change(notesBox(), { target: { value: "See you" } });
    fireEvent.change(termsBox(), { target: { value: "Rules apply" } });
    expect(lastChange(onTemplateReceiptChange)).toMatchObject({ notes: "See you", terms: "Rules apply" });
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload).toMatchObject({ receiptNotes: "See you", receiptTermsAndCondition: "Rules apply" });
  });

  it("saves blank notes/terms with no validation message", () => {
    // Suspicious: notes_errmsg / terms_errmsg are only ever cleared, never set (:27-28, :68-84).
    const { store } = setup();
    fireEvent.change(notesBox(), { target: { value: "   " } });
    fireEvent.change(termsBox(), { target: { value: "" } });
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload).toMatchObject({ receiptNotes: "   ", receiptTermsAndCondition: "" });
  });

  it("updates the read-only colour fields from the picker and saves rgba", () => {
    const { onTemplateReceiptChange, store } = setup();
    expect(screen.getByTitle("Current selected color")).toHaveStyle({ backgroundColor: "#00A32E" });
    fireEvent.click(screen.getByTestId("receipt-customize-color-change-input"));
    expect(colourInputs()).toEqual(["#0A141E", "10", "20", "30", "50"]);
    expect(screen.getByTitle("Current selected color")).toHaveStyle({ backgroundColor: "#0A141E" });
    expect(lastChange(onTemplateReceiptChange).color).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptTemplateColor).toBe("rgba(10, 20, 30, 0.5)");
  });

  it("renders the 18 preset swatches plus the current colour", () => {
    setup();
    expect(screen.getAllByTestId(/^receipt-customize-color-action-/)).toHaveLength(18);
    expect(screen.getByTestId("receipt-customize-color-action-15")).toHaveClass("border");
    expect(screen.getByTestId("receipt-customize-color-action-0")).not.toHaveClass("border");
  });

  it("a preset swatch changes the preview colour but Save still sends the default gradient", () => {
    // Suspicious: preset onClick sets the colour without setUseGradient(false) (:909).
    const { onTemplateReceiptChange, store } = setup();
    fireEvent.click(screen.getByTestId("receipt-customize-color-action-0"));
    expect(colourInputs()).toEqual(["#F44336", "244", "67", "54", "100"]);
    expect(lastChange(onTemplateReceiptChange).color).toEqual({ r: 244, g: 67, b: 54, a: 1 });
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptTemplateColor).toBe(DEFAULT_GRADIENT);
  });

  it("a preset after a picker change is saved as rgba", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("receipt-customize-color-change-input"));
    fireEvent.click(screen.getByTestId("receipt-customize-color-action-12"));
    expect(colourInputs()[0]).toBe("#000000");
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptTemplateColor).toBe("rgba(0, 0, 0, 1)");
  });
});

describe("ReceiptCustomize - save", () => {
  it("dispatches the exact payload and shows the spinner", () => {
    const { store, container } = setup();
    expect(container.querySelector(".animate-spin")).toBeNull();
    fireEvent.click(saveBtn());
    expect(store.dispatched).toEqual([
      { type: "REMOVE_ERROR_GLOBAL_SETTINGS" },
      {
        type: "ADDGLOBALSETTING",
        payload: {
          hostelId: 5,
          templateTypeId: 3,
          receiptLogo: false,
          receiptSign: false,
          mobile: "9000000000",
          email: "pg@example.com",
          receiptPhoneNumber: "9000000000",
          receiptMailId: "pg@example.com",
          isMobileCustomized: false,
          isEmailCustomized: false,
          isLogoCustomized: false,
          isSignatureCustomized: false,
          receiptNotes: "Thanks for staying",
          receiptTermsAndCondition: "Pay on time",
          receiptTemplateColor: DEFAULT_GRADIENT,
        },
      },
    ]);
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("sends the customised values and flags", () => {
    const { store } = setup({ list: customizedList() });
    editAnyway();
    fireEvent.change(mobileInput(), { target: { value: "9222222222" } });
    fireEvent.change(emailInput(), { target: { value: "edit@pg.com" } });
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload).toMatchObject({
      receiptLogo: "https://cdn/r-logo.png",
      receiptSign: "https://cdn/r-sign.png",
      mobile: "9000000000",
      email: "pg@example.com",
      receiptPhoneNumber: "9222222222",
      receiptMailId: "edit@pg.com",
      isMobileCustomized: true,
      isEmailCustomized: true,
      isLogoCustomized: true,
      isSignatureCustomized: true,
    });
  });

  it("only clears errors when there is no RENTAL template or no selected hostel", () => {
    const a = setup({ list: plainList({ templates: [] }) });
    fireEvent.click(saveBtn());
    expect(a.store.dispatched).toEqual([{ type: "REMOVE_ERROR_GLOBAL_SETTINGS" }]);
    expect(a.container.querySelector(".animate-spin")).toBeNull();
    a.unmount();
    const b = setup({ stateOpts: { login: { selectedHostel_Id: "" } } });
    fireEvent.click(saveBtn());
    expect(b.store.dispatched).toEqual([{ type: "REMOVE_ERROR_GLOBAL_SETTINGS" }]);
  });

  it("blocks Save on a short mobile when the template is mobile-customised", () => {
    const { store } = setup({ list: customizedList({}, { isMobileCustomized: true }) });
    editAnyway();
    fireEvent.change(mobileInput(), { target: { value: "12345" } });
    fireEvent.click(saveBtn());
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    expect(saved(store)).toEqual([]);
  });

  it("saves a short mobile when only the list (not the template) is mobile-customised", () => {
    // Suspicious: Save validates on RentalreceiptTemplate.is*Customized (:241, :250, :259) while the UI
    // shows the fields based on BillsTemplateList.is*Customized (:473-476).
    const { store } = setup({ list: customizedList() });
    editAnyway();
    fireEvent.change(mobileInput(), { target: { value: "12345" } });
    fireEvent.click(saveBtn());
    expect(saved(store)[0].payload.receiptPhoneNumber).toBe("12345");
  });

  it("shows the email error but still saves an invalid email", () => {
    // Suspicious: the email check never returns (:259-269).
    const { store } = setup({ list: customizedList({}, { isMailIdCustomized: true, receiptMailId: "BAD" }) });
    fireEvent.click(saveBtn());
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
    expect(saved(store)[0].payload.receiptMailId).toBe("BAD");
  });

  it("disables Save without Bills write permission or subscription", () => {
    const a = setup({ stateOpts: { perms: { canRead: true, canWrite: false } } });
    expect(saveBtn()).toBeDisabled();
    expect(saveBtn()).toHaveClass("opacity-50");
    a.unmount();
    setup({ stateOpts: { subscription: false } });
    expect(saveBtn()).toBeDisabled();
  });
});

describe("ReceiptCustomize - follow-ups", () => {
  beforeEach(() => vi.useFakeTimers());

  it("refetches templates on add-template success and clears its code after 1s", () => {
    const { store } = setup();
    updateState(store, buildState({ Settings: { settingsBillsAddTemplateSucesscode: 200 } }));
    expect(store.dispatched).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 5 }]);
    act(() => vi.advanceTimersByTime(999));
    expect(store.dispatched).toHaveLength(1);
    act(() => vi.advanceTimersByTime(1));
    expect(store.dispatched[1]).toEqual({ type: "CLEAR_ADD_BILLS_TEMPLATE_STATUS_CODE" });
  });

  it("stops the spinner on global-settings success and clears its code after 1s", () => {
    const { store, container } = setup();
    fireEvent.click(saveBtn());
    updateState(store, buildState({ Settings: { settingGlobalAddStatusCode: 200 } }));
    expect(container.querySelector(".animate-spin")).toBeNull();
    // No toast and no refetch here (SecurityDepositInvoice refetches on the same code).
    expect(store.dispatched.map((a) => a.type)).toEqual(["REMOVE_ERROR_GLOBAL_SETTINGS", "ADDGLOBALSETTING"]);
    act(() => vi.advanceTimersByTime(1000));
    expect(store.dispatched[2]).toEqual({ type: "CLEAR_ADD_GLOBAL_SETTINGS" });
  });

  it("stops the spinner 500ms after a template-list 500 error", () => {
    const { store, container } = setup();
    fireEvent.click(saveBtn());
    updateState(store, buildState({ Settings: { SettingsBilltemplategetErrorCode: 500 } }));
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    act(() => vi.advanceTimersByTime(500));
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(store.dispatched[2]).toEqual({ type: "CLEAR_ERROR_TEMPLATELIST_STATUS_CODE" });
  });

  it("stops the spinner when the save fails", () => {
    const { store, container } = setup();
    fireEvent.click(saveBtn());
    updateState(store, buildState({ Settings: { errorGlobalSettings: "Failed" } }));
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(store.dispatched).toHaveLength(2);
  });

  it("refetches after an image delete (204) and clears it after 100ms", () => {
    const { store } = setup({ list: customizedList() });
    updateState(store, buildState({ UsersList: { templatesImagesDeleteStatusCode: 204 } }));
    expect(store.dispatched).toEqual([{ type: "GET_TEMPLATE_LIST", payload: 5 }]);
    act(() => vi.advanceTimersByTime(100));
    expect(store.dispatched[1]).toEqual({ type: "REMOVE_DELETE_TEMPLATES_IMAGES" });
  });
});
