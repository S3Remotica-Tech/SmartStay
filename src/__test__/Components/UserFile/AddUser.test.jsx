/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AddUser from "../../../Pages/UserFile/AddUser";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", () => ({
  default: ({ options, value, onChange, placeholder }) => (
    <select
      aria-label={placeholder}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

const roles = [
  { id: 1, name: "Manager" },
  { id: 2, name: "Accountant" },
];

const setup = (props = {}, settings = {}, extra = {}) =>
  renderWithStore(
    <AddUser show setAddUserForm={vi.fn()} edit={false} editDetails={undefined} {...props} />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        createAccount: {},
        Settings: { getsettingRoleList: roles, ...settings },
        ...extra,
      },
    },
  );

const type = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const submit = () => fireEvent.click(screen.getByTestId("add-user-submit-btn"));

describe("AddUser", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add Staff")).not.toBeInTheDocument();
  });

  it("loads the role list on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "SETTING_ROLE_LIST", payload: "h1" });
  });

  it("shows Add Staff with the password field", () => {
    setup();
    expect(screen.getByText("Add Staff")).toBeInTheDocument();
    expect(screen.getByTestId("add-user-password-input")).toBeInTheDocument();
    expect(screen.getByTestId("add-user-submit-btn")).toHaveTextContent("+ Staff");
  });

  it("shows required-field errors", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please Enter Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Email ID")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Mobile Number")).toBeInTheDocument();
    expect(screen.getByText("Please Select Role")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Password")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "ADDSTAFFUSER")).toBe(false);
  });

  it("only accepts letters in the name", () => {
    setup();
    type("add-user-name-input", "Bob1");
    expect(screen.getByTestId("add-user-name-input")).toHaveValue("");
    type("add-user-name-input", "Bob");
    expect(screen.getByTestId("add-user-name-input")).toHaveValue("Bob");
  });

  it("validates email format as the user types", () => {
    setup();
    type("add-user-email-id-input", "bad");
    expect(screen.getByText("Please Enter Email Id")).toBeInTheDocument();
    type("add-user-email-id-input", "A@B.com");
    expect(screen.getByTestId("add-user-email-id-input")).toHaveValue("a@b.com");
    expect(screen.queryByText("Please Enter Email Id")).not.toBeInTheDocument();
  });

  it("validates mobile length while typing", () => {
    setup();
    type("add-user-mobile-no-input", "123");
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    type("add-user-mobile-no-input", "9876543210");
    expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
  });

  it("lists password rule violations", () => {
    setup();
    type("add-user-password-input", "abc");
    expect(screen.getByText("Minimum 8 characters")).toBeInTheDocument();
    expect(screen.getByText("One uppercase letter")).toBeInTheDocument();
    expect(screen.getByText("One number")).toBeInTheDocument();
    expect(screen.getByText("One special character")).toBeInTheDocument();
  });

  it("toggles password visibility", () => {
    setup();
    expect(screen.getByTestId("add-user-password-input")).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByTestId("add-user-show-password-icon"));
    expect(screen.getByTestId("add-user-password-input")).toHaveAttribute("type", "text");
  });

  it("rejects a weak password on submit", () => {
    setup();
    type("add-user-name-input", "Bob");
    type("add-user-email-id-input", "bob@x.com");
    type("add-user-mobile-no-input", "9876543210");
    fireEvent.change(screen.getByLabelText("Select a Role"), { target: { value: "1" } });
    type("add-user-password-input", "abcdefgh");
    submit();
    expect(
      screen.getByText("Password must include a capital letter, a number, and a special character"),
    ).toBeInTheDocument();
  });

  it("dispatches ADDSTAFFUSER with valid data and shows Adding...", () => {
    const { store } = setup();
    type("add-user-name-input", "Bob");
    type("add-user-email-id-input", "bob@x.com");
    type("add-user-mobile-no-input", "9876543210");
    type("add-user-description-input", "desc");
    fireEvent.change(screen.getByLabelText("Select a Role"), { target: { value: "2" } });
    type("add-user-password-input", "Passw0rd!");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "ADDSTAFFUSER",
      payload: {
        hostelId: "h1",
        data: {
          name: "Bob",
          mobile: "9876543210",
          emailId: "bob@x.com",
          roleId: 2,
          description: "desc",
          password: "Passw0rd!",
        },
      },
    });
    expect(screen.getByText("Adding...")).toBeInTheDocument();
    expect(screen.getByTestId("add-user-submit-btn")).toBeDisabled();
  });

  it("prefills the edit form without a password and detects no changes", () => {
    const { store } = setup({
      edit: true,
      editDetails: {
        fullName: "Ann",
        mailId: "ann@x.com",
        mobileNo: "9876543210",
        countryCode: "91",
        roleId: 1,
        description: "d",
        userId: "u1",
      },
    });
    expect(screen.getByText("Edit Staff")).toBeInTheDocument();
    expect(screen.queryByTestId("add-user-password-input")).not.toBeInTheDocument();
    expect(screen.getByTestId("add-user-name-input")).toHaveValue("Ann");
    expect(screen.getByTestId("add-user-submit-btn")).toHaveTextContent("Save Changes");
    submit();
    expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "EDITSTAFFUSER")).toBe(false);
  });

  it("dispatches EDITSTAFFUSER after a change", () => {
    const { store } = setup({
      edit: true,
      editDetails: {
        fullName: "Ann",
        mailId: "ann@x.com",
        mobileNo: "9876543210",
        countryCode: "91",
        roleId: 1,
        description: "d",
        userId: "u1",
      },
    });
    type("add-user-name-input", "Anna");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "EDITSTAFFUSER",
      payload: {
        hostelId: "h1",
        userId: "u1",
        data: { name: "Anna", mobile: "9876543210", emailId: "ann@x.com", role: 1, description: "d" },
      },
    });
    expect(screen.getByText("Saving...")).toBeInTheDocument();
  });

  it("shows server email and phone errors and re-enables submit", () => {
    setup({}, { emailIdError: "Email taken", phoneNumError: "Phone taken" });
    expect(screen.getByText("Email taken")).toBeInTheDocument();
    expect(screen.getByText("Phone taken")).toBeInTheDocument();
    expect(screen.getByTestId("add-user-submit-btn")).toBeEnabled();
  });

  it("closes and clears errors from the close icon", () => {
    const setAddUserForm = vi.fn();
    const { store } = setup({ setAddUserForm });
    fireEvent.click(screen.getByTestId("add-user-close-form-icon"));
    expect(setAddUserForm).toHaveBeenCalledWith(false);
    expect(store.dispatched).toContainEqual({ type: "CLEAR_PHONE_NUM_ERROR" });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_EMAIL_ID_ERROR" });
  });

  it("closes and refreshes the staff list after a successful add", () => {
    const setAddUserForm = vi.fn();
    const { store } = setup({ setAddUserForm }, { StatusForaddSettingUser: 201 });
    expect(setAddUserForm).toHaveBeenCalledWith(false);
    // hostel_Id local state is still "" on the first render, so the refresh is
    // dispatched with an empty hostelId when the success code is already set.
    expect(store.dispatched.some((a) => a.type === "GETUSERSTAFF")).toBe(true);
  });
});
