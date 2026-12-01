/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import OtpVerificationModal from "../../../Pages/OthersComponent/OtpVerificationModal";
import { renderWithStore } from "../../testUtils";

vi.mock("universal-cookie", () => ({
  default: class {
    set() {}
  },
}));

const P = "otp-verification-modal-form-control-lg-example-input-";

const setup = (props = {}, login = { userId: "u1" }) =>
  renderWithStore(
    <OtpVerificationModal show handleClose={vi.fn()} Email_Id="a@b.com" {...props} />,
    { preloadedState: { login, NewPass: {} } },
  );

describe("OtpVerificationModal", () => {
  it("renders six OTP boxes", () => {
    setup();
    expect(screen.getByText("OTP Verification")).toBeInTheDocument();
    for (let i = 0; i < 6; i++) expect(screen.getByTestId(P + i)).toBeInTheDocument();
  });

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("OTP Verification")).not.toBeInTheDocument();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("otp-verification-modal-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("validates an empty OTP", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("otp-verification-modal-verify-btn"));
    expect(screen.getByText("Please enter a valid OTP")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "OTPVERIFY")).toBe(false);
  });

  it("moves focus to the next box and dispatches OTPVERIFY with the joined digits", () => {
    const { store } = setup();
    const digits = "123456".split("");
    digits.forEach((d, i) => {
      fireEvent.change(screen.getByTestId(P + i), { target: { value: d } });
    });
    expect(screen.getByTestId(P + 5)).toHaveFocus();
    fireEvent.click(screen.getByTestId("otp-verification-modal-verify-btn"));
    expect(store.dispatched).toContainEqual({
      type: "OTPVERIFY",
      payload: { userId: "u1", otp: "123456" },
    });
  });

  it("backspace on an empty box moves focus back", () => {
    setup();
    fireEvent.keyDown(screen.getByTestId(P + 3), { key: "Backspace" });
    expect(screen.getByTestId(P + 2)).toHaveFocus();
  });

  it("resends the OTP to the given email", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("otp-verification-modal-resend-otp-btn"));
    expect(store.dispatched).toContainEqual({ type: "OTPSEND", payload: { email: "a@b.com" } });
  });

  it("does not resend without an email", () => {
    const { store } = setup({ Email_Id: "" });
    fireEvent.click(screen.getByTestId("otp-verification-modal-resend-otp-btn"));
    expect(store.dispatched.some((a) => a.type === "OTPSEND")).toBe(false);
  });

  it("shows the server OTP error", () => {
    setup({}, { userId: "u1", twoStepOtpError: "Invalid OTP" });
    expect(screen.getByText("Invalid OTP")).toBeInTheDocument();
  });

  it("on verify success dispatches LOGIN-SUCCESS", () => {
    const { store } = setup({}, { userId: "u1", OtpVerifyStatusCode: 200, JWTtokenV2: "t" });
    expect(store.dispatched.some((a) => a.type === "LOGIN-SUCCESS")).toBe(true);
  });
});
