/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act, within } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import DashRequestAndComplaints from "../../../Pages/Dashboard/DashRequestsAndComplaints";

const buildState = (dashboardList = {}, pg = {}) => ({
  login: { selectedHostel_Id: "h1" },
  PgList: { dashboardList, ...pg },
});

const setup = (dashboardList = {}, pg = {}) =>
  renderWithStore(<DashRequestAndComplaints />, {
    preloadedState: buildState(dashboardList, pg),
  });

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

// Panel header labels render as several text nodes ("Tenant Requests (", "5", ")").
const headerLabel = (text) =>
  screen.getByText(
    (_c, el) => el.tagName === "LABEL" && el.textContent.replace(/\s+/g, " ").trim() === text,
  );
const panel = (prefix) =>
  screen
    .getByText((_c, el) => el.tagName === "LABEL" && el.textContent.trim().startsWith(prefix))
    .closest(".flex-col");

// Stat tile: count label sits in the tile just before the caption label.
const statCount = (panelEl, caption) =>
  within(panelEl).getByText(caption).closest(".text-center").querySelector("label").textContent;

const requests = [
  {
    requestId: 1,
    customerName: "Ravi",
    roomName: "A-204",
    description: "AC not working",
    type: "Maintenance",
    status: "Pending",
    date: "2 hours ago",
  },
  {
    requestId: 2,
    customerName: "",
    roomName: null,
    description: "WiFi reset",
    type: "Amenity",
    status: " IN PROGRESS ",
    date: "5 hours ago",
  },
  {
    requestId: 3,
    customerName: "Kumar",
    description: "Weird",
    type: "Other",
    status: "Escalated",
    date: "1 day ago",
  },
];

const complaints = [
  {
    tenantId: 10,
    fullName: "Meena",
    roomName: "B-101",
    complaintDescription: "Tap leaking",
    complaintType: "Plumbing",
    status: "resolved",
    complaintDate: "01-11-2026",
  },
  {
    tenantId: 11,
    fullName: null,
    roomName: "",
    complaintDescription: "Noise",
    complaintType: "Other",
    status: "",
    complaintDate: "02-11-2026",
  },
  {
    tenantId: 12,
    fullName: "Arun",
    roomName: "C-1",
    complaintDescription: "Door",
    complaintType: "Carpentry",
    status: "Open",
    complaintDate: "03-11-2026",
  },
];

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("DashRequestAndComplaints - initial render", () => {
  it("renders header, default period and dispatches nothing on mount", () => {
    const { store } = setup();
    expect(screen.getByText("Tenant Requests & Complaints")).toBeInTheDocument();
    expect(screen.getByTestId("dash-requests-and-complaints-show-request-filter-btn")).toHaveTextContent(
      "This Month",
    );
    act(() => vi.advanceTimersByTime(1000));
    // complaintRequestFilter reload is commented out (DashRequestsAndComplaints.jsx:141-156).
    expect(store.dispatched).toEqual([]);
  });

  it("falls back to zero totals, zero stats and empty states", () => {
    setup();
    expect(headerLabel("Tenant Requests (0)")).toBeInTheDocument();
    expect(headerLabel("Tenant Complaints (0)")).toBeInTheDocument();
    const req = panel("Tenant Requests");
    const comp = panel("Tenant Complaints");
    for (const p of [req, comp]) {
      expect(statCount(p, "Pending")).toBe("0");
      expect(statCount(p, "In Progress")).toBe("0");
      expect(statCount(p, "Resolved")).toBe("0");
    }
    expect(within(req).getByText("No requests are there")).toBeInTheDocument();
    expect(within(comp).getByText("No complaints are there")).toBeInTheDocument();
  });

  it("falls back the same way when dashboardList is undefined", () => {
    setup(undefined);
    expect(headerLabel("Tenant Requests (0)")).toBeInTheDocument();
    expect(screen.getByText("No requests are there")).toBeInTheDocument();
    expect(screen.getByText("No complaints are there")).toBeInTheDocument();
  });

  it("crashes when the PgList slice is missing", () => {
    // DashRequestsAndComplaints.jsx:165 reads state.PgList.getDashboardSuccessStatus without ?.
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      renderWithStore(<DashRequestAndComplaints />, { preloadedState: { login: {} } }),
    ).toThrow();
  });
});

describe("DashRequestAndComplaints - stats", () => {
  it("renders request and complaint totals and per-status counts", () => {
    setup({
      tenantRequests: { total: 9, pending: 4, inprogress: 3, resolved: 2 },
      tenantComplaints: { total: 12, pending: 5, inprogress: 0, resolved: 7 },
    });
    expect(headerLabel("Tenant Requests (9)")).toBeInTheDocument();
    expect(headerLabel("Tenant Complaints (12)")).toBeInTheDocument();
    const req = panel("Tenant Requests");
    expect(statCount(req, "Pending")).toBe("4");
    expect(statCount(req, "In Progress")).toBe("3");
    expect(statCount(req, "Resolved")).toBe("2");
    const comp = panel("Tenant Complaints");
    expect(statCount(comp, "Pending")).toBe("5");
    expect(statCount(comp, "In Progress")).toBe("0");
    expect(statCount(comp, "Resolved")).toBe("7");
  });
});

