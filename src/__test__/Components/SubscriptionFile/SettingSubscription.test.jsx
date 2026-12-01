/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import SettingSubscription from "../../../Pages/SubscriptionFile/SettingSubscription";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("../../../Pages/SubscriptionFile/BasicPlan", () => ({
  default: () => <div>BasicPlanStub</div>,
}));
vi.mock("../../../Pages/SubscriptionFile/AllPlans", () => ({
  default: () => <div>AllPlansStub</div>,
}));

const setup = ({ settings = {}, login = { selectedHostel_Id: "h1" }, perm = true } = {}) =>
  renderWithStore(<SettingSubscription />, {
    preloadedState: {
      ...permissionState("Subscription", {
        canRead: perm,
        canWrite: true,
        canUpdate: true,
        canDelete: true,
      }),
      login,
      createAccount: {},
      Settings: settings,
    },
  });

describe("SettingSubscription", () => {
  it("requests plans and current plan for the hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "NEWPLANLIST" });
    expect(store.dispatched).toContainEqual({ type: "CURRENT_PLAN_SAGA", payload: "h1" });
  });

  it("does not request anything without a hostel", () => {
    const { store } = setup({ login: {} });
    expect(store.dispatched.some((a) => a.type === "CURRENT_PLAN_SAGA")).toBe(false);
    expect(screen.getByText(/No Subscription/i)).toBeInTheDocument();
  });

  it("shows permission denied without read permission", () => {
    setup({ perm: false });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
  });

  it("shows the paid plan view when not on trial", () => {
    setup({ settings: { currentPlanDetails: { isTrial: false } } });
    expect(screen.getByText("BasicPlanStub")).toBeInTheDocument();
    expect(screen.queryByText("AllPlansStub")).not.toBeInTheDocument();
  });

  it("shows the active trial with days left and all plans", () => {
    setup({
      settings: {
        currentPlanDetails: {
          isTrial: true,
          numberOfDaysRemaining: 1,
          planStartDate: "01 Jan",
          planEndDate: "15 Jan",
        },
      },
    });
    expect(screen.getByText("You are in Free Trial")).toBeInTheDocument();
    expect(screen.getByText(/1\s+day\s+left/)).toBeInTheDocument();
    expect(screen.getByText("15 Jan")).toBeInTheDocument();
    expect(screen.getByTestId("setting-subscription-upgrade-to-premium-btn")).toBeDisabled();
    expect(screen.getByText("AllPlansStub")).toBeInTheDocument();
  });

  it("shows the expired trial state", () => {
    setup({ settings: { currentPlanDetails: { isTrial: true, numberOfDaysRemaining: 0 } } });
    expect(screen.getByText("Your Trial Expired")).toBeInTheDocument();
    expect(screen.getByText("Limited Access Mode")).toBeInTheDocument();
  });

  it("resets plan reducers once the lists have loaded", () => {
    const { store } = setup({ settings: { statusCodeForPlanList: 200 } });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_CURRENT_PLAN_REDUCER" });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_NEW_PLAN_LIST" });
  });
});
