/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

import UserListKyc from "../../../Pages/CustomerFile/UserListKyc";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, users = {}) => {
  const setKycDetailForm = vi.fn();
  const utils = renderWithStore(
    <UserListKyc
      kycdetailsForm
      kycuserDetails={{ ID: "c42" }}
      setKycDetailForm={setKycDetailForm}
      {...props}
    />,
    { preloadedState: { UsersList: { ...users } } },
  );
  return { setKycDetailForm, ...utils };
};

describe("UserListKyc", () => {
  it("renders the form with an empty Aadhar input and no OTP boxes", () => {
    setup();
    expect(screen.getByText("KYC Verify")).toBeInTheDocument();
    expect(screen.getByTestId("user-list-kyc-aadhar-number-input")).toHaveValue("");
    expect(screen.queryByTestId("user-list-kyc-otp-input-0")).not.toBeInTheDocument();
  });

  it("renders nothing when hidden", () => {
    setup({ kycdetailsForm: false });
    expect(screen.queryByText("KYC Verify")).not.toBeInTheDocument();
  });

  it("accepts only digits in the Aadhar number", () => {
    setup();
    const input = screen.getByTestId("user-list-kyc-aadhar-number-input");
    fireEvent.change(input, { target: { value: "1234" } });
    expect(input).toHaveValue("1234");
    fireEvent.change(input, { target: { value: "12ab" } });
    expect(input).toHaveValue("1234");
  });

  it("limits the Aadhar number to 12 digits", () => {
    setup();
    const input = screen.getByTestId("user-list-kyc-aadhar-number-input");
    fireEvent.change(input, { target: { value: "123456789012" } });
    expect(input).toHaveValue("123456789012");
    fireEvent.change(input, { target: { value: "1234567890123" } });
    expect(input).toHaveValue("123456789012");
  });

  it("dispatches KYCVERIFYINGNEW with the customer id on submit", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("user-list-kyc-aadhar-number-input"), {
      target: { value: "123456789012" },
    });
    fireEvent.click(screen.getByTestId("user-list-kyc-submit-btn"));
    expect(store.dispatched).toContainEqual({
      type: "KYCVERIFYINGNEW",
      payload: { customer_id: "c42" },
    });
  });

  it("blocks submit and shows an error when the Aadhar number is empty", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("user-list-kyc-submit-btn"));
    expect(screen.getByText("Please Enter Aadhar Number")).toBeInTheDocument();
    expect(store.dispatched.filter((a) => a.type === "KYCVERIFYINGNEW")).toHaveLength(0);
  });

  it("blocks submit when the Aadhar number is not 12 digits", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("user-list-kyc-aadhar-number-input"), {
      target: { value: "12345" },
    });
    fireEvent.click(screen.getByTestId("user-list-kyc-submit-btn"));
    expect(screen.getByText("Aadhar Number Must Be 12 Digits")).toBeInTheDocument();
    expect(store.dispatched.filter((a) => a.type === "KYCVERIFYINGNEW")).toHaveLength(0);
  });

  it("shows six OTP boxes once the send-OTP call succeeds", () => {
    setup({}, { kycValidateSendOtpSuccess: 200, Kyc_Ref_Id: "ref1" });
    expect(screen.getByText("Enter OTP")).toBeInTheDocument();
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByTestId(`user-list-kyc-otp-input-${i}`)).toHaveValue("");
    }
    expect(screen.queryByTestId("user-list-kyc-otp-input-6")).not.toBeInTheDocument();
  });

  it("does not show OTP boxes for a non-200 send-OTP status", () => {
    setup({}, { kycValidateSendOtpSuccess: 500, Kyc_Ref_Id: "ref1" });
    expect(screen.queryByText("Enter OTP")).not.toBeInTheDocument();
  });

  it("stores typed OTP digits per box", () => {
    setup({}, { kycValidateSendOtpSuccess: 200, Kyc_Ref_Id: "ref1" });
    fireEvent.change(screen.getByTestId("user-list-kyc-otp-input-0"), { target: { value: "7" } });
    expect(screen.getByTestId("user-list-kyc-otp-input-0")).toHaveValue("7");
    expect(screen.getByTestId("user-list-kyc-otp-input-1")).toHaveValue("");
  });

  it("clears a filled OTP box on Backspace", () => {
    setup({}, { kycValidateSendOtpSuccess: 200, Kyc_Ref_Id: "ref1" });
    const box = screen.getByTestId("user-list-kyc-otp-input-2");
    fireEvent.change(box, { target: { value: "5" } });
    fireEvent.keyDown(box, { key: "Backspace" });
    expect(box).toHaveValue("");
  });

  it("closes via the close icon and tells the parent to hide the form", () => {
    const { setKycDetailForm } = setup();
    fireEvent.click(screen.getByTestId("user-list-kyc-closeyc-icon"));
    expect(setKycDetailForm).toHaveBeenCalledWith(false);
  });

  it("closes automatically after a successful OTP verification", () => {
    const { setKycDetailForm } = setup({}, { kycValidateOtpVerifySuccess: 200 });
    expect(setKycDetailForm).toHaveBeenCalledWith(false);
  });

  it("does not close when OTP verification has not succeeded", () => {
    const { setKycDetailForm } = setup({}, { kycValidateOtpVerifySuccess: 0 });
    expect(setKycDetailForm).not.toHaveBeenCalled();
  });
});
