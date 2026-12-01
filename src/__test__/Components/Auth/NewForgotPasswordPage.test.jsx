/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("../../../Components/NewAuth/AuthPromoCards", () => ({
  ForgotPromoCard: ({ step }) => <div data-testid="forgot-promo" data-step={step} />,
}));

import NewForgotPasswordPage from "../../../Components/NewForgotPasswordPage";

const setup = ({ newPass = {}, createAccount = {} } = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    { NewPass: { userId: 77, ...newPass }, createAccount: { ...createAccount } },
  );
  const patch = (slice, p) => act(() => { store.dispatch({ type: "TEST_PATCH", slice, patch: p }); });
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <NewForgotPasswordPage />
      </MemoryRouter>
    </Provider>,
  );
  const of = (type) => dispatched.filter((a) => a.type === type);
  return { store, dispatched, patch, of, ...utils };
};

const tick = (ms) => act(() => { vi.advanceTimersByTime(ms); });
const emailIn = () => screen.getByTestId("new-forgot-password-page-registered-email-input");
const sendBtn = () => screen.getByTestId("forgot-password-send-code-btn");
const box = (i) => screen.getByTestId(`otp-parts-code-input-${i}`);
const paste = (code) => fireEvent.paste(box(0), { clipboardData: { getData: () => code } });
const verifyBtn = () => screen.getByTestId("otp-verify-btn");
const newPw = () => screen.getByTestId("new-forgot-password-page-new-password-input");
const confirmPw = () => screen.getByTestId("new-forgot-password-page-re-enter-new-password-input");
const resetBtn = () => screen.getByTestId("forgot-password-reset-btn");
const type = (el, v) => fireEvent.change(el, { target: { value: v } });
const promoStep = () => screen.getByTestId("forgot-promo").getAttribute("data-step");

// Walk to the OTP step (email submitted, server says "sent").
const toVerify = (ctx, mail = "me@site.com") => {
  type(emailIn(), mail);
  fireEvent.click(sendBtn());
  ctx.patch("NewPass", { statusCode: 200 });
  ctx.patch("NewPass", { statusCode: undefined });
};
// ...and on to the new-password step.
const toReset = (ctx, extra = {}) => {
  toVerify(ctx);
  paste("123456");
  fireEvent.click(verifyBtn());
  ctx.patch("NewPass", { statusCodeForgotOtp: 200, ...extra });
  tick(700);
};

beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("step 1: request a code", () => {
  it("renders heading, field, button and back link; promo is on step 0", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Forgot password?" })).toBeInTheDocument();
    expect(screen.getByText("Enter your registered email to reset your password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email Address")).toBe(emailIn());
    expect(emailIn()).toHaveAttribute("placeholder", "Enter your registered email");
    expect(sendBtn()).toHaveTextContent("Send verification code");
    expect(sendBtn().className).toContain("opacity-40");
    expect(promoStep()).toBe("0");
  });

  it("trims and lower-cases the email and clears the server error while typing", () => {
    const { of } = setup();
    type(emailIn(), "  Me@Site.COM ");
    expect(emailIn().value).toBe("me@site.com");
    expect(of("CLEAR_EMAIL_ERROR")).toHaveLength(1);
    expect(sendBtn().className).not.toContain("opacity-40");
  });

  it("empty email -> Please Enter Email ID and no API call", () => {
    const { of } = setup();
    fireEvent.click(sendBtn());
    expect(screen.getByText("Please Enter Email ID")).toBeInTheDocument();
    expect(of("OTPSEND")).toHaveLength(0);
  });

  it.each(["abc", "a@b", "a@b.c", "a@@b.com"])("invalid email %s -> validation message", (bad) => {
    const { of } = setup();
    type(emailIn(), bad);
    fireEvent.click(sendBtn());
    expect(screen.getByText("Please Enter Valid Email ID")).toBeInTheDocument();
    expect(of("OTPSEND")).toHaveLength(0);
  });

  it("typing clears the client-side error", () => {
    setup();
    fireEvent.click(sendBtn());
    type(emailIn(), "a");
    expect(screen.queryByText("Please Enter Email ID")).toBeNull();
  });

  it("valid email dispatches OTPSEND with the email and shows the spinner", () => {
    const { of } = setup();
    type(emailIn(), "me@site.com");
    fireEvent.click(sendBtn());
    expect(of("OTPSEND")).toEqual([{ type: "OTPSEND", payload: "me@site.com" }]);
    expect(of("CLEAR_EMAIL_ERROR").length).toBeGreaterThan(0);
    expect(sendBtn()).toBeDisabled();
    expect(sendBtn()).toHaveTextContent("Sending code...");
  });

  it("does not send twice while a request is in flight", () => {
    const { of } = setup();
    type(emailIn(), "me@site.com");
    const form = screen.getByTestId("new-forgot-password-page-send-verification-code-form");
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(of("OTPSEND")).toHaveLength(1);
  });

  it("server emailError string is shown and stops the spinner", () => {
    const { patch } = setup();
    type(emailIn(), "me@site.com");
    fireEvent.click(sendBtn());
    patch("NewPass", { emailError: "Email not registered" });
    expect(screen.getByText("Email not registered")).toBeInTheDocument();
    expect(sendBtn()).toBeEnabled();
    expect(emailIn()).toHaveAttribute("aria-invalid", "true");
  });

  it("server emailError object uses .message, then .error", () => {
    const { patch } = setup();
    patch("NewPass", { emailError: { message: "Msg here" } });
    expect(screen.getByText("Msg here")).toBeInTheDocument();
    patch("NewPass", { emailError: { error: "Err here" } });
    expect(screen.getByText("Err here")).toBeInTheDocument();
  });

  it("Back to sign in goes to the login page", () => {
    setup();
    fireEvent.click(screen.getByTestId("new-forgot-password-page-back-to-sign-in-btn"));
    expect(navigate).toHaveBeenCalledWith("/hostel-management-login");
  });

  it("logo goes home and Book Demo goes to /demo", () => {
    setup();
    fireEvent.click(screen.getByTestId("auth-parts-smartstay-home-btn"));
    expect(navigate).toHaveBeenCalledWith("/");
    fireEvent.click(screen.getAllByTestId("auth-parts-book-demo-btn")[0]);
    expect(navigate).toHaveBeenCalledWith("/demo");
  });

  it("does not turn on laptop density (stays 100%)", () => {
    setup();
    expect(document.documentElement.classList.contains("app-density")).toBe(false);
  });

  it("dispatches cleanup actions on unmount", () => {
    const { unmount, of } = setup();
    unmount();
    expect(of("CLEAR_EMAIL_ERROR")).toHaveLength(1);
    expect(of("CLEAR_OTP_INVALID_ERROR")).toHaveLength(1);
    expect(of("REMOVE_FORGOT_CHANGE_ERROR")).toHaveLength(1);
  });
});

