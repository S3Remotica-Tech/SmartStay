/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import AddAsset from "../../../Pages/AssetFile/AddAsset";

// AddAsset parses "DD-MM-YYYY" with dayjs(str, format) but never registers the
// customParseFormat plugin itself; the app gets it from other modules loading first.
dayjs.extend(customParseFormat);

// react-select as a list of buttons (plus a clear button); shows icon + label.
vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = ({ options = [], value, onChange, placeholder }) =>
    React.createElement(
      "div",
      null,
      React.createElement("span", { "data-role": "value" }, value?.label || ""),
      React.createElement(
        "button",
        { type: "button", onClick: () => onChange(null) },
        `clear ${placeholder}`,
      ),
      options.map((o) =>
        React.createElement(
          "button",
          { key: o.value, type: "button", title: o.subLabel, onClick: () => onChange(o) },
          o.icon,
          o.label,
        ),
      ),
    );
  return { default: Select };
});

// antd DatePicker as a read-only input + buttons; exposes disabledDate answers.
vi.mock("antd", async () => {
  const React = await import("react");
  const dayjs = (await import("dayjs")).default;
  const DatePicker = React.forwardRef(function MockPicker(
    { value, onChange, disabledDate, ...rest },
    ref,
  ) {
    return (
      <div>
        <input
          ref={ref}
          readOnly
          data-testid={rest["data-testid"]}
          value={value ? value.format("YYYY-MM-DD") : ""}
          data-future-disabled={String(Boolean(disabledDate?.(dayjs().add(3, "day"))))}
          data-past-disabled={String(Boolean(disabledDate?.(dayjs("2000-01-01"))))}
        />
        <button type="button" data-testid="pick-date" onClick={() => onChange(dayjs("2025-03-10"))}>
          pick
        </button>
        <button type="button" data-testid="pick-date-2" onClick={() => onChange(dayjs("2025-04-12"))}>
          pick2
        </button>
        <button type="button" data-testid="clear-date" onClick={() => onChange(null)}>
          clear
        </button>
      </div>
    );
  });
  return { DatePicker };
});

// The component declares object props as PropTypes.func (source oddity), which logs
// a warning for every render; drop its propTypes to keep the output readable.
AddAsset.propTypes = undefined;

const initList = {
  listVendors: [
    { vendorId: "v1", vendorFullName: "Acme Traders" },
    { vendorId: "v2", vendorFullName: "Bright Co" },
  ],
  listBanks: [
    { bankId: "b1", holderName: "Main Account", isBank: true, bankName: "SBI", displayName: "Savings", accountType: "BANK" },
    { bankId: "c1", holderName: "Petty Cash", accountType: "CASH", displayName: "Front" },
    { bankId: "u1", holderName: "UPI Acc", isUpi: true, upiAppIcon: "http://x/upi.png", accountType: "UPI" },
    { bankId: "k1", holderName: "Card Acc", accountType: "CARD" },
  ],
};

const setup = ({ currentItem, hostel = "h1", assetList = {}, createAccount = {} } = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    {
      login: { selectedHostel_Id: hostel },
      AssetList: { addAssetInitializeList: initList, ...assetList },
      createAccount,
    },
  );
  const setShow = vi.fn();
  const utils = render(
    <Provider store={store}>
      <AddAsset setShow={setShow} currentItem={currentItem} />
    </Provider>,
  );
  const patch = (slice, values) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: values });
    });
  return { store, dispatched, setShow, patch, ...utils };
};

const ofType = (list, type) => list.filter((a) => a.type === type);
const tid = (id) => screen.getByTestId(id);
const type = (id, value) => fireEvent.change(tid(id), { target: { value } });
const pickOption = (selectId, label) => fireEvent.click(within(tid(selectId)).getByText(label));
const submit = () => fireEvent.click(tid("add-asset-add-asset-btn"));

const fillValid = () => {
  type("add-asset-asset-name-input", "Ceiling Fan");
  type("add-asset-product-type-input", "Fan");
  type("add-asset-price-input", "1500");
  fireEvent.click(tid("pick-date"));
  pickOption("add-asset-mode-of-payment-select", "Main Account");
};

const editItem = {
  assetId: "a1",
  assetName: "Old Fan",
  productName: "Fan",
  vendorId: "v1",
  brandName: "Usha",
  serialNumber: "SN1",
  purchaseDate: "10-03-2025",
  price: 500,
  payment_mode: "b1",
};

