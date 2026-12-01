/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import OTPSend from "../../../Components/OtpSend";

describe("OTPSend", () => {
  it("renders the email field and button", () => {
    renderWithStore(<OTPSend />);
    expect(screen.getByText("Enter your email to receive OTP")).toBeInTheDocument();
    expect(screen.getByTestId("otp-send-send-otp-btn")).toBeInTheDocument();
  });

  it("dispatches FORGETPAGE with the typed email", () => {
    const { store } = renderWithStore(<OTPSend />);
    fireEvent.change(screen.getByTestId("otp-send-email-change-input"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByTestId("otp-send-send-otp-btn"));
    expect(store.dispatched).toEqual([{ type: "FORGETPAGE", payload: { email: "a@b.com" } }]);
  });
});
