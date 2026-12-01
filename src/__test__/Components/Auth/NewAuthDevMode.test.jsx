/* eslint-env vitest */
// NewLoginPage / NewSignupPage read import.meta.env.MODE once at module load to
// decide whether the Google button and the Region field are shown. This file
// forces "development" before the pages are imported.
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";

vi.hoisted(() => {
  vi.stubEnv("MODE", "development");
});

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("universal-cookie", () => ({ default: class { set() {} remove() {} } }));
vi.mock("../../../Pages/OthersComponent/OtpVerificationModal", () => ({ default: () => null }));
vi.mock("../../../Components/NewAuth/AuthPromoCards", () => ({
  LoginPromoCard: () => null,
  SignupPromoCard: () => null,
}));

import NewLoginPage from "../../../Components/NewLoginPage";
import NewSignupPage from "../../../Components/NewSignupPage";

const mount = (ui, state) => {
  const store = createStore((s) => s, state);
  return render(
    <Provider store={store}>
      <MemoryRouter>{ui}</MemoryRouter>
    </Provider>,
  );
};

beforeEach(() => navigate.mockClear());

describe("development mode: login", () => {
  it("shows the OR divider and a disabled Continue with Google button", () => {
    mount(<NewLoginPage />, { login: {}, createAccount: {} });
    expect(screen.getByText("OR")).toBeInTheDocument();
    const g = screen.getByTestId("login-google-btn");
    expect(g).toBeDisabled();
    expect(g).toHaveTextContent("Continue with Google");
  });
});

describe("development mode: signup", () => {
  const open = () => mount(<NewSignupPage />, { createAccount: {} });

  it("shows the disabled Google sign-up button and the or divider", () => {
    open();
    const g = screen.getByTestId("signup-google-btn");
    expect(g).toBeDisabled();
    expect(g).toHaveTextContent("Sign up with Google");
    expect(screen.getByText("or")).toBeInTheDocument();
  });

  it("shows the Region field with a fixed India country and a state select", () => {
    open();
    expect(screen.getByText("Region")).toBeInTheDocument();
    expect(screen.getByLabelText("Country: India")).toHaveTextContent("India");
    expect(screen.getByTestId("new-signup-page-region-select")).toBeInTheDocument();
    expect(screen.getByText("Select state")).toBeInTheDocument();
  });

  it("selecting a state shows it instead of the placeholder", () => {
    open();
    const input = document.getElementById("signup-state");
    fireEvent.keyDown(input, { key: "ArrowDown", keyCode: 40 });
    fireEvent.click(screen.getByText("Kerala"));
    expect(screen.getByText("Kerala")).toBeInTheDocument();
    expect(screen.queryByText("Select state")).toBeNull();
  });

  it("filters out non-letter characters typed into the state search", () => {
    open();
    const input = document.getElementById("signup-state");
    fireEvent.change(input, { target: { value: "Tam12!" } });
    expect(input.value).toBe("Tam");
  });

  it("the region is optional: a valid form still reaches the OTP step", () => {
    open();
    fireEvent.change(screen.getByTestId("new-signup-page-your-name-input"), { target: { value: "Ann Lee" } });
    fireEvent.change(screen.getByTestId("new-signup-page-78654-98732-input"), { target: { value: "9876543210" } });
    fireEvent.change(screen.getByTestId("new-signup-page-email-input"), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByTestId("new-signup-page-minimum-8-characters-input"), { target: { value: "Abcdef1@" } });
    fireEvent.click(screen.getByTestId("new-signup-page-signup-agree-checkbox"));
    act(() => {
      fireEvent.submit(screen.getByTestId("new-signup-page-signup-form"));
    });
    expect(screen.getByRole("heading", { name: "Verify OTP" })).toBeInTheDocument();
  });
});
