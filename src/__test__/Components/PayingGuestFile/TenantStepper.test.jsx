/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TenantStepper from "../../../Pages/PayingGuestFile/TenantStepper";
import { getTenantSteps } from "../../../Pages/PayingGuestFile/tenantDraftUtils";

describe("TenantStepper", () => {
  it("renders every step with its visible position", () => {
    render(<TenantStepper steps={getTenantSteps(true, true)} current={1} />);
    expect(screen.getByText("Step 1")).toBeInTheDocument();
    expect(screen.getByText("Step 3")).toBeInTheDocument();
    expect(screen.getByText("Booking")).toBeInTheDocument();
    expect(screen.getByText("Preview Details")).toBeInTheDocument();
    expect(screen.queryByText("Documents & Job Details")).not.toBeInTheDocument();
  });

  it("marks the current step", () => {
    render(<TenantStepper steps={getTenantSteps(false, false)} current={2} />);
    expect(screen.getByTestId("tenant-stepper-step-action-2")).toHaveAttribute("aria-current", "step");
    expect(screen.getByTestId("tenant-stepper-step-action-1")).not.toHaveAttribute("aria-current");
  });

  it("lets completed steps be selected, but not current or upcoming", () => {
    const onSelect = vi.fn();
    render(<TenantStepper steps={getTenantSteps(false, false)} current={3} onSelect={onSelect} />);
    fireEvent.click(screen.getByTestId("tenant-stepper-step-action-1"));
    expect(onSelect).toHaveBeenCalledWith(1);
    fireEvent.keyDown(screen.getByTestId("tenant-stepper-step-action-2"), { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(2);
    onSelect.mockClear();
    fireEvent.click(screen.getByTestId("tenant-stepper-step-action-3"));
    fireEvent.click(screen.getByTestId("tenant-stepper-step-action-4"));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByTestId("tenant-stepper-step-action-4")).not.toHaveAttribute("role");
  });

  it("does not make steps clickable without onSelect", () => {
    render(<TenantStepper steps={getTenantSteps(false, false)} current={3} />);
    expect(screen.getByTestId("tenant-stepper-step-action-1")).not.toHaveAttribute("role");
  });
});