describe("step 2: verify the code", () => {
  it("moves to the verification step after the server confirms the send", () => {
    const ctx = setup();
    type(emailIn(), "sriram@gmail.com");
    fireEvent.click(sendBtn());
    ctx.patch("NewPass", { statusCode: 200 });
    expect(screen.getByRole("heading", { name: "Verification code" })).toBeInTheDocument();
    expect(screen.getByText(/We've sent a 6-digit verification code to/)).toBeInTheDocument();
    expect(screen.getByText("sri")).toBeInTheDocument();
    expect(screen.getByText(/\*\*\*@gmail\.com/)).toBeInTheDocument();
    expect(screen.getByText("Enter the 6-digit code")).toBeInTheDocument();
    expect(verifyBtn()).toHaveTextContent("Verify & Create new password");
    expect(ctx.of("CLEAR_OTP_STATUS_CODE")).toHaveLength(1);
    expect(promoStep()).toBe("1");
  });

  it("verify with a full code dispatches OTPVERIFYFORGOTPASSWORD {userId, otp}", () => {
    const ctx = setup();
    toVerify(ctx);
    paste("654321");
    fireEvent.click(verifyBtn());
    expect(ctx.of("OTPVERIFYFORGOTPASSWORD")).toEqual([
      { type: "OTPVERIFYFORGOTPASSWORD", payload: { userId: 77, otp: "654321" } },
    ]);
    expect(ctx.of("CLEAR_OTP_INVALID_ERROR").length).toBeGreaterThan(0);
    expect(verifyBtn()).toHaveTextContent("Verifying...");
    expect(verifyBtn()).toBeDisabled();
  });

  it("an incomplete code is not submitted", () => {
    const ctx = setup();
    toVerify(ctx);
    paste("123");
    fireEvent.click(verifyBtn());
    expect(ctx.of("OTPVERIFYFORGOTPASSWORD")).toHaveLength(0);
  });

  it("success shows Code verified, clears the status code, then moves to the reset step after 700ms", () => {
    const ctx = setup();
    toVerify(ctx);
    paste("123456");
    fireEvent.click(verifyBtn());
    ctx.patch("NewPass", { statusCodeForgotOtp: 200 });
    expect(screen.getByRole("status")).toHaveTextContent("Code verified");
    expect(ctx.of("REMOVE_OTPVERIFY_FORGOT_PASSWORD_STATUSCODE")).toHaveLength(1);
    tick(699);
    expect(screen.queryByRole("heading", { name: "Create new password" })).toBeNull();
    tick(1);
    expect(screen.getByRole("heading", { name: "Create new password" })).toBeInTheDocument();
    expect(promoStep()).toBe("2");
  });

  it("invalid OTP (string) shows the server message and re-enables input", () => {
    const ctx = setup();
    toVerify(ctx);
    paste("123456");
    fireEvent.click(verifyBtn());
    ctx.patch("NewPass", { otpInvalidError: "Invalid OTP" });
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid OTP");
    expect(verifyBtn()).toBeEnabled();
    expect(box(0)).toBeEnabled();
  });

  it("invalid OTP without a usable message falls back to the default text", () => {
    const ctx = setup();
    toVerify(ctx);
    ctx.patch("NewPass", { otpInvalidError: {} });
    expect(screen.getByRole("alert")).toHaveTextContent("Incorrect code. Please try again.");
  });

  it("editing the code after an error clears the error and dispatches CLEAR_OTP_INVALID_ERROR", () => {
    const ctx = setup();
    toVerify(ctx);
    ctx.patch("NewPass", { otpInvalidError: "Invalid OTP" });
    const before = ctx.of("CLEAR_OTP_INVALID_ERROR").length;
    paste("1");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(ctx.of("CLEAR_OTP_INVALID_ERROR")).toHaveLength(before + 1);
  });

  it("editing the code without an error does not dispatch a clear", () => {
    const ctx = setup();
    toVerify(ctx);
    const before = ctx.of("CLEAR_OTP_INVALID_ERROR").length;
    paste("1");
    expect(ctx.of("CLEAR_OTP_INVALID_ERROR")).toHaveLength(before);
  });

  it("Resend OTP appears after 30s, re-dispatches OTPSEND and clears the boxes on success", () => {
    const ctx = setup();
    toVerify(ctx, "me@site.com");
    paste("123");
    expect(box(0).value).toBe("1");
    expect(screen.queryByTestId("otp-parts-resend-otp-btn")).toBeNull();
    for (let i = 0; i < 30; i++) tick(1000);
    fireEvent.click(screen.getByTestId("otp-parts-resend-otp-btn"));
    expect(ctx.of("OTPSEND")).toHaveLength(2);
    expect(ctx.of("OTPSEND")[1].payload).toBe("me@site.com");
    expect(screen.getByTestId("otp-parts-resend-otp-btn")).toBeDisabled();
    ctx.patch("NewPass", { statusCode: 200 });
    // still on the verify step, code cleared, timer restarted
    expect(screen.getByRole("heading", { name: "Verification code" })).toBeInTheDocument();
    expect(box(0).value).toBe("");
    expect(screen.getByText("Resend code in 00:30")).toBeInTheDocument();
  });

  it("emailError while resending shows an error under the boxes (with fallback text)", () => {
    const ctx = setup();
    toVerify(ctx);
    ctx.patch("NewPass", { emailError: { foo: 1 } });
    expect(screen.getByRole("alert")).toHaveTextContent("Could not resend the code");
    ctx.patch("NewPass", { emailError: "Too many requests" });
    expect(screen.getByRole("alert")).toHaveTextContent("Too many requests");
  });

  it("Change email address returns to step 1 and clears the OTP error", () => {
    const ctx = setup();
    toVerify(ctx);
    const before = ctx.of("CLEAR_OTP_INVALID_ERROR").length;
    fireEvent.click(screen.getByTestId("otp-parts-change-contact-btn"));
    expect(screen.getByRole("heading", { name: "Forgot password?" })).toBeInTheDocument();
    expect(ctx.of("CLEAR_OTP_INVALID_ERROR")).toHaveLength(before + 1);
    expect(emailIn().value).toBe("me@site.com");
    expect(promoStep()).toBe("0");
  });

  it("a second send after changing email goes back to verify", () => {
    const ctx = setup();
    toVerify(ctx);
    fireEvent.click(screen.getByTestId("otp-parts-change-contact-btn"));
    type(emailIn(), "other@site.com");
    fireEvent.click(sendBtn());
    ctx.patch("NewPass", { statusCode: 200 });
    expect(screen.getByRole("heading", { name: "Verification code" })).toBeInTheDocument();
    expect(ctx.of("OTPSEND").at(-1).payload).toBe("other@site.com");
  });

  it("network error shows the banner and releases the verifying spinner", () => {
    const ctx = setup();
    toVerify(ctx);
    paste("123456");
    fireEvent.click(verifyBtn());
    expect(verifyBtn()).toBeDisabled();
    ctx.patch("createAccount", { networkError: "Network Error" });
    expect(screen.getByText("Network Error")).toBeInTheDocument();
    expect(verifyBtn()).toBeEnabled();
  });
});

describe("step 3: create the new password", () => {
  it("renders fields, requirements and a dimmed button", () => {
    const ctx = setup();
    toReset(ctx);
    expect(screen.getByLabelText("New password")).toBe(newPw());
    expect(screen.getByLabelText("Confirm new password")).toBe(confirmPw());
    expect(newPw()).toHaveAttribute("placeholder", "Enter new password");
    expect(confirmPw()).toHaveAttribute("placeholder", "Re-enter new password");
    expect(screen.getByText("Password requirements")).toBeInTheDocument();
    expect(screen.getByText(/At least 8 characters/)).toBeInTheDocument();
    expect(screen.getByText(/One uppercase and one lowercase letter/)).toBeInTheDocument();
    expect(screen.getByText(/One number and one symbol \(@\$!%\*\?&\)/)).toBeInTheDocument();
    expect(resetBtn()).toHaveTextContent("Reset password");
    expect(resetBtn().className).toContain("opacity-40");
  });

  it("live-updates requirement ticks as the password is typed", () => {
    const ctx = setup();
    toReset(ctx);
    const rows = () => screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(rows().every((t) => t.includes("(not yet)"))).toBe(true);
    type(newPw(), "Abcdef1@");
    expect(rows().every((t) => t.includes("(done)"))).toBe(true);
    type(newPw(), "abcdefgh");
    expect(rows()[0]).toContain("(done)");
    expect(rows()[1]).toContain("(not yet)");
    expect(rows()[2]).toContain("(not yet)");
  });

  it("undims the button once the password is valid and a confirmation exists", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abcdef1@");
    expect(resetBtn().className).toContain("opacity-40");
    type(confirmPw(), "x");
    expect(resetBtn().className).not.toContain("opacity-40");
  });

  it("empty submit shows both errors and does not call the API", () => {
    const ctx = setup();
    toReset(ctx);
    fireEvent.click(resetBtn());
    expect(screen.getByText("Password must meet the requirements below")).toBeInTheDocument();
    expect(screen.getByText("Please re-enter your new password")).toBeInTheDocument();
    expect(ctx.of("FORGETPAGE")).toHaveLength(0);
    expect(ctx.of("REMOVE_FORGOT_CHANGE_ERROR").length).toBeGreaterThan(0);
  });

  it("password with spaces -> spaces message", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abc def1@");
    type(confirmPw(), "Abc def1@");
    fireEvent.click(resetBtn());
    expect(screen.getByText("Password cannot contain spaces.")).toBeInTheDocument();
    expect(ctx.of("FORGETPAGE")).toHaveLength(0);
  });

  it("weak password -> requirements message", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "weak");
    type(confirmPw(), "weak");
    fireEvent.click(resetBtn());
    expect(screen.getByText("Password must meet the requirements below")).toBeInTheDocument();
    expect(screen.queryByText("Passwords don't match")).toBeNull();
  });

  it("mismatching confirmation -> Passwords don't match", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abcdef1@");
    type(confirmPw(), "Abcdef1#");
    fireEvent.click(resetBtn());
    expect(screen.getByText("Passwords don't match")).toBeInTheDocument();
    expect(ctx.of("FORGETPAGE")).toHaveLength(0);
  });

  it("typing clears the field errors and the server error", () => {
    const ctx = setup();
    toReset(ctx);
    fireEvent.click(resetBtn());
    const before = ctx.of("REMOVE_FORGOT_CHANGE_ERROR").length;
    type(newPw(), "A");
    type(confirmPw(), "A");
    expect(screen.queryByText("Password must meet the requirements below")).toBeNull();
    expect(screen.queryByText("Please re-enter your new password")).toBeNull();
    expect(ctx.of("REMOVE_FORGOT_CHANGE_ERROR")).toHaveLength(before + 1);
  });

  it("valid submit dispatches FORGETPAGE using the Otp stored by the saga when present", () => {
    const ctx = setup();
    toReset(ctx, { Otp: "999999" });
    type(newPw(), "Abcdef1@");
    type(confirmPw(), "Abcdef1@");
    fireEvent.click(resetBtn());
    expect(ctx.of("FORGETPAGE")).toEqual([
      { type: "FORGETPAGE", payload: { password: "Abcdef1@", userId: 77, otp: "999999" } },
    ]);
    expect(resetBtn()).toBeDisabled();
    expect(resetBtn()).toHaveTextContent("Saving...");
  });

  it("falls back to the code the user typed when the store has no Otp", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abcdef1@");
    type(confirmPw(), "Abcdef1@");
    fireEvent.click(resetBtn());
    expect(ctx.of("FORGETPAGE")[0].payload.otp).toBe("123456");
  });

  it("does not submit twice while saving", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abcdef1@");
    type(confirmPw(), "Abcdef1@");
    const form = screen.getByTestId("new-forgot-password-page-password-requirements-at-least-form");
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(ctx.of("FORGETPAGE")).toHaveLength(1);
  });

  it("show/hide toggles work independently for both password fields", () => {
    const ctx = setup();
    toReset(ctx);
    expect(screen.queryByTestId("auth-parts-toggle-btn")).toBeNull();
    type(newPw(), "abc");
    type(confirmPw(), "abc");
    const toggles = screen.getAllByTestId("auth-parts-toggle-btn");
    expect(toggles).toHaveLength(2);
    fireEvent.click(toggles[0]);
    expect(newPw()).toHaveAttribute("type", "text");
    expect(confirmPw()).toHaveAttribute("type", "password");
    fireEvent.click(screen.getAllByTestId("auth-parts-toggle-btn")[1]);
    expect(confirmPw()).toHaveAttribute("type", "text");
    fireEvent.click(screen.getAllByTestId("auth-parts-toggle-btn")[0]);
    expect(newPw()).toHaveAttribute("type", "password");
  });

  it("success status navigates to login after 1s and clears the status code", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abcdef1@");
    type(confirmPw(), "Abcdef1@");
    fireEvent.click(resetBtn());
    ctx.patch("NewPass", { status_codes: 200 });
    expect(navigate).not.toHaveBeenCalled();
    tick(1000);
    expect(ctx.of("CLEAR_NEW_PASSWORD_STATUS_CODE")).toHaveLength(1);
    expect(navigate).toHaveBeenCalledWith("/hostel-management-login");
    expect(resetBtn()).toBeEnabled();
  });

  it("server reset error string is shown and stops the spinner", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abcdef1@");
    type(confirmPw(), "Abcdef1@");
    fireEvent.click(resetBtn());
    ctx.patch("NewPass", { forgotPasswordError: "Cannot reuse old password" });
    expect(screen.getByText("Cannot reuse old password")).toBeInTheDocument();
    expect(resetBtn()).toBeEnabled();
  });

  it("server reset error object uses .message", () => {
    const ctx = setup();
    toReset(ctx);
    ctx.patch("NewPass", { forgotPasswordError: { message: "Session expired" } });
    expect(screen.getByText("Session expired")).toBeInTheDocument();
  });

  it("network error shows the banner and stops saving", () => {
    const ctx = setup();
    toReset(ctx);
    type(newPw(), "Abcdef1@");
    type(confirmPw(), "Abcdef1@");
    fireEvent.click(resetBtn());
    ctx.patch("createAccount", { networkError: "Offline" });
    expect(screen.getByText("Offline")).toBeInTheDocument();
    expect(resetBtn()).toBeEnabled();
  });

  it("network error also releases the sending spinner on step 1", () => {
    const ctx = setup();
    type(emailIn(), "me@site.com");
    fireEvent.click(sendBtn());
    ctx.patch("createAccount", { networkError: "Offline" });
    expect(sendBtn()).toBeEnabled();
  });
});
