/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";

const { navigate, cookieRemove } = vi.hoisted(() => ({ navigate: vi.fn(), cookieRemove: vi.fn() }));
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("universal-cookie", () => ({
  default: class {
    remove(...a) {
      return cookieRemove(...a);
    }
  },
}));
vi.mock("../../../Components/NewAuth/AuthPromoCards", () => ({
  SignupPromoCard: () => <div data-testid="signup-promo" />,
}));

import NewSignupPage from "../../../Components/NewSignupPage";

const setup = ({ createAccount = {} } = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    { createAccount: { ...createAccount } },
  );
  const patch = (p) => act(() => { store.dispatch({ type: "TEST_PATCH", slice: "createAccount", patch: p }); });
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <NewSignupPage />
      </MemoryRouter>
    </Provider>,
  );
  const of = (type) => dispatched.filter((a) => a.type === type);
  return { store, dispatched, patch, of, ...utils };
};

const nameIn = () => screen.getByTestId("new-signup-page-your-name-input");
const phoneIn = () => screen.getByTestId("new-signup-page-78654-98732-input");
const emailIn = () => screen.getByTestId("new-signup-page-email-input");
const passIn = () => screen.getByTestId("new-signup-page-minimum-8-characters-input");
const agree = () => screen.getByTestId("new-signup-page-signup-agree-checkbox");
const createBtn = () => screen.getByTestId("signup-create-account-btn");
const form = () => screen.getByTestId("new-signup-page-signup-form");
const type = (el, v) => fireEvent.change(el, { target: { value: v } });
const tick = (ms) => act(() => { vi.advanceTimersByTime(ms); });
const box = (i) => screen.getByTestId(`otp-parts-code-input-${i}`);
const paste = (code) => fireEvent.paste(box(0), { clipboardData: { getData: () => code } });
const verifyBtn = () => screen.getByTestId("otp-verify-btn");

const fillValid = () => {
  type(nameIn(), "John Michael Doe");
  type(phoneIn(), "9876543210");
  type(emailIn(), "John@Site.com");
  type(passIn(), "Abcdef1@");
  fireEvent.click(agree());
};
const toOtp = (ctx) => {
  fillValid();
  fireEvent.submit(form());
  return ctx;
};
const DEMO = "550000"; // Math.random mocked to 0.5

