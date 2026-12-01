/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ConfirmIdentity from "../../../Pages/Settings/ResetPin/ConfirmIdentity";
import { renderWithStore } from "../../testUtils";

const account = {
  firstName: "Ann",
  lastName: "Lee",
  roleName: "Admin",
  mailId: "ann@x.com",
  initial: "AL",
};

const setup = (props = {}, acct = account) =>
  renderWithStore(<ConfirmIdentity show handleClose={vi.fn()} onVerifySuccess={vi.fn()} {...props} />, {
    preloadedState: { createAccount: { accountList: acct } },
  });

describe("ConfirmIdentity", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Confirm Your Identity")).not.toBeInTheDocument();
  });

  it("shows the admin details with initials when no photo", () => {
    setup();
    expect(screen.getByText("Ann Lee")).toBeInTheDocument();
    expect(screen.getByText("AL")).toBeInTheDocument();
    expect(screen.getByText(/ann@x.com/)).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("shows the profile picture when present", () => {
    setup({}, { ...account, profilePic: "http://img/x.png" });
    expect(screen.getByAltText("profile")).toHaveAttribute("src", "http://img/x.png");
  });

  it("closes from the icon and cancel button", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("confirm-identity-close-icon"));
    fireEvent.click(screen.getByTestId("confirm-identity-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("accepts a password and continues", () => {
    const ok = vi.fn();
    setup({ onVerifySuccess: ok });
    const input = screen.getByTestId("confirm-identity-admin-password-of-input");
    fireEvent.change(input, { target: { value: "secret" } });
    expect(input).toHaveValue("secret");
    fireEvent.click(screen.getByTestId("confirm-identity-verify-continue-btn"));
    expect(ok).toHaveBeenCalledWith(true);
  });
});
