/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import PremiumPlan from "../../../Pages/SubscriptionFile/PremiumPlan";
import { renderWithStore } from "../../testUtils";

const navigate = vi.fn();
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

const plan = {
  planName: "Premium",
  planAmount: "₹999",
  status: "Active",
  renewalDate: "01 Jan 2026",
  paymentMethod: "UPI",
  billingHistory: [
    { historyId: 1, subscriptionNumber: "SUB1", createdAt: "01 Jan", planName: "Premium", totalAmount: 999, orderStatus: "PAID" },
    { historyId: 2, createdAt: "02 Feb", planName: "Basic", totalAmount: 100, orderStatus: "PENDING" },
  ],
};

const setup = (currentPlanDetails = plan, login = { selectedHostel_Id: "h1" }) =>
  renderWithStore(<PremiumPlan />, {
    preloadedState: { login, Settings: { currentPlanDetails } },
  });

describe("PremiumPlan", () => {
  beforeEach(() => navigate.mockClear());

  it("shows current plan details", () => {
    setup();
    expect(screen.getByText("Premium", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("₹999", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("01 Jan 2026")).toBeInTheDocument();
    expect(screen.getByText("UPI")).toBeInTheDocument();
  });

  it("lists billing history with paid and created statuses", () => {
    setup();
    expect(screen.getByText("SUB1")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
    expect(screen.getByText("PAID")).toBeInTheDocument();
    expect(screen.getByText("CREATED")).toBeInTheDocument();
    expect(screen.getByText("₹100")).toBeInTheDocument();
  });

  it("shows an empty message without billing history", () => {
    setup({ ...plan, billingHistory: [] });
    expect(screen.getByText("No billing history found")).toBeInTheDocument();
  });

  it("navigates to all plans scoped by hostel", () => {
    setup();
    fireEvent.click(screen.getByTestId("premium-plan-change-plan-btn"));
    expect(navigate).toHaveBeenCalledWith("/settings/h1/allplans");
  });

  it("navigates without hostel id when none is selected", () => {
    setup(plan, {});
    fireEvent.click(screen.getByTestId("premium-plan-change-plan-btn"));
    expect(navigate).toHaveBeenCalledWith("/settings/allplans");
  });
});