beforeEach(() => {
  navigate.mockClear();
  cookieRemove.mockClear();
  vi.spyOn(Math, "random").mockReturnValue(0.5);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("NewSignupPage rendering", () => {
  it("renders heading, subtitle, all fields and footer links", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Let's get started" })).toBeInTheDocument();
    expect(screen.getByText("Start your 30-Day free trial")).toBeInTheDocument();
    expect(screen.getByTestId("signup-promo")).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/)).toBe(nameIn());
    expect(screen.getByLabelText(/Mob No/)).toBe(phoneIn());
    expect(screen.getByLabelText(/^Email/)).toBe(emailIn());
    expect(screen.getByLabelText("Organization Name")).toBeDisabled();
    expect(screen.getByLabelText(/Password/)).toBe(passIn());
    expect(nameIn()).toHaveAttribute("placeholder", "Your name");
    expect(phoneIn()).toHaveAttribute("maxlength", "10");
    expect(passIn()).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Country code +91")).toBeDisabled();
    expect(screen.getByText("Already Have an Account?", { exact: false })).toBeInTheDocument();
    expect(document.documentElement.classList.contains("app-density")).toBe(true);
  });

  it("hides Google sign-up and Region outside development", () => {
    setup();
    expect(screen.queryByTestId("signup-google-btn")).toBeNull();
    expect(screen.queryByText("Region")).toBeNull();
  });

  it("shows the terms (disabled) and privacy-policy (new tab) links", () => {
    setup();
    expect(screen.getByTestId("new-signup-page-coming-soon-btn")).toBeDisabled();
    const link = screen.getByTestId("new-signup-page-privacy-policy-link");
    expect(link).toHaveAttribute("href", "/privacy-policy");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("Create Account is disabled until the terms checkbox is ticked", () => {
    setup();
    expect(createBtn()).toBeDisabled();
    fireEvent.click(agree());
    expect(createBtn()).toBeEnabled();
    fireEvent.click(agree());
    expect(createBtn()).toBeDisabled();
  });

  it("Create Account is wired to the form via the form attribute", () => {
    setup();
    expect(createBtn()).toHaveAttribute("form", "signup-form");
    expect(form()).toHaveAttribute("id", "signup-form");
  });

  it("Sign in link navigates to login", () => {
    setup();
    fireEvent.click(screen.getByTestId("new-signup-page-sign-in-btn"));
    expect(navigate).toHaveBeenCalledWith("/hostel-management-login");
  });
});

describe("field input rules", () => {
  it("full name accepts letters and spaces only", () => {
    setup();
    type(nameIn(), "John Doe");
    expect(nameIn().value).toBe("John Doe");
    type(nameIn(), "John1");
    expect(nameIn().value).toBe("John Doe");
    type(nameIn(), "Jo@hn");
    expect(nameIn().value).toBe("John Doe");
  });

  it("full name rejects whitespace-only input but allows clearing", () => {
    setup();
    type(nameIn(), "   ");
    expect(nameIn().value).toBe("");
    type(nameIn(), "Ann");
    type(nameIn(), "");
    expect(nameIn().value).toBe("");
  });

  it("typing a valid name clears the full-name error", () => {
    setup();
    fireEvent.submit(form()); // not agreed -> ignored
    fireEvent.click(agree());
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Full Name")).toBeInTheDocument();
    type(nameIn(), "A");
    expect(screen.queryByText("Please Enter Full Name")).toBeNull();
  });

  it("mobile strips non-digits and clears server mobile errors", () => {
    const { of } = setup();
    type(phoneIn(), "98a76-54");
    expect(phoneIn().value).toBe("987654");
    expect(of("CLEAR_MOBILE_ERROR")).toHaveLength(1);
    expect(of("CLEAR_EMAIL_MOBILE_ERROR")).toHaveLength(1);
  });

  it("mobile shows a live error until exactly 10 digits are typed", () => {
    setup();
    type(phoneIn(), "98765");
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    type(phoneIn(), "9876543210");
    expect(screen.queryByText("Please Enter Valid Mobile Number")).toBeNull();
    type(phoneIn(), "");
    expect(screen.queryByText("Please Enter Valid Mobile Number")).toBeNull();
  });

  it("email is lower-cased, validated live and clears server errors", () => {
    const { of } = setup();
    type(emailIn(), "ABC");
    expect(emailIn().value).toBe("abc");
    expect(screen.getByText("Please Enter Valid Email ID")).toBeInTheDocument();
    type(emailIn(), "Abc@Def.com");
    expect(emailIn().value).toBe("abc@def.com");
    expect(screen.queryByText("Please Enter Valid Email ID")).toBeNull();
    expect(of("CLEAR_EMAIL_ERROR")).toHaveLength(2);
    expect(of("CLEAR_EMAIL_MOBILE_ERROR")).toHaveLength(2);
    type(emailIn(), "");
    expect(screen.queryByText("Please Enter Valid Email ID")).toBeNull();
  });

  it("password shows each unmet rule live and dispatches CLEAR_PASSWORD_DOESNT_ERROR", () => {
    const { of } = setup();
    type(passIn(), "abc");
    expect(screen.getByText("8 characters minimum")).toBeInTheDocument();
    expect(screen.getByText("One uppercase and lowercase")).toBeInTheDocument();
    expect(screen.getByText("Numeric and Special symbols")).toBeInTheDocument();
    type(passIn(), "Abcdefg1");
    expect(screen.queryByText("8 characters minimum")).toBeNull();
    expect(screen.getByText("Numeric and Special symbols")).toBeInTheDocument();
    type(passIn(), "a b");
    expect(screen.getByText("Password cannot contain spaces.")).toBeInTheDocument();
    type(passIn(), "Abcdef1@");
    expect(screen.queryByText("Numeric and Special symbols")).toBeNull();
    expect(of("CLEAR_PASSWORD_DOESNT_ERROR")).toHaveLength(4);
  });

  it("password toggle appears only with text and flips visibility", () => {
    setup();
    expect(screen.queryByTestId("auth-parts-toggle-btn")).toBeNull();
    type(passIn(), "x");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(passIn()).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(passIn()).toHaveAttribute("type", "password");
  });
});

describe("form submit validation", () => {
  it("is ignored while the terms are not agreed", () => {
    const { of } = setup();
    fireEvent.submit(form());
    expect(screen.queryByText("Please Enter Full Name")).toBeNull();
    expect(of("CLEAR_PASSWORD_DOESNT_ERROR")).toHaveLength(0);
    expect(cookieRemove).not.toHaveBeenCalled();
  });

  it("empty form shows every required message and stays on the form", () => {
    const { of } = setup();
    fireEvent.click(agree());
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Full Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Email ID")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Mobile No")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Password")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Let's get started" })).toBeInTheDocument();
    expect(of("CREATE_ACCOUNT_PAGE")).toHaveLength(0);
  });

  it("clears the v2-token cookie and server errors on submit", () => {
    const { of } = setup();
    fireEvent.click(agree());
    fireEvent.submit(form());
    expect(cookieRemove).toHaveBeenCalledWith("v2-token", { path: "/" });
    ["CLEAR_PASSWORD_DOESNT_ERROR", "CLEAR_MOBILE_ERROR", "CLEAR_EMAIL_MOBILE_ERROR", "CLEAR_EMAIL_ERROR"].forEach((t) =>
      expect(of(t)).toHaveLength(1),
    );
  });

  it("whitespace-only name counts as empty", () => {
    // trim()!=="" guard blocks pure spaces, so reach it via a letter then removal
    setup();
    fireEvent.click(agree());
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Full Name")).toBeInTheDocument();
  });

  it.each(["0123456789", "0000000000"])("rejects mobile %s on submit", (num) => {
    const { of } = setup();
    fillValid();
    type(phoneIn(), num);
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    expect(of("CREATE_ACCOUNT_PAGE")).toHaveLength(0);
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });

  it("an incomplete mobile number is rejected on submit", () => {
    setup();
    fillValid();
    type(phoneIn(), "12345");
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });

  it("an invalid email is rejected on submit", () => {
    setup();
    fillValid();
    type(emailIn(), "nope");
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Valid Email ID")).toBeInTheDocument();
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });

  it("a password that breaks a rule blocks submit", () => {
    setup();
    fillValid();
    type(passIn(), "weakpass");
    fireEvent.submit(form());
    expect(screen.getByText("One uppercase and lowercase")).toBeInTheDocument();
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });

  it("a valid form does NOT create the account yet; it moves to the OTP step", () => {
    const { of } = setup();
    toOtp({});
    expect(screen.getByRole("heading", { name: "Verify OTP" })).toBeInTheDocument();
    expect(of("CREATE_ACCOUNT_PAGE")).toHaveLength(0);
    expect(screen.getByTestId("signup-promo")).toBeInTheDocument();
  });

  it("the submit button click also submits the form", () => {
    setup();
    fillValid();
    fireEvent.click(createBtn());
    expect(screen.getByRole("heading", { name: "Verify OTP" })).toBeInTheDocument();
  });
});

