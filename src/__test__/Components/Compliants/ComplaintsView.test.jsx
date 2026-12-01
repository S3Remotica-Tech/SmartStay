/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeAll } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ComplaintsView from "../../../Pages/Compliants/ComplaintsView";
import { renderWithStore } from "../../testUtils";

// react-bootstrap Offcanvas calls window.matchMedia, which jsdom lacks.
beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
});

const updates = [
  {
    update: "Complaint Raised by tenant",
    description: "Tap leaking",
    updatedAt: "01 Jan",
    updatedTime: "10:00",
    comments: [{ commentedBy: "Admin", comment: "Looking into it", initials: "AD" }],
  },
  { update: "Work completed", description: "Fixed", updatedAt: "02 Jan", updatedTime: "11:00" },
];

const setup = (props = {}, ComplianceList = {}, createAccount = {}) =>
  renderWithStore(
    <ComplaintsView show handleClose={vi.fn()} complaintId={42} trigger={1} {...props} />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        createAccount,
        ComplianceList: {
          ComplianceUpdates: { complaintId: 42, complaintUpdates: updates },
          ...ComplianceList,
        },
      },
    },
  );

describe("ComplaintsView", () => {
  it("loads the complaint history for the hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "COMPLAINTSVIEWUPDATES",
      payload: { hostelId: "h1", complaintsId: 42 },
    });
  });

  it("does not load without a complaint id", () => {
    const { store } = setup({ complaintId: undefined });
    expect(store.dispatched).toHaveLength(0);
  });

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("History & Comments")).not.toBeInTheDocument();
  });

  it("renders the timeline with updates and comments", () => {
    setup();
    expect(screen.getByText("History & Comments")).toBeInTheDocument();
    expect(screen.getByText("Complaint Raised by tenant")).toBeInTheDocument();
    expect(screen.getByText("Tap leaking")).toBeInTheDocument();
    expect(screen.getByText("Added at: 02 Jan, 11:00")).toBeInTheDocument();
    expect(screen.getByText("Looking into it")).toBeInTheDocument();
    expect(screen.getByText("AD")).toBeInTheDocument();
  });

  it("shows the account initial when there is no profile picture", () => {
    setup({}, {}, { accountList: { initial: "MK" } });
    expect(screen.getByText("MK")).toBeInTheDocument();
  });

  it("validates a blank comment", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("complaints-view-add-new-comment-textarea"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByTestId("complaints-view-add-comment-btn"));
    expect(screen.getByText("Please enter a comment")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "Add_COMPLIANCE_COMMENT")).toBe(false);
  });

  it("dispatches the add comment action and shows Adding...", () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("complaints-view-add-new-comment-textarea"), {
      target: { value: "Please hurry" },
    });
    fireEvent.click(screen.getByTestId("complaints-view-add-comment-btn"));
    expect(store.dispatched).toContainEqual({
      type: "Add_COMPLIANCE_COMMENT",
      payload: { complaintId: 42, data: { message: "Please hurry" } },
    });
    expect(screen.getByTestId("complaints-view-add-comment-btn")).toHaveTextContent("Adding...");
    expect(screen.getByTestId("complaints-view-add-comment-btn")).toBeDisabled();
  });

  it("refreshes the list and clears the reducer after a successful comment", () => {
    const { store } = setup({}, { statusCodeForAddComplianceComment: 201 });
    expect(store.dispatched).toContainEqual({
      type: "COMPLIANCE-LIST",
      payload: { hostelId: "h1" },
    });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_COMPLIANCE_ADD_COMMENT" });
  });

  it("closes from the arrow icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("complaints-view-close-icon"));
    expect(close).toHaveBeenCalled();
  });
});
