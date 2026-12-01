/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import VerifyOtp from "../../../Pages/Settings/ResetPin/VerifyOtp";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}) =>
  renderWithStore(<VerifyOtp show handleClose={vi.fn()} onConfirmSuccess={vi.fn()} {...props} />, {
    preloadedState: { createAccount: { accountList: { countryCode: "91", mobileNo: "9876543210" } } },
  });

describe("VerifyOtp", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Verify your Identity")).not.toBeInTheDocument();
  });

  it("shows the masked registered mobile number", () => {
    setup();
    expect(screen.getByText("Verify your Identity")).toBeInTheDocument();
    expect(screen.getByText("+91XXXXXX3210")).toBeInTheDocument();
  });

  it("accepts OTP input", () => {
    setup();
    const input = screen.getByTestId("verify-otp-otp-input");
    fireEvent.change(input, { target: { value: "1234" } });
    expect(input).toHaveValue("1234");
  });

  it("closes from the icon and cancel button", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("verify-otp-close-icon"));
    fireEvent.click(screen.getByTestId("verify-otp-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("reports success when Verify OTP is clicked", () => {
    const ok = vi.fn();
    setup({ onConfirmSuccess: ok });
    fireEvent.click(screen.getByTestId("verify-otp-verify-otp-btn"));
    expect(ok).toHaveBeenCalledWith(true);
  });
});
