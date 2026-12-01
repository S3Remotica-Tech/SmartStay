/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ForgotOtp from "../../../Pages/OthersComponent/ForgotOtp";
import { renderWithStore } from "../../testUtils";

const P = "forgot-otp-form-control-lg-example-input-";

const setup = (props = {}, NewPass = { userId: "u9" }) =>
  renderWithStore(<ForgotOtp show handleModalClose={vi.fn()} Email_Id="x@y.com" {...props} />, {
    preloadedState: { NewPass },
  });

describe("ForgotOtp", () => {
  it("renders six OTP boxes", () => {
    setup();
    expect(screen.getByText("OTP Verification")).toBeInTheDocument();
    for (let i = 0; i < 6; i++) expect(screen.getByTestId(P + i)).toBeInTheDocument();
  });

  it("close icon calls handleModalClose", () => {
    const close = vi.fn();
    setup({ handleModalClose: close });
    fireEvent.click(screen.getByTestId("forgot-otp-modal-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("validates an empty OTP", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("forgot-otp-verify-btn"));
    expect(screen.getByText("Please enter valid otp")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "OTPVERIFYFORGOTPASSWORD")).toBe(false);
  });

  it("dispatches OTPVERIFYFORGOTPASSWORD with the userId and typed OTP", () => {
    const { store } = setup();
    "654321".split("").forEach((d, i) => {
      fireEvent.change(screen.getByTestId(P + i), { target: { value: d } });
    });
    fireEvent.click(screen.getByTestId("forgot-otp-verify-btn"));
    expect(store.dispatched).toContainEqual({
      type: "OTPVERIFYFORGOTPASSWORD",
      payload: { userId: "u9", otp: "654321" },
    });
  });

  it("resends the OTP with the email as payload", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("forgot-otp-resend-otp-btn"));
    expect(store.dispatched).toContainEqual({ type: "OTPSEND", payload: "x@y.com" });
  });

  it("shows the invalid OTP error from the store", () => {
    setup({}, { userId: "u9", otpInvalidError: "Wrong OTP" });
    expect(screen.getByText("Wrong OTP")).toBeInTheDocument();
  });

  it("typing clears the previous error via CLEAR_OTP_INVALID_ERROR", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId(P + 0), { target: { value: "1" } });
    expect(store.dispatched.some((a) => a.type === "CLEAR_OTP_INVALID_ERROR")).toBe(true);
  });
});
