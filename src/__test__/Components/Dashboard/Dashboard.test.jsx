/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, within } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const { mediaQuery } = vi.hoisted(() => ({ mediaQuery: vi.fn(() => false) }));

vi.mock("chart.js/auto", () => ({}));
vi.mock("react-circular-progressbar/dist/styles.css", () => ({}));
vi.mock("@mui/material/useMediaQuery", () => ({ default: mediaQuery }));
vi.mock("@mui/material/styles", () => ({
  useTheme: () => ({ breakpoints: { down: (k) => `down-${k}` } }),
}));
vi.mock("react-fast-marquee", () => ({
  default: ({ children }) => <div data-testid="marquee">{children}</div>,
}));

// Child panels -> stubs exposing their props.
vi.mock("../../../Pages/Dashboard/DashCoreAnalytics", () => ({
  default: (props) => <div data-testid="stub-core-analytics">{JSON.stringify(props)}</div>,
}));
vi.mock("../../../Pages/Dashboard/DashExpense&Profit", () => ({
  default: (props) => <div data-testid="stub-expense-profit">{JSON.stringify(props)}</div>,
}));
vi.mock("../../../Pages/Dashboard/DashQuickAccess", () => ({
  default: (props) => <div data-testid="stub-quick-access">{JSON.stringify(props)}</div>,
}));
vi.mock("../../../Pages/Dashboard/DashRequestsAndComplaints", () => ({
  default: (props) => <div data-testid="stub-requests">{JSON.stringify(props)}</div>,
}));
vi.mock("../../../Pages/Dashboard/DashboardAnnouncement", () => ({
  default: (props) => <div data-testid="stub-announcement">{JSON.stringify(props)}</div>,
}));

import Dashboard from "../../../Pages/Dashboard/Dashboard";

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

const dashboardList = {
  roomsBeds: {
    totalRooms: 12,
    totalBeds: 40,
    sharingInfo: [
      { shareType: "2 Sharing", occupiedBeds: 8, occupancyRatio: 80, availableRooms: 1, totalRooms: 5, totalBeds: 10 },
      { shareType: "3 Sharing", occupiedBeds: 9, occupancyRatio: 60, availableRooms: 2, totalRooms: 5, totalBeds: 15 },
    ],
  },
  occupancy: {
    occupiedBeds: 30,
    availableBeds: 10,
    occupancyRate: "75%",
    occupancyRateFromLastMonth: "5%",
  },
  tenantsSummary: { totalTenants: 33, checkInTenants: 30, noticePeriod: 2, nextCheckout: "12 Dec 2026" },
  advanceSummary: { totalAdvance: 50000, advanceHolding: 42000, otherDeduction: 1500 },
};

const buildState = ({ perms, hostelId = "h1", PgList = {}, UsersList = {}, createAccount = {} } = {}) => {
  const p = permissionState("Dashboard", { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms });
  return {
    login: { selectedHostel_Id: hostelId },
    PgList,
    AssetList: p.AssetList,
    UsersList: { ...UsersList, hotelDetailsinPg: { ...p.UsersList.hotelDetailsinPg, ...UsersList.hotelDetailsinPg } },
    createAccount,
  };
};

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (opts) => renderWithStore(<Dashboard />, { preloadedState: buildState(opts), route: "/dashboard" });

const cardOf = (title) => screen.getByText(title, { selector: "h3" }).closest(".shadow-sm");

const spinner = (container) => container.querySelector(".animate-spin");

