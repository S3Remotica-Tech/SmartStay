/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import TenantActions from "../../../Pages/CustomerFile/TenantActions";
import { renderWithStore } from "../../testUtils";

const setup = (kycInfo, props = {}, users = {}) =>
  renderWithStore(<TenantActions show handleClose={vi.fn()} {...props} />, {
    preloadedState: { UsersList: { customerdetails: { customerId: "c1", kycInfo }, ...users } },
  });

describe("TenantActions", () => {
  it("renders nothing when hidden", () => {
    setup({ status: "PENDING" }, { show: false });
    expect(screen.queryByText("Pending Actions")).not.toBeInTheDocument();
  });

  it("closes from the X and the backdrop", () => {
    const close = vi.fn();
    setup({ status: "PENDING" }, { handleClose: close });
    fireEvent.click(screen.getByTestId("tenant-actions-close-btn"));
    fireEvent.click(screen.getByTestId("tenant-actions-close-action"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("hides the KYC card once verified", () => {
    setup({ status: "VERIFIED" });
    expect(screen.getByText("Pending Actions")).toBeInTheDocument();
    expect(screen.queryByText("KYC Verification")).not.toBeInTheDocument();
  });

  it("sends a first reminder and shows Sending", () => {
    const { store } = setup({ status: "PENDING", canRequestAgain: false });
    fireEvent.click(screen.getByTestId("tenant-actions-send-reminder-btn"));
    expect(store.dispatched).toContainEqual({ type: "KYC_REMINDER_SAGA", payload: "c1" });
    expect(screen.getByText("Sending...")).toBeInTheDocument();
    expect(screen.getByTestId("tenant-actions-send-reminder-btn")).toBeDisabled();
  });

  it("sends a repeat reminder when allowed", () => {
    const { store } = setup({ status: "PENDING", canRequestAgain: true });
    expect(screen.getByText("Reminder Again")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tenant-actions-send-reminder-btn"));
    expect(store.dispatched).toContainEqual({ type: "KYC_REMINDER_AGAIN_SAGA", payload: "c1" });
  });

  it("shows Reminder Sent when requested", () => {
    setup({ status: "REQUESTED" });
    expect(screen.getByText("Reminder Sent")).toBeInTheDocument();
  });

  it("offers a reminder when the request has expired", () => {
    const { store } = setup({ status: "EXPIRED", canRequestAgain: true });
    fireEvent.click(screen.getByTestId("tenant-actions-send-reminder-btn-2"));
    expect(store.dispatched).toContainEqual({ type: "KYC_REMINDER_AGAIN_SAGA", payload: "c1" });
  });
});
