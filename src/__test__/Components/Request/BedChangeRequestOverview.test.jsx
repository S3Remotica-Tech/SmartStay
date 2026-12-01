/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import BedChangeRequestOverview from "../../../Pages/Request/BedChangeRequestOverview";
import { renderWithStore } from "../../testUtils";

describe("BedChangeRequestOverview", () => {
  it("renders nothing when hidden", () => {
    renderWithStore(<BedChangeRequestOverview show={false} handleClose={vi.fn()} />);
    expect(screen.queryByText("Bed change Request Overview")).not.toBeInTheDocument();
  });

  it("shows the static request details", () => {
    renderWithStore(<BedChangeRequestOverview show handleClose={vi.fn()} />);
    expect(screen.getByText("Bed change Request Overview")).toBeInTheDocument();
    expect(screen.getByText("Jon Snow")).toBeInTheDocument();
    expect(screen.getByText("2 Sharing")).toBeInTheDocument();
    expect(screen.getByText("Disturbance in current room")).toBeInTheDocument();
  });

  it("closes from the close icon and Cancel", () => {
    const close = vi.fn();
    renderWithStore(<BedChangeRequestOverview show handleClose={close} />);
    fireEvent.click(screen.getByTestId("bed-change-request-overview-close-icon"));
    fireEvent.click(screen.getByTestId("bed-change-request-overview-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("Notify and Check Availability dispatch nothing (not yet wired)", () => {
    const { store } = renderWithStore(<BedChangeRequestOverview show handleClose={vi.fn()} />);
    fireEvent.click(screen.getByTestId("bed-change-request-overview-notify-btn"));
    fireEvent.click(screen.getByTestId("bed-change-request-overview-check-availability-btn"));
    expect(store.dispatched).toHaveLength(0);
  });
});
