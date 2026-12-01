/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));

// Child dialogs are tested in their own files; here they only show they opened.
// (vi.hoisted because vi.mock factories run before the rest of the file.)
const { stub } = vi.hoisted(() => ({
  stub: (id) => ({
    default: ({ handleClose, onClose, heading }) => (
      <div data-testid={id}>
        {heading}
        <button data-testid={`${id}-close`} onClick={handleClose || onClose}>
          close
        </button>
      </div>
    ),
  }),
}));
vi.mock("../../../Pages/Request/Approve", () => stub("approve-dialog"));
vi.mock("../../../Pages/Request/Deny", () => stub("deny-dialog"));
vi.mock("../../../Pages/Request/BedChangeRequestOverview", () => stub("bed-change-overview"));
vi.mock("../../../Pages/Request/DeleteRequest", () => stub("delete-request-dialog"));

import { toast } from "react-toastify";
import Request from "../../../Pages/Request/Request";

// Request.jsx reads the "Complaints" permission (not a Request module).
const setup = ({ perms = {}, hostelId = "h1" } = {}) => {
  const p = permissionState("Complaints", {
    canRead: true,
    canWrite: true,
    canUpdate: true,
    canDelete: true,
    ...perms,
  });
  return renderWithStore(<Request />, {
    preloadedState: {
      login: { selectedHostel_Id: hostelId },
      UsersList: p.UsersList,
      AssetList: p.AssetList,
    },
  });
};

