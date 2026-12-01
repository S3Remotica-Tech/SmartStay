/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import OnboardingGate from "../../../Pages/OnboardingFile/OnboardingGate";
import { renderWithStore } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { success: vi.fn() } }));
vi.mock("../../../Pages/OnboardingFile/OnboardingPage", () => ({
  default: () => <div>OnboardingPageStub</div>,
}));

const setup = ({ users = {}, account, route = "/dashboard" } = {}) =>
  renderWithStore(
    <OnboardingGate>
      <div>AppContent</div>
    </OnboardingGate>,
    {
      route,
      preloadedState: { UsersList: users, createAccount: { accountList: account } },
    },
  );

describe("OnboardingGate", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.unstubAllEnvs());

  it("renders children untouched when the feature flag is off", () => {
    vi.stubEnv("VITE_ENABLE_ONBOARDING", "false");
    const { store } = setup();
    expect(screen.getByText("AppContent")).toBeInTheDocument();
    expect(store.dispatched).toHaveLength(0);
  });

  describe("flag on", () => {
    beforeEach(() => vi.stubEnv("VITE_ENABLE_ONBOARDING", "true"));

    it("checks the account and shows a loader meanwhile", () => {
      const { store } = setup();
      expect(screen.getByRole("status")).toBeInTheDocument();
      expect(screen.queryByText("AppContent")).not.toBeInTheDocument();
      expect(store.dispatched.map((a) => a.type)).toEqual(
        expect.arrayContaining([
          "CLEAR_HOSTELLIST_STATUS_CODE",
          "CLEAR_NO_HOSTEL_STATUS_CODE",
          "HOSTELLIST",
          "ACCOUNTDETAILS",
        ]),
      );
    });

    it("shows the app when the account already has a property", () => {
      setup({ users: { hosteListStatusCode: 200, hostelList: [{ id: 1 }] } });
      expect(screen.getByText("AppContent")).toBeInTheDocument();
    });

    it("forces onboarding when there is no property", () => {
      setup({ users: { noHosteListStatusCode: 201 } });
      expect(screen.getByText("OnboardingPageStub")).toBeInTheDocument();
      expect(screen.queryByText("AppContent")).not.toBeInTheDocument();
    });

    it("treats an empty hostel list as onboarding required", () => {
      setup({ users: { hosteListStatusCode: 200, hostelList: [] } });
      expect(screen.getByText("OnboardingPageStub")).toBeInTheDocument();
    });

    it("honours the backend onboardingCompleted flag", () => {
      setup({
        users: { hosteListStatusCode: 200, hostelList: [] },
        account: { onboardingCompleted: true },
      });
      expect(screen.getByText("AppContent")).toBeInTheDocument();
    });

    it("redirects completed users away from /onboarding", () => {
      setup({
        users: { hosteListStatusCode: 200, hostelList: [{ id: 1 }] },
        route: "/onboarding/basic-details",
      });
      expect(screen.queryByText("OnboardingPageStub")).not.toBeInTheDocument();
    });

    it("falls back to the app if the check never completes", () => {
      vi.useFakeTimers();
      try {
        setup();
        expect(screen.queryByText("AppContent")).not.toBeInTheDocument();
        vi.advanceTimersByTime(15001);
      } finally {
        vi.useRealTimers();
      }
      return vi.waitFor(() => expect(screen.getByText("AppContent")).toBeInTheDocument());
    });
  });
});