describe("Dashboard", () => {
  beforeEach(() => {
    mediaQuery.mockReturnValue(false);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  describe("initial load", () => {
    it("dispatches GET_DASHBOARD_SAGA once with the hostel and This Month filter", () => {
      const { store } = setup();
      const loads = store.dispatched.filter((a) => a.type === "GET_DASHBOARD_SAGA");
      expect(loads).toEqual([
        { type: "GET_DASHBOARD_SAGA", payload: { hostelId: "h1", filters: { occupancyFilter: "This Month" } } },
      ]);
    });

    it("does not dispatch without a selected hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(store.dispatched).toEqual([]);
    });

    it("shows the spinner while loading and hides it once dashboardList arrives", () => {
      const { store, container } = setup();
      expect(spinner(container)).toBeInTheDocument();
      updateState(store, buildState({ PgList: { dashboardList } }));
      expect(spinner(container)).not.toBeInTheDocument();
    });

    it("reloads when the hostel changes, but not for unrelated state changes", () => {
      const { store } = setup();
      updateState(store, buildState({ PgList: { dashboardList } }));
      updateState(store, buildState({ hostelId: "h2", PgList: { dashboardList } }));
      updateState(store, buildState({ hostelId: "h2", PgList: { dashboardList: { ...dashboardList } } }));
      const loads = store.dispatched.filter((a) => a.type === "GET_DASHBOARD_SAGA");
      expect(loads.map((a) => a.payload.hostelId)).toEqual(["h1", "h2"]);
      expect(loads[1].payload.filters).toEqual({ occupancyFilter: "This Month" });
    });

    it("dispatches again for every hostel switch, including back to a previous hostel", () => {
      const { store } = setup();
      updateState(store, buildState({ hostelId: "h2" }));
      updateState(store, buildState({ hostelId: "h1" }));
      const loads = store.dispatched.filter((a) => a.type === "GET_DASHBOARD_SAGA");
      expect(loads.map((a) => a.payload.hostelId)).toEqual(["h1", "h2", "h1"]);
    });

    it("renders the child panels with no props", () => {
      setup({ PgList: { dashboardList } });
      expect(screen.getByTestId("stub-quick-access")).toHaveTextContent("{}");
      expect(screen.getByTestId("stub-expense-profit")).toHaveTextContent("{}");
      expect(screen.getByTestId("stub-core-analytics")).toHaveTextContent("{}");
      expect(screen.getByTestId("stub-requests")).toHaveTextContent("{}");
    });
  });

  describe("status-code follow-ups", () => {
    it("clears REMOVE_GET_DASHBOARD_REDUCER 200ms after mount when the status is already 200", () => {
      vi.useFakeTimers();
      const { store } = setup({ PgList: { getDashboardSuccessStatus: 200 } });
      act(() => vi.advanceTimersByTime(199));
      expect(store.dispatched).not.toContainEqual({ type: "REMOVE_GET_DASHBOARD_REDUCER" });
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_GET_DASHBOARD_REDUCER" });
    });

    it("does NOT react to the status code arriving after mount (useState used as an effect)", () => {
      // Pinned: Dashboard.jsx:298 uses useState(() => …, deps) instead of useEffect,
      // so it only runs once at mount and never re-runs on status changes.
      vi.useFakeTimers();
      const { store, container } = setup();
      updateState(store, buildState({ PgList: { getDashboardSuccessStatus: 200 } }));
      act(() => vi.advanceTimersByTime(1000));
      expect(store.dispatched).not.toContainEqual({ type: "REMOVE_GET_DASHBOARD_REDUCER" });
      expect(spinner(container)).toBeInTheDocument();
    });

    it("stops loading and clears the network error after 3s", () => {
      vi.useFakeTimers();
      const { store, container } = setup();
      updateState(store, buildState({ createAccount: { networkError: "down" } }));
      expect(spinner(container)).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(2999));
      expect(store.dispatched).not.toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
      act(() => vi.advanceTimersByTime(1));
      expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    });

    it("stops loading and clears the access restriction error after 100ms", () => {
      vi.useFakeTimers();
      const { store, container } = setup();
      updateState(store, buildState({ UsersList: { accessRestrictionError: "nope" } }));
      expect(spinner(container)).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    });
  });

  describe("permission gating", () => {
    it("shows the permission message when Dashboard read is denied and nothing is loading", () => {
      const { store } = setup({ perms: { canRead: false }, hostelId: "" });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByTestId("stub-quick-access")).not.toBeInTheDocument();
      expect(store.dispatched).toEqual([]);
    });

    it("still fetches and renders the dashboard while loading even without read permission", () => {
      // Pinned: Dashboard.jsx:56-60 sets loading=false, then the fetch effect (232-254)
      // sets loading=true, so `!canReadDashboard && !loading` (432) is false and the
      // dashboard renders until data/error arrives.
      const { store } = setup({ perms: { canRead: false } });
      expect(store.dispatched.map((a) => a.type)).toContain("GET_DASHBOARD_SAGA");
      expect(screen.queryByText("Permission Restricted !")).not.toBeInTheDocument();
      expect(screen.getByTestId("stub-quick-access")).toBeInTheDocument();
      updateState(store, buildState({ perms: { canRead: false }, PgList: { dashboardList } }));
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    });

    it("denied state is per-module: another module's permission does not grant access", () => {
      const p = permissionState("Expenses");
      renderWithStore(<Dashboard />, {
        preloadedState: { login: { selectedHostel_Id: "" }, PgList: {}, ...p, createAccount: {} },
      });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    });
  });

  describe("cards", () => {
    it("renders stats from the store", () => {
      setup({ PgList: { dashboardList } });
      const rooms = cardOf("Rooms & Beds");
      expect(within(rooms).getByText("Total Rooms").nextSibling).toHaveTextContent("12");
      expect(within(rooms).getByText("Total Beds").nextSibling).toHaveTextContent("40");
      expect(within(rooms).getByText(/2 Sharing/)).toHaveTextContent("2 Sharing: 8");
      expect(within(rooms).getByText(/3 Sharing/)).toHaveTextContent("3 Sharing: 9");

      const occ = cardOf("Occupancy");
      expect(within(occ).getByText("Occupied Beds").nextSibling).toHaveTextContent("30");
      expect(within(occ).getByText("Available Beds").nextSibling).toHaveTextContent("10");
      expect(within(occ).getByText("75%")).toBeInTheDocument();
      expect(occ.querySelector(".bg-\\[\\#00C950\\]")).toHaveStyle({ width: "75%" });
      expect(within(occ).getByText(/from last month/).parentElement).toHaveTextContent("5% from last month");
      expect(within(occ).getByText(/from last month/).parentElement).toHaveStyle({ color: "#00A63E" });

      const ten = cardOf("Tenants");
      expect(within(ten).getByText("Total Tenants").nextSibling).toHaveTextContent("33");
      expect(within(ten).getByText("Check-in Tenants").nextSibling).toHaveTextContent("30");
      expect(within(ten).getByText("2 Tenants")).toBeInTheDocument();
      expect(within(ten).getByText(/Next Checkout/)).toHaveTextContent("Next Checkout : 12 Dec 2026");

      const adv = cardOf("Advance Holding");
      expect(within(adv).getByText("Total Advance").nextSibling).toHaveTextContent("₹ 50000");
      expect(within(adv).getByText("Advance Holding", { selector: "span" }).nextSibling).toHaveTextContent("₹ 42000");
      expect(within(adv).getByText(/₹\s+1500/)).toBeInTheDocument();
      expect(within(adv).getByText("Non-Refundable & more")).toBeInTheDocument();
    });

    it("negative month-over-month occupancy is red", () => {
      setup({ PgList: { dashboardList: { ...dashboardList, occupancy: { ...dashboardList.occupancy, occupancyRateFromLastMonth: "-3%" } } } });
      const line = within(cardOf("Occupancy")).getByText(/from last month/).parentElement;
      expect(line).toHaveTextContent("-3% from last month");
      expect(line).toHaveStyle({ color: "#E53935" });
    });

    it("falls back to zeros / placeholders with no data", () => {
      setup({ PgList: {} });
      expect(within(cardOf("Rooms & Beds")).getByText("Total Rooms").nextSibling).toHaveTextContent("0");
      expect(within(cardOf("Rooms & Beds")).getByText("No sharing Details are there!")).toBeInTheDocument();
      expect(within(cardOf("Occupancy")).getByText("Occupied Beds").nextSibling).toHaveTextContent("0");
      expect(within(cardOf("Tenants")).getByText("No Tenants")).toBeInTheDocument();
      expect(within(cardOf("Tenants")).queryByText(/Next Checkout/)).not.toBeInTheDocument();
      expect(within(cardOf("Advance Holding")).getByText("Total Advance").nextSibling).toHaveTextContent("₹ 0");
    });

    it("always shows a red 'from last month' line on Occupancy even without data", () => {
      // Pinned: Dashboard.jsx:116 builds nextMonth as `${… || ""} ` (trailing space), so it
      // is always truthy; parseFloat(" ") is NaN -> TrendDown/red, and the bar width is "NaN%".
      setup({ PgList: {} });
      const line = within(cardOf("Occupancy")).getByText(/from last month/).parentElement;
      expect(line).toHaveStyle({ color: "#E53935" });
    });

    it("shows '-' when nextCheckout is the string 'null'", () => {
      setup({ PgList: { dashboardList: { ...dashboardList, tenantsSummary: { ...dashboardList.tenantsSummary, nextCheckout: "null" } } } });
      expect(within(cardOf("Tenants")).getByText(/Next Checkout/)).toHaveTextContent("Next Checkout : -");
    });

    it("toggles the chevron on Occupancy/Tenants/Advance only, one card open at a time, and closes on outside click", () => {
      const { container } = setup({ PgList: { dashboardList } });
      expect(screen.queryByTestId("dashboard-action-1")).not.toBeInTheDocument();
      const a2 = screen.getByTestId("dashboard-action-2");
      const a3 = screen.getByTestId("dashboard-action-3");
      expect(screen.getByTestId("dashboard-action-4")).toBeInTheDocument();
      const svgOf = (el) => el.querySelector("svg").innerHTML;
      const closed = svgOf(a2);
      fireEvent.click(a2);
      const opened = svgOf(a2);
      expect(opened).not.toBe(closed);
      fireEvent.click(a3);
      expect(svgOf(a2)).toBe(closed);
      expect(svgOf(a3)).toBe(opened);
      // dropdownRef is never attached (its dropdown is commented out), so outside clicks do not close.
      fireEvent.mouseDown(container);
      expect(svgOf(a3)).toBe(opened);
      fireEvent.click(a3);
      expect(svgOf(a3)).toBe(closed);
    });

    it("opens the sharing breakdown from the info icon and closes it on an outside click", () => {
      setup({ PgList: { dashboardList } });
      fireEvent.click(screen.getByTestId("dashboard-icon-1"));
      expect(screen.getByText("Detailed Sharing Breakdown")).toBeInTheDocument();
      expect(screen.getByText("1 Rooms Available")).toBeInTheDocument();
      expect(screen.getByText("2 Rooms Available")).toBeInTheDocument();
      fireEvent.mouseDown(screen.getByText("Detailed Sharing Breakdown"));
      expect(screen.getByText("Detailed Sharing Breakdown")).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByText("Detailed Sharing Breakdown")).not.toBeInTheDocument();
    });

    it("the info icon does nothing without sharing data", () => {
      setup({ PgList: {} });
      fireEvent.click(screen.getByTestId("dashboard-icon-1"));
      expect(screen.queryByText("Detailed Sharing Breakdown")).not.toBeInTheDocument();
    });
  });

  describe("tabs", () => {
    it("switches between Dashboard, Announcement and Updates", () => {
      setup({ PgList: { dashboardList } });
      expect(screen.getByTestId("dashboard-dashboard-btn")).toHaveClass("text-[#1E45E1]");
      fireEvent.click(screen.getByTestId("dashboard-announcement-btn"));
      expect(screen.getByTestId("stub-announcement")).toHaveTextContent("{}");
      expect(screen.queryByTestId("stub-quick-access")).not.toBeInTheDocument();
      expect(screen.getByTestId("dashboard-announcement-btn")).toHaveClass("text-[#1E45E1]");
      fireEvent.click(screen.getByTestId("dashboard-updates-btn"));
      expect(screen.getByText("Coming Soon")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("dashboard-dashboard-btn"));
      expect(screen.getByTestId("stub-quick-access")).toBeInTheDocument();
    });

    it("stacks the tab bar on small screens", () => {
      mediaQuery.mockReturnValue(true);
      setup({ PgList: { dashboardList } });
      expect(screen.getByTestId("dashboard-dashboard-btn").parentElement).toHaveClass("flex-col");
      expect(mediaQuery).toHaveBeenCalledWith("down-sm");
    });
  });

  describe("plan expiry warning", () => {
    it("is hidden when more than 15 days remain", () => {
      setup({ UsersList: { hotelDetailsinPg: { remainingDaysLeft: 16 } } });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("warns with the day count and dismisses on OK", () => {
      setup({ UsersList: { hotelDetailsinPg: { remainingDaysLeft: 5 } } });
      expect(screen.getByRole("alert")).toHaveTextContent("Your plan will expire in 5 days!");
      expect(screen.getByRole("alert")).toHaveClass("bg-yellow-100");
      fireEvent.click(screen.getByTestId("dashboard-ok-btn"));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("uses singular 'day' for 1 day", () => {
      setup({ UsersList: { hotelDetailsinPg: { remainingDaysLeft: 1 } } });
      expect(screen.getByRole("alert")).toHaveTextContent("Your plan will expire in 1 day!");
    });

    it("shows the expired message at 0 or fewer days", () => {
      setup({ UsersList: { hotelDetailsinPg: { remainingDaysLeft: 0 } } });
      expect(screen.getByRole("alert")).toHaveTextContent("Your plan has expired!");
      expect(screen.getByRole("alert")).toHaveClass("bg-red-100");
    });
  });
});