// The rows are the page's built-in sample data (no API yet):
// 0 = Bed Change / New, 1 = Amenity / Not Assigned, 2 = Amenity / Re-opened.
const openRowMenu = (index, tab = "current") =>
  fireEvent.click(screen.getByTestId(tab === "current" ? `request-icon-2-${index}` : `request-icon-3-${index}`));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Request page", () => {
  describe("layout", () => {
    it("shows the title, search, Add button and the stats strip", () => {
      setup();
      expect(screen.getByText("Request")).toBeInTheDocument();
      expect(screen.getByTestId("request-input-change-input")).toBeEnabled();
      expect(screen.getByTestId("request-add-btn")).toBeEnabled();
      expect(screen.getByText("New Requests")).toBeInTheDocument();
      expect(screen.getByText("Active / In Use")).toBeInTheDocument();
      expect(screen.getByText("In Progress")).toBeInTheDocument();
    });

    it("lists the table headers", () => {
      setup();
      ["Request Type", "Description", "Raised By", "Status", "Raised On", "Stay Area", "Action"].forEach((h) =>
        expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument(),
      );
    });

    it("renders one row per request with its details", () => {
      setup();
      const row = screen.getByTestId("request-action-0");
      expect(within(row).getAllByText("Bed Change").length).toBeGreaterThan(0);
      expect(within(row).getByText("change to bed")).toBeInTheDocument();
      expect(within(row).getByText("Mathu")).toBeInTheDocument();
      expect(within(row).getByText("M")).toBeInTheDocument(); // initials
      expect(within(row).getByText("New")).toBeInTheDocument();
      expect(within(row).getByText("Second Floor")).toBeInTheDocument();
      expect(within(row).getByText("A-101 - B1")).toBeInTheDocument();
      expect(screen.getByTestId("request-action-2")).toHaveTextContent("Re-opened");
    });

    it("typing in search updates the box", () => {
      setup();
      fireEvent.change(screen.getByTestId("request-input-change-input"), { target: { value: "bed" } });
      expect(screen.getByTestId("request-input-change-input")).toHaveValue("bed");
    });
  });

  describe("permissions", () => {
    it("without read access shows Permission Restricted and disables search", () => {
      setup({ perms: { canRead: false } });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByTestId("request-action-0")).not.toBeInTheDocument();
      expect(screen.getByTestId("request-input-change-input")).toBeDisabled();
    });

    it("without write access disables Add", () => {
      setup({ perms: { canWrite: false } });
      expect(screen.getByTestId("request-add-btn")).toBeDisabled();
    });

    it("Add without a hostel shows an error toast", () => {
      setup({ hostelId: "" });
      fireEvent.click(screen.getByTestId("request-add-btn"));
      // Current copy says "vendor"; kept as-is.
      expect(toast.error).toHaveBeenCalledWith(
        "Please add a hostel before adding vendor information.",
        expect.any(Object),
      );
    });

    it("Add with a hostel does nothing yet", () => {
      setup();
      fireEvent.click(screen.getByTestId("request-add-btn"));
      expect(toast.error).not.toHaveBeenCalled();
    });
  });

  describe("current tab", () => {
    it("is the default tab", () => {
      setup();
      expect(screen.getByTestId("request-current-btn").className).toContain("text-[#1E45E1]");
      expect(screen.getByTestId("request-action-0")).toBeInTheDocument();
      expect(screen.queryByTestId("request-action-2-0")).not.toBeInTheDocument();
    });

    it("clicking a Bed Change row opens the bed change overview", () => {
      setup();
      fireEvent.click(screen.getByTestId("request-action-0"));
      expect(screen.getByTestId("bed-change-overview")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("bed-change-overview-close"));
      expect(screen.queryByTestId("bed-change-overview")).not.toBeInTheDocument();
    });

    it("clicking an Amenity row opens nothing", () => {
      setup();
      fireEvent.click(screen.getByTestId("request-action-1"));
      expect(screen.queryByTestId("bed-change-overview")).not.toBeInTheDocument();
    });

    it("the Bed Change menu only offers Check Availability, which navigates to change-bed", () => {
      setup();
      openRowMenu(0);
      expect(screen.queryByTestId("request-approve-btn-0")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("request-check-availability-btn-0"));
      expect(navigate).toHaveBeenCalledWith("/change-bed/h1");
      expect(screen.queryByTestId("request-check-availability-btn-0")).not.toBeInTheDocument();
    });

    it("opening the row menu does not open the row's overview", () => {
      setup();
      openRowMenu(0);
      expect(screen.queryByTestId("bed-change-overview")).not.toBeInTheDocument();
    });

    it("the Amenity menu offers Approve and Deny", () => {
      setup();
      openRowMenu(1);
      expect(screen.getByTestId("request-approve-btn-1")).toBeInTheDocument();
      expect(screen.getByTestId("request-deny-btn-1")).toBeInTheDocument();
      expect(screen.queryByTestId("request-check-availability-btn-1")).not.toBeInTheDocument();
    });

    it("Approve opens the approve dialog and closes the menu", () => {
      setup();
      openRowMenu(1);
      fireEvent.click(screen.getByTestId("request-approve-btn-1"));
      expect(screen.getByTestId("approve-dialog")).toBeInTheDocument();
      expect(screen.queryByTestId("request-approve-btn-1")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("approve-dialog-close"));
      expect(screen.queryByTestId("approve-dialog")).not.toBeInTheDocument();
    });

    it("Deny opens the reject dialog with its heading", () => {
      setup();
      openRowMenu(2);
      fireEvent.click(screen.getByTestId("request-deny-btn-2"));
      expect(screen.getByTestId("deny-dialog")).toHaveTextContent("Reject Amenity Request");
      fireEvent.click(screen.getByTestId("deny-dialog-close"));
      expect(screen.queryByTestId("deny-dialog")).not.toBeInTheDocument();
    });

    it("clicking the dots again closes the menu", () => {
      setup();
      openRowMenu(1);
      openRowMenu(1);
      expect(screen.queryByTestId("request-approve-btn-1")).not.toBeInTheDocument();
    });

    it("clicking outside closes the menu", () => {
      setup();
      openRowMenu(1);
      fireEvent.mouseDown(document.body);
      expect(screen.queryByTestId("request-approve-btn-1")).not.toBeInTheDocument();
    });
  });

  describe("completed tab", () => {
    it("switches tabs", () => {
      setup();
      fireEvent.click(screen.getByTestId("request-completed-btn"));
      expect(screen.getByTestId("request-completed-btn").className).toContain("text-[#1E45E1]");
      expect(screen.getByTestId("request-action-2-0")).toBeInTheDocument();
      expect(screen.queryByTestId("request-action-0")).not.toBeInTheDocument();
    });

    it("the row menu offers Delete, which opens the delete dialog", () => {
      setup();
      fireEvent.click(screen.getByTestId("request-completed-btn"));
      openRowMenu(1, "completed");
      expect(screen.queryByTestId("request-approve-btn-1")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("request-delete-btn-1"));
      expect(screen.getByTestId("delete-request-dialog")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("delete-request-dialog-close"));
      expect(screen.queryByTestId("delete-request-dialog")).not.toBeInTheDocument();
    });

    it("a Bed Change row still opens the overview", () => {
      setup();
      fireEvent.click(screen.getByTestId("request-completed-btn"));
      fireEvent.click(screen.getByTestId("request-action-2-0"));
      expect(screen.getByTestId("bed-change-overview")).toBeInTheDocument();
    });
  });
});
