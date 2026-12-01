/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";

const { navigate, cookieSet } = vi.hoisted(() => ({ navigate: vi.fn(), cookieSet: vi.fn() }));
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("universal-cookie", () => ({
  default: class {
    set(...a) {
      return cookieSet(...a);
    }
  },
}));
vi.mock("../../../Pages/OthersComponent/OtpVerificationModal", () => ({
  default: ({ show, handleClose, Email_Id, checked }) => (
    <div data-testid="otp-modal" data-show={String(show)} data-email={Email_Id} data-checked={String(checked)}>
      <button data-testid="otp-modal-close" onClick={handleClose}>close</button>
    </div>
  ),
}));
vi.mock("../../../Components/NewAuth/AuthPromoCards", () => ({
  LoginPromoCard: () => <div data-testid="login-promo" />,
}));

import NewLoginPage from "../../../Components/NewLoginPage";

const initialState = (login = {}, createAccount = {}) => ({
  login: { ...login },
  createAccount: { ...createAccount },
});

const setup = ({ login = {}, createAccount = {}, locationState } = {}) => {
  const dispatched = [];
  const store = createStore((state, action) => {
    if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
    if (action.type === "TEST_PATCH") {
      return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
    }
    return state;
  }, initialState(login, createAccount));
  const patch = (slice, p) => act(() => { store.dispatch({ type: "TEST_PATCH", slice, patch: p }); });
  const utils = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[{ pathname: "/hostel-management-login", state: locationState }]}>
        <NewLoginPage />
      </MemoryRouter>
    </Provider>,
  );
  const of = (type) => dispatched.filter((a) => a.type === type);
  return { store, dispatched, patch, of, ...utils };
};

const email = () => screen.getByTestId("new-login-page-email-input");
const pass = () => screen.getByTestId("new-login-page-password-input");
const signIn = () => screen.getByTestId("login-sign-in-btn");
const form = () => screen.getByTestId("new-login-page-sign-in-form");
const type = (el, value) => fireEvent.change(el, { target: { value } });

