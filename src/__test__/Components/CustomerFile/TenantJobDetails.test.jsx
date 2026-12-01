/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

vi.mock("../../../Pages/CustomerFile/AddAndUpdateJobDetails", () => ({
  default: ({ editMode, handleClose }) => (
    <div data-testid="job-modal" data-edit={String(editMode)}>
      <button onClick={handleClose}>close-job-modal</button>
    </div>
  ),
}));

import TenantJobDetails from "../../../Pages/CustomerFile/TenantJobDetails";
import { renderWithStore, permissionState } from "../../testUtils";

const setup = (details = {}, flags) => {
  const perm = permissionState("Customers", flags);
  return renderWithStore(<TenantJobDetails />, {
    preloadedState: {
      AssetList: perm.AssetList,
      UsersList: { ...perm.UsersList, customerdetails: details },
    },
  });
};

const job = {
  employmentStatus: "Employed",
  organizationName: "Acme",
  role: "Dev",
  workLocation: "Chennai",
  shiftType: "Day",
  shiftStartsFrom: "09:00",
  shiftEndsAt: "18:00",
};

describe("TenantJobDetails", () => {
  it("shows the empty state with an enabled Add Now button", () => {
    setup({ customerCurrentStatus: "ACTIVE" });
    expect(screen.getByText("Job & Shift Details")).toBeInTheDocument();
    expect(screen.getByTestId("tenant-job-details-add-now-btn")).toBeEnabled();
    expect(screen.queryByTestId("tenant-job-details-edit-icon")).not.toBeInTheDocument();
  });

  it("opens the add modal in add mode and closes it", () => {
    setup({ customerCurrentStatus: "ACTIVE" });
    fireEvent.click(screen.getByTestId("tenant-job-details-add-now-btn"));
    expect(screen.getByTestId("job-modal")).toHaveAttribute("data-edit", "false");
    fireEvent.click(screen.getByText("close-job-modal"));
    expect(screen.queryByTestId("job-modal")).not.toBeInTheDocument();
  });

  it.each(["BOOKED", "INACTIVE", "VACATED", "DRAFT", "SETTLEMENT_GENERATED"])(
    "disables Add Now for %s tenants",
    (status) => {
      setup(
        status === "BOOKED"
          ? { hostelInfo: { currentStatus: "BOOKED" } }
          : { customerCurrentStatus: status },
      );
      expect(screen.getByTestId("tenant-job-details-add-now-btn")).toBeDisabled();
    },
  );

  it("disables Add Now without update permission", () => {
    setup({ customerCurrentStatus: "ACTIVE" }, { canRead: true, canWrite: true, canUpdate: false, canDelete: true });
    expect(screen.getByTestId("tenant-job-details-add-now-btn")).toBeDisabled();
  });

  it("shows job details and opens the edit modal", () => {
    setup({ customerCurrentStatus: "ACTIVE", customerJobs: job });
    expect(screen.getByText("Employed")).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Chennai")).toBeInTheDocument();
    expect(screen.getByText("09:00 - 18:00")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tenant-job-details-edit-icon"));
    expect(screen.getByTestId("job-modal")).toHaveAttribute("data-edit", "true");
  });

  it("falls back to N/A for missing fields and hides edit for vacated tenants", () => {
    setup({ customerCurrentStatus: "VACATED", customerJobs: [{ organizationName: "Acme" }] });
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getAllByText("N/A").length).toBeGreaterThan(0);
    expect(screen.queryByTestId("tenant-job-details-edit-icon")).not.toBeInTheDocument();
  });
});
