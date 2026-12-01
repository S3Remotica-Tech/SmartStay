/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import RequestedAmenities from "../../../Pages/CustomerFile/RequestedAmenities";
import { renderWithStore } from "../../testUtils";

const setup = (details) => renderWithStore(<RequestedAmenities />, { preloadedState: { UsersList: { customerdetails: details } } });

describe("RequestedAmenities", () => {
  it("shows the empty state", () => {
    setup({});
    expect(screen.getByText("Requested Amenities")).toBeInTheDocument();
    expect(screen.getByText("No Requested Amenities")).toBeInTheDocument();
  });

  it("lists requested amenities with price and frequency", () => {
    setup({
      requestedAmenities: [
        { amenityId: "a1", amenityName: "WiFi", price: 200, type: "Monthly" },
        { amenityId: "a2", amenityName: "Laundry", price: 50, type: "Weekly" },
      ],
    });
    expect(screen.getByText("WiFi")).toBeInTheDocument();
    expect(screen.getByText("₹200/m")).toBeInTheDocument();
    expect(screen.getByText("₹50/Weekly")).toBeInTheDocument();
    expect(screen.queryByText("No Requested Amenities")).not.toBeInTheDocument();
  });

  it("keeps Approve and Deny disabled", () => {
    setup({ requestedAmenities: [{ amenityId: "a1", amenityName: "WiFi", price: 1, type: "Monthly" }] });
    expect(screen.getByTestId("requested-amenities-approve-btn-a1")).toBeDisabled();
    expect(screen.getByTestId("requested-amenities-deny-btn-a1")).toBeDisabled();
  });
});
