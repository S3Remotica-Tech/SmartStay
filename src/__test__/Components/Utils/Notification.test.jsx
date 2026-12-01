/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import Notification from "../../../Utils/Notification";

const navigate = vi.fn();
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("../../../Pages/Compliants/ComplaintsView", () => ({
  default: ({ show, handleClose, complaintId }) => (
    <div data-testid="complaints-view" data-id={String(complaintId)} data-show={String(show)}>
      <button onClick={handleClose}>close-complaint</button>
    </div>
  ),
}));

const fmt = (d) =>
  `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
const today = new Date();
const yest = new Date();
yest.setDate(today.getDate() - 1);

const item = (over) => ({
  notificationId: 1,
  requestedAt: fmt(today),
  notificationTitle: "Title",
  notificationDescription: "Desc",
  type: "Kind",
  isRead: false,
  typeCode: 0,
  ...over,
});

const login = (over = {}) => ({
  login: { selectedHostel_Id: "H1", Notification: { unreadCount: 0, listOfNotifications: [] }, ...over },
});

const setup = (loginOver, props = {}) => {
  const handlers = {
    handleClose: vi.fn(),
    handleShowChangeBed: vi.fn(),
    handleMoveToNotice: vi.fn(),
  };
  const r = renderWithStore(<Notification show {...handlers} {...props} />, {
    preloadedState: login(loginOver),
  });
  return { ...r, ...handlers };
};

// The component keeps its list in local state, populated when notificationStatus === 200.
const withList = (list, extra = {}) => ({
  notificationStatus: 200,
  Notification: { unreadCount: 0, listOfNotifications: list },
  ...extra,
});

describe("Notification drawer", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", (q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
    window.matchMedia = globalThis.matchMedia;
    // component selects the whole state; react-redux warns about it
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.useFakeTimers();
    navigate.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("shows header, unread count, empty state and version footer", () => {
    setup({ Notification: { unreadCount: 3, listOfNotifications: [] } });
    expect(screen.getByText("Notifications")).toBeInTheDocument();
    expect(screen.getByText(/3 unread/)).toBeInTheDocument();
    expect(screen.getByText("No notifications available")).toBeInTheDocument();
    expect(screen.getByAltText("smartstay")).toBeInTheDocument();
    expect(screen.getByText(/v .* - \(/)).toBeInTheDocument();
  });

  it("shows 0 unread when Notification is missing", () => {
    setup({ Notification: undefined });
    expect(screen.getByText(/0 unread/)).toBeInTheDocument();
  });

  it("close icon calls handleClose", () => {
    const { handleClose } = setup();
    fireEvent.click(screen.getByTestId("notification-close-icon"));
    expect(handleClose).toHaveBeenCalled();
  });

  it("requests all notifications for the selected hostel; skipped without hostel", () => {
    const a = setup();
    expect(a.store.dispatched).toContainEqual({ type: "ALLNOTIFICATION", payload: "H1" });
    a.unmount();
    const b = setup({ selectedHostel_Id: "" });
    expect(b.store.dispatched.find((d) => d.type === "ALLNOTIFICATION")).toBeUndefined();
  });

  it("marks as read 5s after unread notifications appear", () => {
    const { store } = setup({ Notification: { unreadCount: 2, listOfNotifications: [] } });
    expect(store.dispatched.find((d) => d.type === "READNOTIFICATION")).toBeUndefined();
    act(() => vi.advanceTimersByTime(5000));
    expect(store.dispatched).toContainEqual({ type: "READNOTIFICATION", payload: "H1" });
  });

  it("does not mark as read when unreadCount is 0", () => {
    const { store } = setup();
    act(() => vi.advanceTimersByTime(6000));
    expect(store.dispatched.find((d) => d.type === "READNOTIFICATION")).toBeUndefined();
  });

  it("after a successful read, refreshes and clears the read status", () => {
    const { store } = setup({ readNotificationSuccess: 200 });
    expect(store.dispatched).toContainEqual({ type: "PARTICULAR_HOSTEL_DETAILS", payload: { hostel_id: "H1" } });
    expect(store.dispatched.filter((d) => d.type === "ALLNOTIFICATION").length).toBeGreaterThanOrEqual(2);
    act(() => vi.advanceTimersByTime(100));
    expect(store.dispatched).toContainEqual({ type: "CLEAR_READ_NOTIFICATION" });
  });

  it("ignores other readNotificationSuccess values", () => {
    const { store } = setup({ readNotificationSuccess: 500 });
    expect(store.dispatched.find((d) => d.type === "CLEAR_READ_NOTIFICATION")).toBeUndefined();
  });

  it("on notificationStatus 200 renders the list and clears the status", () => {
    const { store } = setup(withList([item({ notificationId: 1 })]));
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByText("Kind")).toBeInTheDocument();
    expect(screen.queryByText("No notifications available")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(100));
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ALL_NOTIFICATION_STATUS" });
  });

  it("does not populate the list when status is not 200", () => {
    setup({ notificationStatus: 201, Notification: { listOfNotifications: [item()] } });
    expect(screen.getByText("No notifications available")).toBeInTheDocument();
  });

  it("date labels: Today, Yesterday and formatted older dates", () => {
    setup(
      withList([
        item({ notificationId: 1, requestedAt: fmt(today) }),
        item({ notificationId: 2, requestedAt: fmt(yest) }),
        item({ notificationId: 3, requestedAt: "05/01/2020" }),
        item({ notificationId: 4, requestedAt: "25/12/2019" }),
      ]),
    );
    expect(screen.getByText("Today")).toBeInTheDocument();
    expect(screen.getByText("Yesterday")).toBeInTheDocument();
    expect(screen.getByText("5 Jan 2020")).toBeInTheDocument();
    expect(screen.getByText("25 Dec 2019")).toBeInTheDocument();
  });

  it("initials vs icon, unread background vs read divider", () => {
    const { container } = setup(
      withList([
        item({ notificationId: 1, initials: "AB", isRead: false }),
        item({ notificationId: 2, isRead: true }),
      ]),
    );
    expect(screen.getByText("AB")).toBeInTheDocument();
    expect(container.ownerDocument.querySelectorAll(".bg-\\[\\#EDF3FF\\]")).toHaveLength(1);
    expect(container.ownerDocument.querySelectorAll("hr.mb-1")).toHaveLength(1);
  });

  it("shows no action button for unknown type codes", () => {
    setup(withList([item({ typeCode: 99 })]));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("Review (type 4) opens ComplaintsView with the request id, and it can be closed", () => {
    setup(withList([item({ notificationId: 4, typeCode: 4, requestId: 77 })]));
    expect(screen.queryByTestId("complaints-view")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("notification-review-btn-4"));
    const v = screen.getByTestId("complaints-view");
    expect(v).toHaveAttribute("data-id", "77");
    fireEvent.click(screen.getByText("close-complaint"));
    expect(screen.queryByTestId("complaints-view")).not.toBeInTheDocument();
  });

  it("Review without a request id still opens the view with empty id", () => {
    setup(withList([item({ notificationId: 4, typeCode: 4 })]));
    fireEvent.click(screen.getByTestId("notification-review-btn-4"));
    expect(screen.getByTestId("complaints-view")).toHaveAttribute("data-id", "");
  });

  it("Amenities (type 1) dispatches, closes and navigates to tenant details", () => {
    const { store, handleClose } = setup(
      withList([item({ notificationId: 5, typeCode: 1, userId: "U9", fullName: "Jane" })]),
    );
    fireEvent.click(screen.getByTestId("notification-amenities-btn-5"));
    expect(handleClose).toHaveBeenCalled();
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "U9" } });
    expect(navigate).toHaveBeenCalledWith("/tenant/details/U9", {
      state: {
        customerId: "U9",
        hostelId: "H1",
        name: "Jane",
        IsOverView: true,
        scrollTo: "amenities",
      },
    });
  });

  it("Change Bed (type 2) dispatches and opens the change-bed flow", () => {
    const { store, handleShowChangeBed } = setup(
      withList([item({ notificationId: 6, typeCode: 2, userId: "U2" })]),
    );
    fireEvent.click(screen.getByTestId("notification-change-bed-btn-6"));
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "U2" } });
    expect(handleShowChangeBed).toHaveBeenCalledWith(true);
  });

  it("Change Bed without a user id does nothing", () => {
    const { store, handleShowChangeBed } = setup(withList([item({ notificationId: 6, typeCode: 2 })]));
    fireEvent.click(screen.getByTestId("notification-change-bed-btn-6"));
    expect(handleShowChangeBed).not.toHaveBeenCalled();
    expect(store.dispatched.find((d) => d.type === "CUSTOMERDETAILS")).toBeUndefined();
  });

  it("Move to Notice (type 8) hands the notification to the parent", () => {
    const n = item({ notificationId: 8, typeCode: 8 });
    const { handleMoveToNotice } = setup(withList([n]));
    fireEvent.click(screen.getByTestId("notification-move-to-notice-btn-8"));
    expect(handleMoveToNotice).toHaveBeenCalledWith(expect.objectContaining({ notificationId: 8 }));
  });
});
