/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { toast } from "react-toastify";
import SettingUserNew from "../../../Pages/Settings/SettingUserNew";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("../../../Pages/UserFile/AddUser", () => ({
  default: ({ handleClose, edit, editDetails }) => (
    <div data-testid="mock-add-user">
      {edit ? `editing ${editDetails.fullName}` : "adding"}
      <button onClick={handleClose}>close-add-user</button>
    </div>
  ),
}));

const staff = [
  { userId: "u1", fullName: "Ravi K", mailId: "ravi@x.com", countryCode: 91, mobileNo: "9999999999", roleName: "Manager" },
  { userId: "u2", fullName: "Sita M", mailId: "sita@x.com", countryCode: 91, mobileNo: "8888888888", roleName: "Cook" },
];

const setup = ({ perms, hostel = "h1", settings = { StatusForaddSettingStaffList: 200, addSettingStaffList: staff }, invoice = {} } = {}) =>
  renderWithStore(<SettingUserNew />, {
    preloadedState: {
      ...permissionState("User", perms),
      login: { selectedHostel_Id: hostel },
      Settings: settings,
      InvoiceList: invoice,
      UsersList: { ...permissionState("User", perms).UsersList },
    },
  });

beforeEach(() => vi.clearAllMocks());

describe("SettingUserNew", () => {
  it("requests staff for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "GETUSERSTAFF", payload: { hostelId: "h1" } });
  });

  it("renders the staff table", () => {
    setup();
    expect(screen.getByText("Ravi K")).toBeInTheDocument();
    expect(screen.getByText("ravi@x.com")).toBeInTheDocument();
    expect(screen.getByText("+91 9999999999")).toBeInTheDocument();
    expect(screen.getByText("Cook")).toBeInTheDocument();
  });

  it("shows the empty state when the list is empty", () => {
    setup({ settings: { StatusForNoStaffList: 204, addSettingStaffList: [] } });
    expect(screen.queryByText("Staff Name")).not.toBeInTheDocument();
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("Ravi K")).not.toBeInTheDocument();
  });

  it("disables + Staff without write permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: true, canDelete: true } });
    expect(screen.getByTestId("setting-user-new-staff-btn")).toBeDisabled();
  });

  it("opens the add user form", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-user-new-staff-btn"));
    expect(screen.getByTestId("mock-add-user")).toHaveTextContent("adding");
    fireEvent.click(screen.getByText("close-add-user"));
    expect(screen.queryByTestId("mock-add-user")).not.toBeInTheDocument();
  });

  it("warns when adding a user without a hostel", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("setting-user-new-staff-btn"));
    expect(toast.error).toHaveBeenCalled();
    expect(screen.queryByTestId("mock-add-user")).not.toBeInTheDocument();
  });

  it("edits a staff member", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-user-new-dots-click-action-1"));
    fireEvent.click(screen.getByTestId("setting-user-new-edit-action-1"));
    expect(screen.getByTestId("mock-add-user")).toHaveTextContent("editing Sita M");
  });

  it("confirms and dispatches delete", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-user-new-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-user-new-delete-action-0"));
    fireEvent.click(screen.getByTestId("delete-staff-delete-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETEUSER", payload: { userId: "u1", hostelId: "h1" } });
  });

  it("does not edit or delete without permission", () => {
    setup({ perms: { canRead: true, canWrite: true, canUpdate: false, canDelete: false } });
    fireEvent.click(screen.getByTestId("setting-user-new-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-user-new-edit-action-0"));
    // The menu rows sit inside the dots button, so the click also toggles the menu closed.
    fireEvent.click(screen.getByTestId("setting-user-new-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-user-new-delete-action-0"));
    expect(screen.queryByTestId("mock-add-user")).not.toBeInTheDocument();
    expect(screen.queryByText("Delete Staff ?")).not.toBeInTheDocument();
  });

  it("clears the staff list status after loading", () => {
    vi.useFakeTimers();
    const { store } = setup();
    vi.advanceTimersByTime(300);
    expect(store.dispatched).toContainEqual({ type: "CLEAR_USER_STAFF_LIST" });
    vi.useRealTimers();
  });
});
