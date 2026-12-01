/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import WaiveOFFConfirm from "../../../Pages/PDF/WaiveOFFConfirm";

describe("WaiveOFFConfirm", () => {
  it("renders nothing when hidden", () => {
    render(<WaiveOFFConfirm show={false} handleClose={vi.fn()} />);
    expect(screen.queryByText("Confirm Waive Off")).not.toBeInTheDocument();
  });

  it("shows the confirmation message", () => {
    render(<WaiveOFFConfirm show handleClose={vi.fn()} />);
    expect(screen.getByText("Confirm Waive Off")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to waive off this amount?")).toBeInTheDocument();
  });

  it("calls handleClose from Cancel", () => {
    const close = vi.fn();
    render(<WaiveOFFConfirm show handleClose={close} />);
    fireEvent.click(screen.getByTestId("waive-offconfirm-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("Confirm button is present and does nothing (no handler wired)", () => {
    const close = vi.fn();
    render(<WaiveOFFConfirm show handleClose={close} />);
    fireEvent.click(screen.getByTestId("waive-offconfirm-confirm-btn"));
    expect(close).not.toHaveBeenCalled();
  });
});
