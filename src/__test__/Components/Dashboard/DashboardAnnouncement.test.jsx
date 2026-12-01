/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";
import DashboardAnnouncement from "../../../Pages/Dashboard/DashboardAnnouncement";

// NOTE: the whole announcement feature in DashboardAnnouncement.jsx (state,
// effects, ANNOUNCEMENTLIST / ADDANNOUNCEMENT / DELETEANNOUNCEMENT /
// GETCOMMENTS / CREATECOMMENTS dispatches, cards, modals) is commented out
// (lines 8-402 and 406-1808). The component currently renders only
// <ComingSoon />, so these tests pin that placeholder behaviour.

vi.mock("../../../Utils/ComingSoon", () => ({
  default: () => <div data-testid="coming-soon-stub">Coming Soon</div>,
}));

const announcementState = {
  login: { selectedHostel_Id: 7 },
  createAccount: {
    accountList: [{ user_details: { first_name: "Asha", last_name: "K" } }],
    networkError: "",
  },
  PgList: {
    statuscodeForAnnounceMentList: 200,
    announcementList: {
      announcements: [
        {
          id: 1,
          title: "Water cut",
          description: "No water on Sunday",
          createdat: "2026-11-01T00:00:00Z",
          like_count: 3,
          comment_count: 2,
        },
      ],
    },
    statuscodeForAddAnnouncement: 200,
    deleteAnnounmentSuccessStatus: 200,
    addCommentsSuccessStatus: 200,
    getCommentsSuccessStatus: 200,
    addSubCommentsSuccessStatus: 200,
    announcementErrorStatus: 201,
    CommentsList: [{ id: 9, comment: "ok" }],
    TitleAlready: "",
    TittleUnique: "",
  },
  ...permissionState("Announcement"),
};

describe("DashboardAnnouncement", () => {
  it("renders only the Coming Soon placeholder", () => {
    renderWithStore(<DashboardAnnouncement />, {
      preloadedState: announcementState,
    });
    expect(screen.getByTestId("coming-soon-stub")).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
  });

  it("does not render announcement cards, counts, or the add button even when the store has data", () => {
    renderWithStore(<DashboardAnnouncement />, {
      preloadedState: announcementState,
    });
    expect(screen.queryByText("Water cut")).not.toBeInTheDocument();
    expect(screen.queryByText("No water on Sunday")).not.toBeInTheDocument();
    expect(screen.queryByText(/Announcement/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("dispatches nothing on mount, even with a hostel id and 200 status codes in the store", () => {
    // Pinned: no ANNOUNCEMENTLIST load and no CLEAR_* / REMOVE_* follow-ups,
    // because every effect is commented out.
    const { store } = renderWithStore(<DashboardAnnouncement />, {
      preloadedState: announcementState,
    });
    expect(store.dispatched).toEqual([]);
  });

  it("renders the same placeholder without permissions or announcement state", () => {
    const { store } = renderWithStore(<DashboardAnnouncement />, {
      preloadedState: permissionState("Announcement", {
        canRead: false,
        canWrite: false,
        canUpdate: false,
        canDelete: false,
      }),
    });
    expect(screen.getByTestId("coming-soon-stub")).toBeInTheDocument();
    expect(
      screen.queryByText("You do not have access to view Announcement"),
    ).not.toBeInTheDocument();
    expect(store.dispatched).toEqual([]);
  });

  it("renders with an empty store (no slices read)", () => {
    renderWithStore(<DashboardAnnouncement />);
    expect(screen.getByTestId("coming-soon-stub")).toBeInTheDocument();
  });

  it("is wrapped with the error boundary HOC", () => {
    expect(DashboardAnnouncement.displayName).toBe(
      "withErrorBoundary(DashboardAnnouncement)",
    );
  });
});