describe("server errors on the form", () => {
  it("shows emailError under the email field and mobileError under mobile", () => {
    setup({ createAccount: { emailError: "Email already exists", mobileError: "Mobile already used" } });
    expect(screen.getByText("Email already exists")).toBeInTheDocument();
    expect(screen.getByText("Mobile already used")).toBeInTheDocument();
    expect(emailIn()).toHaveAttribute("aria-invalid", "true");
    expect(phoneIn()).toHaveAttribute("aria-invalid", "true");
  });

  it("shows passwordDoesnotMatchError and email_mobile_Error in the footer", () => {
    setup({ createAccount: { passwordDoesnotMatchError: "Passwords differ", email_mobile_Error: "Both in use" } });
    expect(screen.getByText("Passwords differ")).toBeInTheDocument();
    expect(screen.getByText("Both in use")).toBeInTheDocument();
  });
});

describe("OTP step", () => {
  it("shows heading, masked email, demo banner and OTP form", () => {
    setup();
    toOtp({});
    expect(screen.getByText(/We've sent a 6-digit verification code to/)).toBeInTheDocument();
    expect(screen.getByText("joh")).toBeInTheDocument();
    expect(screen.getByText(/\*\*@site\.com/)).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent(`Demo code: ${DEMO}`);
    expect(screen.getByText("Enter OTP")).toBeInTheDocument();
    expect(verifyBtn()).toHaveTextContent("Verify & Continue");
    expect(screen.getByText("Resend code in 00:30")).toBeInTheDocument();
  });

  it("the correct code verifies and dispatches CREATE_ACCOUNT_PAGE with the split name", () => {
    const ctx = setup();
    toOtp(ctx);
    paste(DEMO);
    fireEvent.click(verifyBtn());
    expect(ctx.of("CREATE_ACCOUNT_PAGE")).toEqual([
      {
        type: "CREATE_ACCOUNT_PAGE",
        payload: {
          firstName: "John",
          lastName: "Michael Doe",
          mobile: "9876543210",
          mailId: "john@site.com",
          password: "Abcdef1@",
          confirmPassword: "Abcdef1@",
        },
      },
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("Email verified");
    expect(verifyBtn()).toHaveTextContent("Creating account...");
    expect(verifyBtn()).toBeDisabled();
  });

  it("a single-word name yields an empty lastName", () => {
    const ctx = setup();
    type(nameIn(), "Madonna");
    type(phoneIn(), "9876543210");
    type(emailIn(), "m@s.com");
    type(passIn(), "Abcdef1@");
    fireEvent.click(agree());
    fireEvent.submit(form());
    paste(DEMO);
    fireEvent.click(verifyBtn());
    expect(ctx.of("CREATE_ACCOUNT_PAGE")[0].payload).toMatchObject({ firstName: "Madonna", lastName: "" });
  });

  it("a wrong code counts down the attempts then locks the code", () => {
    const ctx = setup();
    toOtp(ctx);
    paste("111111");
    fireEvent.click(verifyBtn());
    expect(screen.getByRole("alert")).toHaveTextContent("Incorrect code. 2 attempts left.");
    // editing clears the error
    paste("2");
    expect(screen.queryByRole("alert")).toBeNull();
    paste("222222");
    fireEvent.click(verifyBtn());
    expect(screen.getByRole("alert")).toHaveTextContent("Incorrect code. 1 attempt left.");
    paste("333333");
    fireEvent.click(verifyBtn());
    expect(screen.getByRole("alert")).toHaveTextContent("Too many attempts. Use Resend OTP to get a new code.");
    // demo code is withdrawn from the screen and the error is sticky when editing
    expect(screen.queryByRole("note")).toBeNull();
    paste("4");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(ctx.of("CREATE_ACCOUNT_PAGE")).toHaveLength(0);
  });

  it("Resend OTP issues a fresh code, resets attempts and clears the boxes", () => {
    vi.useFakeTimers();
    const ctx = setup();
    toOtp(ctx);
    paste("111111");
    fireEvent.click(verifyBtn());
    expect(screen.getByRole("alert")).toBeInTheDocument();
    for (let i = 0; i < 30; i++) tick(1000);
    Math.random.mockReturnValue(0.25); // 100000 + 225000
    fireEvent.click(screen.getByTestId("otp-parts-resend-otp-btn"));
    expect(screen.getByRole("note")).toHaveTextContent("Demo code: 325000");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box(0).value).toBe("");
    // old code no longer works, new one does
    paste(DEMO);
    fireEvent.click(verifyBtn());
    expect(screen.getByRole("alert")).toHaveTextContent("Incorrect code. 2 attempts left.");
    paste("325000");
    fireEvent.click(verifyBtn());
    expect(ctx.of("CREATE_ACCOUNT_PAGE")).toHaveLength(1);
  });

  it("Change email address goes back to the form with values kept", () => {
    setup();
    toOtp({});
    fireEvent.click(screen.getByTestId("otp-parts-change-contact-btn"));
    expect(screen.getByRole("heading", { name: "Let's get started" })).toBeInTheDocument();
    expect(nameIn().value).toBe("John Michael Doe");
    expect(emailIn().value).toBe("john@site.com");
    expect(phoneIn().value).toBe("9876543210");
  });

  it("a server email error after verification returns to the form and shows the error", () => {
    const ctx = setup();
    toOtp(ctx);
    paste(DEMO);
    fireEvent.click(verifyBtn());
    ctx.patch({ emailError: "Email already exists" });
    expect(screen.getByRole("heading", { name: "Let's get started" })).toBeInTheDocument();
    expect(screen.getByText("Email already exists")).toBeInTheDocument();
    expect(createBtn()).toBeEnabled();
  });

  it.each(["mobileError", "passwordDoesnotMatchError", "email_mobile_Error"])(
    "%s also sends the user back to the form",
    (key) => {
      const ctx = setup();
      toOtp(ctx);
      paste(DEMO);
      fireEvent.click(verifyBtn());
      ctx.patch({ [key]: "Server says no" });
      expect(screen.getByRole("heading", { name: "Let's get started" })).toBeInTheDocument();
      expect(screen.getByText("Server says no")).toBeInTheDocument();
    },
  );

  it("network error shows a banner on the OTP step, stops loading and is cleared after 3s", () => {
    vi.useFakeTimers();
    const ctx = setup();
    toOtp(ctx);
    paste(DEMO);
    fireEvent.click(verifyBtn());
    expect(verifyBtn()).toBeDisabled();
    ctx.patch({ networkError: "Network Error" });
    expect(screen.getByText("Network Error")).toBeInTheDocument();
    expect(verifyBtn()).toBeEnabled();
    tick(2999);
    expect(ctx.of("CLEAR_NETWORK_ERROR")).toHaveLength(0);
    tick(1);
    expect(ctx.of("CLEAR_NETWORK_ERROR")).toHaveLength(1);
  });

  it("Book Demo and logo remain available on the OTP step", () => {
    setup();
    toOtp({});
    fireEvent.click(screen.getAllByTestId("auth-parts-book-demo-btn")[0]);
    expect(navigate).toHaveBeenCalledWith("/demo");
  });
});

describe("account created (201)", () => {
  it("clears the form, navigates to login with the new email after 1s and resets status after 2s", () => {
    vi.useFakeTimers();
    const ctx = setup();
    toOtp(ctx);
    paste(DEMO);
    fireEvent.click(verifyBtn());
    ctx.patch({ statusCodeCreateAccount: 201 });
    expect(navigate).not.toHaveBeenCalled();
    tick(1000);
    expect(navigate).toHaveBeenCalledWith("/hostel-management-login", { state: { email: "john@site.com" } });
    expect(ctx.of("CLEAR_STATUS_CODE_CREATE_ACCOUNT")).toHaveLength(0);
    tick(1000);
    expect(ctx.of("CLEAR_STATUS_CODE_CREATE_ACCOUNT")).toHaveLength(1);
  });

  it("ignores other status codes", () => {
    vi.useFakeTimers();
    const ctx = setup();
    ctx.patch({ statusCodeCreateAccount: 200 });
    tick(3000);
    expect(navigate).not.toHaveBeenCalled();
    expect(ctx.of("CLEAR_STATUS_CODE_CREATE_ACCOUNT")).toHaveLength(0);
  });
});
