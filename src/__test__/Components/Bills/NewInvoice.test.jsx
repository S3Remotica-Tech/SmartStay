/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, within, render } from "@testing-library/react";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { renderWithStore } from "../../testUtils";

// antd's real DatePicker registers customParseFormat globally; antd is mocked here,
// so register it ourselves to parse "DD/MM/YYYY" join/invoice dates like the app.
dayjs.extend(customParseFormat);

const { navigate, selectProps, pickerProps } = vi.hoisted(() => ({
  navigate: vi.fn(),
  selectProps: {},
  pickerProps: {},
}));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("sweetalert2/dist/sweetalert2.min.css", () => ({}));
vi.mock("flatpickr/dist/themes/material_blue.css", () => ({}));
vi.mock("react-datepicker/dist/react-datepicker.css", () => ({}));
vi.mock("../../../Pages/Bills/Invoices.css", () => ({}));

// react-select -> native <select>; values compared as strings, isDisabled -> disabled.
// The current value is always rendered as an option (react-select shows it even when
// it's no longer in `options`). Last props per placeholder are kept for formatOptionLabel.
vi.mock("react-select", () => ({
  default: (props) => {
    const { value, onChange, placeholder, isDisabled } = props;
    selectProps[placeholder] = props;
    const options = [...(props.options || [])];
    if (value && !options.some((o) => String(o.value) === String(value.value))) {
      options.push({ ...value, current: true });
    }
    return (
      <select
        aria-label={placeholder}
        disabled={!!isDisabled}
        value={value?.value ?? ""}
        onChange={(e) =>
          onChange(options.find((o) => String(o.value) === e.target.value) || null)
        }
      >
        <option value="">--</option>
        {options.map((o) => (
          <option key={o.value} value={o.value} data-current={o.current ? "true" : undefined}>
            {o.label}
          </option>
        ))}
      </select>
    );
  },
}));

// antd DatePicker -> text input taking/showing YYYY-MM-DD.
vi.mock("antd", () => ({
  DatePicker: (props) => {
    const { onChange, value, disabled, "data-testid": testId } = props;
    pickerProps[testId] = props;
    return (
      <input
        data-testid={testId}
        disabled={!!disabled}
        value={value ? (value.isValid() ? value.format("YYYY-MM-DD") : "invalid") : ""}
        onChange={(e) => onChange(e.target.value ? dayjs(`${e.target.value}T12:00:00`) : null)}
      />
    );
  },
}));

import NewInvoice from "../../../Pages/Bills/NewInvoice";

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

const tenants = [
  {
    customerId: "c1",
    fullName: "Priya S",
    status: "CHECK_IN",
    joiningDate: "10/11/2026",
    initials: "PS",
    stayInfo: { floorName: "First", roomName: "R1", bedName: "B1" },
    addressInfo: {
      houseNo: "12A",
      street: "Main St",
      landmark: "Near Park",
      city: "Chennai",
      state: "TN",
      pincode: 600001,
    },
    mobile: "9876543210",
    country: "91",
  },
  { customerId: "c2", fullName: "Ravi K", status: "BOOKED" },
  { customerId: "c3", fullName: "Anu M", status: "NOTICE", addressInfo: { pincode: 0 } },
];

const buildState = ({ InvoiceList = {}, UsersList = {}, login = {}, createAccount = {} } = {}) => ({
  login: { selectedHostel_Id: 5, ...login },
  UsersList: { TenantList: tenants, ...UsersList },
  InvoiceList,
  createAccount,
});

const setup = ({ routeState, ...stateOpts } = {}) =>
  renderWithStore(<NewInvoice />, {
    preloadedState: buildState(stateOpts),
    route: routeState ? { pathname: "/new-invoice", state: routeState } : "/new-invoice",
  });

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const tid = (id) => screen.getByTestId(id);
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const type = (id, value) => fireEvent.change(tid(id), { target: { value } });
const tenantSelect = () => tid("new-invoice-tenant-select").querySelector("select");
const pickTenant = (v) => fireEvent.change(tenantSelect(), { target: { value: String(v) } });
const itemSelect = (i) => tid(`new-invoice-or-search-the-item-select-${i}`).querySelector("select");
const pickItem = (i, v) => fireEvent.change(itemSelect(i), { target: { value: v } });
const itemOptions = (i) =>
  within(itemSelect(i))
    .getAllByRole("option")
    .filter((o) => o.value && !o.dataset.current)
    .map((o) => o.value);
