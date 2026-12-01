/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import DashboardUpdates from "../../../Pages/Dashboard/DashboardUpdates";

describe("DashboardUpdates", () => {
  it("renders the coming soon placeholder", () => {
    render(<DashboardUpdates />);
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
  });
});
