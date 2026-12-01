/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import BedOverview from "../../../Pages/PayingGuestFile/BedOverview";
import { renderWithStore } from "../../testUtils";

const state = {
  PgList: {
    OccupiedCustomer: { floorName: "Ground", roomName: "101", bedName: "B1", rentAmount: 4500 },
  },
};
const tenant = { bookingDate: "01/07/2025", joiningDate: "10/07/2025" };

const setup = (isBed) =>
  renderWithStore(<BedOverview isBed={isBed} tenant={tenant} />, { preloadedState: state });

describe("BedOverview", () => {
  it("shows bed details from the store", () => {
    setup("OCCUPIED");
    expect(screen.getByText("Ground")).toBeInTheDocument();
    expect(screen.getByText("101")).toBeInTheDocument();
    expect(screen.getByText("B1")).toBeInTheDocument();
    expect(screen.getByText("₹4500 / month")).toBeInTheDocument();
  });

  it("occupied shows CURRENT STAY and check-in date", () => {
    setup("OCCUPIED");
    expect(screen.getByText("CURRENT STAY")).toBeInTheDocument();
    expect(screen.getByText("Check-in on")).toBeInTheDocument();
    expect(screen.getByText("10/07/2025")).toBeInTheDocument();
    expect(screen.queryByText("Booked on")).not.toBeInTheDocument();
  });

  it("notice uses CURRENT STAY without a check-in row", () => {
    setup("NOTICE");
    expect(screen.getByText("CURRENT STAY")).toBeInTheDocument();
    expect(screen.queryByText("Check-in on")).not.toBeInTheDocument();
  });

  it("reserved shows booking details and expected check-in", () => {
    setup("RESERVED");
    expect(screen.getByText("BOOKING DETAILS")).toBeInTheDocument();
    expect(screen.getByText("Booked on")).toBeInTheDocument();
    expect(screen.getByText("01/07/2025")).toBeInTheDocument();
    expect(screen.getByText("Expected Check-in date")).toBeInTheDocument();
  });

  it("empty hides the heading and shows last check-out", () => {
    setup("EMPTY");
    expect(screen.queryByText("CURRENT STAY")).not.toBeInTheDocument();
    expect(screen.queryByText("BOOKING DETAILS")).not.toBeInTheDocument();
    expect(screen.getByText("Last check-out on")).toBeInTheDocument();
  });

  it("does not render dev-only placeholder panels outside development mode", () => {
    setup("OCCUPIED");
    expect(screen.queryByTestId("bed-overview-view-invoices-btn")).not.toBeInTheDocument();
  });
});
