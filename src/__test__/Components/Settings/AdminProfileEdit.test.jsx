/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AdminProfileEdit from "../../../Pages/Settings/AdminProfileEdit";
import { renderWithStore } from "../../testUtils";

const account = {
  firstName: "Ann",
  lastName: "Lee",
  mobileNo: "9876543210",
  mailId: "ann@x.com",
  profilePic: null,
};

const setup = (props = {}, createAccount = {}) =>
  renderWithStore(<AdminProfileEdit show handleClose={vi.fn()} {...props} />, {
    preloadedState: { createAccount: { accountList: account, ...createAccount }, UsersList: {} },
  });

const type = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const save = () => fireEvent.click(screen.getByTestId("admin-profile-edit-save-btn"));

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

describe("AdminProfileEdit", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Edit Profile")).not.toBeInTheDocument();
  });

  it("prefills the form from the account", () => {
    setup();
    expect(screen.getByTestId("admin-profile-edit-first-name-input")).toHaveValue("Ann");
    expect(screen.getByTestId("admin-profile-edit-last-name-input")).toHaveValue("Lee");
    expect(screen.getByTestId("admin-profile-edit-mobile-no-input")).toHaveValue("9876543210");
    expect(screen.getByTestId("admin-profile-edit-email-id-input")).toHaveValue("ann@x.com");
  });

  it("closes from the close icon and cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("admin-profile-edit-close-icon"));
    fireEvent.click(screen.getByTestId("admin-profile-edit-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("validates required fields", () => {
    setup();
    type("admin-profile-edit-first-name-input", " ");
    type("admin-profile-edit-mobile-no-input", "");
    type("admin-profile-edit-email-id-input", "");
    save();
    expect(screen.getByText("Please Enter First Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Mobile Number")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Email")).toBeInTheDocument();
  });

  it("validates mobile length and email format", () => {
    setup();
    type("admin-profile-edit-mobile-no-input", "123");
    type("admin-profile-edit-email-id-input", "bad");
    save();
    expect(screen.getByText("Mobile number must be 10 digits")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
  });

  it("strips non digits and limits the mobile to 10 digits", () => {
    setup();
    const mobile = screen.getByTestId("admin-profile-edit-mobile-no-input");
    type("admin-profile-edit-mobile-no-input", "98a76");
    expect(mobile).toHaveValue("9876");
    type("admin-profile-edit-mobile-no-input", "12345678901");
    expect(mobile).toHaveValue("9876");
  });

  it("rejects an all-zero mobile number", () => {
    setup();
    type("admin-profile-edit-mobile-no-input", "0000000000");
    expect(screen.getByText("Mobile number cannot contain only zeros")).toBeInTheDocument();
  });

  it("reports no changes", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "PROFILE-UPDATE")).toBeUndefined();
  });

  it("dispatches PROFILE-UPDATE with trimmed values and shows loading", () => {
    const { store } = setup();
    type("admin-profile-edit-first-name-input", " Bob ");
    save();
    expect(store.dispatched).toContainEqual({
      type: "PROFILE-UPDATE",
      payload: {
        profilePic: null,
        payloads: { firstName: "Bob", lastName: "Lee", emailId: "ann@x.com", mobile: "9876543210" },
      },
    });
    expect(screen.getByTestId("admin-profile-edit-save-btn")).toBeDisabled();
  });

  it("previews an uploaded image and sends the file", () => {
    const { store } = setup();
    const file = new File(["x"], "me.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("admin-profile-edit-image-upload-file"), { target: { files: [file] } });
    expect(screen.getByAltText("profile")).toHaveAttribute("src", "blob:preview");
    save();
    const action = store.dispatched.find((a) => a.type === "PROFILE-UPDATE");
    expect(action.payload.profilePic).toBe(file);
  });

  it("shows email and mobile API errors", () => {
    setup({}, { profileUpdateEmailError: "Email taken", profileUpdateMobileError: "Mobile taken" });
    expect(screen.getByText("Email taken")).toBeInTheDocument();
    expect(screen.getByText("Mobile taken")).toBeInTheDocument();
  });

  it("closes and refreshes the account on update success", () => {
    const close = vi.fn();
    const { store } = setup({ handleClose: close }, { statuscodeforUpdateprofile: 200 });
    expect(store.dispatched).toContainEqual({ type: "ACCOUNTDETAILS" });
    expect(close).toHaveBeenCalled();
  });
});
