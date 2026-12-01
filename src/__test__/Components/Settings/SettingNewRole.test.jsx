/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { toast } from "react-toastify";
import SettingNewRole from "../../../Pages/Settings/RoleFile/SettingNewRole";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("../../../Pages/Settings/RoleFile/AddRole", () => ({
  default: ({ addRole, editRoleDetails, setShowRole }) => (
    <div data-testid="mock-add-role">
      {addRole ? "creating" : `editing ${editRoleDetails.name}`}
      <button onClick={() => setShowRole(false)}>close-role</button>
    </div>
  ),
}));

const roles = [
  { id: 1, name: "Manager", description: "Runs the PG", userCount: 3, createdAt: "01 Jan 2025", editable: true },
  { id: 2, name: "Owner", description: "", userCount: 0, createdAt: "", editable: false },
];

const setup = ({ perms, hostel = "h1", settings = { statusCodeForRoleList: 200, getsettingRoleList: roles } } = {}) =>
  renderWithStore(<SettingNewRole />, {
    preloadedState: {
      ...permissionState("Role", perms),
      login: { selectedHostel_Id: hostel },
      Settings: settings,
    },
  });

beforeEach(() => vi.clearAllMocks());

describe("SettingNewRole", () => {
  it("loads modules and the role list for the hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "GETMODULES" });
    expect(store.dispatched).toContainEqual({ type: "SETTING_ROLE_LIST", payload: "h1" });
  });

  it("renders the role table with fallbacks", () => {
    setup();
    expect(screen.getByText("Manager")).toBeInTheDocument();
    expect(screen.getByText("Runs the PG")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("01 Jan 2025")).toBeInTheDocument();
    expect(screen.getAllByText("-").length).toBe(2);
  });

  it("shows the empty state with no roles", () => {
    setup({ settings: { statusCodeForRoleList: 200, getsettingRoleList: [] } });
    expect(screen.queryByText("Role Name")).not.toBeInTheDocument();
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("Manager")).not.toBeInTheDocument();
  });

  it("disables Create Role without write permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: true, canDelete: true } });
    expect(screen.getByTestId("setting-new-role-create-role-btn")).toBeDisabled();
  });

  it("opens and closes the create role form", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-new-role-create-role-btn"));
    expect(screen.getByTestId("mock-add-role")).toHaveTextContent("creating");
    fireEvent.click(screen.getByText("close-role"));
    expect(screen.queryByTestId("mock-add-role")).not.toBeInTheDocument();
  });

  it("warns when creating a role without a hostel", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("setting-new-role-create-role-btn"));
    expect(toast.error).toHaveBeenCalled();
    expect(screen.queryByTestId("mock-add-role")).not.toBeInTheDocument();
  });

  it("edits an editable role", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-new-role-show-dots-action-0"));
    fireEvent.click(screen.getByTestId("setting-new-role-edit-action-0"));
    expect(screen.getByTestId("mock-add-role")).toHaveTextContent("editing Manager");
  });

  it("does not offer a menu for non editable roles", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-new-role-show-dots-action-1"));
    expect(screen.queryByTestId("setting-new-role-edit-action-1")).not.toBeInTheDocument();
  });

  it("confirms and dispatches role deletion", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-new-role-show-dots-action-0"));
    fireEvent.click(screen.getByTestId("setting-new-role-delete-action-0"));
    expect(screen.getByText("Delete Role?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setting-new-role-delete-role-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETESETTINGROLEPERMISSION", payload: { id: 1 } });
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("does not edit or delete without permission", () => {
    setup({ perms: { canRead: true, canWrite: true, canUpdate: false, canDelete: false } });
    fireEvent.click(screen.getByTestId("setting-new-role-show-dots-action-0"));
    fireEvent.click(screen.getByTestId("setting-new-role-edit-action-0"));
    fireEvent.click(screen.getByTestId("setting-new-role-delete-action-0"));
    expect(screen.queryByTestId("mock-add-role")).not.toBeInTheDocument();
    expect(screen.queryByText("Delete Role?")).not.toBeInTheDocument();
  });

  it("refreshes the list after a role is deleted", () => {
    const { store } = setup({
      settings: { statusCodeForRoleList: 200, getsettingRoleList: roles, StatusForDeletePermission: 204 },
    });
    const calls = store.dispatched.filter((a) => a.type === "SETTING_ROLE_LIST");
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });
});