const amount = (i, v) => type(`new-invoice-row-errors-input-${i}`, v);
const date = (v) => type("new-invoice-invoice-date", v);
const save = () => fireEvent.click(tid("new-invoice-btn"));
const addRow = () => fireEvent.click(tid("new-invoice-add-new-row-btn"));
const rowCount = () => screen.queryAllByTestId(/^new-invoice-row-errors-input-\d+$/).length;
const subTotalText = () => screen.getByText("Sub Total").nextSibling.textContent.trim();
const totalText = () => screen.getByText("TOTAL AMOUNT").nextSibling.textContent.trim();

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 30, 10, 0, 0));
  navigate.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("NewInvoice", () => {
  describe("initial load", () => {
    it("loads the BILL tenant list for the selected hostel", () => {
      const { store } = setup();
      expect(ofType(store, "TENANT_LIST_SAGA")).toEqual([
        { type: "TENANT_LIST_SAGA", payload: { hostelId: 5, purpose: "BILL" } },
      ]);
      expect(ofType(store, "GETINITIALIZEEDITRECURRING")).toHaveLength(0);
    });

    it("does not load tenants without a hostel", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      expect(ofType(store, "TENANT_LIST_SAGA")).toHaveLength(0);
    });

    it("loads the invoice items in edit mode", () => {
      const { store } = setup({ routeState: { billData: { invoiceId: "inv9", customerId: "c1" } } });
      expect(ofType(store, "GETINITIALIZEEDITRECURRING")).toEqual([
        { type: "GETINITIALIZEEDITRECURRING", payload: { hostelId: 5, invoiceId: "inv9" } },
      ]);
    });
  });

  describe("rendering (create)", () => {
    it("shows the New Invoice heading, fields and defaults", () => {
      setup();
      expect(screen.getByText("New Invoice")).toBeInTheDocument();
      expect(screen.getByText("Save & Generate")).toBeInTheDocument();
      expect(tid("new-invoice-invoice-number-input")).toHaveValue("");
      expect(tid("new-invoice-invoice-date")).toHaveValue("");
      expect(tenantSelect()).toHaveValue("");
      expect(tenantSelect()).not.toBeDisabled();
      expect(rowCount()).toBe(1);
      // amount "0" is shown as empty
      expect(tid("new-invoice-row-errors-input-0")).toHaveValue(null);
      expect(subTotalText()).toBe("₹ 0.00");
      expect(totalText()).toBe("₹ 0.00");
      expect(
        screen.getByText("Note: Each Description will generates as Separate Invoices."),
      ).toBeInTheDocument();
    });

    it("builds tenant options from the store", () => {
      setup();
      const opts = within(tenantSelect()).getAllByRole("option").slice(1);
      expect(opts.map((o) => [o.value, o.textContent])).toEqual([
        ["c1", "Priya S"],
        ["c2", "Ravi K"],
        ["c3", "Anu M"],
      ]);
      expect(selectProps["Select Customer"].noOptionsMessage()).toBe("No customers available");
    });

    it("has no tenant options when the tenant list is not an array", () => {
      setup({ UsersList: { TenantList: null } });
      expect(within(tenantSelect()).getAllByRole("option")).toHaveLength(1);
    });

    it("formats tenant options with a status badge", () => {
      setup();
      const fmt = selectProps["Select Customer"].formatOptionLabel;
      const { container, unmount } = render(
        fmt({ label: "Priya S", status: "SETTLEMENT_GENERATED" }),
      );
      expect(container.textContent).toBe("Priya SSettlement Generated");
      expect(container.querySelector(".bg-\\[\\#fee4e2\\]")).not.toBeNull();
      unmount();
      const other = render(fmt({ label: "X", status: "WEIRD" }));
      expect(other.container.textContent).toBe("XWeird");
      expect(other.container.querySelector(".bg-gray-500")).not.toBeNull();
    });
  });

  describe("tenant selection", () => {
    it("shows the tenant card with billing address", () => {
      const { store } = setup();
      pickTenant("c1");
      expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(1);
      expect(tenantSelect()).toHaveValue("c1");
      expect(screen.getByText("PS")).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Priya S" })).toBeInTheDocument();
      expect(screen.getByText("First | R1 | B1")).toBeInTheDocument();
      expect(screen.getByText("Billed to")).toBeInTheDocument();
      ["12A,", "Main St,", "Near Park,", "Chennai,", "600001,", "TN,"].forEach((t) =>
        expect(screen.getByText(t)).toBeInTheDocument(),
      );
      expect(screen.getByText("+ 91 9876543210")).toBeInTheDocument();
    });

    it("uses placeholders and hides billing info when the tenant has none", () => {
      setup();
      pickTenant("c3");
      expect(screen.getByText("A")).toBeInTheDocument();
      expect(screen.getByText("floor | room | bed")).toBeInTheDocument();
      expect(screen.queryByText("Billed to")).not.toBeInTheDocument();
    });

    it("clearing the tenant shows 'Please Select Name' and hides the card", () => {
      setup();
      pickTenant("c1");
      pickTenant("");
      expect(screen.getByText("Please Select Name")).toBeInTheDocument();
      expect(screen.queryByText("First | R1 | B1")).not.toBeInTheDocument();
    });

    it("changing the tenant resets each row's item type but keeps amounts", () => {
      setup();
      pickTenant("c1");
      pickItem(0, "EB");
      amount(0, "300");
      pickTenant("c3");
      expect(itemSelect(0)).toHaveValue("");
      expect(tid("new-invoice-row-errors-input-0")).toHaveValue(300);
    });

    it("preselects and locks the tenant from the overview route state", () => {
      setup({ routeState: { id: "c1", isDisabledOverview: true } });
      expect(tenantSelect()).toHaveValue("c1");
      expect(tenantSelect()).toBeDisabled();
      expect(screen.getByText("First | R1 | B1")).toBeInTheDocument();
    });

    it("does not preselect from the customer overview alone (no id/billData)", () => {
      // Suspicious: CustomerOverView.customerId is looked up but only applied when `id` or billData is set.
      setup({ UsersList: { customerdetails: { customerId: "c1" } } });
      expect(tenantSelect()).toHaveValue("");
    });
  });

  describe("line items", () => {
    it("offers EB, Room Rent, Advance and Other for checked-in tenants", () => {
      setup();
      pickTenant("c1");
      expect(itemOptions(0)).toEqual(["EB", "RENT", "ADDITIONAL_ADVANCE", "OTHER"]);
    });

    it("offers only Booking for booked tenants, once", () => {
      setup();
      pickTenant("c2");
      expect(itemOptions(0)).toEqual(["BOOKING"]);
      pickItem(0, "BOOKING");
      expect(within(itemSelect(0)).getByRole("option", { name: "Booking" })).toBeInTheDocument();
      addRow();
      expect(itemOptions(1)).toEqual([]);
    });

    it("hides EB and Room Rent in other rows once chosen", () => {
      setup();
      pickTenant("c1");
      pickItem(0, "EB");
      addRow();
      expect(itemOptions(1)).toEqual(["RENT", "ADDITIONAL_ADVANCE", "OTHER"]);
      pickItem(1, "RENT");
      addRow();
      expect(itemOptions(2)).toEqual(["ADDITIONAL_ADVANCE", "OTHER"]);
      expect(itemOptions(0)).toEqual(["EB", "ADDITIONAL_ADVANCE", "OTHER"]);
    });

    it("adds and removes rows and sums the amounts", () => {
      const { store } = setup();
      pickTenant("c1");
      amount(0, "1000");
      addRow();
      amount(1, "250.5");
      expect(rowCount()).toBe(2);
      expect(subTotalText()).toBe("₹ 1,250.50");
      expect(totalText()).toBe("₹ 1,250.50");
      store.dispatched.length = 0;
      fireEvent.click(tid("new-invoice-icon-0"));
      expect(store.dispatched.map((a) => a.type)).toEqual([
        "REMOVE_MANUAL_INVOICE_ERROR",
        "CLEAR_UNABLE_ADD_INVOICE_DETAILS",
      ]);
      expect(rowCount()).toBe(1);
      expect(tid("new-invoice-row-errors-input-0")).toHaveValue(250.5);
      expect(subTotalText()).toBe("₹ 250.50");
    });

    it("dispatches clear actions on every row edit", () => {
      const { store } = setup();
      amount(0, "10");
      expect(store.dispatched.slice(-2).map((a) => a.type)).toEqual([
        "CLEAR_UNABLE_ADD_INVOICE_DETAILS",
        "REMOVE_MANUAL_INVOICE_ERROR",
      ]);
    });

    it("uses lakh grouping in totals", () => {
      setup();
      amount(0, "100000");
      expect(subTotalText()).toBe("₹ 1,00,000.00");
    });

    it("Other switches the row to a name input, and the x switches back", () => {
      setup();
      pickTenant("c1");
      pickItem(0, "OTHER");
      type("new-invoice-item-name-input-0", "Laundry");
      expect(tid("new-invoice-item-name-input-0")).toHaveValue("Laundry");
      fireEvent.click(tid("new-invoice-new-row-change-item-type-btn-0"));
      expect(screen.queryByTestId("new-invoice-item-name-input-0")).not.toBeInTheDocument();
      expect(itemSelect(0)).toHaveValue("");
    });

    it("duplicates EB/Other rows but not Rent", () => {
      setup();
      pickTenant("c1");
      pickItem(0, "RENT");
      amount(0, "5000");
      fireEvent.click(tid("new-invoice-icon-2-0"));
      expect(rowCount()).toBe(1);
      pickItem(0, "EB");
      fireEvent.click(tid("new-invoice-icon-2-0"));
      // Suspicious: duplicating creates a second EB row although the EB option is single-use.
      expect(rowCount()).toBe(2);
      expect(itemSelect(1)).toHaveValue("EB");
      expect(subTotalText()).toBe("₹ 10,000.00");
    });

    it("selecting Advance collapses the table to the advance row", () => {
      setup();
      pickTenant("c1");
      amount(0, "100");
      addRow();
      amount(1, "200");
      // Suspicious: other rows are silently discarded (NewInvoice.jsx:853-869).
      pickItem(1, "ADDITIONAL_ADVANCE");
      expect(rowCount()).toBe(1);
      expect(itemSelect(0)).toHaveValue("ADDITIONAL_ADVANCE");
      expect(subTotalText()).toBe("₹ 200.00");
    });

    it("blocks adding rows once Advance is selected, hint disappears after 3s", () => {
      setup();
      pickTenant("c1");
      pickItem(0, "ADDITIONAL_ADVANCE");
      addRow();
      const msg = "Advance type is already selected. Other items cannot be created";
      expect(screen.getByText(msg)).toBeInTheDocument();
      expect(rowCount()).toBe(1);
      act(() => vi.advanceTimersByTime(2999));
      expect(screen.getByText(msg)).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.queryByText(msg)).not.toBeInTheDocument();
    });

    it("ignores non-numeric amount text", () => {
      setup();
      amount(0, "12");
      fireEvent.change(tid("new-invoice-row-errors-input-0"), { target: { value: "1e5" } });
      expect(subTotalText()).toBe("₹ 12.00");
    });
  });

  describe("discount", () => {
    it("subtracts a flat rupee discount", () => {
      setup();
      amount(0, "1000");
      type("new-invoice-discount-input", "150");
      expect(totalText()).toBe("₹ 850.00");
    });

    it("subtracts a percentage discount and caps it at 100", () => {
      setup();
      amount(0, "1000");
      fireEvent.click(tid("new-invoice-discount-type-btn-2"));
      type("new-invoice-discount-input", "10");
      expect(totalText()).toBe("₹ 900.00");
      type("new-invoice-discount-input", "150");
      expect(tid("new-invoice-discount-input")).toHaveValue(100);
      expect(totalText()).toBe("₹ 0.00");
    });

    it("allows a rupee discount above the sub total (negative total)", () => {
      // Suspicious: no validation of discount vs sub total.
      setup();
      amount(0, "100");
      type("new-invoice-discount-input", "500");
      expect(totalText()).toBe("₹ -400.00");
    });

    it("switching to % does not re-cap an existing discount", () => {
      // Suspicious: the 100 cap only applies while typing in % mode.
      setup();
      amount(0, "100");
      type("new-invoice-discount-input", "500");
      fireEvent.click(tid("new-invoice-discount-type-btn-2"));
      expect(tid("new-invoice-discount-input")).toHaveValue(500);
      expect(totalText()).toBe("₹ -400.00");
    });
  });

  describe("invoice date", () => {
    it("clearing the date shows 'Please Select Date'", () => {
      const { store } = setup();
      date("2026-11-20");
      expect(tid("new-invoice-invoice-date")).toHaveValue("2026-11-20");
      date("");
      expect(screen.getByText("Please Select Date")).toBeInTheDocument();
      expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(2);
    });

    it("disables dates before joining and after today", () => {
      setup();
      pickTenant("c1");
      const { disabledDate } = pickerProps["new-invoice-invoice-date"];
      expect(disabledDate(dayjs("2026-11-09T12:00:00"))).toBe(true);
      expect(disabledDate(dayjs("2026-11-10T12:00:00"))).toBe(false);
      expect(disabledDate(dayjs("2026-11-30T23:00:00"))).toBe(false);
      expect(disabledDate(dayjs("2026-12-01T00:00:00"))).toBe(true);
    });

    it("only blocks future dates when no tenant is selected", () => {
      setup();
      const { disabledDate } = pickerProps["new-invoice-invoice-date"];
      expect(disabledDate(dayjs("2020-01-01T12:00:00"))).toBe(false);
      expect(disabledDate(dayjs("2026-12-01T00:00:00"))).toBe(true);
    });
  });

  describe("create validation", () => {
    it("requires tenant, date, item and amount", () => {
      const { store } = setup();
      save();
      expect(screen.getByText("Please Select Tenant")).toBeInTheDocument();
      expect(screen.getByText("Please Select Invoice Date")).toBeInTheDocument();
      expect(screen.getByText("Please Select Item")).toBeInTheDocument();
      expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
      expect(ofType(store, "CREATE_MANUAL_BILL_SAGA")).toHaveLength(0);
      // Suspicious: CLEAR_UNABLE_ADD_INVOICE_DETAILS dispatched twice (NewInvoice.jsx:368-369).
      expect(store.dispatched.map((a) => a.type)).toEqual([
        "TENANT_LIST_SAGA",
        "CLEAR_UNABLE_ADD_INVOICE_DETAILS",
        "CLEAR_UNABLE_ADD_INVOICE_DETAILS",
      ]);
    });

    it("requires a name for Other rows and a positive amount", () => {
      setup();
      pickTenant("c1");
      date("2026-11-20");
      pickItem(0, "OTHER");
      amount(0, "-5");
      save();
      expect(screen.getByText("Please Enter Item Name")).toBeInTheDocument();
      expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
    });

    it("clears a row's errors as the user fixes it", () => {
      setup();
      pickTenant("c1");
      save();
      amount(0, "10");
      expect(screen.queryByText("Please Enter Amount")).not.toBeInTheDocument();
      expect(screen.getByText("Please Select Item")).toBeInTheDocument();
      pickItem(0, "EB");
      expect(screen.queryByText("Please Select Item")).not.toBeInTheDocument();
    });

    it("Add New Row clears row errors", () => {
      setup();
      save();
      addRow();
      expect(screen.queryByText("Please Select Item")).not.toBeInTheDocument();
    });

    it("requires at least one row", () => {
      setup();
      pickTenant("c1");
      date("2026-11-20");
      fireEvent.click(tid("new-invoice-icon-0"));
      save();
      expect(
        screen.getByText("Please add at least one item before generating the bill"),
      ).toBeInTheDocument();
      addRow();
      expect(
        screen.getByText("Please add at least one item before generating the bill"),
      ).toBeInTheDocument();
      pickItem(0, "EB");
      expect(
        screen.queryByText("Please add at least one item before generating the bill"),
      ).not.toBeInTheDocument();
    });

    it("rejects an invoice date before the joining date", () => {
      const { store } = setup();
      pickTenant("c1");
      date("2026-11-05");
      pickItem(0, "EB");
      amount(0, "100");
      save();
      expect(screen.getByText("Before join date not allowed")).toBeInTheDocument();
      expect(ofType(store, "CREATE_MANUAL_BILL_SAGA")).toHaveLength(0);
    });
  });

  describe("create submit", () => {
    it("dispatches CREATE_MANUAL_BILL_SAGA with the full payload", () => {
      const { store } = setup();
      pickTenant("c1");
      type("new-invoice-invoice-number-input", "INV-001");
      date("2026-11-20");
      pickItem(0, "RENT");
      amount(0, "5000");
      addRow();
      pickItem(1, "OTHER");
      type("new-invoice-item-name-input-1", "Laundry");
      amount(1, "250.75");
      type("new-invoice-discount-input", "100");
      type("new-invoice-terms-conditions-textarea", "Pay by 5th");
      save();
      expect(ofType(store, "CREATE_MANUAL_BILL_SAGA")).toEqual([
        {
          type: "CREATE_MANUAL_BILL_SAGA",
          payload: {
            customerId: "c1",
            hostelId: 5,
            invoiceDate: "20-11-2026",
            invoiceNumber: "INV-001",
            isDiscounted: true,
            discountAmount: "100",
            discountPercentage: "",
            notes: "Pay by 5th",
            invoiceItems: [
              { invoiceItem: "RENT", amount: 5000 },
              { invoiceItem: "Laundry", amount: 250.75 },
            ],
          },
        },
      ]);
      expect(tid("new-invoice-btn")).toBeDisabled();
      expect(screen.getByText("Saving...")).toBeInTheDocument();
    });

    it("sends a percentage discount and no-discount defaults", () => {
      const { store } = setup();
      pickTenant("c1");
      date("2026-11-30");
      pickItem(0, "EB");
      amount(0, "400");
      fireEvent.click(tid("new-invoice-discount-type-btn-2"));
      type("new-invoice-discount-input", "10");
      save();
      expect(ofType(store, "CREATE_MANUAL_BILL_SAGA")[0].payload).toMatchObject({
        invoiceDate: "30-11-2026",
        invoiceNumber: "",
        isDiscounted: true,
        discountAmount: "",
        discountPercentage: "10",
        notes: "",
        invoiceItems: [{ invoiceItem: "EB", amount: 400 }],
      });
    });

    it("sends isDiscounted false with an empty discount", () => {
      const { store } = setup();
      pickTenant("c2");
      date("2026-11-30");
      pickItem(0, "BOOKING");
      amount(0, "1000");
      save();
      expect(ofType(store, "CREATE_MANUAL_BILL_SAGA")[0].payload).toMatchObject({
        customerId: "c2",
        isDiscounted: false,
        discountAmount: "",
        discountPercentage: "",
        invoiceItems: [{ invoiceItem: "BOOKING", amount: 1000 }],
      });
    });
  });

  describe("success / errors", () => {
    const submitValid = () => {
      pickTenant("c1");
      date("2026-11-20");
      pickItem(0, "EB");
      amount(0, "100");
      save();
    };

    it("navigates to the invoice list and clears status codes after 300ms", () => {
      const { store } = setup();
      submitValid();
      updateState(store, buildState({ InvoiceList: { manualInvoiceAddStatusCode: 201 } }));
      expect(navigate).toHaveBeenCalledWith("/invoice/5");
      expect(ofType(store, "CUSTOMERDETAILS")).toHaveLength(0);
      expect(rowCount()).toBe(0);
      expect(tid("new-invoice-btn")).not.toBeDisabled();
      act(() => vi.advanceTimersByTime(299));
      expect(ofType(store, "REMOVE_STATUS_CODE_MANUAL_INVOICE_ADD")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "REMOVE_STATUS_CODE_MANUAL_INVOICE_ADD")).toHaveLength(1);
      expect(ofType(store, "REMOVE_STATUS_CODE_MANUAL_INVOICE_EDIT")).toHaveLength(1);
    });

    it("returns to the tenant details tab and refreshes the customer when opened from a tenant", () => {
      const { store } = setup({
        routeState: { id: "c1", isDisabledOverview: true },
        UsersList: { userRoomfor: true },
      });
      date("2026-11-20");
      pickItem(0, "EB");
      amount(0, "100");
      save();
      updateState(
        store,
        buildState({
          InvoiceList: { manualInvoiceAddStatusCode: 201 },
          UsersList: { userRoomfor: true },
        }),
      );
      expect(navigate).toHaveBeenCalledWith("/tenant/details/c1", {
        state: { totriggerBillTap: true },
      });
      expect(ofType(store, "CUSTOMERDETAILS")).toEqual([
        { type: "CUSTOMERDETAILS", payload: { customerId: "c1" } },
      ]);
    });

    it("navigates to /tenant/details/undefined when userRoomfor is set without a route id", () => {
      // Suspicious: success uses route `id` (NewInvoice.jsx:814) while Cancel uses the selected tenant (:313).
      const { store } = setup({ UsersList: { userRoomfor: true } });
      submitValid();
      updateState(
        store,
        buildState({
          InvoiceList: { manualInvoiceAddStatusCode: 201 },
          UsersList: { userRoomfor: true },
        }),
      );
      expect(navigate).toHaveBeenCalledWith("/tenant/details/undefined", {
        state: { totriggerBillTap: true },
      });
    });

    it("shows the server error, scrolls to it and re-enables the button", () => {
      const { store } = setup();
      submitValid();
      expect(tid("new-invoice-btn")).toBeDisabled();
      updateState(
        store,
        buildState({ InvoiceList: { unableAddInvoiceDetailsError: "Invoice already exists" } }),
      );
      expect(screen.getByText("Invoice already exists")).toBeInTheDocument();
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
        block: "center",
      });
      expect(tid("new-invoice-btn")).not.toBeDisabled();
      expect(screen.getByText("Save & Generate")).toBeInTheDocument();
    });

    it("shows the recurring edit error", () => {
      setup({ InvoiceList: { recurringEditError: "Edit failed" } });
      expect(screen.getByText("Edit failed")).toBeInTheDocument();
    });

    it("re-enables on network error and clears it after 3s", () => {
      const { store } = setup();
      submitValid();
      updateState(store, buildState({ createAccount: { networkError: "Network down" } }));
      expect(tid("new-invoice-btn")).not.toBeDisabled();
      act(() => vi.advanceTimersByTime(2999));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });

  describe("cancel / close", () => {
    it("Cancel clears errors and goes back to the invoice list", () => {
      const { store } = setup();
      store.dispatched.length = 0;
      fireEvent.click(tid("new-invoice-cancel-btn"));
      expect(store.dispatched.map((a) => a.type)).toEqual([
        "REMOVE_MANUAL_INVOICE_ERROR",
        "CLEAR_UNABLE_ADD_INVOICE_DETAILS",
      ]);
      expect(navigate).toHaveBeenCalledWith("/invoice/5");
    });

    it("Close returns to the selected tenant's details when userRoomfor is set", () => {
      setup({ UsersList: { userRoomfor: true } });
      pickTenant("c3");
      fireEvent.click(tid("new-invoice-close-btn"));
      expect(navigate).toHaveBeenCalledWith("/tenant/details/c3", {
        state: { totriggerBillTap: true },
      });
    });
  });

  describe("edit", () => {
    const billData = {
      invoiceId: "inv9",
      customerId: "c1",
      invoiceNumber: "INV-9",
      invoiceDate: "20/11/2026",
    };
    const items = [
      { description: "Rent", amount: 5000, invoiceNo: "I1" },
      { description: "Laundry", amount: 200 },
    ];
    const setupEdit = (invoiceItems = items, extra = {}) =>
      setup({
        routeState: { billData },
        InvoiceList: { getInitializeRecurring: { invoiceItems } },
        ...extra,
      });

    it("prefills and locks the header fields", () => {
      setupEdit();
      expect(screen.getByText("Edit Invoice")).toBeInTheDocument();
      expect(screen.getByText("Save Changes")).toBeInTheDocument();
      expect(tenantSelect()).toHaveValue("c1");
      expect(tenantSelect()).toBeDisabled();
      expect(tid("new-invoice-invoice-number-input")).toHaveValue("INV-9");
      expect(tid("new-invoice-invoice-number-input")).toBeDisabled();
      expect(tid("new-invoice-invoice-date")).toHaveValue("2026-11-20");
      expect(tid("new-invoice-invoice-date")).toBeDisabled();
      expect(tid("new-invoice-discount-input")).toBeDisabled();
      expect(tid("new-invoice-discount-type-btn")).toBeDisabled();
      expect(tid("new-invoice-terms-conditions-textarea")).toBeDisabled();
    });

    it("maps API items to locked rows", () => {
      setupEdit();
      expect(rowCount()).toBe(2);
      expect(itemSelect(0)).toHaveValue("RENT");
      expect(itemSelect(0)).toBeDisabled();
      expect(tid("new-invoice-item-name-input-1")).toHaveValue("Laundry");
      expect(tid("new-invoice-item-name-input-1")).toBeDisabled();
      expect(tid("new-invoice-new-row-change-item-type-btn-1")).toBeDisabled();
      expect(subTotalText()).toBe("₹ 5,200.00");
      // API rows cannot be deleted
      fireEvent.click(tid("new-invoice-icon-0"));
      expect(rowCount()).toBe(2);
    });

    it("offers only Room Rent (if unused) and Other for new rows", () => {
      setupEdit();
      addRow();
      expect(itemOptions(2)).toEqual(["OTHER"]);
      expect(itemSelect(2)).not.toBeDisabled();
    });

    it("starts with no rows when the items are not loaded", () => {
      setupEdit(null);
      expect(rowCount()).toBe(0);
    });

    it("collapses an edited invoice containing Advance to the advance row", () => {
      // Suspicious: the advance-only effect (NewInvoice.jsx:853) drops the other API rows on edit.
      setupEdit([
        { description: "Rent", amount: 5000 },
        { description: "Additional Advance", amount: 1000 },
      ]);
      expect(rowCount()).toBe(1);
      expect(itemSelect(0)).toHaveValue("ADDITIONAL_ADVANCE");
    });

    it("dispatches MANUAL-INVOICE-EDIT with the rows", () => {
      const { store } = setupEdit();
      addRow();
      pickItem(2, "OTHER");
      type("new-invoice-item-name-input-2", "Cleaning");
      amount(2, "150");
      store.dispatched.length = 0;
      save();
      expect(store.dispatched).toEqual([
        { type: "REMOVE_MANUAL_INVOICE_ERROR" },
        { type: "CLEAR_UNABLE_ADD_INVOICE_DETAILS" },
        {
          type: "MANUAL-INVOICE-EDIT",
          hostelId: 5,
          invoiceId: "inv9",
          payload: [
            { type: "RENT", amount: 5000 },
            { type: "Laundry", amount: 200 },
            { type: "Cleaning", amount: 150 },
          ],
        },
      ]);
      expect(tid("new-invoice-btn")).toBeDisabled();
    });

    it("validates new rows before editing", () => {
      const { store } = setupEdit();
      addRow();
      save();
      expect(screen.getByText("Please Select Item")).toBeInTheDocument();
      expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
      expect(ofType(store, "MANUAL-INVOICE-EDIT")).toHaveLength(0);
    });

    it("requires at least one row in edit", () => {
      const { store } = setupEdit([]);
      save();
      expect(
        screen.getByText("Please add at least one item before generating the bill"),
      ).toBeInTheDocument();
      expect(ofType(store, "MANUAL-INVOICE-EDIT")).toHaveLength(0);
    });

    it("navigates back after a 200 edit status", () => {
      const { store } = setupEdit();
      save();
      updateState(
        store,
        buildState({ InvoiceList: { manualInvoiceEditStatusCode: 200, getInitializeRecurring: { invoiceItems: items } } }),
      );
      expect(navigate).toHaveBeenCalledWith("/invoice/5");
      act(() => vi.advanceTimersByTime(300));
      expect(ofType(store, "REMOVE_STATUS_CODE_MANUAL_INVOICE_EDIT")).toHaveLength(1);
    });
  });
});