beforeEach(() => {
  navigate.mockClear();
  cookieSet.mockClear();
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("NewLoginPage rendering", () => {
  it("renders heading, subtitle, fields, remember-me, sign in, links and legal text", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Welcome Back" })).toBeInTheDocument();
    expect(screen.getByText("Sign in to your SmartStay account")).toBeInTheDocument();
    expect(screen.getByTestId("login-promo")).toBeInTheDocument();
    expect(screen.getByLabelText("Email Address")).toBe(email());
    expect(screen.getByLabelText("Password")).toBe(pass());
    expect(email()).toHaveAttribute("placeholder", "Enter your email");
    expect(pass()).toHaveAttribute("placeholder", "Enter password");
    expect(screen.getByText("Remember me")).toBeInTheDocument();
    expect(signIn()).toHaveTextContent("Sign in");
    expect(screen.getByText("Forgot Password?")).toBeInTheDocument();
    expect(screen.getByText("Create Account")).toBeInTheDocument();
    expect(screen.getByText(/By continuing, you agree to SmartStay/)).toBeInTheDocument();
    expect(screen.getByAltText("Get it on Google Play")).toBeInTheDocument();
    expect(document.documentElement.classList.contains("app-density")).toBe(true);
  });

  it("hides Google sign-in outside development", () => {
    setup();
    expect(screen.queryByTestId("login-google-btn")).toBeNull();
    expect(screen.queryByText("OR")).toBeNull();
  });

  it("does not render server error banners by default", () => {
    setup();
    expect(screen.queryByText("Invalid credentials")).toBeNull();
  });

  it("starts with an empty email, focus on email, password hidden and dimmed button", () => {
    setup();
    expect(email().value).toBe("");
    expect(pass()).toHaveAttribute("type", "password");
    expect(signIn().className).toContain("opacity-40");
    expect(screen.getByTestId("otp-modal")).toHaveAttribute("data-show", "false");
  });

  it("prefills the email from the signup redirect state", () => {
    setup({ locationState: { email: "new@user.com" } });
    expect(email().value).toBe("new@user.com");
    expect(document.activeElement).toBe(pass());
  });

  it("focuses the email field when nothing is prefilled", () => {
    setup();
    expect(document.activeElement).toBe(email());
  });

  it("removes the density class on unmount", () => {
    const { unmount } = setup();
    unmount();
    expect(document.documentElement.classList.contains("app-density")).toBe(false);
  });
});

describe("NewLoginPage input handling", () => {
  it("lower-cases the email and clears server errors on typing", () => {
    const { of } = setup();
    type(email(), "USER@Example.COM");
    expect(email().value).toBe("user@example.com");
    expect(of("REMOVE_INVALID_CREDENTIALS")).toHaveLength(1);
    expect(of("CLEAR_EMAIL_ERROR")).toHaveLength(1);
  });

  it("clears server errors when the password changes", () => {
    const { of } = setup();
    type(pass(), "secret");
    expect(pass().value).toBe("secret");
    expect(of("REMOVE_INVALID_CREDENTIALS")).toHaveLength(1);
    expect(of("CLEAR_PASSWORD_ERROR")).toHaveLength(1);
  });

  it("shows the password toggle only once there is a password and flips visibility", () => {
    setup();
    expect(screen.queryByTestId("auth-parts-toggle-btn")).toBeNull();
    type(pass(), "abc");
    const toggle = screen.getByRole("button", { name: "Show password" });
    fireEvent.click(toggle);
    expect(pass()).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(pass()).toHaveAttribute("type", "password");
  });

  it("hides the toggle again when the password is emptied", () => {
    setup();
    type(pass(), "abc");
    type(pass(), "");
    expect(screen.queryByTestId("auth-parts-toggle-btn")).toBeNull();
  });

  it("toggles remember me", () => {
    setup();
    const cb = screen.getByRole("checkbox");
    expect(cb).not.toBeChecked();
    fireEvent.click(cb);
    expect(cb).toBeChecked();
    fireEvent.click(cb);
    expect(cb).not.toBeChecked();
  });

  it("enables (undims) the button once both fields are filled", () => {
    setup();
    type(email(), "a@b.co");
    expect(signIn().className).toContain("opacity-40");
    type(pass(), "x");
    expect(signIn().className).not.toContain("opacity-40");
  });

  it("clears a client-side email error when the user edits the field", () => {
    setup();
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Email ID")).toBeInTheDocument();
    type(email(), "a");
    expect(screen.queryByText("Please Enter Email ID")).toBeNull();
  });
});

describe("NewLoginPage validation and submit", () => {
  it("both fields empty -> both messages, no API call, form reset actions dispatched", () => {
    const { of, dispatched } = setup();
    fireEvent.click(signIn());
    expect(screen.getByText("Please Enter Email ID")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Password")).toBeInTheDocument();
    expect(of("LOGINVERSION2")).toHaveLength(0);
    expect(of("RESET_ALL")).toHaveLength(1);
    expect(of("REMOVE_INVALID_CREDENTIALS")).toHaveLength(1);
    expect(of("CLEAR_EMAIL_ERROR")).toHaveLength(1);
    expect(of("CLEAR_PASSWORD_ERROR")).toHaveLength(1);
    expect(dispatched.map((a) => a.type)).not.toContain("LOGINVERSION2");
  });

  it("email empty, password filled -> only the email message", () => {
    setup();
    type(pass(), "x");
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Email ID")).toBeInTheDocument();
    expect(screen.queryByText("Please Enter Password")).toBeNull();
  });

  it.each(["abc", "a@b", "a@b.c", "a b@c.com", "@c.com"])("rejects invalid email %s", (bad) => {
    const { of } = setup();
    type(email(), bad);
    type(pass(), "x");
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Valid Email ID")).toBeInTheDocument();
    expect(of("LOGINVERSION2")).toHaveLength(0);
  });

  it("valid email, empty password -> password message", () => {
    const { of } = setup();
    type(email(), "a@b.co");
    fireEvent.submit(form());
    expect(screen.getByText("Please Enter Password")).toBeInTheDocument();
    expect(screen.queryByText("Please Enter Email ID")).toBeNull();
    expect(of("LOGINVERSION2")).toHaveLength(0);
  });

  it("valid credentials dispatch LOGINVERSION2 with emailId/password and show the spinner", () => {
    const { of } = setup();
    type(email(), "User@Site.com");
    type(pass(), "Pass@123");
    fireEvent.click(signIn());
    expect(of("LOGINVERSION2")).toEqual([
      { type: "LOGINVERSION2", payload: { emailId: "user@site.com", password: "Pass@123" } },
    ]);
    expect(signIn()).toBeDisabled();
    expect(signIn()).toHaveTextContent("Signing in...");
  });

  it("ignores a second submit while loading", () => {
    const { of } = setup();
    type(email(), "u@s.com");
    type(pass(), "p");
    fireEvent.submit(form());
    fireEvent.submit(form());
    expect(of("LOGINVERSION2")).toHaveLength(1);
  });

  it("Forgot Password navigates to /forget-password", () => {
    setup();
    fireEvent.click(screen.getByTestId("new-login-page-forgot-password-btn"));
    expect(navigate).toHaveBeenCalledWith("/forget-password");
  });

  it("Create Account navigates to /hostel-management-signup", () => {
    setup();
    fireEvent.click(screen.getByTestId("new-login-page-create-account-btn"));
    expect(navigate).toHaveBeenCalledWith("/hostel-management-signup");
  });

  it("Book Demo (layout) navigates to /demo and the logo to /", () => {
    setup();
    fireEvent.click(screen.getAllByTestId("auth-parts-book-demo-btn")[0]);
    expect(navigate).toHaveBeenCalledWith("/demo");
    fireEvent.click(screen.getByTestId("auth-parts-smartstay-home-btn"));
    expect(navigate).toHaveBeenCalledWith("/");
  });
});

describe("NewLoginPage server responses", () => {
  const login = () => {
    const ctx = setup();
    type(email(), "u@s.com");
    type(pass(), "p");
    fireEvent.click(signIn());
    return ctx;
  };

  it("success without OTP: dispatches LOGIN-SUCCESS, sets the v2-token cookie and clears status after 100ms", () => {
    vi.useFakeTimers();
    const { patch, of } = login();
    patch("login", { statusCodeForV2Login: 200, JWTtokenV2: "tok123" });
    expect(of("LOGIN-SUCCESS")).toHaveLength(1);
    expect(cookieSet).toHaveBeenCalledWith("v2-token", "tok123", { path: "/" });
    expect(signIn()).toBeEnabled();
    expect(of("CLEAR_STATUSCODE_VERSION_2")).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(100); });
    expect(of("CLEAR_STATUSCODE_VERSION_2")).toHaveLength(1);
    expect(localStorage.getItem("login")).toBeNull();
    expect(screen.getByTestId("otp-modal")).toHaveAttribute("data-show", "false");
  });

  it("success with remember-me stores an encrypted login flag in localStorage", () => {
    vi.useFakeTimers();
    const { patch } = setup();
    fireEvent.click(screen.getByRole("checkbox"));
    type(email(), "u@s.com");
    type(pass(), "p");
    fireEvent.click(signIn());
    patch("login", { statusCodeForV2Login: 200, JWTtokenV2: "tok" });
    const stored = localStorage.getItem("login");
    expect(stored).toBeTruthy();
    expect(stored).not.toBe("true");
  });

  it("success without a token does not schedule the status clear", () => {
    vi.useFakeTimers();
    const { patch, of } = login();
    patch("login", { statusCodeForV2Login: 200 });
    expect(cookieSet).toHaveBeenCalledWith("v2-token", undefined, { path: "/" });
    act(() => { vi.advanceTimersByTime(500); });
    expect(of("CLEAR_STATUSCODE_VERSION_2")).toHaveLength(0);
  });

  it("OTP required: opens the OTP modal with email and remember flag, no cookie, no success", () => {
    const { patch, of } = login();
    patch("login", { statusCodeForV2Login: 200, isOtpRequired: true });
    const modal = screen.getByTestId("otp-modal");
    expect(modal).toHaveAttribute("data-show", "true");
    expect(modal).toHaveAttribute("data-email", "u@s.com");
    expect(modal).toHaveAttribute("data-checked", "false");
    expect(of("LOGIN-SUCCESS")).toHaveLength(0);
    expect(cookieSet).not.toHaveBeenCalled();
    expect(signIn()).toBeEnabled();
    // inputs are locked while the modal is open
    expect(email()).toBeDisabled();
    expect(pass()).toBeDisabled();
  });

  it("closing the OTP modal dispatches CLEAR_ERROR_OTP_CODE and re-enables the form", () => {
    const { patch, of } = login();
    patch("login", { statusCodeForV2Login: 200, isOtpRequired: true });
    fireEvent.click(screen.getByTestId("otp-modal-close"));
    expect(of("CLEAR_ERROR_OTP_CODE")).toHaveLength(1);
    expect(screen.getByTestId("otp-modal")).toHaveAttribute("data-show", "false");
    expect(email()).toBeEnabled();
  });

  it("shows server invalidCredential banner, stops loading and clears it after 2s", () => {
    vi.useFakeTimers();
    const { patch, of } = login();
    expect(signIn()).toBeDisabled();
    patch("login", { invalidCredential: "Invalid credentials" });
    expect(screen.getByText("Invalid credentials")).toBeInTheDocument();
    expect(signIn()).toBeEnabled();
    const before = of("REMOVE_INVALID_CREDENTIALS").length;
    act(() => { vi.advanceTimersByTime(2000); });
    expect(of("REMOVE_INVALID_CREDENTIALS")).toHaveLength(before + 1);
  });

  it("shows server email and password field errors and stops loading", () => {
    const { patch } = login();
    patch("login", { errorEmail: "Email not registered", errorPassword: "Wrong password" });
    expect(screen.getByText("Email not registered")).toBeInTheDocument();
    expect(screen.getByText("Wrong password")).toBeInTheDocument();
    expect(email()).toHaveAttribute("aria-invalid", "true");
    expect(pass()).toHaveAttribute("aria-invalid", "true");
    expect(signIn()).toBeEnabled();
  });

  it("network error stops loading and dispatches CLEAR_NETWORK_ERROR after 3s", () => {
    vi.useFakeTimers();
    const { patch, of } = login();
    patch("createAccount", { networkError: "Network down" });
    expect(signIn()).toBeEnabled();
    act(() => { vi.advanceTimersByTime(2999); });
    expect(of("CLEAR_NETWORK_ERROR")).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(1); });
    expect(of("CLEAR_NETWORK_ERROR")).toHaveLength(1);
  });

  it("works when the createAccount slice is missing entirely", () => {
    const store = createStore(() => ({ login: {} }));
    expect(() =>
      render(
        <Provider store={store}>
          <MemoryRouter>
            <NewLoginPage />
          </MemoryRouter>
        </Provider>,
      ),
    ).not.toThrow();
  });
});
