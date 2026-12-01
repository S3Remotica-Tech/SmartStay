/* eslint-env vitest */
import React from "react";
import { describe, it, expect, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import CryptoJS from "crypto-js";
import SettingSecurityPage from "../../../Pages/Settings/SettingSecurityPage";
import { renderWithStore } from "../../testUtils";

const setup = (isEnable = 0, createAccount = {}) =>
  renderWithStore(<SettingSecurityPage />, {
    preloadedState: {
      createAccount: { accountList: [{ user_details: { isEnable } }], ...createAccount },
    },
  });

afterEach(() => localStorage.clear());

describe("SettingSecurityPage", () => {
  it("renders the sections", () => {
    setup();
    expect(screen.getByText("Security")).toBeInTheDocument();
    expect(screen.getByText("Enable Two-factor Authentication")).toBeInTheDocument();
    expect(screen.getByText("Email Setup")).toBeInTheDocument();
    expect(screen.getByText("SMS Setup")).toBeInTheDocument();
  });

  it("reflects the saved 2FA state and disables Save until changed", () => {
    setup(1);
    expect(screen.getByTestId("setting-security-page-custom-switch-check")).toBeChecked();
    expect(screen.getByTestId("setting-security-page-save-changes-btn")).toBeDisabled();
  });

  it("enables Save when toggled and dispatches TWOSTEPVERIFY with the decrypted email", () => {
    localStorage.setItem("loginId", "1");
    localStorage.setItem("emilidd", CryptoJS.AES.encrypt("me@x.com", "abcd").toString());
    const { store } = setup(0);
    fireEvent.click(screen.getByTestId("setting-security-page-custom-switch-check"));
    const save = screen.getByTestId("setting-security-page-save-changes-btn");
    expect(save).toBeEnabled();
    fireEvent.click(save);
    expect(store.dispatched).toContainEqual({
      type: "TWOSTEPVERIFY",
      payload: { emailId: "me@x.com", isEnable: true },
    });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_ERROR" });
  });

  it("Save is disabled again when toggled back", () => {
    setup(0);
    const sw = screen.getByTestId("setting-security-page-custom-switch-check");
    fireEvent.click(sw);
    fireEvent.click(sw);
    expect(screen.getByTestId("setting-security-page-save-changes-btn")).toBeDisabled();
  });

  it("refreshes account details on success", () => {
    const { store } = setup(0, { statusCodeTwo: 200 });
    expect(store.dispatched).toContainEqual({ type: "ACCOUNTDETAILS" });
  });
});
