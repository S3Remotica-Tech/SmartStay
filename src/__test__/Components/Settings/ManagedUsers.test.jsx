/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ManagedUsers from "../../../Pages/Settings/ManagedUsers";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("../../../Pages/UserFile/AddUser", () => ({
  default: ({ handleClose, edit, editDetails }) => (
    <div data-testid="mock-add-user">
      {edit ? `editing ${editDetails.firstName}` : "adding"}
      <button onClick={handleClose}>close-add-user</button>
    </div>
  ),
}));

const staff = [
  {
    userId: "u1",
    firstName: "Ravi",
    lastName: "K",
    roleName: "Manager",
    mailId: "ravi@x.com",
    countryCode: 91,
    mobileNo: "9999999999",
    description: "",
  },
  {
    userId: "u2",
    firstName: "Sita",
    lastName: "M",
    roleName: "Cook",
    mailId: "sita@x.com",
    countryCode: 91,
    mobileNo: "8888888888",
    description: "Night shift",
  },
];

const setup = ({ list = staff, perms, hostel = "h1", invoice = {} } = {}) =>
  renderWithStore(<ManagedUsers />, {
    preloadedState: {
      ...permissionState("User", perms),
      login: { selectedHostel_Id: hostel },
      Settings: { addSettingStaffList: list },
      InvoiceList: invoice,
      UserList: {},
    },
  });

describe("ManagedUsers", () => {
  it("requests staff for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "GETUSERSTAFF", payload: { hostelId: "h1" } });
  });

  it("does not request staff without a hostel", () => {
    const { store } = setup({ hostel: "" });
    expect(store.dispatched.find((a) => a.type === "GETUSERSTAFF")).toBeUndefined();
  });

  it("renders staff rows", () => {
    setup();
    expect(screen.getByText("Ravi K")).toBeInTheDocument();
    expect(screen.getByText("Manager")).toBeInTheDocument();
    expect(screen.getByText("ravi@x.com")).toBeInTheDocument();
    expect(screen.getByText("+ 91 9999999999")).toBeInTheDocument();
    expect(screen.getByText("Night shift")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("shows the empty state when there is no staff", () => {
    setup({ list: [] });
    expect(screen.queryByText("USER NAME")).not.toBeInTheDocument();
    expect(screen.getByText(/Staff/)).toBeInTheDocument();
  });

  it("opens the edit form for a row", () => {
    setup();
    fireEvent.click(screen.getByTestId("managed-users-dots-click-icon-1"));
    fireEvent.click(screen.getByTestId("managed-users-edit-action-1"));
    expect(screen.getByTestId("mock-add-user")).toHaveTextContent("editing Sita");
    fireEvent.click(screen.getByText("close-add-user"));
    expect(screen.queryByTestId("mock-add-user")).not.toBeInTheDocument();
  });

  it("opens the delete confirmation and dispatches DELETEUSER", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("managed-users-dots-click-icon-0"));
    fireEvent.click(screen.getByTestId("managed-users-delete-action-0"));
    expect(screen.getByText("Delete Staff ?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("delete-staff-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETEUSER",
      payload: { userId: "u1", hostelId: "h1" },
    });
  });

  it("blocks edit and delete without permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: false, canDelete: false } });
    fireEvent.click(screen.getByTestId("managed-users-dots-click-icon-0"));
    fireEvent.click(screen.getByTestId("managed-users-edit-action-0"));
    expect(screen.queryByTestId("mock-add-user")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("managed-users-delete-action-0"));
    expect(screen.queryByText("Delete Staff ?")).not.toBeInTheDocument();
  });

  it("refreshes staff after a successful delete", () => {
    const { store } = setup({ invoice: { deleteUserSuccessStatusCode: 200 } });
    const calls = store.dispatched.filter((a) => a.type === "GETUSERSTAFF");
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });
});
