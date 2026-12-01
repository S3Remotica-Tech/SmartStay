/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { renderWithStore } from "../../testUtils";

// CreateBill parses "DD/MM/YYYY" with dayjs but never extends customParseFormat
// itself; in the app another screen loaded by Sidebar extends it globally.
dayjs.extend(customParseFormat);

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

// react-select -> native <select>. Values compared as strings; isDisabled -> disabled.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled }) => (
    <select
      disabled={!!isDisabled}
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
  ),
}));

// antd DatePicker -> text input taking "YYYY-MM-DD" (noon, no TZ drift); shows the value the same way.
vi.mock("antd", async () => {
  const { default: dj } = await import("dayjs");
  return {
    DatePicker: ({ onChange, value, disabled, "data-testid": testId }) => (
      <input
        data-testid={testId}
        disabled={!!disabled}
        value={value ? value.format("YYYY-MM-DD") : ""}
        onChange={(e) => onChange(e.target.value ? dj(`${e.target.value}T12:00:00`) : null)}
      />
    ),
  };
});

import CreateBill from "../../../Pages/Bills/CreateBill";

const tenants = [
  { customerId: 11, fullName: "Priya S" },
  { customerId: 12, fullName: "Ravi K" },
];

const buildState = ({ InvoiceList = {}, UsersList = {}, login = {}, createAccount = {} } = {}) => ({
  login: { selectedHostel_Id: 5, ...login },
  UsersList: { TenantList: tenants, ...UsersList },
  InvoiceList: { ...InvoiceList },
  createAccount,
});

const setup = ({ routeState, ...stateOpts } = {}) =>
  renderWithStore(<CreateBill />, {
    preloadedState: buildState(stateOpts),
    route: routeState ? { pathname: "/create-invoice", state: routeState } : "/create-invoice",
  });

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const tid = (id) => screen.getByTestId(id);
const selectIn = (id) => tid(id).querySelector("select");
const pick = (id, value) => fireEvent.change(selectIn(id), { target: { value: String(value) } });
const type = (id, value) => fireEvent.change(tid(id), { target: { value } });
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const optionLabels = (id) => [...selectIn(id).options].map((o) => o.textContent);
const submit = () => fireEvent.click(tid("create-bill-btn"));
const addRow = (t) => pick("create-bill-item-type-select", t);
const desc = (i, v) => type(`create-bill-description-input-${i}`, v);
const amt = (i, v) => type(`create-bill-row-errors-input-${i}`, v);
const total = () => screen.getByText(/^₹-?\d+\.\d\d$/).textContent.trim();

const billData = {
  invoiceId: 77,
  customerId: 11,
  invoiceNumber: "INV-077",
  invoiceDate: "03/11/2026",
  baseAmount: 900,
};
const editItems = [
  { description: "Rent", amount: 700 },
  { description: "EB", amount: 200 },
];

beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("CreateBill", () => {
  describe("initial load", () => {
    it("loads the tenant list for the selected hostel with purpose BILL", () => {
      const { store } = setup();
      expect(ofType(store, "TENANT_LIST_SAGA")).toEqual([
        { type: "TENANT_LIST_SAGA", payload: { hostelId: 5, purpose: "BILL" } },
      ]);
      expect(ofType(store, "GETINITIALIZEEDITRECURRING")).toHaveLength(0);
      expect(ofType(store, "CUSTOMERDETAILS")).toHaveLength(0);
    });

    it("does not load tenants without a hostel", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      expect(ofType(store, "TENANT_LIST_SAGA")).toHaveLength(0);
    });

    it("preselects the tenant from route state id and loads their details", () => {
      const { store } = setup({ routeState: { id: 12 } });
      expect(selectIn("create-bill-tenant-select").value).toBe("12");
      expect(ofType(store, "CUSTOMERDETAILS")).toEqual([
        { type: "CUSTOMERDETAILS", payload: { customerId: 12 } },
      ]);
      expect(selectIn("create-bill-tenant-select")).not.toBeDisabled();
    });

    it("does not preselect an id that is not in the tenant list", () => {
      const { store } = setup({ routeState: { id: 99 } });
      expect(selectIn("create-bill-tenant-select").value).toBe("");
      expect(ofType(store, "CUSTOMERDETAILS")).toHaveLength(0);
    });

    it("isDisabledOverview locks the tenant select", () => {
      setup({ routeState: { id: 11, isDisabledOverview: true } });
      expect(selectIn("create-bill-tenant-select")).toBeDisabled();
    });

    it("clears customer details 500ms after the monthly rent arrives", () => {
      const { store } = setup({
        routeState: { id: 11 },
        UsersList: { customerdetails: { hostelInfo: { monthlyRent: 5000 } } },
      });
      act(() => vi.advanceTimersByTime(499));
      expect(ofType(store, "CLEAR_CUSTOMER_DETAILS")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_CUSTOMER_DETAILS")).toHaveLength(1);
      // The rent is no longer pre-filled as a Room Rent row (code is commented out).
      expect(screen.queryByTestId("create-bill-description-input-0")).not.toBeInTheDocument();
    });
  });

  describe("rendering", () => {
    it("shows the New Bill heading, labels and an empty total", () => {
      setup();
      expect(screen.getByText("New Bill")).toBeInTheDocument();
      expect(screen.getByText("Select Tenant")).toBeInTheDocument();
      expect(screen.getByText("Invoice Number")).toBeInTheDocument();
      expect(screen.getByText("Invoice Date")).toBeInTheDocument();
      expect(screen.getByText("Select Type")).toBeInTheDocument();
      expect(screen.getByText("Create Bill")).toBeInTheDocument();
      expect(total()).toBe("₹0.00");
      expect(screen.queryByText("S.No")).not.toBeInTheDocument();
    });

    it("lists tenants and item types", () => {
      setup();
      expect(optionLabels("create-bill-tenant-select")).toEqual(["--", "Priya S", "Ravi K"]);
      expect(optionLabels("create-bill-item-type-select")).toEqual(["--", "Room Rent", "EB", "Other"]);
    });

    it("handles a missing tenant list", () => {
      setup({ UsersList: { TenantList: undefined } });
      expect(optionLabels("create-bill-tenant-select")).toEqual(["--"]);
    });

    it("picking a tenant loads their details", () => {
      const { store } = setup();
      pick("create-bill-tenant-select", 11);
      expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(1);
      expect(ofType(store, "CUSTOMERDETAILS")).toEqual([
        { type: "CUSTOMERDETAILS", payload: { customerId: 11 } },
      ]);
    });
  });

  describe("line items and totals", () => {
    it("Room Rent / EB rows are pre-named and removed from the type options", () => {
      const { store } = setup();
      addRow("RoomRent");
      expect(tid("create-bill-description-input-0")).toHaveValue("Room Rent");
      expect(tid("create-bill-row-errors-input-0")).toHaveValue("");
      expect(optionLabels("create-bill-item-type-select")).toEqual(["--", "EB", "Other"]);
      addRow("EB");
      expect(tid("create-bill-description-input-1")).toHaveValue("EB");
      expect(optionLabels("create-bill-item-type-select")).toEqual(["--", "Other"]);
      addRow("Other");
      addRow("Other");
      expect(tid("create-bill-description-input-3")).toHaveValue("");
      expect(screen.getByText("S.No")).toBeInTheDocument();
      expect(ofType(store, "REMOVE_MANUAL_INVOICE_ERROR")).toHaveLength(4);
      // the type select resets after each pick
      expect(selectIn("create-bill-item-type-select").value).toBe("");
    });

    it("sums the row amounts into the total", () => {
      setup();
      addRow("RoomRent");
      addRow("Other");
      amt(0, "5000");
      desc(1, "Laundry");
      amt(1, "250.5");
      expect(total()).toBe("₹5250.50");
    });

    it("rows without a description are left out of the total", () => {
      setup();
      addRow("Other");
      amt(0, "300");
      expect(total()).toBe("₹0.00");
    });

    it("the amount input ignores non-numeric text", () => {
      setup();
      addRow("Other");
      amt(0, "12");
      amt(0, "12a");
      expect(tid("create-bill-row-errors-input-0")).toHaveValue("12");
    });

    it("accepts a negative amount", () => {
      // Suspicious: the regex allows a leading "-" and validation only rejects
      // empty/"0"/NaN, so a negative line item reduces the total.
      setup();
      addRow("RoomRent");
      amt(0, "-100");
      expect(total()).toBe("₹-100.00");
    });

    it("deleting a Room Rent row brings the option back", () => {
      const { store } = setup();
      addRow("RoomRent");
      addRow("Other");
      fireEvent.click(tid("create-bill-icon-0"));
      expect(tid("create-bill-description-input-0")).toHaveValue("");
      expect(screen.queryByTestId("create-bill-description-input-1")).not.toBeInTheDocument();
      expect(optionLabels("create-bill-item-type-select")).toEqual(["--", "Room Rent", "EB", "Other"]);
      expect(ofType(store, "REMOVE_MANUAL_INVOICE_ERROR")).toHaveLength(3);
    });

    it("deleting the EB row brings the EB option back", () => {
      setup();
      addRow("EB");
      fireEvent.click(tid("create-bill-icon-0"));
      expect(optionLabels("create-bill-item-type-select")).toEqual(["--", "Room Rent", "EB", "Other"]);
      expect(screen.queryByText("S.No")).not.toBeInTheDocument();
    });

    it("clearing the tenant clears the rows and shows Please Select Name", () => {
      setup();
      pick("create-bill-tenant-select", 11);
      addRow("RoomRent");
      pick("create-bill-tenant-select", "");
      expect(screen.getByText("Please Select Name")).toBeInTheDocument();
      expect(screen.queryByTestId("create-bill-description-input-0")).not.toBeInTheDocument();
      expect(optionLabels("create-bill-item-type-select")).toContain("Room Rent");
    });

    it("clearing the invoice date shows Please Select Date", () => {
      setup();
      type("create-bill-invoice-date", "2026-11-05");
      type("create-bill-invoice-date", "");
      expect(screen.getByText("Please Select Date")).toBeInTheDocument();
    });
  });

  describe("validation", () => {
    it("empty submit shows the tenant, date and item messages without dispatching", () => {
      const { store } = setup();
      submit();
      expect(screen.getByText("Please Select Tenant")).toBeInTheDocument();
      expect(screen.getByText("Please Select Invoice Date")).toBeInTheDocument();
      expect(
        screen.getByText("Please add at least one item before generating the bill"),
      ).toBeInTheDocument();
      expect(ofType(store, "MANUAL-INVOICE-ADD")).toHaveLength(0);
      // Suspicious: handleCreateBill dispatches the same clear action twice.
      expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(2);
    });

    it("row errors for a missing description and amount", () => {
      const { store } = setup();
      pick("create-bill-tenant-select", 11);
      type("create-bill-invoice-date", "2026-11-05");
      addRow("Other");
      submit();
      expect(screen.getByText("Please Enter Description")).toBeInTheDocument();
      expect(screen.getAllByText("Please Enter Amount")).toHaveLength(1);
      expect(ofType(store, "MANUAL-INVOICE-ADD")).toHaveLength(0);
    });

    it("row errors clear as the row is filled", () => {
      setup();
      addRow("Other");
      submit();
      desc(0, "Wifi");
      expect(screen.queryByText("Please Enter Description")).not.toBeInTheDocument();
      expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
      amt(0, "100");
      expect(screen.queryByText("Please Enter Amount")).not.toBeInTheDocument();
    });

    it("adding a row clears the empty-items message", () => {
      setup();
      submit();
      addRow("Other");
      expect(
        screen.queryByText("Please add at least one item before generating the bill"),
      ).not.toBeInTheDocument();
    });

    it("an invoice date before the joining date is rejected", () => {
      const { store } = setup({
        UsersList: { customerdetails: { hostelInfo: { joiningDate: "10/11/2026" } } },
      });
      pick("create-bill-tenant-select", 11);
      type("create-bill-invoice-date", "2026-11-05");
      addRow("RoomRent");
      amt(0, "5000");
      submit();
      expect(screen.getByText("Before join date not allowed")).toBeInTheDocument();
      expect(ofType(store, "MANUAL-INVOICE-ADD")).toHaveLength(0);
    });
  });

  describe("submit", () => {
    const fillValid = () => {
      pick("create-bill-tenant-select", 11);
      type("create-bill-invoice-number-input", "INV-9");
      type("create-bill-invoice-date", "2026-11-05");
      addRow("RoomRent");
      amt(0, "5000");
      addRow("Other");
      desc(1, "Laundry");
      amt(1, "250.5");
    };

    it("dispatches MANUAL-INVOICE-ADD with the exact payload and shows the spinner", () => {
      const { store } = setup({
        UsersList: { customerdetails: { hostelInfo: { joiningDate: "01/11/2026" } } },
      });
      fillValid();
      submit();
      expect(ofType(store, "MANUAL-INVOICE-ADD")).toEqual([
        {
          type: "MANUAL-INVOICE-ADD",
          payload: {
            customerId: 11,
            invoiceDate: "05-11-2026",
            invoiceNumber: "INV-9",
            total_amount: 5250.5,
            items: [
              { invoiceItem: "Room Rent", amount: 5000 },
              { invoiceItem: "Laundry", amount: 250.5 },
            ],
          },
        },
      ]);
      expect(tid("create-bill-btn")).toBeDisabled();
      expect(document.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("sends an empty invoice number when none is typed", () => {
      const { store } = setup();
      pick("create-bill-tenant-select", 12);
      type("create-bill-invoice-date", "2026-11-05");
      addRow("EB");
      amt(0, "80");
      submit();
      expect(ofType(store, "MANUAL-INVOICE-ADD")[0].payload).toMatchObject({
        customerId: 12,
        invoiceNumber: "",
        total_amount: 80,
        items: [{ invoiceItem: "EB", amount: 80 }],
      });
    });
  });

  describe("server responses", () => {
    it("add success (201) navigates to the invoice list and resets the status codes after 300ms", () => {
      const { store } = setup();
      updateState(store, buildState({ InvoiceList: { manualInvoiceAddStatusCode: 201 } }));
      expect(navigate).toHaveBeenCalledWith("/invoice/5");
      act(() => vi.advanceTimersByTime(299));
      expect(ofType(store, "REMOVE_STATUS_CODE_MANUAL_INVOICE_ADD")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "REMOVE_STATUS_CODE_MANUAL_INVOICE_ADD")).toHaveLength(1);
      expect(ofType(store, "REMOVE_STATUS_CODE_MANUAL_INVOICE_EDIT")).toHaveLength(1);
    });

    it("success from the tenant page returns to the route-state tenant and reloads it", () => {
      const { store } = setup({ routeState: { id: 12 } });
      updateState(
        store,
        buildState({
          InvoiceList: { manualInvoiceAddStatusCode: 201 },
          UsersList: { userRoomfor: true },
        }),
      );
      expect(navigate).toHaveBeenCalledWith("/tenant/details/12", {
        state: { totriggerBillTap: true },
      });
      expect(ofType(store, "CUSTOMERDETAILS").at(-1)).toEqual({
        type: "CUSTOMERDETAILS",
        payload: { customerId: 12 },
      });
    });

    it("success from the tenant page without a route id navigates to /tenant/details/undefined", () => {
      // Suspicious: success uses route-state `id`, not the picked tenant
      // (the back button uses `customername`).
      const { store } = setup();
      pick("create-bill-tenant-select", 11);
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

    it("server error message is shown and re-enables the button", () => {
      const { store } = setup();
      pick("create-bill-tenant-select", 11);
      type("create-bill-invoice-date", "2026-11-05");
      addRow("EB");
      amt(0, "80");
      submit();
      expect(tid("create-bill-btn")).toBeDisabled();
      updateState(
        store,
        buildState({ InvoiceList: { unableAddInvoiceDetailsError: "Invoice already exists" } }),
      );
      expect(screen.getByText("Invoice already exists")).toBeInTheDocument();
      expect(tid("create-bill-btn")).not.toBeDisabled();
    });

    it("network error re-enables the button and clears after 3s", () => {
      const { store } = setup();
      pick("create-bill-tenant-select", 11);
      type("create-bill-invoice-date", "2026-11-05");
      addRow("EB");
      amt(0, "80");
      submit();
      updateState(store, buildState({ createAccount: { networkError: "Network down" } }));
      expect(tid("create-bill-btn")).not.toBeDisabled();
      act(() => vi.advanceTimersByTime(2999));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(1));
      expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });

  describe("back", () => {
    it("goes back to the invoice list", () => {
      const { store } = setup();
      fireEvent.click(tid("create-bill-leftarrow-img"));
      expect(ofType(store, "REMOVE_MANUAL_INVOICE_ERROR")).toHaveLength(1);
      expect(ofType(store, "CLEAR_UNABLE_ADD_INVOICE_DETAILS")).toHaveLength(1);
      expect(navigate).toHaveBeenCalledWith("/invoice/5");
    });

    it("from the tenant page returns to the picked tenant's bills tab", () => {
      setup({ UsersList: { userRoomfor: true } });
      pick("create-bill-tenant-select", 12);
      fireEvent.click(tid("create-bill-leftarrow-img"));
      expect(navigate).toHaveBeenCalledWith("/tenant/details/12", {
        state: { totriggerBillTap: true },
      });
    });
  });

  describe("edit mode", () => {
    const editSetup = (items = editItems, extra = {}) =>
      setup({
        routeState: { billData },
        InvoiceList: { getInitializeRecurring: { invoiceItems: items }, ...extra },
      });

    it("loads the recurring items and prefills the form", () => {
      const { store } = editSetup();
      expect(ofType(store, "GETINITIALIZEEDITRECURRING")).toEqual([
        { type: "GETINITIALIZEEDITRECURRING", payload: { hostelId: 5, invoiceId: 77 } },
      ]);
      expect(ofType(store, "CUSTOMERDETAILS")).toEqual([
        { type: "CUSTOMERDETAILS", payload: { customerId: 11 } },
      ]);
      expect(screen.getByText("Edit Bill")).toBeInTheDocument();
      expect(screen.getByText("Save Changes")).toBeInTheDocument();
      expect(selectIn("create-bill-tenant-select")).toBeDisabled();
      expect(selectIn("create-bill-tenant-select").value).toBe("11");
      expect(tid("create-bill-invoice-number-input")).toHaveValue("INV-077");
      expect(tid("create-bill-invoice-number-input")).toBeDisabled();
      expect(tid("create-bill-invoice-date")).toHaveValue("2026-11-03");
      expect(tid("create-bill-invoice-date")).toBeDisabled();
      expect(tid("create-bill-description-input-0")).toHaveValue("Rent");
      expect(tid("create-bill-description-input-0")).toBeDisabled();
      expect(tid("create-bill-row-errors-input-1")).toHaveValue("200");
      expect(total()).toBe("₹900.00");
    });

    it("hides Room Rent always and EB when the API already has EB", () => {
      editSetup();
      expect(optionLabels("create-bill-item-type-select")).toEqual(["--", "Other"]);
    });

    it("offers EB when the API items have none", () => {
      editSetup([{ description: "Rent", amount: 700 }]);
      expect(optionLabels("create-bill-item-type-select")).toEqual(["--", "EB", "Other"]);
    });

    it("API rows cannot be deleted", () => {
      editSetup();
      fireEvent.click(tid("create-bill-icon-0"));
      expect(tid("create-bill-description-input-0")).toHaveValue("Rent");
    });

    it("no recurring items leaves the table empty", () => {
      const { store } = setup({ routeState: { billData }, InvoiceList: {} });
      expect(screen.queryByText("S.No")).not.toBeInTheDocument();
      submit();
      expect(
        screen.getByText("Please add at least one item before generating the bill"),
      ).toBeInTheDocument();
      expect(ofType(store, "MANUAL-INVOICE-EDIT")).toHaveLength(0);
    });

    it("Save Changes dispatches MANUAL-INVOICE-EDIT with edited and new rows", () => {
      const { store } = editSetup();
      amt(0, "750");
      addRow("Other");
      desc(2, "Late fee");
      amt(2, "50");
      submit();
      expect(ofType(store, "MANUAL-INVOICE-EDIT")).toEqual([
        {
          type: "MANUAL-INVOICE-EDIT",
          hostelId: 5,
          invoiceId: 77,
          payload: [
            { type: "Rent", amount: 750 },
            { type: "EB", amount: 200 },
            { type: "Late fee", amount: 50 },
          ],
        },
      ]);
      expect(ofType(store, "MANUAL-INVOICE-ADD")).toHaveLength(0);
      expect(tid("create-bill-btn")).toBeDisabled();
    });

    it("edit validates row amounts", () => {
      const { store } = editSetup();
      amt(1, "");
      submit();
      expect(screen.getByText("Please Enter Amount")).toBeInTheDocument();
      expect(ofType(store, "MANUAL-INVOICE-EDIT")).toHaveLength(0);
    });

    it("edit success (200) navigates to the invoice list", () => {
      const { store } = editSetup();
      updateState(
        store,
        buildState({
          InvoiceList: {
            getInitializeRecurring: { invoiceItems: editItems },
            manualInvoiceEditStatusCode: 200,
          },
        }),
      );
      expect(navigate).toHaveBeenCalledWith("/invoice/5");
    });

    it("edit error is shown and re-enables the button", () => {
      const { store } = editSetup();
      submit();
      updateState(
        store,
        buildState({
          InvoiceList: {
            getInitializeRecurring: { invoiceItems: editItems },
            recurringEditError: "Cannot edit a paid invoice",
          },
        }),
      );
      expect(screen.getByText("Cannot edit a paid invoice")).toBeInTheDocument();
      expect(tid("create-bill-btn")).not.toBeDisabled();
    });
  });
});