describe("DashRequestAndComplaints - request list", () => {
  it("renders each request with name, room, title, type, time and status", () => {
    setup({ dashboardRequests: requests });
    const req = panel("Tenant Requests");
    expect(within(req).queryByText("No requests are there")).not.toBeInTheDocument();
    expect(within(req).getByText("Ravi")).toBeInTheDocument();
    expect(within(req).getByText("A-204")).toBeInTheDocument();
    expect(within(req).getByText("AC not working")).toBeInTheDocument();
    expect(within(req).getByText("Maintenance")).toBeInTheDocument();
    expect(within(req).getByText("2 hours ago")).toBeInTheDocument();
    // Empty customerName -> "-".
    expect(within(req).getByText("-")).toBeInTheDocument();
  });

  it("styles statuses case/space-insensitively with a grey fallback", () => {
    setup({ dashboardRequests: requests });
    const req = panel("Tenant Requests");
    expect(within(req).getByText("Pending", { selector: "span" }).className).toContain(
      "bg-orange-50 text-orange-500",
    );
    expect(within(req).getByText("IN PROGRESS").className).toContain("bg-blue-50 text-blue-500");
    expect(within(req).getByText("Escalated").className).toContain("bg-gray-100 text-gray-500");
  });

  it("omits the room chip when roomName is missing", () => {
    setup({ dashboardRequests: [requests[1]] });
    const req = panel("Tenant Requests");
    expect(req.querySelector(".bg-\\[\\#98A2B3\\]")).toBeNull();
  });

  it("always renders the request status pill, even with no status", () => {
    const { container } = setup({
      dashboardRequests: [{ requestId: 4, customerName: "X", description: "d" }],
    });
    // Unlike complaints, requests have no `item.status &&` guard: an empty grey pill shows.
    expect(container.querySelectorAll("span.bg-gray-100.text-gray-500")).toHaveLength(1);
  });
});

describe("DashRequestAndComplaints - complaint list", () => {
  it("renders each complaint with name, room, title, type, date and status", () => {
    setup({ tenantcomplaint: complaints });
    const comp = panel("Tenant Complaints");
    expect(within(comp).getByText("Meena")).toBeInTheDocument();
    expect(within(comp).getByText("B-101")).toBeInTheDocument();
    expect(within(comp).getByText("Tap leaking")).toBeInTheDocument();
    expect(within(comp).getByText("Plumbing")).toBeInTheDocument();
    expect(within(comp).getByText("01-11-2026")).toBeInTheDocument();
    expect(within(comp).getByText("resolved").className).toContain("bg-green-50 text-green-600");
    expect(within(comp).getByText("Open").className).toContain("bg-purple-50 text-purple-600");
    expect(within(comp).getByText("-")).toBeInTheDocument(); // null fullName
  });

  it("hides the status pill and room chip when they are empty", () => {
    setup({ tenantcomplaint: [complaints[1]] });
    const comp = panel("Tenant Complaints");
    expect(within(comp).getByText("Noise")).toBeInTheDocument();
    expect(comp.querySelectorAll("span.rounded.h-fit")).toHaveLength(0);
    expect(comp.querySelector(".bg-gray-400")).toBeNull();
  });

  it("does not read complaints from the dashboardRequests key", () => {
    setup({ dashboardRequests: requests });
    expect(screen.getByText("No complaints are there")).toBeInTheDocument();
  });
});

describe("DashRequestAndComplaints - filter and view-all", () => {
  it("keeps the period button disabled so the filter never opens", () => {
    const { store } = setup({ filters: ["This Month", "Last Week"] });
    const btn = screen.getByTestId("dash-requests-and-complaints-show-request-filter-btn");
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(
      screen.queryByTestId("dash-requests-and-complaints-request-date-btn-Last Week"),
    ).not.toBeInTheDocument();
    expect(store.dispatched).toEqual([]);
  });

  it("hides the View All buttons outside development mode", () => {
    setup();
    expect(screen.queryByTestId("dash-requests-and-complaints-view-all-requests-btn")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("dash-requests-and-complaints-view-all-complaints-btn"),
    ).not.toBeInTheDocument();
  });

  it("shows disabled View All buttons in development mode", () => {
    vi.stubEnv("MODE", "development");
    const { store } = setup();
    const r = screen.getByTestId("dash-requests-and-complaints-view-all-requests-btn");
    const c = screen.getByTestId("dash-requests-and-complaints-view-all-complaints-btn");
    expect(r).toBeDisabled();
    expect(c).toBeDisabled();
    expect(r).toHaveTextContent("View All Requests");
    expect(c).toHaveTextContent("View All Complaints");
    fireEvent.click(r);
    fireEvent.click(c);
    expect(store.dispatched).toEqual([]);
  });
});

describe("DashRequestAndComplaints - dashboard status reset", () => {
  it("dispatches REMOVE_GET_DASHBOARD_REDUCER 200ms after mount when status is 200", () => {
    const { store } = setup({}, { getDashboardSuccessStatus: 200 });
    act(() => vi.advanceTimersByTime(199));
    expect(store.dispatched).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(store.dispatched).toEqual([{ type: "REMOVE_GET_DASHBOARD_REDUCER" }]);
  });

  it("does not react to a later status change (useState misused as an effect)", () => {
    // DashRequestsAndComplaints.jsx:164 - `useState(() => {...}, [deps])` runs once.
    const { store } = setup();
    updateState(store, buildState({}, { getDashboardSuccessStatus: 200 }));
    act(() => vi.advanceTimersByTime(1000));
    expect(store.dispatched).toEqual([]);
  });

  it("re-renders lists when the store data changes", () => {
    const { store } = setup();
    updateState(store, buildState({ dashboardRequests: [requests[0]] }));
    expect(screen.getByText("AC not working")).toBeInTheDocument();
  });
});