let warnSpy;
beforeEach(() => {
  // the page selects the whole store; react-redux warns about it on every mount.
  const origWarn = console.warn;
  warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
    if (String(args[0]).includes("returned the root state")) return;
    origWarn(...args);
  });
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  warnSpy.mockRestore();
  document.body.innerHTML = "";
});

describe("AddAsset", () => {
  describe("rendering", () => {
    it("renders the add form with an empty state and focuses the asset name", () => {
      setup();
      expect(screen.getByText("Add Assets")).toBeInTheDocument();
      expect(tid("add-asset-add-asset-btn")).toHaveTextContent("Add Asset");
      expect(tid("add-asset-asset-name-input")).toHaveValue("");
      expect(tid("add-asset-asset-name-input")).toHaveFocus();
      expect(tid("add-asset-mode-of-payment-select")).toBeInTheDocument();
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });

    it("lists the vendors and the payment accounts (with icons) from the initialise call", () => {
      setup();
      const vendors = within(tid("add-asset-vendor-name-select"));
      expect(vendors.getByText("Acme Traders")).toBeInTheDocument();
      expect(vendors.getByText("Bright Co")).toBeInTheDocument();
      const pay = within(tid("add-asset-mode-of-payment-select"));
      expect(pay.getByText("Main Account")).toHaveAttribute("title", "SBI - Savings");
      expect(pay.getByText("Petty Cash")).toHaveAttribute("title", "CASH - Front");
      expect(pay.getByText("UPI Acc").closest("button")).toHaveAttribute("title", "UPI");
      expect(pay.getByAltText("UPI")).toHaveAttribute("src", "http://x/upi.png");
      expect(pay.getByText("Card Acc")).toBeInTheDocument();
    });

    it("tolerates missing initialise data", () => {
      setup({ assetList: { addAssetInitializeList: undefined } });
      expect(screen.getByText("Add Assets")).toBeInTheDocument();
    });

    it("restyles the library close button when present", () => {
      const btn = document.createElement("button");
      btn.setAttribute("aria-label", "close-button");
      document.body.appendChild(btn);
      setup();
      expect(btn.style.borderRadius).toBe("50%");
      expect(btn.style.width).toBe("10px");
    });

    it("clicking inside the panel does not bubble to its parents", () => {
      const parent = vi.fn();
      const store = createStore((s) => s, { login: {}, AssetList: {}, createAccount: {} });
      render(
        <Provider store={store}>
          <div onClick={parent}>
            <AddAsset setShow={vi.fn()} />
          </div>
        </Provider>,
      );
      fireEvent.click(tid("add-asset-action"));
      expect(parent).not.toHaveBeenCalled();
    });
  });

  describe("initialise call", () => {
    it("dispatches ADD_ASSET_INITIALIZE_SAGA once with the hostel id", () => {
      const { dispatched, patch } = setup();
      expect(ofType(dispatched, "ADD_ASSET_INITIALIZE_SAGA")).toEqual([
        { type: "ADD_ASSET_INITIALIZE_SAGA", payload: "h1" },
      ]);
      patch("login", { selectedHostel_Id: "h2" });
      expect(ofType(dispatched, "ADD_ASSET_INITIALIZE_SAGA")).toHaveLength(1);
    });

    it("does not initialise without a hostel", () => {
      const { dispatched } = setup({ hostel: "" });
      expect(ofType(dispatched, "ADD_ASSET_INITIALIZE_SAGA")).toHaveLength(0);
    });

    it("initialises when the hostel arrives later", () => {
      const { dispatched, patch } = setup({ hostel: "" });
      patch("login", { selectedHostel_Id: "h9" });
      expect(ofType(dispatched, "ADD_ASSET_INITIALIZE_SAGA")).toEqual([
        { type: "ADD_ASSET_INITIALIZE_SAGA", payload: "h9" },
      ]);
    });
  });

  describe("typing rules", () => {
    it("asset name accepts text, can be cleared and ignores whitespace-only input; clears the name error", () => {
      const { dispatched } = setup();
      type("add-asset-asset-name-input", "Fan");
      expect(tid("add-asset-asset-name-input")).toHaveValue("Fan");
      type("add-asset-asset-name-input", "   ");
      expect(tid("add-asset-asset-name-input")).toHaveValue("Fan");
      type("add-asset-asset-name-input", "");
      expect(tid("add-asset-asset-name-input")).toHaveValue("");
      expect(ofType(dispatched, "CLEAR_ASSET_NAME_ERROR").length).toBeGreaterThanOrEqual(3);
    });

    it("product type accepts any text and ignores whitespace-only input", () => {
      setup();
      type("add-asset-product-type-input", "Fan 2");
      expect(tid("add-asset-product-type-input")).toHaveValue("Fan 2");
      type("add-asset-product-type-input", "  ");
      expect(tid("add-asset-product-type-input")).toHaveValue("Fan 2");
      type("add-asset-product-type-input", "");
      expect(tid("add-asset-product-type-input")).toHaveValue("");
    });

    it("brand name accepts letters and spaces only", () => {
      setup();
      type("add-asset-brand-name-input", "Usha Fan");
      expect(tid("add-asset-brand-name-input")).toHaveValue("Usha Fan");
      type("add-asset-brand-name-input", "Usha9");
      expect(tid("add-asset-brand-name-input")).toHaveValue("Usha Fan");
      type("add-asset-brand-name-input", "   ");
      expect(tid("add-asset-brand-name-input")).toHaveValue("Usha Fan");
      type("add-asset-brand-name-input", "");
      expect(tid("add-asset-brand-name-input")).toHaveValue("");
    });

    it("serial number accepts any characters, ignores whitespace-only and clears the serial error", () => {
      const { dispatched } = setup();
      type("add-asset-serial-number-input", "AB-12/x");
      expect(tid("add-asset-serial-number-input")).toHaveValue("AB-12/x");
      type("add-asset-serial-number-input", "  ");
      expect(tid("add-asset-serial-number-input")).toHaveValue("AB-12/x");
      type("add-asset-serial-number-input", "");
      expect(tid("add-asset-serial-number-input")).toHaveValue("");
      expect(ofType(dispatched, "CLEAR_SERIAL_NUMBER_ERROR").length).toBeGreaterThanOrEqual(3);
    });

    it("price accepts digits and one decimal point only and strips leading zeros", () => {
      const { dispatched } = setup();
      type("add-asset-price-input", "150");
      expect(tid("add-asset-price-input")).toHaveValue("150");
      type("add-asset-price-input", "15a");
      expect(tid("add-asset-price-input")).toHaveValue("150");
      type("add-asset-price-input", "1.2.3");
      expect(tid("add-asset-price-input")).toHaveValue("150");
      type("add-asset-price-input", "12.5");
      expect(tid("add-asset-price-input")).toHaveValue("12.5");
      type("add-asset-price-input", "007");
      expect(tid("add-asset-price-input")).toHaveValue("7");
      type("add-asset-price-input", "");
      expect(tid("add-asset-price-input")).toHaveValue("");
      expect(ofType(dispatched, "CLEAR_BANK_AMOUNT_ERROR").length).toBeGreaterThan(0);
    });

    it("selecting a vendor shows it and the clear button removes it", () => {
      setup();
      pickOption("add-asset-vendor-name-select", "Bright Co");
      expect(within(tid("add-asset-vendor-name-select")).getAllByText("Bright Co")).toHaveLength(2);
      fireEvent.click(within(tid("add-asset-vendor-name-select")).getByText("clear Select a Vendor"));
      expect(within(tid("add-asset-vendor-name-select")).getAllByText("Bright Co")).toHaveLength(1);
    });

    it("selecting a payment account shows it; clearing it is ignored", () => {
      setup();
      pickOption("add-asset-mode-of-payment-select", "Petty Cash");
      expect(within(tid("add-asset-mode-of-payment-select")).getAllByText("Petty Cash")).toHaveLength(2);
      fireEvent.click(within(tid("add-asset-mode-of-payment-select")).getByText("clear Select Payment"));
      expect(within(tid("add-asset-mode-of-payment-select")).getAllByText("Petty Cash")).toHaveLength(2);
    });

    it("the date picker blocks future dates only and clears the date error on pick", () => {
      setup();
      const date = tid("add-asset-purchase-date");
      expect(date).toHaveAttribute("data-future-disabled", "true");
      expect(date).toHaveAttribute("data-past-disabled", "false");
      submit();
      expect(screen.getByText("Please Select Date")).toBeInTheDocument();
      fireEvent.click(tid("pick-date"));
      expect(date).toHaveValue("2025-03-10");
      expect(screen.queryByText("Please Select Date")).not.toBeInTheDocument();
      fireEvent.click(tid("clear-date"));
      expect(date).toHaveValue("");
    });
  });

  describe("validation", () => {
    it("shows every required message on an empty submit and does not dispatch", () => {
      const { dispatched } = setup();
      submit();
      expect(screen.getByText("Please Enter Asset Name")).toBeInTheDocument();
      expect(screen.getByText("Please Enter Product Type")).toBeInTheDocument();
      expect(screen.getByText("Please Select Mode Of Payment")).toBeInTheDocument();
      expect(screen.getByText("Please Select Date")).toBeInTheDocument();
      expect(screen.getByText("Please Enter Price")).toBeInTheDocument();
      expect(ofType(dispatched, "ADDASSET")).toHaveLength(0);
      // the first failing field takes focus
      expect(tid("add-asset-asset-name-input")).toHaveFocus();
    });

    it("focuses the product type when only that and later fields fail", () => {
      setup();
      type("add-asset-asset-name-input", "Fan");
      submit();
      expect(tid("add-asset-product-type-input")).toHaveFocus();
    });

    it("focuses the date (the payment select has no focusable ref) when earlier fields are fine", () => {
      setup();
      type("add-asset-asset-name-input", "Fan");
      type("add-asset-product-type-input", "Fan");
      submit();
      expect(tid("add-asset-purchase-date")).toHaveFocus();
    });

    it("focuses the price when it is the only invalid field", () => {
      setup();
      type("add-asset-asset-name-input", "Fan");
      type("add-asset-product-type-input", "Fan");
      fireEvent.click(tid("pick-date"));
      pickOption("add-asset-mode-of-payment-select", "Main Account");
      submit();
      expect(screen.getByText("Please Enter Price")).toBeInTheDocument();
      expect(tid("add-asset-price-input")).toHaveFocus();
    });

    it.each([["0"], ["12.5"], ["."]])("rejects the price %s", (value) => {
      const { dispatched } = setup();
      fillValid();
      type("add-asset-price-input", value);
      submit();
      expect(screen.getByText("Please Enter Price")).toBeInTheDocument();
      expect(ofType(dispatched, "ADDASSET")).toHaveLength(0);
    });

    it("clears each error as the field is corrected", () => {
      setup();
      submit();
      type("add-asset-asset-name-input", "F");
      expect(screen.queryByText("Please Enter Asset Name")).not.toBeInTheDocument();
      type("add-asset-product-type-input", "F");
      expect(screen.queryByText("Please Enter Product Type")).not.toBeInTheDocument();
      type("add-asset-price-input", "5");
      expect(screen.queryByText("Please Enter Price")).not.toBeInTheDocument();
      pickOption("add-asset-mode-of-payment-select", "Main Account");
      expect(screen.queryByText("Please Select Mode Of Payment")).not.toBeInTheDocument();
    });
  });

  describe("add flow", () => {
    it("dispatches ADDASSET with the form values and shows the spinner", () => {
      const { dispatched } = setup();
      fillValid();
      pickOption("add-asset-vendor-name-select", "Acme Traders");
      type("add-asset-brand-name-input", "Usha");
      type("add-asset-serial-number-input", "SN-9");
      submit();
      expect(ofType(dispatched, "ADDASSET")).toEqual([
        {
          type: "ADDASSET",
          payload: {
            hostelId: "h1",
            assetName: "Ceiling Fan",
            productName: "Fan",
            vendorId: "v1",
            brandName: "Usha",
            serialNumber: "SN-9",
            purchaseDate: "10-03-2025",
            price: "1500",
            bankingId: "b1",
          },
        },
      ]);
      expect(tid("add-asset-add-asset-btn")).toBeDisabled();
      expect(document.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("sends an empty vendor when none is chosen", () => {
      const { dispatched } = setup();
      fillValid();
      submit();
      expect(ofType(dispatched, "ADDASSET")[0].payload.vendorId).toBe("");
    });

    it("clears the stale errors before each submit", () => {
      const { dispatched } = setup();
      submit();
      expect(ofType(dispatched, "CLEAR_ASSET_NAME_ERROR").length).toBeGreaterThan(0);
      expect(ofType(dispatched, "CLEAR_SERIAL_NUMBER_ERROR").length).toBeGreaterThan(0);
      expect(ofType(dispatched, "CLEAR_BANK_AMOUNT_ERROR").length).toBeGreaterThan(0);
    });

    it("stops the spinner when the server confirms the add", () => {
      const { patch } = setup();
      fillValid();
      submit();
      expect(document.querySelector(".animate-spin")).toBeInTheDocument();
      patch("AssetList", { addAssetStatusCode: 200 });
      expect(document.querySelector(".animate-spin")).not.toBeInTheDocument();
      expect(tid("add-asset-add-asset-btn")).not.toBeDisabled();
    });

    it("stops the spinner when the server confirms an update", () => {
      const { patch } = setup();
      fillValid();
      submit();
      patch("AssetList", { updateAssetStatusCode: 200 });
      expect(document.querySelector(".animate-spin")).not.toBeInTheDocument();
    });
  });

  describe("server errors", () => {
    it("shows the bank amount error under the payment select and stops the spinner", () => {
      const { patch } = setup();
      fillValid();
      submit();
      patch("AssetList", { bankAmountError: "Insufficient balance" });
      expect(screen.getByText("Insufficient balance")).toBeInTheDocument();
      expect(document.querySelector(".animate-spin")).not.toBeInTheDocument();
    });

    it("changing the payment account or the price clears the bank error", () => {
      const { dispatched, patch } = setup();
      patch("AssetList", { bankAmountError: "Insufficient balance" });
      expect(screen.getByText("Insufficient balance")).toBeInTheDocument();
      const before = ofType(dispatched, "CLEAR_BANK_AMOUNT_ERROR").length;
      pickOption("add-asset-mode-of-payment-select", "Petty Cash");
      expect(screen.queryByText("Insufficient balance")).not.toBeInTheDocument();
      expect(ofType(dispatched, "CLEAR_BANK_AMOUNT_ERROR").length).toBeGreaterThan(before);

      patch("AssetList", { bankAmountError: "" });
      patch("AssetList", { bankAmountError: "Too low" });
      expect(screen.getByText("Too low")).toBeInTheDocument();
      type("add-asset-price-input", "9");
      expect(screen.queryByText("Too low")).not.toBeInTheDocument();
    });

    it("shows the duplicate serial number error for two seconds then clears it", () => {
      vi.useFakeTimers();
      const { dispatched, patch } = setup();
      fillValid();
      submit();
      patch("AssetList", { alreadySerialNumberHere: "Serial number already exists" });
      expect(screen.getByText("Serial number already exists")).toBeInTheDocument();
      expect(document.querySelector(".animate-spin")).not.toBeInTheDocument();
      const before = ofType(dispatched, "CLEAR_SERIAL_NUMBER_ERROR").length;
      act(() => vi.advanceTimersByTime(2000));
      expect(ofType(dispatched, "CLEAR_SERIAL_NUMBER_ERROR").length).toBe(before + 1);
      expect(screen.queryByText("Serial number already exists")).not.toBeInTheDocument();
    });

    it("focuses the serial number input on a duplicate serial error", () => {
      const { patch } = setup();
      patch("AssetList", { alreadySerialNumberHere: "dup" });
      expect(tid("add-asset-serial-number-input")).toHaveFocus();
    });

    it("shows the duplicate asset name message and stops the spinner", () => {
      const { patch } = setup();
      fillValid();
      submit();
      patch("AssetList", { alreadyAssetNameHere: "Asset name already exists" });
      expect(screen.getByText("Asset name already exists")).toBeInTheDocument();
      expect(document.querySelector(".animate-spin")).not.toBeInTheDocument();
    });

    it("stops the spinner on a network error and clears it after three seconds", () => {
      vi.useFakeTimers();
      const { dispatched, patch } = setup();
      fillValid();
      submit();
      patch("createAccount", { networkError: "offline" });
      expect(document.querySelector(".animate-spin")).not.toBeInTheDocument();
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(3000));
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });

  describe("edit flow", () => {
    it("prefills the form, hides the payment select and renames the buttons", () => {
      setup({ currentItem: editItem });
      expect(screen.getByText("Edit an Asset")).toBeInTheDocument();
      expect(tid("add-asset-add-asset-btn")).toHaveTextContent("Save Changes");
      expect(tid("add-asset-asset-name-input")).toHaveValue("Old Fan");
      expect(tid("add-asset-product-type-input")).toHaveValue("Fan");
      expect(tid("add-asset-brand-name-input")).toHaveValue("Usha");
      expect(tid("add-asset-serial-number-input")).toHaveValue("SN1");
      expect(tid("add-asset-price-input")).toHaveValue("500");
      expect(tid("add-asset-purchase-date")).toHaveValue("2025-03-10");
      expect(within(tid("add-asset-vendor-name-select")).getAllByText("Acme Traders")).toHaveLength(2);
      expect(screen.queryByTestId("add-asset-mode-of-payment-select")).not.toBeInTheDocument();
    });

    it("falls back to empty values for missing item fields", () => {
      setup({ currentItem: { assetId: "a2" } });
      expect(tid("add-asset-asset-name-input")).toHaveValue("");
      expect(tid("add-asset-price-input")).toHaveValue("");
      expect(tid("add-asset-purchase-date")).toHaveValue("");
    });

    it("reports 'No Changes Detected' and scrolls the message into view when nothing changed", () => {
      vi.useFakeTimers();
      const { dispatched } = setup({ currentItem: editItem });
      submit();
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
      expect(ofType(dispatched, "UPDATEASSET")).toHaveLength(0);
    });

    it("the no-change message disappears when a field is edited", () => {
      setup({ currentItem: editItem });
      submit();
      type("add-asset-brand-name-input", "Havells");
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });

    it("dispatches UPDATEASSET with the vendor when something changed", () => {
      const { dispatched } = setup({ currentItem: editItem });
      type("add-asset-asset-name-input", "New Fan");
      submit();
      expect(ofType(dispatched, "UPDATEASSET")).toEqual([
        {
          type: "UPDATEASSET",
          payload: {
            hostelId: "h1",
            assetId: "a1",
            assetName: "New Fan",
            productName: "Fan",
            brandName: "Usha",
            serialNumber: "SN1",
            purchaseDate: "10-03-2025",
            price: 500, // untouched prefilled price keeps the item's numeric type
            isActive: true,
            vendorId: "v1",
          },
        },
      ]);
      expect(ofType(dispatched, "ADDASSET")).toHaveLength(0);
      expect(document.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("omits vendorId when the vendor was cleared, and detects a vendor change", () => {
      const { dispatched } = setup({ currentItem: editItem });
      fireEvent.click(within(tid("add-asset-vendor-name-select")).getByText("clear Select a Vendor"));
      submit();
      const payload = ofType(dispatched, "UPDATEASSET")[0].payload;
      expect("vendorId" in payload).toBe(false);
    });

    it.each([
      ["product type", () => type("add-asset-product-type-input", "Lamp")],
      ["serial number", () => type("add-asset-serial-number-input", "SN2")],
      ["price", () => type("add-asset-price-input", "600")],
      ["date", () => fireEvent.click(tid("pick-date-2"))],
    ])("detects a changed %s", (_name, change) => {
      const { dispatched } = setup({ currentItem: editItem });
      change();
      submit();
      expect(ofType(dispatched, "UPDATEASSET")).toHaveLength(1);
    });

    it("treats re-picking the same day as unchanged", () => {
      setup({ currentItem: editItem });
      fireEvent.click(tid("pick-date"));
      submit();
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    });

    it("does not require a payment account when editing", () => {
      setup({ currentItem: editItem });
      type("add-asset-price-input", "700");
      submit();
      expect(screen.queryByText("Please Select Mode Of Payment")).not.toBeInTheDocument();
    });
  });

  describe("closing", () => {
    it("the close icon hides the form and clears the server errors", () => {
      const { setShow, dispatched } = setup();
      const before = ofType(dispatched, "CLEAR_BANK_AMOUNT_ERROR").length;
      fireEvent.click(tid("add-asset-close-icon"));
      expect(setShow).toHaveBeenCalledWith(false);
      expect(ofType(dispatched, "CLEAR_BANK_AMOUNT_ERROR").length).toBe(before + 1);
    });

    it("close removes a visible bank error", () => {
      const { patch } = setup();
      patch("AssetList", { bankAmountError: "Insufficient balance" });
      expect(screen.getByText("Insufficient balance")).toBeInTheDocument();
      fireEvent.click(tid("add-asset-close-icon"));
      expect(screen.queryByText("Insufficient balance")).not.toBeInTheDocument();
    });

    it("clears the three server errors on unmount", () => {
      const { dispatched, unmount } = setup();
      const count = (t) => ofType(dispatched, t).length;
      const before = [count("CLEAR_ASSET_NAME_ERROR"), count("CLEAR_SERIAL_NUMBER_ERROR"), count("CLEAR_BANK_AMOUNT_ERROR")];
      unmount();
      expect(count("CLEAR_ASSET_NAME_ERROR")).toBe(before[0] + 1);
      expect(count("CLEAR_SERIAL_NUMBER_ERROR")).toBe(before[1] + 1);
      expect(count("CLEAR_BANK_AMOUNT_ERROR")).toBe(before[2] + 1);
    });
  });
});
