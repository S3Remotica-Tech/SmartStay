/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));

// react-select -> native <select> (forwardRef: validation focuses the category /
// country-code / state refs). Values compared as strings.
vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange }, ref) {
    return (
      <select
        ref={ref}
        value={value?.value ?? ""}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
      >
        <option value="">--</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  });
  return { default: Select };
});

import { toast } from "react-toastify";
import AddVendorNew from "../../../Pages/VendorFIle/AddVendorNew";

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

const categories = [
  { id: 1, categoryName: "Groceries" },
  { id: 2, categoryName: "Laundry" },
];

const buildState = ({
  login = {},
  Settings = {},
  ComplianceList = {},
  UsersList = {},
  createAccount = {},
} = {}) => ({
  login: { selectedHostel_Id: 5, ...login },
  Settings: { vendorCategoryList: categories, ...Settings },
  ComplianceList,
  UsersList,
  createAccount,
});

const editRoute = (vendorId = 42) => ({ currentItem: { apiCall: { vendorId } }, check: "EDIT" });

const setup = ({ routeState, props = {}, ...stateOpts } = {}) =>
  renderWithStore(<AddVendorNew {...props} />, {
    preloadedState: buildState(stateOpts),
    route: routeState ? { pathname: "/add-vendor/5", state: routeState } : "/add-vendor/5",
  });

// Swap the store state in place (the page reads status codes / errors from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const tid = (id) => screen.getByTestId(id);
const f = (name) => tid(`add-vendor-new-${name}`);
const selectIn = (name) => f(name).querySelector("select");
const pick = (name, value) => fireEvent.change(selectIn(name), { target: { value: String(value) } });
const type = (name, value) => fireEvent.change(f(name), { target: { value } });
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const save = () => fireEvent.click(f("add-vendor-btn"));
const text = (t) => screen.queryByText(t);

const fillRequired = () => {
  type("vendor-name-input", "Ravi Kumar");
  type("business-name-input", "Ravi Traders");
  pick("vendor-category-select", 2);
  pick("business-country-code-select", 91);
  type("business-mobile-number-input", "9876543210");
  type("address-no-area-street-sector-textarea", "12, Main Road");
  type("town-city-input", "Chennai");
  pick("state-select", "Tamil Nadu");
  type("pincode-input", "600001");
};

const basePayload = {
  firstName: "Ravi Kumar",
  lastName: "",
  mobile: "9876543210",
  businessMobileCode: "91",
  contactPersonMobileCode: "",
  contactPersonMobile: "",
  mailId: "",
  houseNo: "12, Main Road",
  landmark: "",
  pinCode: 600001,
  city: "Chennai",
  state: "Tamil Nadu",
  businessName: "Ravi Traders",
  hostelId: 5,
  vendorCategory: 2,
  contactPerson: "",
  description: "",
  gst: "",
  pan: "",
  allowCredit: false,
  creditLimit: 0,
  creditPeriod: 0,
};

const overview = {
  fullName: "Suresh Babu",
  mobile: "9123456789",
  businessMobileCode: "91",
  businessName: "Babu Stores",
  emailId: "babu@stores.com",
  houseNo: "4/2 Lake View",
  landMark: "Near Park",
  city: "Kochi",
  state: "Kerala",
  pinCode: 682001,
  contactPerson: "Mani",
  contactPersonMobile: "9000011111",
  contactPersonMobileCode: "91",
  description: "Veg supplier",
  gst: "32ABCDE1234F1Z5",
  pan: "ABCDE1234F",
  allowCredit: true,
  creditLimit: 5000,
  creditPeriod: 30,
  vendorCategoryId: 1,
};

beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  toast.error.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("AddVendorNew", () => {
  describe("initial load", () => {
    it("dispatches VENDOR_CATEGORY_LIST_SAGA once with the selected hostel id", () => {
      const { store } = setup();
      expect(ofType(store, "VENDOR_CATEGORY_LIST_SAGA")).toEqual([
        { type: "VENDOR_CATEGORY_LIST_SAGA", payload: 5 },
      ]);
      expect(ofType(store, "PARTICULAR_VENDOR_OVERVIEW_SAGA")).toHaveLength(0);
    });

    it("does not load categories without a hostel", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      expect(ofType(store, "VENDOR_CATEGORY_LIST_SAGA")).toHaveLength(0);
    });

    it("clears the category list status 100ms after a 200 without toasting", () => {
      const { store } = setup({ Settings: { vendorCategorySuccessCode: 200 } });
      act(() => vi.advanceTimersByTime(99));
      expect(ofType(store, "REMOVE_VENDOR_CATEGORY_LIST_REDUCER")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "REMOVE_VENDOR_CATEGORY_LIST_REDUCER")).toHaveLength(1);
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("toasts when there are no vendor categories", () => {
      setup({ Settings: { vendorCategorySuccessCode: 200, vendorCategoryList: [] } });
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a Category option in Settings, accessible after adding an vendor",
        { style: { fontFamily: "Gilroy, sans-serif" } },
      );
    });

    it("focuses the vendor name on mount", () => {
      setup();
      expect(document.activeElement).toBe(f("vendor-name-input"));
    });
  });

  describe("rendering", () => {
    it("shows the Add heading, sections, labels and empty defaults", () => {
      setup();
      expect(text("Add New Vendor")).toBeInTheDocument();
      expect(text("Add a vendor you purchase goods or services from")).toBeInTheDocument();
      ["Vendor Information", "Commercial Address", "Business Details", "Optional tax details and credit terms"].forEach(
        (t) => expect(text(t)).toBeInTheDocument(),
      );
      [
        "Contact Person Name",
        "Contact Person Mobile Number",
        "Email Address",
        "Description",
        "Landmark",
        "GST Number",
        "PAN Number",
        "Allow credit purchases",
        "Max 50 characters",
      ].forEach((t) => expect(text(t)).toBeInTheDocument());
      expect(f("add-vendor-btn")).toHaveTextContent("Save Vendor");
      expect(f("add-vendor-btn")).not.toBeDisabled();
      expect(f("vendor-name-input")).toHaveValue("");
      expect(selectIn("business-country-code-select")).toHaveValue("");
      expect(selectIn("contact-person-country-code-select")).toHaveValue("");
      expect(f("vendor-allow-credit-checkbox")).not.toBeChecked();
      expect(screen.queryByTestId("add-vendor-new-credit-limit-input")).toBeNull();
      expect(screen.queryByTestId("add-vendor-new-credit-period-input")).toBeNull();
    });

    it("lists the vendor categories and +91 as country code options", () => {
      setup();
      const cats = [...selectIn("vendor-category-select").options].map((o) => o.textContent);
      expect(cats).toEqual(["--", "Groceries", "Laundry"]);
      const codes = [...selectIn("business-country-code-select").options].map((o) => o.textContent);
      expect(codes).toEqual(["--", "+91"]);
      const states = [...selectIn("state-select").options].map((o) => o.textContent);
      expect(states).toHaveLength(37);
      expect(states[1]).toBe("Tamil Nadu");
    });

    it("works with no category list in the store", () => {
      setup({ Settings: { vendorCategoryList: undefined } });
      expect(selectIn("vendor-category-select").options).toHaveLength(1);
    });

    it("toggles the credit fields with the checkbox", () => {
      setup();
      fireEvent.click(f("vendor-allow-credit-checkbox"));
      expect(f("vendor-allow-credit-checkbox")).toBeChecked();
      expect(f("credit-limit-input")).toBeInTheDocument();
      expect(f("credit-period-input")).toBeInTheDocument();
      expect(text("days")).toBeInTheDocument();
      fireEvent.click(f("vendor-allow-credit-checkbox"));
      expect(screen.queryByTestId("add-vendor-new-credit-limit-input")).toBeNull();
    });

    // VendorNew.jsx renders <AddVendorNew show currentItem setShow /> when its
    // `show` is true, but the component reads no props (mode comes from the
    // route state only) and VendorNew never sets show=true (setShow(true) is
    // commented out) — dead path.
    it("ignores the props VendorNew passes (still Add mode)", () => {
      const { store } = setup({
        props: { show: true, currentItem: { apiCall: { vendorId: 9 } }, setShow: vi.fn() },
      });
      expect(text("Add New Vendor")).toBeInTheDocument();
      expect(ofType(store, "PARTICULAR_VENDOR_OVERVIEW_SAGA")).toHaveLength(0);
    });
  });

  describe("input sanitising", () => {
    it("keeps only letters and spaces in vendor and contact person names", () => {
      setup();
      type("vendor-name-input", "Ravi123 K@!");
      expect(f("vendor-name-input")).toHaveValue("Ravi K");
      type("contact-person-name-input", "Mani-2 S.");
      expect(f("contact-person-name-input")).toHaveValue("Mani S");
    });

    // Helper says "Max 50 characters" but nothing enforces it (no maxLength,
    // no slice, no validation) — AddVendorNew.jsx:956-968.
    it("accepts business names over 50 characters", () => {
      setup();
      const long = "B".repeat(60);
      type("business-name-input", long);
      expect(f("business-name-input")).toHaveValue(long);
    });

    it("strips non-digits from business mobile", () => {
      setup();
      type("business-mobile-number-input", "98a76-5");
      expect(f("business-mobile-number-input")).toHaveValue("98765");
    });

    it("strips non-digits from contact mobile and caps it at 10", () => {
      setup();
      type("contact-person-mobile-number-input", "98-765 43210123");
      expect(f("contact-person-mobile-number-input")).toHaveValue("9876543210");
    });

    it("rejects non-digit or over-long pincode input", () => {
      setup();
      type("pincode-input", "600");
      type("pincode-input", "600a");
      expect(f("pincode-input")).toHaveValue("600");
      type("pincode-input", "6000011");
      expect(f("pincode-input")).toHaveValue("600");
    });

    it("rejects city input with digits or symbols", () => {
      setup();
      type("town-city-input", "Chennai");
      type("town-city-input", "Chennai2");
      expect(f("town-city-input")).toHaveValue("Chennai");
    });

    it("rejects address and landmark input with unsupported symbols", () => {
      setup();
      type("address-no-area-street-sector-textarea", "12/4, Main Rd. #3 (A) & B: x-y");
      expect(f("address-no-area-street-sector-textarea")).toHaveValue("12/4, Main Rd. #3 (A) & B: x-y");
      type("address-no-area-street-sector-textarea", "12 Main!");
      expect(f("address-no-area-street-sector-textarea")).toHaveValue("12/4, Main Rd. #3 (A) & B: x-y");
      type("landmark-input", "Near Park");
      type("landmark-input", "Near @Park");
      expect(f("landmark-input")).toHaveValue("Near Park");
    });

    it("lowercases the email", () => {
      setup();
      type("email-address-input", "Ravi@Traders.COM");
      expect(f("email-address-input")).toHaveValue("ravi@traders.com");
    });

    it("uppercases GST/PAN, strips symbols and truncates", () => {
      setup();
      type("gst-number-input", "33abcde-1234f1z5xx");
      expect(f("gst-number-input")).toHaveValue("33ABCDE1234F1Z5");
      type("pan-number-input", "abcde 1234fzz");
      expect(f("pan-number-input")).toHaveValue("ABCDE1234F");
    });

    it("keeps only digits without leading zeros in credit limit and period", () => {
      setup();
      fireEvent.click(f("vendor-allow-credit-checkbox"));
      type("credit-limit-input", "0012a5.5");
      expect(f("credit-limit-input")).toHaveValue("1255");
      type("credit-period-input", "030x");
      expect(f("credit-period-input")).toHaveValue("30");
    });
  });

  describe("live validation", () => {
    it("validates the contact mobile as it is typed", () => {
      setup();
      type("contact-person-mobile-number-input", "0000000000");
      expect(text("Mobile Number cannot contain all zeros")).toBeInTheDocument();
      type("contact-person-mobile-number-input", "98765");
      expect(text("Please Enter valid Mobile No")).toBeInTheDocument();
      type("contact-person-mobile-number-input", "9876543210");
      expect(text("Please Enter valid Mobile No")).toBeNull();
      type("contact-person-mobile-number-input", "98");
      type("contact-person-mobile-number-input", "");
      expect(text("Please Enter valid Mobile No")).toBeNull();
    });

    it("validates the email as it is typed", () => {
      setup();
      type("email-address-input", "ravi");
      expect(text("Please Enter valid Email Id")).toBeInTheDocument();
      type("email-address-input", "ravi@traders.in");
      expect(text("Please Enter valid Email Id")).toBeNull();
      type("email-address-input", "ravi@x");
      type("email-address-input", "");
      expect(text("Please Enter valid Email Id")).toBeNull();
    });

    it("validates the pincode length as it is typed", () => {
      setup();
      type("pincode-input", "6000");
      expect(text("Pin Code Must Be Exactly 6 Digits")).toBeInTheDocument();
      type("pincode-input", "600001");
      expect(text("Pin Code Must Be Exactly 6 Digits")).toBeNull();
      type("pincode-input", "6");
      type("pincode-input", "");
      expect(text("Pin Code Must Be Exactly 6 Digits")).toBeNull();
    });

    it("validates GST as it is typed", () => {
      setup();
      type("gst-number-input", "33ABC");
      expect(text("GST Number must be 15 characters.")).toBeInTheDocument();
      type("gst-number-input", "33ABCDE1234F1X5");
      expect(text("Enter a valid GST Number.")).toBeInTheDocument();
      type("gst-number-input", "33ABCDE1234F1Z5");
      expect(text("Enter a valid GST Number.")).toBeNull();
      type("gst-number-input", "3");
      type("gst-number-input", "");
      expect(text("GST Number must be 15 characters.")).toBeNull();
    });

    it("validates PAN as it is typed", () => {
      setup();
      type("pan-number-input", "ABC");
      expect(text("PAN Number must be 10 characters.")).toBeInTheDocument();
      type("pan-number-input", "1234567890");
      expect(text("Enter a valid PAN Number.")).toBeInTheDocument();
      type("pan-number-input", "ABCDE1234F");
      expect(text("Enter a valid PAN Number.")).toBeNull();
      type("pan-number-input", "A");
      type("pan-number-input", "");
      expect(text("PAN Number must be 10 characters.")).toBeNull();
    });
  });

  describe("submit validation", () => {
    const requiredMessages = [
      "Please Enter Vendor Name",
      "Please Enter Business Name", // source has a double space; DOM text is normalised
      "Please Select Vendor Category",
      "Please Select Business Country Code",
      "Please Enter Business Mobile Number",
      "Please Enter House No/Area/Street, Sector",
      "Please Enter City",
      "Please Enter Pincode",
      "Please Select State",
    ];

    it("shows every required message on an empty submit and focuses the vendor name", () => {
      const { store } = setup();
      f("landmark-input").focus();
      save();
      requiredMessages.forEach((m) => expect(text(m)).toBeInTheDocument());
      expect(document.activeElement).toBe(f("vendor-name-input"));
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
      expect(ofType(store, "CLEAR_ALREADY_VENDOR_ERROR")).toHaveLength(1);
      expect(f("add-vendor-btn")).not.toBeDisabled();
    });

    it("treats a whitespace-only vendor name / address as empty", () => {
      setup();
      type("vendor-name-input", "   ");
      type("address-no-area-street-sector-textarea", "   ");
      save();
      expect(text("Please Enter Vendor Name")).toBeInTheDocument();
      expect(text("Please Enter House No/Area/Street, Sector")).toBeInTheDocument();
    });

    it("focuses the first invalid field in form order", () => {
      setup();
      type("vendor-name-input", "Ravi");
      save();
      expect(document.activeElement).toBe(f("business-name-input"));
      type("business-name-input", "Ravi Traders");
      save();
      expect(document.activeElement).toBe(selectIn("vendor-category-select"));
      pick("vendor-category-select", 1);
      save();
      expect(document.activeElement).toBe(selectIn("business-country-code-select"));
      pick("business-country-code-select", 91);
      save();
      expect(document.activeElement).toBe(f("business-mobile-number-input"));
      type("business-mobile-number-input", "9876543210");
      save();
      expect(document.activeElement).toBe(f("address-no-area-street-sector-textarea"));
      type("address-no-area-street-sector-textarea", "12 Main");
      save();
      expect(document.activeElement).toBe(f("town-city-input"));
      type("town-city-input", "Chennai");
      save();
      expect(document.activeElement).toBe(f("pincode-input"));
      type("pincode-input", "600001");
      save();
      expect(document.activeElement).toBe(selectIn("state-select"));
    });

    it("clears each required message when its field changes", () => {
      setup();
      save();
      fillRequired();
      requiredMessages.forEach((m) => expect(text(m)).toBeNull());
    });

    it("hides the State message once a state is chosen", () => {
      setup();
      save();
      pick("state-select", "Goa");
      expect(text("Please Select State")).toBeNull();
    });

    it.each([
      ["0123456789", "Please enter valid 10-digit mobile number"],
      ["98765", "Please enter valid 10-digit mobile number"],
      ["0000000000", "Please enter valid 10-digit mobile number"],
    ])("rejects business mobile %s on submit", (mobile, message) => {
      const { store } = setup();
      fillRequired();
      type("business-mobile-number-input", mobile);
      save();
      expect(text(message)).toBeInTheDocument();
      expect(document.activeElement).toBe(f("business-mobile-number-input"));
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
      type("business-mobile-number-input", "9876543210");
      expect(text(message)).toBeNull();
    });

    it.each([
      ["12345", "Pin Code Must Be Exactly 6 Digits"],
      ["000000", "Pin Code cannot be all zeros"],
      ["012345", "Pin Code cannot start with 0"],
      ["123000", "Last 3 digits cannot be 000"],
    ])("rejects pincode %s on submit", (pin, message) => {
      const { store } = setup();
      fillRequired();
      type("pincode-input", pin);
      save();
      expect(text(message)).toBeInTheDocument();
      expect(document.activeElement).toBe(f("pincode-input"));
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
    });

    it("requires a country code when a contact mobile is entered", () => {
      const { store } = setup();
      fillRequired();
      type("contact-person-mobile-number-input", "9123456789");
      save();
      expect(text("Please Select Country Code")).toBeInTheDocument();
      expect(document.activeElement).toBe(selectIn("contact-person-country-code-select"));
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
      pick("contact-person-country-code-select", 91);
      expect(text("Please Select Country Code")).toBeNull();
    });

    it("rejects an all-zero or leading-zero contact mobile on submit", () => {
      const { store } = setup();
      fillRequired();
      pick("contact-person-country-code-select", 91);
      type("contact-person-mobile-number-input", "0123456789");
      expect(text("Please Enter valid Mobile No")).toBeNull();
      save();
      expect(text("Please Enter a valid 10-digit Mobile Number")).toBeInTheDocument();
      type("contact-person-mobile-number-input", "0000000000");
      save();
      expect(text("Mobile Number cannot be all zeros")).toBeInTheDocument();
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
    });

    it("rejects an email without a domain dot on submit", () => {
      const { store } = setup();
      fillRequired();
      type("email-address-input", "ravi@traders");
      save();
      expect(text("Please Enter Valid Email Id")).toBeInTheDocument();
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
    });

    // The live check only allows .com/.org/.net/.in, but submit resets that
    // error and uses a looser regex, so "a@b.co" is saved — AddVendorNew.jsx:484 vs 556.
    it("submits an email the live check flagged (looser submit regex)", () => {
      const { store } = setup();
      fillRequired();
      type("email-address-input", "ravi@traders.co");
      expect(text("Please Enter valid Email Id")).toBeInTheDocument();
      save();
      expect(text("Please Enter valid Email Id")).toBeNull();
      expect(ofType(store, "ADDVENDOR")[0].payload.payLoads.mailId).toBe("ravi@traders.co");
    });

    it("rejects a GST whose embedded PAN differs from the PAN", () => {
      const { store } = setup();
      fillRequired();
      type("gst-number-input", "33ABCDE1234F1Z5");
      type("pan-number-input", "ABCDE1234G");
      save();
      expect(text("GST PAN does not match the entered PAN Number.")).toBeInTheDocument();
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
      type("gst-number-input", "33ABCDE1234G1Z5");
      expect(text("GST PAN does not match the entered PAN Number.")).toBeNull();
    });

    // gstError / panError from the live checks are never consulted on submit,
    // so malformed GST/PAN are sent to the API — AddVendorNew.jsx:675-686.
    it("submits a malformed GST and PAN when they are not both present", () => {
      const { store } = setup();
      fillRequired();
      type("gst-number-input", "33ABC");
      save();
      expect(text("GST Number must be 15 characters.")).toBeInTheDocument();
      expect(ofType(store, "ADDVENDOR")[0].payload.payLoads.gst).toBe("33ABC");
    });
  });

  describe("add submit", () => {
    it("dispatches ADDVENDOR with the exact payload and shows the spinner", () => {
      const { store } = setup();
      fillRequired();
      save();
      expect(ofType(store, "ADDVENDOR")).toEqual([
        { type: "ADDVENDOR", payload: { profilePic: "", payLoads: basePayload } },
      ]);
      expect(f("add-vendor-btn")).toBeDisabled();
      expect(f("add-vendor-btn")).not.toHaveTextContent("Save Vendor");
    });

    it("sends every optional field and credit terms", () => {
      const { store } = setup();
      fillRequired();
      type("contact-person-name-input", "Mani");
      pick("contact-person-country-code-select", 91);
      type("contact-person-mobile-number-input", "9123456789");
      type("email-address-input", "ravi@traders.com");
      type("description-textarea", "Weekly veg");
      type("landmark-input", "Near Park");
      type("gst-number-input", "33ABCDE1234F1Z5");
      type("pan-number-input", "ABCDE1234F");
      fireEvent.click(f("vendor-allow-credit-checkbox"));
      type("credit-limit-input", "25000");
      type("credit-period-input", "45");
      save();
      expect(ofType(store, "ADDVENDOR")[0].payload).toEqual({
        profilePic: "",
        payLoads: {
          ...basePayload,
          contactPersonMobileCode: "91",
          contactPersonMobile: "9123456789",
          mailId: "ravi@traders.com",
          landmark: "Near Park",
          contactPerson: "Mani",
          description: "Weekly veg",
          gst: "33ABCDE1234F1Z5",
          pan: "ABCDE1234F",
          allowCredit: true,
          creditLimit: 25000,
          creditPeriod: 45,
        },
      });
    });

    it("sends 0 credit terms when credit is allowed but left blank", () => {
      const { store } = setup();
      fillRequired();
      fireEvent.click(f("vendor-allow-credit-checkbox"));
      save();
      const p = ofType(store, "ADDVENDOR")[0].payload.payLoads;
      expect(p).toMatchObject({ allowCredit: true, creditLimit: 0, creditPeriod: 0 });
    });

    it("sends 0 credit terms after credit is switched back off", () => {
      const { store } = setup();
      fillRequired();
      fireEvent.click(f("vendor-allow-credit-checkbox"));
      type("credit-limit-input", "100");
      type("credit-period-input", "7");
      fireEvent.click(f("vendor-allow-credit-checkbox"));
      save();
      const p = ofType(store, "ADDVENDOR")[0].payload.payLoads;
      expect(p).toMatchObject({ allowCredit: false, creditLimit: 0, creditPeriod: 0 });
    });

    it("navigates back to the vendor list on 201", () => {
      const { store } = setup();
      fillRequired();
      save();
      expect(navigate).not.toHaveBeenCalled();
      updateState(store, buildState({ ComplianceList: { addVendorSuccessStatusCode: 201 } }));
      expect(navigate).toHaveBeenCalledWith("/vendor/5");
      expect(f("add-vendor-btn")).not.toBeDisabled();
    });

    // The success effect runs on mount too, and the page never clears the
    // status code itself, so a stale 201/200 left in the store navigates away
    // immediately — AddVendorNew.jsx:757-768.
    it("navigates away at once if a success code is already in the store", () => {
      setup({ ComplianceList: { addVendorSuccessStatusCode: 201 } });
      expect(navigate).toHaveBeenCalledWith("/vendor/5");
    });
  });

  describe("server errors", () => {
    it("shows a duplicate mobile error, focuses business mobile and re-enables save", () => {
      const { store } = setup();
      fillRequired();
      save();
      f("landmark-input").focus();
      updateState(store, buildState({ ComplianceList: { vendorMobileError: "Mobile Number Already Exists" } }));
      expect(text("Mobile Number Already Exists")).toBeInTheDocument();
      expect(document.activeElement).toBe(f("business-mobile-number-input"));
      expect(f("add-vendor-btn")).not.toBeDisabled();
      const before = ofType(store, "CLEAR_VENDOR_MOBILE_ERROR").length;
      type("business-mobile-number-input", "9876543211");
      expect(ofType(store, "CLEAR_VENDOR_MOBILE_ERROR")).toHaveLength(before + 1);
    });

    it("shows a duplicate email error, focuses email and clears on typing", () => {
      const { store } = setup();
      fillRequired();
      type("email-address-input", "ravi@traders.com");
      save();
      updateState(store, buildState({ ComplianceList: { vendorEmailError: "Email Already Exists" } }));
      expect(text("Email Already Exists")).toBeInTheDocument();
      expect(document.activeElement).toBe(f("email-address-input"));
      expect(f("add-vendor-btn")).not.toBeDisabled();
      const before = ofType(store, "CLEAR_VENDOR_EMAIL_ERROR").length;
      type("email-address-input", "ravi2@traders.com");
      expect(ofType(store, "CLEAR_VENDOR_EMAIL_ERROR")).toHaveLength(before + 1);
    });

    // Typing in the *contact* mobile clears the duplicate-email error, not a
    // mobile one — AddVendorNew.jsx:453.
    it("contact mobile typing dispatches CLEAR_ALREADY_VENDOR_EMAIL_ERROR", () => {
      const { store } = setup();
      type("contact-person-mobile-number-input", "9");
      expect(ofType(store, "CLEAR_ALREADY_VENDOR_EMAIL_ERROR")).toHaveLength(1);
      expect(ofType(store, "CLEAR_VENDOR_MOBILE_ERROR")).toHaveLength(0);
    });

    it("re-enables save and clears a network error after 3s", () => {
      const { store } = setup();
      fillRequired();
      save();
      updateState(store, buildState({ createAccount: { networkError: "Network Error" } }));
      expect(f("add-vendor-btn")).not.toBeDisabled();
      act(() => vi.advanceTimersByTime(2999));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });

    it("re-enables save and clears an access restriction after 100ms", () => {
      const { store } = setup();
      fillRequired();
      save();
      updateState(store, buildState({ UsersList: { accessRestrictionError: "Restricted" } }));
      expect(f("add-vendor-btn")).not.toBeDisabled();
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(1);
    });
  });

  describe("cancel / close", () => {
    it.each(["cancel-btn", "close-btn"])("%s navigates back and clears server errors", (btn) => {
      const { store } = setup();
      fireEvent.click(f(btn));
      expect(navigate).toHaveBeenCalledWith("/vendor/5");
      ["CLEAR_VENDOR_EMAIL_ERROR", "CLEAR_ALREADY_VENDOR_ERROR", "CLEAR_ALREADY_VENDOR_EMAIL_ERROR"].forEach((t) =>
        expect(ofType(store, t)).toHaveLength(1),
      );
      // Duplicate-mobile error is not cleared on close — AddVendorNew.jsx:431-441.
      expect(ofType(store, "CLEAR_VENDOR_MOBILE_ERROR")).toHaveLength(0);
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
    });
  });

  describe("edit mode", () => {
    it("loads the vendor overview and shows Edit labels", () => {
      const { store } = setup({ routeState: editRoute() });
      expect(ofType(store, "PARTICULAR_VENDOR_OVERVIEW_SAGA")).toEqual([
        { type: "PARTICULAR_VENDOR_OVERVIEW_SAGA", payload: { vendorId: 42, period: "" } },
      ]);
      expect(text("Edit Vendor")).toBeInTheDocument();
      expect(text("Update the vendor's contact, address and business details")).toBeInTheDocument();
      expect(f("add-vendor-btn")).toHaveTextContent("Save Changes");
      expect(f("vendor-name-input")).toHaveValue("");
    });

    it("prefills every field from state.ComplianceList.vendorOverview", () => {
      setup({ routeState: editRoute(), ComplianceList: { vendorOverview: overview } });
      expect(f("vendor-name-input")).toHaveValue("Suresh Babu");
      expect(f("business-name-input")).toHaveValue("Babu Stores");
      expect(selectIn("vendor-category-select")).toHaveValue("1");
      expect(selectIn("business-country-code-select")).toHaveValue("91");
      expect(f("business-mobile-number-input")).toHaveValue("9123456789");
      expect(f("contact-person-name-input")).toHaveValue("Mani");
      expect(selectIn("contact-person-country-code-select")).toHaveValue("91");
      expect(f("contact-person-mobile-number-input")).toHaveValue("9000011111");
      expect(f("email-address-input")).toHaveValue("babu@stores.com");
      expect(f("description-textarea")).toHaveValue("Veg supplier");
      expect(f("address-no-area-street-sector-textarea")).toHaveValue("4/2 Lake View");
      expect(f("landmark-input")).toHaveValue("Near Park");
      expect(f("town-city-input")).toHaveValue("Kochi");
      expect(selectIn("state-select")).toHaveValue("Kerala");
      expect(f("pincode-input")).toHaveValue("682001");
      expect(f("gst-number-input")).toHaveValue("32ABCDE1234F1Z5");
      expect(f("pan-number-input")).toHaveValue("ABCDE1234F");
      expect(f("vendor-allow-credit-checkbox")).toBeChecked();
      expect(f("credit-limit-input")).toHaveValue("5000");
      expect(f("credit-period-input")).toHaveValue("30");
    });

    it("submits UPDATEVENDOR with the exact payload", () => {
      const { store } = setup({ routeState: editRoute(), ComplianceList: { vendorOverview: overview } });
      type("town-city-input", "Ernakulam");
      save();
      expect(ofType(store, "ADDVENDOR")).toHaveLength(0);
      expect(ofType(store, "UPDATEVENDOR")).toEqual([
        {
          type: "UPDATEVENDOR",
          payload: {
            profilePic: "",
            updateVendor: {
              vendorId: 42,
              firstName: "Suresh Babu",
              lastName: "",
              mobile: "9123456789",
              businessMobileCode: "91",
              contactPersonMobile: "9000011111",
              contactPersonMobileCode: "91",
              mailId: "babu@stores.com",
              houseNo: "4/2 Lake View",
              landmark: "Near Park",
              pinCode: 682001,
              city: "Ernakulam",
              state: "Kerala",
              businessName: "Babu Stores",
              hostelId: 5,
              vendorCategory: 1,
              contactPerson: "Mani",
              description: "Veg supplier",
              gst: "32ABCDE1234F1Z5",
              pan: "ABCDE1234F",
              allowCredit: true,
              creditLimit: 5000,
              creditPeriod: 30,
            },
          },
        },
      ]);
      expect(f("add-vendor-btn")).toBeDisabled();
    });

    // There is no "no changes" check: an untouched edit is still sent
    // (noChanges state is only ever reset to "", never set) — AddVendorNew.jsx:137, 1321.
    it("submits an unchanged edit", () => {
      const { store } = setup({ routeState: editRoute(), ComplianceList: { vendorOverview: overview } });
      save();
      expect(ofType(store, "UPDATEVENDOR")).toHaveLength(1);
    });

    it("defaults missing codes / category and leaves contact code empty without a contact mobile", () => {
      const { store } = setup({
        routeState: editRoute(),
        ComplianceList: {
          vendorOverview: {
            ...overview,
            businessMobileCode: undefined,
            contactPersonMobile: "",
            contactPersonMobileCode: undefined,
            vendorCategoryId: null,
            allowCredit: undefined,
          },
        },
      });
      expect(selectIn("business-country-code-select")).toHaveValue("91");
      expect(selectIn("contact-person-country-code-select")).toHaveValue("");
      expect(selectIn("vendor-category-select")).toHaveValue("");
      expect(f("vendor-allow-credit-checkbox")).not.toBeChecked();
      save();
      expect(text("Please Select Vendor Category")).toBeInTheDocument();
      expect(ofType(store, "UPDATEVENDOR")).toHaveLength(0);
    });

    // Only `!== null` is checked, so a missing creditLimit/creditPeriod is
    // prefilled as the string "undefined" and saved as NaN — AddVendorNew.jsx:820-830.
    it("prefills 'undefined' for missing credit terms and sends NaN", () => {
      const { store } = setup({
        routeState: editRoute(),
        ComplianceList: { vendorOverview: { ...overview, creditLimit: undefined, creditPeriod: undefined } },
      });
      expect(f("credit-limit-input")).toHaveValue("undefined");
      expect(f("credit-period-input")).toHaveValue("undefined");
      save();
      const p = ofType(store, "UPDATEVENDOR")[0].payload.updateVendor;
      expect(Number.isNaN(p.creditLimit)).toBe(true);
      expect(Number.isNaN(p.creditPeriod)).toBe(true);
    });

    it("prefills empty credit terms when they are null", () => {
      setup({
        routeState: editRoute(),
        ComplianceList: { vendorOverview: { ...overview, creditLimit: null, creditPeriod: null } },
      });
      expect(f("credit-limit-input")).toHaveValue("");
      expect(f("credit-period-input")).toHaveValue("");
    });

    // A refreshed vendorOverview overwrites whatever the user already typed.
    it("re-prefills (overwriting edits) when the overview changes", () => {
      const { store } = setup({ routeState: editRoute(), ComplianceList: { vendorOverview: overview } });
      type("town-city-input", "Ernakulam");
      updateState(store, buildState({ ComplianceList: { vendorOverview: { ...overview, city: "Thrissur" } } }));
      expect(f("town-city-input")).toHaveValue("Thrissur");
    });

    it("navigates back on update 200", () => {
      const { store } = setup({ routeState: editRoute(), ComplianceList: { vendorOverview: overview } });
      save();
      updateState(
        store,
        buildState({ ComplianceList: { vendorOverview: overview, updateVendorSuccessStatusCode: 200 } }),
      );
      expect(navigate).toHaveBeenCalledWith("/vendor/5");
      expect(f("add-vendor-btn")).not.toBeDisabled();
    });
  });
});
