/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import StayHistory from "../../../Pages/CustomerFile/StayHistory";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, bedHistory = []) =>
  renderWithStore(<StayHistory show handleClose={vi.fn()} {...props} />, {
    preloadedState: { createAccount: {}, UsersList: { customerdetails: { bedHistory } } },
  });

describe("StayHistory", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Stay Details")).not.toBeInTheDocument();
  });

  it("shows the table headers", () => {
    setup();
    expect(screen.getByText("Stay Details")).toBeInTheDocument();
    ["Room No / Bed", "Duration", "Reason", "Segmental Rent"].forEach((h) =>
      expect(screen.getByText(h)).toBeInTheDocument(),
    );
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("stay-history-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("renders history rows with fallbacks", () => {
    setup({}, [
      { roomName: "R1", bedName: "B1", startDate: "NA", endDate: "Till date", reason: "", rentAmount: 5000 },
    ]);
    expect(screen.getByText("R1/B1")).toBeInTheDocument();
    expect(screen.getByText("N/A - Till date")).toBeInTheDocument();
    expect(screen.getByText("N/A")).toBeInTheDocument();
    expect(screen.getByText("5000")).toBeInTheDocument();
  });

  it("shows the reason when present", () => {
    setup({}, [{ roomName: "R2", bedName: "B2", startDate: "NA", endDate: "NA", reason: "Moved", rentAmount: 1 }]);
    expect(screen.getByText("Moved")).toBeInTheDocument();
    expect(screen.getByText("N/A - N/A")).toBeInTheDocument();
  });
});
