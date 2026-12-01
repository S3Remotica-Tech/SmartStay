/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import BasicPlan from "../../../Pages/SubscriptionFile/BasicPlan";
import { renderWithStore } from "../../testUtils";

const navigate = vi.fn();
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

const plan = {
  planName: "Basic",
  planAmount: "₹499",
  status: "Active",
  renewalDate: "01 Jan 2026",
  paymentMethod: "Card",
  billingHistory: [
    { historyId: 7, subscriptionNumber: "SUB7", createdAt: "01 Jan", planName: "Basic", totalAmount: 499, orderStatus: "PAID" },
  ],
};

const setup = (currentPlanDetails = plan, extra = {}) =>
  renderWithStore(<BasicPlan />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      Settings: { currentPlanDetails },
      InvoiceList: {},
      ...extra,
    },
  });

describe("BasicPlan", () => {
  beforeEach(() => {
    navigate.mockClear();
    window.open = vi.fn();
  });

  it("shows plan details and billing row", () => {
    setup();
    expect(screen.getByText("₹499", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Card")).toBeInTheDocument();
    expect(screen.getByText("SUB7")).toBeInTheDocument();
    expect(screen.getByText("PAID")).toBeInTheDocument();
  });

  it("shows the empty state without billing history", () => {
    setup({ ...plan, billingHistory: [] });
    expect(screen.getByText(/No Billing History/i)).toBeInTheDocument();
  });

  it("navigates to change plan", () => {
    setup();
    fireEvent.click(screen.getByTestId("basic-plan-change-plan-btn"));
    expect(navigate).toHaveBeenCalledWith("/settings/h1/allplans");
  });

  it("downloads the invoice PDF from the row menu", () => {
    const { store, container } = setup();
    fireEvent.click(screen.getByTestId("basic-plan-action-7"));
    fireEvent.click(screen.getByTestId("basic-plan-download-btn-7"));
    expect(store.dispatched).toContainEqual({
      type: "SUBSCRIPTION_PDF_SAGA",
      payload: { hostelId: "h1", subscriptionId: 7 },
    });
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
  });

  it("opens the PDF url once it is available and resets the reducer", () => {
    const { store } = setup(plan, {
      InvoiceList: { subsriptionPdfStatusCode: 200, subscriptionPdfURL: "https://pdf.test/a.pdf" },
    });
    expect(window.open).toHaveBeenCalledWith("https://pdf.test/a.pdf", "_blank");
    expect(store.dispatched).toContainEqual({ type: "REMOVE_SUBSCRIPTION_PDF" });
  });
});
