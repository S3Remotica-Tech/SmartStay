/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ResetNotify from "../../../Pages/ElectrictyFile/ResetNotify";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, resetEb) =>
  renderWithStore(<ResetNotify show handleClose={vi.fn()} {...props} />, {
    preloadedState: { UsersList: { resetEb } },
  });

describe("ResetNotify", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText(/New EB calculations/)).not.toBeInTheDocument();
  });

  it("shows the reset date and start reading", () => {
    setup({}, { resetOn: "01/02/2025", startReading: "120" });
    expect(screen.getByText("01/02/2025")).toBeInTheDocument();
    expect(screen.getByText("120 kWh")).toBeInTheDocument();
  });

  it("falls back to defaults", () => {
    setup();
    expect(screen.getByText("-")).toBeInTheDocument();
    expect(screen.getByText("0 kWh")).toBeInTheDocument();
  });

  it("cancel calls handleClose", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("reset-notify-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });
});
