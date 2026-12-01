/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";

vi.mock("universal-cookie", () => ({ default: class { remove() {} } }));
vi.mock("../../../Components/NewAuth/AuthPromoCards", () => ({
  SignupPromoCard: () => <div data-testid="signup-promo" />,
}));

import NewSignupPage from "../../../Components/NewSignupPage";

// Self-contained on purpose: this file only covers the "Change email address" focus.
const setup = () => {
  const store = createStore(
    (state, action) =>
      action.type === "TEST_PATCH" ? { ...state, createAccount: { ...state.createAccount, ...action.patch } } : state,
    { createAccount: {} },
  );
  const patch = (p) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", patch: p });
    });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <NewSignupPage />
      </MemoryRouter>
    </Provider>,
  );
  return { patch };
};

const byId = (id) => document.getElementById(id);
const type = (id, value) => fireEvent.change(byId(id), { target: { value } });
const changeEmailLink = () => screen.getByRole("button", { name: "Change email address" });

const fillValid = () => {
  type("signup-full-name", "John Michael Doe");
  type("signup-mobile", "9876543210");
  type("signup-email", "john@site.com");
  type("signup-password", "Abcdef1@");
  fireEvent.click(byId("signup-agree"));
};

const toOtpStep = () => {
  fillValid();
  fireEvent.submit(byId("signup-form"));
  expect(screen.getByRole("heading", { name: "Verify OTP" })).toBeInTheDocument();
};

describe("NewSignupPage: Wrong email? Change email address", () => {
  it("goes back to the form and puts the cursor in the Email field", () => {
    setup();
    toOtpStep();
    fireEvent.click(changeEmailLink());
    expect(screen.queryByRole("heading", { name: "Verify OTP" })).not.toBeInTheDocument();
    expect(document.activeElement).toBe(byId("signup-email"));
  });

  it("keeps what was typed so only the email needs correcting", () => {
    setup();
    toOtpStep();
    fireEvent.click(changeEmailLink());
    expect(byId("signup-email")).toHaveValue("john@site.com");
    expect(byId("signup-full-name")).toHaveValue("John Michael Doe");
    expect(byId("signup-mobile")).toHaveValue("9876543210");
  });

  it("lets the corrected email be typed straight away", () => {
    setup();
    toOtpStep();
    fireEvent.click(changeEmailLink());
    expect(document.activeElement).toBe(byId("signup-email"));
    type("signup-email", "jane@site.com");
    expect(byId("signup-email")).toHaveValue("jane@site.com");
  });

  it("focuses the Email field every time, not only the first", () => {
    setup();
    toOtpStep();
    fireEvent.click(changeEmailLink());
    byId("signup-full-name").focus();
    fireEvent.submit(byId("signup-form"));
    expect(screen.getByRole("heading", { name: "Verify OTP" })).toBeInTheDocument();
    fireEvent.click(changeEmailLink());
    expect(document.activeElement).toBe(byId("signup-email"));
  });

  it("does not focus Email when the form first opens", () => {
    setup();
    expect(document.activeElement).not.toBe(byId("signup-email"));
  });

  it("does not steal focus after a server error sends the user back to the form", () => {
    const { patch } = setup();
    toOtpStep();
    patch({ emailError: "Email already exists" });
    expect(screen.queryByRole("heading", { name: "Verify OTP" })).not.toBeInTheDocument();
    expect(document.activeElement).not.toBe(byId("signup-email"));
  });
});
