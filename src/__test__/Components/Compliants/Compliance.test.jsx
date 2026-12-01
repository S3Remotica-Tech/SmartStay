/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import dayjs from "dayjs";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

// react-select -> a native <select> so options can be picked directly.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled }) => (
    <select
      data-testid="status-select"
      disabled={isDisabled}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value) || null)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

// antd RangePicker -> two buttons: pick a fixed range, or clear it.
vi.mock("antd", () => ({
  DatePicker: {
    RangePicker: ({ onChange }) => (
      <div>
        <button
          data-testid="range-pick"
          onClick={() => onChange([dayjs("2026-11-01"), dayjs("2026-11-30")])}
        >
          pick
        </button>
        <button data-testid="range-clear" onClick={() => onChange(null)}>
          clear
        </button>
      </div>
    ),
  },
}));

// Children are tested in their own files; here they only expose their props.
vi.mock("../../../Pages/Compliants/ComplianceList", () => ({
  default: ({ complaints, onEditComplaints, disableActions }) => (
    <div data-testid={`complaint-card-${complaints.complaintId}`}>
      {complaints.customerName}
      <span data-testid={`complaint-disabled-${complaints.complaintId}`}>{String(disableActions)}</span>
      <button data-testid={`complaint-edit-${complaints.complaintId}`} onClick={() => onEditComplaints(complaints)}>
        edit
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Compliants/AddCompliants", () => ({
  default: ({ edit, ComplaintData, handleClose }) => (
    <div data-testid="add-complaint-drawer">
      {edit ? `editing ${ComplaintData?.complaintId}` : "adding"}
      <button data-testid="add-complaint-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

import { toast } from "react-toastify";
import Compliance from "../../../Pages/Compliants/Compliance";

const complaints = [
  { complaintId: 1, customerName: "Ravi" },
  { complaintId: 2, customerName: "Priya" },
];

const filterOption = {
  status: [
    { name: "Pending", type: "PENDING" },
    { name: "Completed", type: "COMPLETED" },
  ],
};

const baseState = ({
  login = {},
  ComplianceList = {},
  UsersList = {},
  Settings = {},
  canRead = true,
  canWrite = true,
} = {}) => {
  const perms = permissionState("Complaints", {
    canRead,
    canWrite,
    canUpdate: true,
    canDelete: true,
  });
  return {
    login: { selectedHostel_Id: "h1", planStatus: 1, ...login },
    ComplianceList: {
      Compliance: { filterOption, complaintsList: complaints },
      complainceFilters: { status: "", statusLabel: "", search: "", startDate: "", endDate: "" },
      statusCodeCompliance: 0,
      ...ComplianceList,
    },
    UsersList: { ...perms.UsersList, ...UsersList },
    AssetList: perms.AssetList,
    Settings,
    createAccount: {},
  };
};

const setup = (opts = {}, route = "/complaints") =>
  renderWithStore(<Compliance />, { preloadedState: baseState(opts), route });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Compliance page", () => {
  describe("loading", () => {
    it("loads the complaint types for the selected hostel", () => {
      const { store } = setup();
      expect(store.dispatched).toContainEqual({
        type: "COMPLAINT-TYPE-LIST",
        payload: { hostel_id: "h1" },
      });
    });

    it("loads the complaint list after the 500ms debounce, with the current filters", () => {
      const { store } = setup();
      expect(ofType(store, "COMPLIANCE-LIST")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(500));
      expect(ofType(store, "COMPLIANCE-LIST")).toStrictEqual([
        {
          type: "COMPLIANCE-LIST",
          payload: { hostelId: "h1", customerName: "", status: "", startDate: "", endDate: "" },
        },
      ]);
    });

    it("sends the date range only when the status filter is 'date'", () => {
      const { store } = setup({
        ComplianceList: {
          complainceFilters: {
            status: "date",
            search: "ra",
            startDate: "01-11-2026",
            endDate: "30-11-2026",
          },
        },
      });
      act(() => vi.advanceTimersByTime(500));
      expect(ofType(store, "COMPLIANCE-LIST")[0].payload).toStrictEqual({
        hostelId: "h1",
        customerName: "ra",
        status: "",
        startDate: "01-11-2026",
        endDate: "30-11-2026",
      });
    });

    it("does not load while a 'date' filter has no complete range", () => {
      const { store } = setup({
        ComplianceList: { complainceFilters: { status: "date", startDate: "01-11-2026", endDate: "" } },
      });
      act(() => vi.advanceTimersByTime(1000));
      expect(ofType(store, "COMPLIANCE-LIST")).toHaveLength(0);
    });

    it("does nothing without a selected hostel", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      act(() => vi.advanceTimersByTime(1000));
      expect(ofType(store, "COMPLIANCE-LIST")).toHaveLength(0);
      expect(ofType(store, "COMPLAINT-TYPE-LIST")).toHaveLength(0);
    });

    it("renders one card per complaint when the list arrives (200) and clears the status", () => {
      const { store } = setup({ ComplianceList: { statusCodeCompliance: 200 } });
      expect(screen.getByTestId("complaint-card-1")).toHaveTextContent("Ravi");
      expect(screen.getByTestId("complaint-card-2")).toHaveTextContent("Priya");
      expect(store.dispatched).toContainEqual({ type: "CLEAR_COMPLIANCE_LIST" });
    });

    it("shows the empty state when there are no complaints", () => {
      setup();
      expect(screen.getByText("No Complaints found yet")).toBeInTheDocument();
    });

    it("passes disableActions when the plan has expired", () => {
      setup({ login: { planStatus: 0 }, ComplianceList: { statusCodeCompliance: 200 } });
      expect(screen.getByTestId("complaint-disabled-1")).toHaveTextContent("true");
    });

    it("resets the filters on unmount", () => {
      const { store, unmount } = setup();
      store.dispatched.length = 0;
      unmount();
      expect(store.dispatched).toContainEqual({
        type: "SET_COMPLIANCE_FILTERS",
        payload: { status: "", statusLabel: "", search: "", startDate: "", endDate: "" },
      });
    });
  });

  describe("permissions", () => {
    it("shows Permission Restricted and disables the status filter without read access", () => {
      setup({ canRead: false, ComplianceList: { statusCodeCompliance: 200 } });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByTestId("complaint-card-1")).not.toBeInTheDocument();
      expect(screen.getByTestId("status-select")).toBeDisabled();
    });

    it("disables + Complaint without write access", () => {
      setup({ canWrite: false });
      expect(screen.getByTestId("compliance-complaint-btn")).toBeDisabled();
    });

    it("disables + Complaint when the plan has expired", () => {
      setup({ login: { planStatus: 0 } });
      expect(screen.getByTestId("compliance-complaint-btn")).toBeDisabled();
    });

    it("enables + Complaint with write access and an active plan", () => {
      setup();
      expect(screen.getByTestId("compliance-complaint-btn")).toBeEnabled();
    });
  });

  describe("search and status filters", () => {
    it("typing in search stores the search filter", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("compliance-handlefilter-input"), { target: { value: "ravi" } });
      expect(screen.getByTestId("compliance-handlefilter-input")).toHaveValue("ravi");
      expect(store.dispatched).toContainEqual({ type: "SET_COMPLIANCE_FILTERS", payload: { search: "ravi" } });
    });

    it("status options come from the API filter options plus All and Date", () => {
      setup();
      const labels = [...screen.getByTestId("status-select").options].map((o) => o.textContent);
      expect(labels).toStrictEqual(["All", "Pending", "Completed", "Date"]);
    });

    it("picking a status stores it and clears any date range", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("status-select"), { target: { value: "PENDING" } });
      expect(store.dispatched).toContainEqual({
        type: "SET_COMPLIANCE_FILTERS",
        payload: { status: "PENDING", statusLabel: "Pending", startDate: "", endDate: "" },
      });
    });

    it("picking All stores an empty status", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("status-select"), { target: { value: "PENDING" } });
      fireEvent.change(screen.getByTestId("status-select"), { target: { value: "ALL" } });
      expect(ofType(store, "SET_COMPLIANCE_FILTERS").at(-1).payload).toStrictEqual({
        status: "",
        statusLabel: "All",
        startDate: "",
        endDate: "",
      });
    });

    it("the date range picker appears only for the Date status", () => {
      setup();
      expect(screen.queryByTestId("range-pick")).not.toBeInTheDocument();
      fireEvent.change(screen.getByTestId("status-select"), { target: { value: "date" } });
      expect(screen.getByTestId("range-pick")).toBeInTheDocument();
    });

    it("picking a range stores it as DD-MM-YYYY", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("status-select"), { target: { value: "date" } });
      fireEvent.click(screen.getByTestId("range-pick"));
      expect(store.dispatched).toContainEqual({
        type: "SET_COMPLIANCE_FILTERS",
        payload: { startDate: "01-11-2026", endDate: "30-11-2026" },
      });
    });

    it("clearing the range reloads the list and clears the dates", () => {
      const { store } = setup();
      fireEvent.change(screen.getByTestId("status-select"), { target: { value: "date" } });
      fireEvent.click(screen.getByTestId("range-clear"));
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      expect(store.dispatched).toContainEqual({
        type: "SET_COMPLIANCE_FILTERS",
        payload: { startDate: "", endDate: "" },
      });
    });
  });

  describe("filter chips", () => {
    const filters = {
      status: "PENDING",
      statusLabel: "Pending",
      search: "ravi",
      startDate: "01-11-2026",
      endDate: "30-11-2026",
    };

    it("shows a chip per active filter", () => {
      setup({ ComplianceList: { complainceFilters: filters } });
      // "Pending" is also a <option> in the status select, so look for the chip span.
      expect(screen.getAllByText("Pending").some((el) => el.tagName === "SPAN")).toBe(true);
      expect(screen.getByText("ravi")).toBeInTheDocument();
      expect(screen.getByText("01-11-2026 - 30-11-2026")).toBeInTheDocument();
    });

    it("shows no chip row when no filter is active", () => {
      setup();
      expect(screen.queryByTestId("compliance-reset-action")).not.toBeInTheDocument();
    });

    it("does not show a status chip for the 'date' status", () => {
      setup({ ComplianceList: { complainceFilters: { status: "date", statusLabel: "Date" } } });
      expect(screen.queryByTestId("compliance-reset-action")).not.toBeInTheDocument();
    });

    it("Reset clears every filter and reloads the list", () => {
      const { store } = setup({ ComplianceList: { complainceFilters: filters } });
      fireEvent.click(screen.getByTestId("compliance-reset-action"));
      expect(store.dispatched).toContainEqual({
        type: "SET_COMPLIANCE_FILTERS",
        payload: { status: "", statusLabel: "", search: "", startDate: "", endDate: "" },
      });
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      expect(screen.getByTestId("compliance-handlefilter-input")).toHaveValue("");
    });
  });

  describe("add and edit", () => {
    it("+ Complaint loads tenants for complaints and opens the drawer in add mode", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("compliance-complaint-btn"));
      expect(store.dispatched).toContainEqual({
        type: "TENANT_LIST_SAGA",
        payload: { hostelId: "h1", purpose: "COMPLAINTS" },
      });
      expect(screen.getByTestId("add-complaint-drawer")).toHaveTextContent("adding");
    });

    it("+ Complaint without a hostel shows an error toast and does not open", () => {
      const { store } = setup({ login: { selectedHostel_Id: "" } });
      fireEvent.click(screen.getByTestId("compliance-complaint-btn"));
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a hostel before adding Compliance information.",
        expect.any(Object),
      );
      expect(ofType(store, "TENANT_LIST_SAGA")).toHaveLength(0);
      expect(screen.queryByTestId("add-complaint-drawer")).not.toBeInTheDocument();
    });

    it("editing a card loads that complaint and opens the drawer in edit mode", () => {
      const { store } = setup({ ComplianceList: { statusCodeCompliance: 200 } });
      fireEvent.click(screen.getByTestId("complaint-edit-2"));
      expect(store.dispatched).toContainEqual({
        type: "PARTICULAR_COMPLIANT",
        payload: { complaintId: 2 },
      });
      expect(store.dispatched).toContainEqual({
        type: "TENANT_LIST_SAGA",
        payload: { hostelId: "h1", purpose: "COMPLAINTS" },
      });
      expect(screen.getByTestId("add-complaint-drawer")).toHaveTextContent("editing 2");
    });

    it("closing the drawer hides it", () => {
      setup();
      fireEvent.click(screen.getByTestId("compliance-complaint-btn"));
      fireEvent.click(screen.getByTestId("add-complaint-close"));
      expect(screen.queryByTestId("add-complaint-drawer")).not.toBeInTheDocument();
    });

    it("opens the drawer straight away when routed with isComplaintForm", () => {
      renderWithStore(<Compliance />, {
        preloadedState: baseState(),
        route: { pathname: "/complaints", state: { isComplaintForm: true } },
      });
      expect(screen.getByTestId("add-complaint-drawer")).toBeInTheDocument();
    });
  });

  describe("status-code follow-ups", () => {
    it("after an add (201) reloads the list and clears the status", () => {
      const { store } = setup({ ComplianceList: { statusCodeForAddCompliance: 201 } });
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      act(() => vi.advanceTimersByTime(500));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_COMPLIANCE_STATUS_CODE" });
    });

    it("after an edit (200) reloads the list and clears the status", () => {
      const { store } = setup({ ComplianceList: { statusCodeForEditCompliant: 200 } });
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      act(() => vi.advanceTimersByTime(500));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_EDIT_COMPLIANT_STATUS_CODE" });
    });

    it("after a delete (200) reloads the list and clears the status after 1s", () => {
      const { store } = setup({ ComplianceList: { statusCodeForDeleteCompliance: 200 } });
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      act(() => vi.advanceTimersByTime(1000));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_DELETE_COMPLIANCE" });
    });

    it("clears the particular-complaint status after it loads", () => {
      const { store } = setup({ ComplianceList: { statusCodeforgetparticularCompliant: 200 } });
      act(() => vi.advanceTimersByTime(500));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_PARTICULAR_COMPLIANT_STATUS" });
    });

    it("clears an access restriction error", () => {
      const { store } = setup({ UsersList: { accessRestrictionError: "Access Restricted" } });
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    });

    it("clears the export status after a successful export", () => {
      const { store } = setup({ UsersList: { statusCodeForExportcompliance: 200 } });
      act(() => vi.advanceTimersByTime(200));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_EXPORT_COMPLIANCE_DETAILS" });
    });
  });
});
