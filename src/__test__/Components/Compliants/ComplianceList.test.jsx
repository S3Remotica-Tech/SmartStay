/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

// react-select -> a native <select>; values compared as strings (staff ids are numbers).
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, placeholder }) => (
    <select
      aria-label={placeholder}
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

vi.mock("../../../Pages/Compliants/ComplaintsView", () => ({
  default: ({ complaintId, handleClose }) => (
    <div data-testid="complaints-view">
      view {complaintId}
      <button data-testid="complaints-view-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

import ComplianceList from "../../../Pages/Compliants/ComplianceList";

beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  Element.prototype.scrollIntoView = vi.fn();
});

const complaint = {
  complaintId: 11,
  customerName: "Ravi",
  initials: "RV",
  customerProfile: null,
  roomName: "R1",
  bedName: "B2",
  floorName: "Floor 1",
  complaintDate: "01-11-2026",
  complaintTypeName: "Plumbing",
  description: "Tap leaking",
  status: "pending",
  assigneeName: null,
  assigneeId: null,
  comments: [{ id: 1 }, { id: 2 }],
};

const staff = [
  { userId: 5, firstName: "Arun" },
  { userId: 6, firstName: "Meena" },
];

const buildState = ({ perms = {}, ComplianceList: cl = {}, createAccount = {} } = {}) => {
  const p = permissionState("Complaints", {
    canRead: true,
    canWrite: true,
    canUpdate: true,
    canDelete: true,
    ...perms,
  });
  return {
    login: { selectedHostel_Id: "h1" },
    ComplianceList: { complaintsView: { comments: [] }, ...cl },
    Settings: { addSettingStaffList: staff },
    UsersList: p.UsersList,
    AssetList: p.AssetList,
    createAccount,
  };
};

// Swap the store state in place (the page reads status codes from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (props = {}, stateOpts = {}) => {
  const onEditComplaints = vi.fn();
  const utils = renderWithStore(
    <ComplianceList complaints={complaint} onEditComplaints={onEditComplaints} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  // The card shows a spinner for its first 100ms.
  act(() => vi.advanceTimersByTime(100));
  return { ...utils, onEditComplaints };
};

const openMenu = () => fireEvent.click(screen.getByTestId("compliance-list-show-dots-action"));
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  vi.spyOn(console, "error").mockImplementation(() => {}); // propTypes declare complaints as func
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ComplianceList card", () => {
  describe("rendering", () => {
    it("shows a spinner first, then the card", () => {
      renderWithStore(<ComplianceList complaints={complaint} onEditComplaints={vi.fn()} />, {
        preloadedState: buildState(),
      });
      expect(screen.queryByText("Ravi")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(screen.getByText("Ravi")).toBeInTheDocument();
    });

    it("shows the complaint details", () => {
      setup();
      expect(screen.getByText("R1 - B2")).toBeInTheDocument();
      expect(screen.getByText("Floor 1")).toBeInTheDocument();
      expect(screen.getByText("11")).toBeInTheDocument();
      expect(screen.getByText("Plumbing")).toBeInTheDocument();
      expect(screen.getByText(/Tap leaking/)).toBeInTheDocument();
      expect(screen.getByText("pending")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument(); // comment count
    });

    it("shows initials when there is no profile picture", () => {
      setup();
      expect(screen.getByText("RV")).toBeInTheDocument();
    });

    it("shows a profile image when one is set", () => {
      const { container } = setup({ complaints: { ...complaint, customerProfile: "https://x/p.png" } });
      expect(container.querySelector('img[src="https://x/p.png"]')).not.toBeNull();
    });

    it("shows 'Open' when the status is null", () => {
      setup({ complaints: { ...complaint, status: null } });
      expect(screen.getByText("Open")).toBeInTheDocument();
    });

    it("unassigned: '+ Assign' link and 'Yet to assign' footer", () => {
      setup();
      expect(screen.getByTestId("compliance-list-assign-action")).toHaveTextContent("+ Assign");
      expect(screen.getByText("Yet to assign the complaint")).toBeInTheDocument();
    });

    it("assigned: shows the assignee and the attended footer", () => {
      setup({ complaints: { ...complaint, assigneeName: "Arun", assigneeId: 5 } });
      expect(screen.getByText("Arun")).toBeInTheDocument();
      expect(screen.queryByTestId("compliance-list-assign-action")).not.toBeInTheDocument();
      expect(screen.getByText(/successfully attended on/)).toBeInTheDocument();
    });

    it("clicking the tenant name opens the complaint history", () => {
      setup();
      fireEvent.click(screen.getByTestId("compliance-list-navigate-complaints-view-action"));
      expect(screen.getByTestId("complaints-view")).toHaveTextContent("view 11");
      fireEvent.click(screen.getByTestId("complaints-view-close"));
      expect(screen.queryByTestId("complaints-view")).not.toBeInTheDocument();
    });
  });

  describe("actions menu", () => {
    it("opens and closes from the dots button", () => {
      setup();
      openMenu();
      expect(screen.getByText("Change Status")).toBeInTheDocument();
      expect(screen.getByText("Assign Complaint")).toBeInTheDocument();
      expect(screen.getByText("Edit")).toBeInTheDocument();
      expect(screen.getByText("Delete")).toBeInTheDocument();
      openMenu();
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("closes when clicking outside", () => {
      setup();
      openMenu();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    });

    it("Edit passes the complaint to onEditComplaints", () => {
      const { onEditComplaints } = setup();
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-edit-action"));
      expect(onEditComplaints).toHaveBeenCalledWith(complaint);
    });

    it("Edit does nothing without update permission", () => {
      const { onEditComplaints } = setup({}, { perms: { canUpdate: false } });
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-edit-action"));
      expect(onEditComplaints).not.toHaveBeenCalled();
    });

    it("Change Status and Assign do nothing without write permission", () => {
      const { store } = setup({}, { perms: { canWrite: false } });
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-change-status-action"));
      openMenu(); // the click bubbles to the dots button and closes the menu
      fireEvent.click(screen.getByTestId("compliance-list-assign-complaint-action"));
      expect(screen.queryByTestId("compliance-list-change-status-btn")).not.toBeInTheDocument();
      expect(screen.queryByTestId("compliance-list-assign-complaint-btn")).not.toBeInTheDocument();
      expect(ofType(store, "GETUSERSTAFF")).toHaveLength(0);
    });
  });

  describe("change status", () => {
    const openChangeStatus = () => {
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-change-status-action"));
    };

    it("opens with the current status selected and clears old errors", () => {
      const { store } = setup();
      openChangeStatus();
      expect(screen.getByLabelText("Select a Status")).toHaveValue("pending");
      expect(store.dispatched).toContainEqual({ type: "REMOVE_COMPLIANCE_CHANGE_STATUS_ERROR" });
    });

    it("saving the same status shows 'No Changes Detected'", () => {
      const { store } = setup();
      openChangeStatus();
      fireEvent.click(screen.getByTestId("compliance-list-change-status-btn"));
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      expect(ofType(store, "COMPLIANCECHANGESTATUS")).toHaveLength(0);
    });

    it("a null status is treated as pending", () => {
      setup({ complaints: { ...complaint, status: null } });
      openChangeStatus();
      expect(screen.getByLabelText("Select a Status")).toHaveValue("pending");
      fireEvent.click(screen.getByTestId("compliance-list-change-status-btn"));
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    });

    it("clearing the status shows 'Please Select Status'", () => {
      setup();
      openChangeStatus();
      fireEvent.change(screen.getByLabelText("Select a Status"), { target: { value: "" } });
      fireEvent.click(screen.getByTestId("compliance-list-change-status-btn"));
      expect(screen.getByText("Please Select Status")).toBeInTheDocument();
    });

    it("a new status dispatches COMPLIANCECHANGESTATUS and disables the button", () => {
      const { store } = setup();
      openChangeStatus();
      fireEvent.change(screen.getByLabelText("Select a Status"), { target: { value: "resolved" } });
      fireEvent.click(screen.getByTestId("compliance-list-change-status-btn"));
      expect(store.dispatched).toContainEqual({
        type: "COMPLIANCECHANGESTATUS",
        payload: { complaintId: 11, status: "resolved" },
      });
      expect(screen.getByTestId("compliance-list-change-status-btn")).toBeDisabled();
    });

    // Current behaviour: the comparison is case-sensitive, so "Pending" from the
    // API is seen as different from the lower-cased "pending" in the dropdown.
    it("an API status in a different case is sent again unchanged", () => {
      const { store } = setup({ complaints: { ...complaint, status: "Pending" } });
      openChangeStatus();
      fireEvent.click(screen.getByTestId("compliance-list-change-status-btn"));
      expect(store.dispatched).toContainEqual({
        type: "COMPLIANCECHANGESTATUS",
        payload: { complaintId: 11, status: "pending" },
      });
    });

    it("shows the server error from the store", () => {
      setup({}, { ComplianceList: { complianceChangeError: "Cannot change status" } });
      openChangeStatus();
      expect(screen.getByText("Cannot change status")).toBeInTheDocument();
    });

    it("on success (200) reloads the list and closes the modal", () => {
      const { store } = setup();
      openChangeStatus();
      updateState(store, buildState({ ComplianceList: { complianceChangeStatus: 200 } }));
      act(() => vi.advanceTimersByTime(500)); // modal exit transition
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_COMPLIANCE_CHANGE_STATUS_CODE" });
      expect(screen.queryByTestId("compliance-list-change-status-btn")).not.toBeInTheDocument();
    });

    it("the close icon closes the modal", () => {
      setup();
      openChangeStatus();
      fireEvent.click(screen.getByTestId("compliance-list-change-status-close-icon"));
      act(() => vi.advanceTimersByTime(500)); // modal exit transition
      expect(screen.queryByTestId("compliance-list-change-status-btn")).not.toBeInTheDocument();
    });
  });

  describe("assign complaint", () => {
    it("opening from the menu loads the staff list", () => {
      const { store } = setup();
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-assign-complaint-action"));
      expect(store.dispatched).toContainEqual({ type: "GETUSERSTAFF", payload: { hostelId: "h1" } });
      expect(screen.getByLabelText("Select a Staff")).toHaveValue("");
    });

    it("opening from '+ Assign' works the same way", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("compliance-list-assign-action"));
      expect(ofType(store, "GETUSERSTAFF")).toHaveLength(1);
      expect(screen.getByTestId("compliance-list-assign-complaint-btn")).toBeInTheDocument();
    });

    it("'+ Assign' does nothing without write permission", () => {
      const { store } = setup({}, { perms: { canWrite: false } });
      fireEvent.click(screen.getByTestId("compliance-list-assign-action"));
      expect(ofType(store, "GETUSERSTAFF")).toHaveLength(0);
    });

    it("no staff picked -> 'Please Select Staff'", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("compliance-list-assign-action"));
      fireEvent.click(screen.getByTestId("compliance-list-assign-complaint-btn"));
      expect(screen.getByText("Please Select Staff")).toBeInTheDocument();
      expect(ofType(store, "COMPLIANCEASSIGN")).toHaveLength(0);
    });

    it("the same staff as before -> 'No Changes Detected'", () => {
      setup({ complaints: { ...complaint, assigneeName: "Arun", assigneeId: 5 } });
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-assign-complaint-action"));
      expect(screen.getByLabelText("Select a Staff")).toHaveValue("5");
      fireEvent.click(screen.getByTestId("compliance-list-assign-complaint-btn"));
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    });

    it("picking a staff dispatches COMPLIANCEASSIGN with their id", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("compliance-list-assign-action"));
      fireEvent.change(screen.getByLabelText("Select a Staff"), { target: { value: "6" } });
      fireEvent.click(screen.getByTestId("compliance-list-assign-complaint-btn"));
      expect(store.dispatched).toContainEqual({
        type: "COMPLIANCEASSIGN",
        payload: { complaintId: 11, userId: 6 },
      });
      expect(screen.getByTestId("compliance-list-assign-complaint-btn")).toBeDisabled();
    });

    it("shows the server error from the store", () => {
      setup({}, { ComplianceList: { complianceAssignChangeError: "Staff inactive" } });
      fireEvent.click(screen.getByTestId("compliance-list-assign-action"));
      expect(screen.getByText("Staff inactive")).toBeInTheDocument();
    });

    it("on success (200) reloads the list and closes the modal", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("compliance-list-assign-action"));
      updateState(store, buildState({ ComplianceList: { complianceAssignChangeStatus: 200 } }));
      act(() => vi.advanceTimersByTime(500)); // modal exit transition
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      expect(store.dispatched).toContainEqual({ type: "CLEAR_COMPLIANCE_CHANGE_ASSIGN" });
      expect(screen.queryByTestId("compliance-list-assign-complaint-btn")).not.toBeInTheDocument();
    });

    it("the close icon closes the modal and clears the assign error", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("compliance-list-assign-action"));
      fireEvent.click(screen.getByTestId("compliance-list-close-assign-icon"));
      act(() => vi.advanceTimersByTime(500)); // modal exit transition
      expect(screen.queryByTestId("compliance-list-assign-complaint-btn")).not.toBeInTheDocument();
      expect(store.dispatched).toContainEqual({ type: "REMOVE_COMPLIANCE_CHANGE_STATUS_ASSIGN_ERROR" });
    });
  });

  describe("delete", () => {
    it("asks for confirmation, then dispatches DELETECOMPLIANCE", () => {
      const { store } = setup();
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-delete-action"));
      expect(screen.getByText("Are you sure you want to delete this Compliance?")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("compliance-list-compliance-delete-btn"));
      expect(store.dispatched).toContainEqual({ type: "DELETECOMPLIANCE", payload: 11 });
      expect(screen.getByTestId("compliance-list-compliance-delete-btn")).toHaveTextContent("Deleting...");
      expect(screen.getByTestId("compliance-list-compliance-delete-btn")).toBeDisabled();
    });

    it("Cancel closes without deleting", () => {
      const { store } = setup();
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-delete-action"));
      fireEvent.click(screen.getByTestId("compliance-list-cancel-btn"));
      act(() => vi.advanceTimersByTime(500)); // modal exit transition
      expect(ofType(store, "DELETECOMPLIANCE")).toHaveLength(0);
      expect(screen.queryByText("Delete Compliance?")).not.toBeInTheDocument();
    });

    it("does nothing without delete permission", () => {
      setup({}, { perms: { canDelete: false } });
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-delete-action"));
      expect(screen.queryByText("Delete Compliance?")).not.toBeInTheDocument();
    });

    it("closes the confirmation when the delete succeeds (200)", () => {
      const { store } = setup();
      openMenu();
      fireEvent.click(screen.getByTestId("compliance-list-delete-action"));
      updateState(store, buildState({ ComplianceList: { statusCodeForDeleteCompliance: 200 } }));
      act(() => vi.advanceTimersByTime(500));
      expect(screen.queryByText("Delete Compliance?")).not.toBeInTheDocument();
    });
  });

  describe("comments", () => {
    const openComments = () => fireEvent.click(screen.getByTestId("compliance-list-action"));

    it("opens the comments modal and loads the complaint view", () => {
      const { store } = setup();
      openComments();
      expect(store.dispatched).toContainEqual({ type: "COMPLAINTSVIEW", payload: 11 });
      expect(screen.getByText("No Comments available")).toBeInTheDocument();
    });

    it("does not open without write permission", () => {
      const { store } = setup({}, { perms: { canWrite: false } });
      openComments();
      expect(ofType(store, "COMPLAINTSVIEW")).toHaveLength(0);
      expect(screen.queryByText("No Comments available")).not.toBeInTheDocument();
    });

    it("lists existing comments", () => {
      setup(
        {},
        {
          ComplianceList: {
            complaintsView: {
              comments: [{ commentText: "Admin", commentAt: "02-11-2026", comment: "On it", initials: "AD" }],
            },
          },
        },
      );
      openComments();
      expect(screen.getByText("On it")).toBeInTheDocument();
      expect(screen.getByText("AD")).toBeInTheDocument();
      expect(screen.getByText("02-11-2026")).toBeInTheDocument();
    });

    it("an empty comment shows 'Please Enter Comments'", () => {
      const { store } = setup();
      openComments();
      fireEvent.change(screen.getByTestId("compliance-list-post-your-reply-here-input"), {
        target: { value: "   " },
      });
      fireEvent.click(screen.getByTestId("compliance-list-add-comment-action"));
      expect(screen.getByText("Please Enter Comments")).toBeInTheDocument();
      expect(ofType(store, "Add_COMPLIANCE_COMMENT")).toHaveLength(0);
    });

    it("typing clears the comment error", () => {
      setup();
      openComments();
      fireEvent.click(screen.getByTestId("compliance-list-add-comment-action"));
      fireEvent.change(screen.getByTestId("compliance-list-post-your-reply-here-input"), {
        target: { value: "a" },
      });
      expect(screen.queryByText("Please Enter Comments")).not.toBeInTheDocument();
    });

    it("sends the comment", () => {
      const { store } = setup();
      openComments();
      fireEvent.change(screen.getByTestId("compliance-list-post-your-reply-here-input"), {
        target: { value: "Fixing today" },
      });
      fireEvent.click(screen.getByTestId("compliance-list-add-comment-action"));
      expect(store.dispatched).toContainEqual({
        type: "Add_COMPLIANCE_COMMENT",
        payload: { complaintId: 11, data: { message: "Fixing today" } },
      });
    });

    it("after a comment is added (201) reloads the list and closes the modal", () => {
      const { store } = setup();
      openComments();
      updateState(store, buildState({ ComplianceList: { statusCodeForAddComplianceComment: 201 } }));
      expect(store.dispatched).toContainEqual({ type: "COMPLIANCE-LIST", payload: { hostelId: "h1" } });
      act(() => vi.advanceTimersByTime(500));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_COMPLIANCE_ADD_COMMENT" });
      expect(screen.queryByTestId("compliance-list-post-your-reply-here-input")).not.toBeInTheDocument();
    });

    it("the close icon closes the modal", () => {
      setup();
      openComments();
      fireEvent.click(screen.getByTestId("compliance-list-close-icon-click-icon"));
      act(() => vi.advanceTimersByTime(500));
      expect(screen.queryByTestId("compliance-list-post-your-reply-here-input")).not.toBeInTheDocument();
    });
  });

  describe("status-code cleanup", () => {
    it("clears the comment-list status after 1s", () => {
      const { store } = setup({}, { ComplianceList: { statusCodeForGetComplianceComment: 200 } });
      act(() => vi.advanceTimersByTime(1000));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_COMPLIANCE_COMENET_LIST" });
    });

    it("clears a network error after 3s", () => {
      const { store } = setup({}, { createAccount: { networkError: "Network error occurred" } });
      act(() => vi.advanceTimersByTime(3000));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    });
  });
});
