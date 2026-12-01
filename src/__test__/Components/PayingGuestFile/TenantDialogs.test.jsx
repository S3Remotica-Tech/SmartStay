/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TenantAddedSuccess from "../../../Pages/PayingGuestFile/TenantAddedSuccess";
import UnsavedChangesDialog from "../../../Pages/PayingGuestFile/UnsavedChangesDialog";

describe("TenantAddedSuccess", () => {
  it("shows the check-in message with the tenant name", () => {
    render(<TenantAddedSuccess name="Asha" flow="checkin" onClose={vi.fn()} />);
    expect(screen.getByText("Tenant added successfully")).toBeInTheDocument();
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText(/appears in the tenants list/)).toBeInTheDocument();
  });

  it("shows the booking message and falls back to a generic name", () => {
    render(<TenantAddedSuccess flow="booking" onClose={vi.fn()} />);
    expect(screen.getByText("Booking created successfully")).toBeInTheDocument();
    expect(screen.getByText("The tenant")).toBeInTheDocument();
    expect(screen.getByText(/appears in the bookings list/)).toBeInTheDocument();
  });

  it("calls onClose from Done", () => {
    const onClose = vi.fn();
    render(<TenantAddedSuccess flow="checkin" onClose={onClose} />);
    fireEvent.click(screen.getByTestId("tenant-added-success-done-btn"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("UnsavedChangesDialog", () => {
  const setup = (props = {}) => {
    const handlers = { onSaveDraft: vi.fn(), onDiscard: vi.fn(), onKeepEditing: vi.fn() };
    render(<UnsavedChangesDialog {...handlers} {...props} />);
    return handlers;
  };

  it("shows check-in wording by default and booking wording when isBooking", () => {
    setup();
    expect(screen.getByText(/check-in details are not completed/)).toBeInTheDocument();
  });

  it("shows booking wording", () => {
    setup({ isBooking: true });
    expect(screen.getByText(/booking details are not completed/)).toBeInTheDocument();
  });

  it("wires every button to its callback", () => {
    const h = setup();
    fireEvent.click(screen.getByTestId("unsaved-changes-dialog-save-draft-btn"));
    fireEvent.click(screen.getByTestId("unsaved-changes-dialog-discard-btn"));
    fireEvent.click(screen.getByTestId("unsaved-changes-dialog-keep-editing-btn"));
    fireEvent.click(screen.getByTestId("unsaved-changes-dialog-close-btn"));
    expect(h.onSaveDraft).toHaveBeenCalledTimes(1);
    expect(h.onDiscard).toHaveBeenCalledTimes(1);
    expect(h.onKeepEditing).toHaveBeenCalledTimes(2);
  });

  it("disables Save Draft and Discard while saving", () => {
    setup({ saving: true });
    expect(screen.getByTestId("unsaved-changes-dialog-save-draft-btn")).toBeDisabled();
    expect(screen.getByTestId("unsaved-changes-dialog-save-draft-btn")).toHaveTextContent("Saving...");
    expect(screen.getByTestId("unsaved-changes-dialog-discard-btn")).toBeDisabled();
    expect(screen.getByTestId("unsaved-changes-dialog-keep-editing-btn")).not.toBeDisabled();
  });
});
