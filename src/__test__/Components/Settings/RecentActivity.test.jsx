/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import RecentActivity from "../../../Pages/Settings/RecentActivity";
import { renderWithStore } from "../../testUtils";

describe("RecentActivity", () => {
  it("renders the activity timeline", () => {
    renderWithStore(<RecentActivity />);
    expect(screen.getByText("Created New User")).toBeInTheDocument();
    expect(screen.getByText("Added New Booking")).toBeInTheDocument();
    expect(screen.getByText("Complaint #CMP112 In Progress")).toBeInTheDocument();
    expect(screen.getByText("Added at 25 Oct 2025, 1:00 PM")).toBeInTheDocument();
  });

  it("renders comments with author and fallback initials", () => {
    renderWithStore(<RecentActivity />);
    expect(screen.getByText("Nagarajan - Admin")).toBeInTheDocument();
    expect(screen.getByText("added a Comment")).toBeInTheDocument();
    expect(screen.getByText("Complaint will resolve by tomorrow")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument();
  });
});
