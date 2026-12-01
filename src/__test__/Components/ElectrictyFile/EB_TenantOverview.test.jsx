/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { renderWithStore } from "../../testUtils";

// PaginationList -> a stub exposing its props and callbacks.
vi.mock("../../../Components/PaginationList", () => ({
  default: ({ totalItems, itemsPerPage, currentPage, onPageChange, onPageSizeChange }) => (
    <div data-testid="pagination">
      <span>
        total {totalItems} size {itemsPerPage} page {currentPage}
      </span>
      <button onClick={() => onPageChange(2)}>next</button>
      <button onClick={() => onPageSizeChange(20)}>size</button>
    </div>
  ),
}));

import EB_TenantOverview from "../../../Pages/ElectrictyFile/EB_TenantOverview";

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

// Shape EB_Hostel passes as `tenant` (a row of the customer reading list).
const baseTenant = {
  customerId: "c1",
  fullName: "Asha Kumar",
  initials: "AK",
  profilePic: null,
  floorName: "First Floor",
  roomName: "Room 201",
  bedName: "Bed A",
};

const history = (i, extra = {}) => ({
  startDate: "01/10/2026",
  endDate: "31/10/2026",
  floorName: "F1",
  roomName: "R1",
  bedName: "B1",
  consumption: 10 + i,
  amount: 100 + i,
  ...extra,
});

const response = (items, extra = {}) => ({
  firstName: "Asha",
  lastName: "Kumar",
  floorName: "Top Floor",
  roomName: "Top Room",
  bedName: "Top Bed",
  profilePic: null,
  electricityHistory: items,
  ...extra,
});

const buildState = ({ status, list, hostelId = "h1" } = {}) => ({
  login: { selectedHostel_Id: hostelId },
  UsersList: {
    getParticularCustomerReadingStatus: status,
    getParticularCustomerReadingList: list,
  },
});

const loadedState = (list) => buildState({ status: 200, list });

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = ({ tenant = baseTenant, onBack = vi.fn(), state = buildState() } = {}) => {
  const utils = renderWithStore(<EB_TenantOverview tenant={tenant} onBack={onBack} />, {
    preloadedState: state,
  });
  return { ...utils, onBack };
};

const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const loads = (store) => ofType(store, "GETPARTICULARCUSTOMERREADING");
const tick = (ms = 100) => act(() => vi.advanceTimersByTime(ms));
const bodyRows = () => Array.from(document.querySelectorAll("tbody tr"));
const cells = (row) => within(row).getAllByRole("cell").map((c) => c.textContent);
const currentTab = () => screen.getByTestId("eb-tenant-overview-current-reading-action");
const previousTab = () => screen.getByTestId("eb-tenant-overview-previous-reading-action");
const many = (n) => Array.from({ length: n }, (_, i) => history(i + 1));

let innerWidth;
beforeEach(() => {
  innerWidth = window.innerWidth;
  window.innerWidth = 1024;
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = innerWidth;
});

