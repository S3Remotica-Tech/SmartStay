/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import KYCTenantDetails from "../../../Pages/CustomerFile/KYCTenantDetails";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, details = {}) =>
  renderWithStore(<KYCTenantDetails show handleClose={vi.fn()} {...props} />, {
    preloadedState: { UsersList: { customerdetails: details } },
  });

describe("KYCTenantDetails", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("KYC Info")).not.toBeInTheDocument();
  });

  it("shows dashes when there is no KYC data", () => {
    setup();
    expect(screen.getByText("KYC Info")).toBeInTheDocument();
    expect(screen.getAllByText("-")).toHaveLength(6);
    expect(screen.getByText("Aadhaar")).toBeInTheDocument();
  });

  it("shows KYC details and the mobile number", () => {
    setup(
      {},
      {
        countryCode: "91",
        mobileNo: "9876543210",
        kycInfo: {
          nameInAadhaar: "Ravi Kumar",
          aadhaarNumber: "1234 5678 9012",
          dateOfBirth: "01/01/1990",
          currentAddress: { fullAddress: "Chennai" },
          permanentAddress: { fullAddress: "Madurai" },
          aadhaarImage: "http://x/a.png",
        },
      },
    );
    expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
    expect(screen.getByText("1234 5678 9012")).toBeInTheDocument();
    expect(screen.getByText("+ 91 9876543210")).toBeInTheDocument();
    expect(screen.getByText("Chennai")).toBeInTheDocument();
    expect(screen.getByText("Madurai")).toBeInTheDocument();
    expect(screen.getByAltText("Profile")).toHaveAttribute("src", "http://x/a.png");
  });

  it("closes", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("kyctenant-details-close-btn"));
    expect(close).toHaveBeenCalled();
  });
});
