/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AdminChangePassword from "../../../Pages/Settings/AdminChangePassword";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, createAccount = {}) =>
  renderWithStore(<AdminChangePassword show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      createAccount: { accountList: { firstName: "Ann", lastName: "Lee" }, ...createAccount },
      UsersList: {},
    },
  });

const type = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const fill = (cur, nw, conf) => {
  type("admin-change-password-current-password-input", cur);
  type("admin-change-password-new-password-input", nw);
  type("admin-change-password-confirm-password-input", conf);
};
const save = () => fireEvent.click(screen.getByTestId("admin-change-password-save-changes-btn"));

describe("AdminChangePassword", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText(/Reset Password for/)).not.toBeInTheDocument();
  });

  it("shows the account name in the heading", () => {
    setup();
    expect(screen.getByText("Reset Password for Ann Lee")).toBeInTheDocument();
  });

  it("calls handleClose on cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("admin-change-password-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("requires all fields", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("Please Enter Current Password")).toBeInTheDocument();
    expect(screen.getByText("Please Enter New Password")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Confirm Password")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "PASSWORD_UPDATE")).toBeUndefined();
  });

  it("rejects weak new passwords", () => {
    setup();
    fill("old", "weak", "weak");
    save();
    expect(screen.getByText(/Password must be 8\+ characters/)).toBeInTheDocument();
  });

  it("rejects mismatched confirmation", () => {
    setup();
    fill("old", "Strong@123", "Strong@124");
    save();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
  });

  it("clears a field error when typing", () => {
    setup();
    save();
    type("admin-change-password-current-password-input", "x");
    expect(screen.queryByText("Please Enter Current Password")).not.toBeInTheDocument();
  });

  it("toggles password visibility", () => {
    setup();
    const input = screen.getByTestId("admin-change-password-new-password-input");
    expect(input).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByTestId("admin-change-password-show-new-icon-2"));
    expect(input).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByTestId("admin-change-password-show-new-icon"));
    expect(input).toHaveAttribute("type", "password");
  });

  it("dispatches PASSWORD_UPDATE and disables Save while loading", () => {
    const { store } = setup();
    fill("old", "Strong@123", "Strong@123");
    save();
    expect(store.dispatched).toContainEqual({
      type: "PASSWORD_UPDATE",
      payload: { currentPassword: "old", newPassword: "Strong@123", confirmPassword: "Strong@123" },
    });
    expect(screen.getByTestId("admin-change-password-save-changes-btn")).toBeDisabled();
  });

  it("shows the API error from the store", () => {
    setup({}, { passwordUpdateError: "Current password is wrong" });
    expect(screen.getByText("Current password is wrong")).toBeInTheDocument();
  });

  it("logs out and closes on success when the v2 token is present", () => {
    document.cookie = "v2-token=abc";
    const close = vi.fn();
    const { store } = setup({ handleClose: close }, { statusCodeForPasswordUpdateSuccess: 200 });
    expect(store.dispatched).toContainEqual({ type: "LOGOUTADMINSAGA", payload: { source: "WEB" } });
    expect(close).toHaveBeenCalled();
    document.cookie = "v2-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  });

  it("forces LOG_OUT on success when the token cookie is missing", () => {
    document.cookie = "v2-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    const close = vi.fn();
    const { store } = setup({ handleClose: close }, { statusCodeForPasswordUpdateSuccess: 200 });
    expect(store.dispatched).toContainEqual({ type: "LOG_OUT" });
    expect(store.dispatched).toContainEqual({ type: "RESET_ALL" });
    expect(close).not.toHaveBeenCalled();
  });
});
