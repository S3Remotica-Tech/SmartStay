/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AllPlans from "../../../Pages/SubscriptionFile/AllPlans";
import { renderWithStore } from "../../testUtils";

const connect = vi.hoisted(() => vi.fn());
vi.mock("../../../WebService/SocketConfig", () => ({ Connect: connect }));

const planList = [
  { planCode: "B1", planName: "Basic", finalPrice: 499, frequency: "Monthly", features: ["Tenants", "Tenants", "Rooms"] },
  { planCode: "P1", planName: "Premium", finalPrice: 999, frequency: "Yearly", features: ["Reports"] },
];

const setup = (settings = {}, extra = {}) =>
  renderWithStore(<AllPlans />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      Settings: { planList, ...settings },
      ...extra,
    },
  });

describe("AllPlans", () => {
  beforeEach(() => {
    connect.mockClear();
    window.open = vi.fn();
  });

  it("renders each plan with price, period and de-duplicated features", () => {
    setup();
    expect(screen.getByText("Choose Your Plan")).toBeInTheDocument();
    expect(screen.getByText("Basic Plan")).toBeInTheDocument();
    expect(screen.getByText("Premium Plan")).toBeInTheDocument();
    expect(screen.getByText("₹499")).toBeInTheDocument();
    expect(screen.getByText("Yearly")).toBeInTheDocument();
    expect(screen.getAllByText("Tenants")).toHaveLength(1);
    expect(screen.getByText("Rooms")).toBeInTheDocument();
  });

  it("dispatches the upgrade saga for the chosen plan and shows the loader", () => {
    const { store, container } = setup();
    fireEvent.click(screen.getByTestId("all-plans-plan-btn-1"));
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    expect(store.dispatched).toContainEqual({
      type: "UPGRADE_PLAN_SAGA",
      payload: { hostelId: "h1", planCode: "P1" },
    });
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("opens the payment link and shows the processing overlay on success", () => {
    const { store } = setup({
      statusCodeUpgradePlan: 200,
      upgradePlan: { paymentLink: "https://pay.test/x", paymentLinkId: "pl1" },
    });
    expect(window.open).toHaveBeenCalledWith("https://pay.test/x", "_blank");
    expect(connect).toHaveBeenCalledWith(expect.any(Function), "pl1");
    expect(screen.getByText("Processing Payment...")).toBeInTheDocument();
    return vi.waitFor(() =>
      expect(store.dispatched).toContainEqual({ type: "CLEAR_UPGRADE_PLAN_REDUCER" }),
    );
  });

  it("clears the loader and the network error when the upgrade fails", () => {
    const { store } = setup({ upgradePlanError: "boom" });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });
});