describe("EB_TenantOverview - header and navigation", () => {
  it("shows the title and the tenant's name, floor, room and bed", () => {
    setup();
    expect(screen.getByText("EB Bill Overview")).toBeInTheDocument();
    expect(screen.getByText("Asha Kumar")).toBeInTheDocument();
    expect(screen.getByText("First Floor")).toBeInTheDocument();
    expect(screen.getByText("Room 201")).toBeInTheDocument();
    expect(screen.getByText("Bed A")).toBeInTheDocument();
  });

  it("shows initials without a profile picture", () => {
    setup();
    expect(screen.getByText("AK")).toBeInTheDocument();
    expect(screen.queryByAltText("Profile")).not.toBeInTheDocument();
  });

  it("falls back to '-' with neither picture nor initials", () => {
    setup({ tenant: { ...baseTenant, initials: "" } });
    expect(screen.getByText("-")).toBeInTheDocument();
  });

  it("shows the profile picture when present", () => {
    setup({ tenant: { ...baseTenant, profilePic: "http://x/p.png" } });
    expect(screen.getByAltText("Profile")).toHaveAttribute("src", "http://x/p.png");
    expect(screen.queryByText("AK")).not.toBeInTheDocument();
  });

  it("back arrow calls onBack", () => {
    const { onBack } = setup();
    fireEvent.click(screen.getByTestId("eb-tenant-overview-leftarrow-img"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("crashes into the error boundary when tenant is null", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // tenant?. is used for name/picture but tenant.floorName/roomName/bedName are not guarded
    // (EB_TenantOverview.jsx:190,196,207). EB_Hostel clears selectedTenant together with tenantsDetail.
    const { store } = setup({ tenant: null });
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(loads(store)).toHaveLength(0);
  });

  it("the filter icon has no action", () => {
    const { store, container } = setup();
    const before = store.dispatched.length;
    fireEvent.click(container.querySelector("svg.cursor-pointer"));
    // FiFilter has no onClick (EB_TenantOverview.jsx:235)
    expect(store.dispatched).toHaveLength(before);
  });
});

describe("EB_TenantOverview - loading", () => {
  it("requests the customer's readings with the selected hostel on mount", () => {
    const { store } = setup();
    expect(loads(store)).toEqual([
      { type: "GETPARTICULARCUSTOMERREADING", payload: { hostelId: "h1", customerId: "c1" } },
    ]);
  });

  it("does not request without a selected hostel", () => {
    const { store } = setup({ state: buildState({ hostelId: "" }) });
    expect(loads(store)).toHaveLength(0);
  });

  it("does not request without a customer id", () => {
    const { store } = setup({ tenant: { ...baseTenant, customerId: undefined } });
    expect(loads(store)).toHaveLength(0);
  });

  it("does not repeat the request for the same tenant and hostel", () => {
    const { store } = setup();
    updateState(store, buildState({ status: 500 }));
    expect(loads(store)).toHaveLength(1);
  });

  it("reloads when the selected hostel changes", () => {
    const { store } = setup();
    updateState(store, buildState({ hostelId: "h2" }));
    expect(loads(store)).toEqual([
      { type: "GETPARTICULARCUSTOMERREADING", payload: { hostelId: "h1", customerId: "c1" } },
      { type: "GETPARTICULARCUSTOMERREADING", payload: { hostelId: "h2", customerId: "c1" } },
    ]);
  });

  it("reloads when the tenant changes", () => {
    const onBack = vi.fn();
    const { store, rerender } = renderWithStore(<EB_TenantOverview tenant={baseTenant} onBack={onBack} />, {
      preloadedState: buildState(),
    });
    // rerender replaces the whole tree, so rebuild renderWithStore's wrappers around the same store
    const tree = (tenant) => (
      <Provider store={store}>
        <MemoryRouter>
          <EB_TenantOverview tenant={tenant} onBack={onBack} />
        </MemoryRouter>
      </Provider>
    );
    rerender(tree({ ...baseTenant, fullName: "Renamed" }));
    expect(loads(store)).toHaveLength(1);
    rerender(tree({ ...baseTenant, customerId: "c2" }));
    expect(loads(store).at(-1)).toEqual({
      type: "GETPARTICULARCUSTOMERREADING",
      payload: { hostelId: "h1", customerId: "c2" },
    });
  });

  it("on a 200 shows the history and clears the status after 100ms", () => {
    const { store } = setup();
    expect(bodyRows()).toHaveLength(0);
    updateState(store, loadedState(response([history(1)])));
    expect(bodyRows()).toHaveLength(1);
    tick(99);
    expect(ofType(store, "REMOVE_GET_PARTICULAR_CUSTOMER_READING")).toHaveLength(0);
    tick(1);
    expect(ofType(store, "REMOVE_GET_PARTICULAR_CUSTOMER_READING")).toEqual([
      { type: "REMOVE_GET_PARTICULAR_CUSTOMER_READING" },
    ]);
  });

  it("ignores a non-200 status", () => {
    const { store } = setup();
    updateState(store, buildState({ status: 500, list: response([history(1)]) }));
    tick(500);
    expect(bodyRows()).toHaveLength(0);
    expect(ofType(store, "REMOVE_GET_PARTICULAR_CUSTOMER_READING")).toHaveLength(0);
  });

  it("a 200 without a list falls back to the empty state", () => {
    setup({ state: loadedState(undefined) });
    expect(screen.getByText("No No reading found yet")).toBeInTheDocument();
  });
});

describe("EB_TenantOverview - Current Reading tab", () => {
  it("is the default tab", () => {
    setup({ state: loadedState(response([history(1)])) });
    expect(currentTab().className).toContain("font-semibold");
    expect(previousTab().className).not.toContain("font-semibold");
    expect(screen.getByText("Billing month")).toBeInTheDocument();
  });

  it("formats each history row", () => {
    setup({ state: loadedState(response([history(1)])) });
    // amount is shown without a ₹ prefix here, unlike EB_RoomOverview (EB_TenantOverview.jsx:372)
    expect(cells(bodyRows()[0])).toEqual(["Oct 2026", "01 Oct", "31 Oct", "F1", "R1", "B1", "11", "101"]);
  });

  it("falls back to the response's floor/room/bed and 0 units/amount", () => {
    setup({
      state: loadedState(
        response([history(1, { floorName: "", roomName: null, bedName: undefined, consumption: null, amount: 0 })]),
      ),
    });
    expect(cells(bodyRows()[0])).toEqual([
      "Oct 2026",
      "01 Oct",
      "31 Oct",
      "Top Floor",
      "Top Room",
      "Top Bed",
      "0",
      "0",
    ]);
  });

  it("uses '-' as billing month for a non dd/mm/yyyy start date, while From shows Invalid Date", () => {
    setup({ state: loadedState(response([history(1, { startDate: "2026-10-01" })])) });
    // getBillingMonth guards the format but formatDate does not (EB_TenantOverview.jsx:80-85)
    expect(cells(bodyRows()[0]).slice(0, 2)).toEqual(["-", "Invalid Date"]);
  });

  it("crashes into the error boundary when a row has no startDate", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // getBillingMonth returns "-" but formatDate(undefined) throws (EB_TenantOverview.jsx:81)
    setup({ state: loadedState(response([history(1, { startDate: undefined })])) });
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  it("shows the empty state before load and for an empty history", () => {
    setup();
    // label "No reading" renders as "No No reading found yet" (EB_TenantOverview.jsx:321)
    expect(screen.getByText("No No reading found yet")).toBeInTheDocument();
    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
  });

  it("shows the empty state for a response with an empty history", () => {
    setup({ state: loadedState(response([])) });
    expect(screen.getByText("No No reading found yet")).toBeInTheDocument();
  });
});

describe("EB_TenantOverview - Previous Reading tab", () => {
  it("is always empty", () => {
    setup({ state: loadedState(response(many(3))) });
    fireEvent.click(previousTab());
    expect(previousTab().className).toContain("font-semibold");
    // billingData is a hard-coded [] (EB_TenantOverview.jsx:60), so this tab can never show data
    expect(screen.getByText("No Room reading found yet")).toBeInTheDocument();
    expect(screen.queryByText("BILLING MONTH")).not.toBeInTheDocument();
    expect(bodyRows()).toHaveLength(0);
  });

  it("switching back shows the current readings again", () => {
    setup({ state: loadedState(response([history(1)])) });
    fireEvent.click(previousTab());
    fireEvent.click(currentTab());
    expect(bodyRows()).toHaveLength(1);
  });
});

describe("EB_TenantOverview - pagination", () => {
  it("pages the history 10 at a time", () => {
    setup({ state: loadedState(response(many(12))) });
    expect(screen.getByTestId("pagination")).toHaveTextContent("total 12 size 10 page 1");
    expect(bodyRows()).toHaveLength(10);
    fireEvent.click(screen.getByText("next"));
    expect(screen.getByTestId("pagination")).toHaveTextContent("page 2");
    expect(bodyRows()).toHaveLength(2);
    expect(cells(bodyRows()[0])[6]).toBe("21");
  });

  it("page size change applies", () => {
    setup({ state: loadedState(response(many(25))) });
    fireEvent.click(screen.getByText("size"));
    expect(screen.getByTestId("pagination")).toHaveTextContent("total 25 size 20 page 1");
    expect(bodyRows()).toHaveLength(20);
  });

  it("uses 20 per page on wide screens", () => {
    window.innerWidth = 1440;
    setup({ state: loadedState(response(many(25))) });
    expect(screen.getByTestId("pagination")).toHaveTextContent("size 20");
    expect(bodyRows()).toHaveLength(20);
  });

  it("switching tabs resets to page 1", () => {
    setup({ state: loadedState(response(many(12))) });
    fireEvent.click(screen.getByText("next"));
    fireEvent.click(previousTab());
    fireEvent.click(currentTab());
    expect(screen.getByTestId("pagination")).toHaveTextContent("page 1");
  });

  it("resizing resets to page 1 and picks the size from the width", () => {
    setup({ state: loadedState(response(many(25))) });
    fireEvent.click(screen.getByText("next"));
    act(() => {
      window.innerWidth = 1500;
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.getByTestId("pagination")).toHaveTextContent("size 20 page 1");
    act(() => {
      window.innerWidth = 800;
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.getByTestId("pagination")).toHaveTextContent("size 10 page 1");
  });

  it("removes the resize listener on unmount", () => {
    const spy = vi.spyOn(window, "removeEventListener");
    const { unmount } = setup();
    unmount();
    expect(spy).toHaveBeenCalledWith("resize", expect.any(Function));
  });
});
