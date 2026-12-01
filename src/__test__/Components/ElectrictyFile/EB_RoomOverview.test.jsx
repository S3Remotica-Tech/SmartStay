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

import EB_RoomOverview from "../../../Pages/ElectrictyFile/EB_RoomOverview";

// The pagination tests render 25+ rows; under a full parallel run they can
// exceed the 5s default.
vi.setConfig({ testTimeout: 20000 });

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

// Shape EB_Hostel passes as `room` (a row of the room reading list).
const baseRoom = { hostelId: "h1", roomId: "r1", roomName: "Room 101", floorName: "Ground Floor" };

const reading = (i, extra = {}) => ({
  entryDate: "15/10/2026",
  startDate: "01/10/2026",
  endDate: "31/10/2026",
  reading: 1000 + i,
  consumption: 10 + i,
  amount: 100 + i,
  ...extra,
});

const customer = (i, extra = {}) => ({
  fullName: `Tenant ${i}`,
  profilePic: null,
  initials: `T${i}`,
  startDate: "01/10/2026",
  endDate: "31/10/2026",
  bedName: `B${i}`,
  totalUnits: 5 + i,
  totalAmount: 50 + i,
  ...extra,
});

const buildState = ({ status, list } = {}) => ({
  login: { selectedHostel_Id: "h1" },
  UsersList: {
    getparticularRoomReadingStatus: status,
    getParticularRoomReadingList: list,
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

const setup = ({ room = baseRoom, onBack = vi.fn(), state = buildState() } = {}) => {
  const utils = renderWithStore(<EB_RoomOverview room={room} onBack={onBack} />, {
    preloadedState: state,
  });
  return { ...utils, onBack };
};

const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const loads = (store) => ofType(store, "GETPARTICULARROOMREADING");
const tick = (ms = 100) => act(() => vi.advanceTimersByTime(ms));
const bodyRows = () => Array.from(document.querySelectorAll("tbody tr"));
const cells = (row) => within(row).getAllByRole("cell").map((c) => c.textContent);
const spinner = (container) => container.querySelector(".animate-spin");
const occupantsTab = () => screen.getByTestId("eb-room-overview-occupants-action");
const readingTab = () => screen.getByTestId("eb-room-overview-reading-action");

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

describe("EB_RoomOverview - header and navigation", () => {
  it("shows the title, room name and floor", () => {
    setup();
    expect(screen.getByText("Room Overview")).toBeInTheDocument();
    expect(screen.getByText("Room 101")).toBeInTheDocument();
    expect(screen.getByText("Ground Floor")).toBeInTheDocument();
  });

  it("back arrow calls onBack", () => {
    const { onBack } = setup();
    fireEvent.click(screen.getByTestId("eb-room-overview-leftarrow-img"));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("crashes into the error boundary when room is null", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // room.roomName / room.floorName are read without optional chaining (EB_RoomOverview.jsx:209,219),
    // although the load effect guards room?. EB_Hostel always sets selectedRoom before showing it.
    const { store } = setup({ room: null });
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(loads(store)).toHaveLength(0);
  });

  it("defaults to the Reading tab and switches to Occupants and back", () => {
    setup({ state: loadedState({ readings: [reading(1)], customers: [customer(1)] }) });
    expect(readingTab().className).toContain("font-semibold");
    expect(occupantsTab().className).not.toContain("font-semibold");
    expect(screen.getByText("Reading date")).toBeInTheDocument();
    fireEvent.click(occupantsTab());
    expect(occupantsTab().className).toContain("font-semibold");
    expect(screen.queryByText("Reading date")).not.toBeInTheDocument();
    expect(screen.getByText("Tenant 1", { selector: ".truncate" })).toBeInTheDocument();
    fireEvent.click(readingTab());
    expect(screen.getByText("Reading date")).toBeInTheDocument();
  });

  it("the filter icon has no action", () => {
    const { store, container } = setup();
    const before = store.dispatched.length;
    fireEvent.click(container.querySelector("svg.cursor-pointer"));
    // FiFilter has no onClick (EB_RoomOverview.jsx:253)
    expect(store.dispatched).toHaveLength(before);
    expect(screen.getByText("Reading date")).toBeInTheDocument();
  });
});

describe("EB_RoomOverview - loading", () => {
  it("requests the room's readings with hostelId and roomId on mount", () => {
    const { store } = setup();
    expect(loads(store)).toEqual([
      { type: "GETPARTICULARROOMREADING", payload: { hostelId: "h1", roomId: "r1" } },
    ]);
  });

  it.each([
    ["hostelId", { ...baseRoom, hostelId: undefined }],
    ["roomId", { ...baseRoom, roomId: undefined }],
  ])("does not request without %s", (_k, room) => {
    const { store } = setup({ room });
    expect(loads(store)).toHaveLength(0);
  });

  it("does not repeat the request when the store updates", () => {
    const { store } = setup();
    updateState(store, buildState({ status: 404 }));
    expect(loads(store)).toHaveLength(1);
  });

  it("shows the spinner and an empty table header until the response arrives", () => {
    const { container } = setup();
    expect(spinner(container)).toBeInTheDocument();
    // roomReadingList is undefined (not []) before load, so the table renders instead of the empty state
    expect(screen.getByText("Billing month")).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(0);
    expect(screen.queryByText("No Room reading found yet")).not.toBeInTheDocument();
  });

  it("keeps the spinner when the status is not 200", () => {
    const { store, container } = setup();
    updateState(store, buildState({ status: 500, list: { readings: [reading(1)] } }));
    tick(500);
    // tableLoading is only cleared on a 200 (EB_RoomOverview.jsx:58-59), so an error spins forever
    expect(spinner(container)).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(0);
    expect(ofType(store, "REMOVE_GET_PARTICULAR_ROOM_READING")).toHaveLength(0);
  });

  it("on a 200 copies readings and customers, hides the spinner and clears the status after 100ms", () => {
    const { store, container } = setup();
    updateState(store, loadedState({ readings: [reading(1)], customers: [customer(1)] }));
    expect(spinner(container)).not.toBeInTheDocument();
    expect(bodyRows()).toHaveLength(1);
    expect(ofType(store, "REMOVE_GET_PARTICULAR_ROOM_READING")).toHaveLength(0);
    tick(99);
    expect(ofType(store, "REMOVE_GET_PARTICULAR_ROOM_READING")).toHaveLength(0);
    tick(1);
    expect(ofType(store, "REMOVE_GET_PARTICULAR_ROOM_READING")).toEqual([
      { type: "REMOVE_GET_PARTICULAR_ROOM_READING" },
    ]);
  });

  it("picks up a 200 already in the store on mount", () => {
    const { store } = setup({ state: loadedState({ readings: [reading(1)] }) });
    expect(bodyRows()).toHaveLength(1);
    tick();
    expect(ofType(store, "REMOVE_GET_PARTICULAR_ROOM_READING")).toHaveLength(1);
  });

  it("a later list change under the same 200 status is ignored", () => {
    const { store } = setup({ state: loadedState({ readings: [reading(1)] }) });
    updateState(store, loadedState({ readings: [reading(1), reading(2)] }));
    // the copy effect only depends on the status code
    expect(bodyRows()).toHaveLength(1);
  });
});

describe("EB_RoomOverview - reload on room change", () => {
  it("re-requests when the room id changes and not when it stays the same", () => {
    const onBack = vi.fn();
    const { store, rerender } = renderWithStore(<EB_RoomOverview room={baseRoom} onBack={onBack} />, {
      preloadedState: buildState(),
    });
    // rerender replaces the whole tree, so rebuild renderWithStore's wrappers around the same store
    const tree = (room) => (
      <Provider store={store}>
        <MemoryRouter>
          <EB_RoomOverview room={room} onBack={onBack} />
        </MemoryRouter>
      </Provider>
    );
    rerender(tree({ ...baseRoom, roomName: "Renamed" }));
    expect(loads(store)).toHaveLength(1);
    rerender(tree({ ...baseRoom, roomId: "r2" }));
    expect(loads(store)).toHaveLength(2);
    expect(loads(store)[1].payload).toEqual({ hostelId: "h1", roomId: "r2" });
  });
});

describe("EB_RoomOverview - Reading tab rows", () => {
  it("formats each reading", () => {
    setup({ state: loadedState({ readings: [reading(1)] }) });
    expect(cells(bodyRows()[0])).toEqual([
      "Oct 2026",
      "15 Oct 2026",
      "01 Oct",
      "31 Oct",
      "1001",
      "11",
      "₹101",
      "",
    ]);
  });

  it("takes the billing month from entryDate, not the period start", () => {
    setup({
      state: loadedState({ readings: [reading(1, { entryDate: "05/11/2026" })] }),
    });
    // billingMonth is derived from item.entryDate (EB_RoomOverview.jsx:73), so a reading taken in
    // November for an October period is billed as "Nov 2026"
    expect(cells(bodyRows()[0]).slice(0, 4)).toEqual(["Nov 2026", "05 Nov 2026", "01 Oct", "31 Oct"]);
  });

  it("renders a bare ₹ when the amount is missing", () => {
    setup({ state: loadedState({ readings: [reading(1, { amount: null, consumption: 0 })] }) });
    const row = cells(bodyRows()[0]);
    expect(row[5]).toBe("0");
    expect(row[6]).toBe("₹");
  });

  it("crashes into the error boundary when a reading has no startDate", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    // formatDate() splits without a guard (EB_RoomOverview.jsx:81); formatReadingDate's "-" fallback
    // is unreachable too because entryDate is split unguarded first (line 73)
    setup({ state: loadedState({ readings: [reading(1, { startDate: undefined })] }) });
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  it("the row action menu does nothing", () => {
    const { store } = setup({ state: loadedState({ readings: [reading(1)] }) });
    const before = store.dispatched.length;
    const actionCell = within(bodyRows()[0]).getAllByRole("cell").at(-1);
    fireEvent.click(actionCell.querySelector("span"));
    // the ⋮ button has no handler: no edit/delete reading from this screen (EB_RoomOverview.jsx:309-313)
    expect(store.dispatched).toHaveLength(before);
  });

  it("shows the empty state for an empty readings list", () => {
    setup({ state: loadedState({ readings: [], customers: [customer(1)] }) });
    expect(screen.getByText("No Room reading found yet")).toBeInTheDocument();
    expect(screen.queryByText("Billing month")).not.toBeInTheDocument();
    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
  });

  it("renders an empty table (no empty state) when the response has no readings key", () => {
    setup({ state: loadedState({ customers: [] }) });
    expect(screen.getByText("Billing month")).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(0);
    expect(screen.getByTestId("pagination")).toHaveTextContent("total 0 size 10 page 1");
  });
});

describe("EB_RoomOverview - Occupants tab rows", () => {
  const openOccupants = (list) => {
    const utils = setup({ state: loadedState(list) });
    fireEvent.click(occupantsTab());
    return utils;
  };

  it("formats each occupant with initials when there is no photo", () => {
    openOccupants({ readings: [], customers: [customer(1)] });
    const row = bodyRows()[0];
    // name cell shows initials + name + hover tooltip (name twice)
    expect(cells(row)).toEqual(["T1Tenant 1Tenant 1", "Oct 2026", "01 Oct", "31 Oct", "B1", "6", "₹51"]);
    expect(within(row).queryByRole("img")).not.toBeInTheDocument();
  });

  it("shows the profile picture when present", () => {
    openOccupants({ customers: [customer(1, { profilePic: "http://x/p.png" })] });
    const row = bodyRows()[0];
    expect(row.querySelector("img")).toHaveAttribute("src", "http://x/p.png");
    expect(within(row).queryByText("T1")).not.toBeInTheDocument();
  });

  it("falls back to '-' without initials", () => {
    openOccupants({ customers: [customer(1, { initials: "" })] });
    expect(within(bodyRows()[0]).getAllByRole("cell")[0].textContent).toBe("-Tenant 1Tenant 1");
  });

  it("uses '-' as billing month for a non dd/mm/yyyy start date, while From shows Invalid Date", () => {
    openOccupants({ customers: [customer(1, { startDate: "2026-10-01" })] });
    // getBillingMonth guards the format but formatDate does not (EB_RoomOverview.jsx:110-115)
    expect(cells(bodyRows()[0]).slice(1, 3)).toEqual(["-", "Invalid Date"]);
  });

  it("shows the empty state for an empty customers list", () => {
    openOccupants({ readings: [reading(1)], customers: [] });
    expect(screen.getByText("No Tenant reading found yet")).toBeInTheDocument();
    expect(screen.queryByText("Bed")).not.toBeInTheDocument();
  });

  it("does not show the loading spinner on the Occupants tab", () => {
    const { container } = setup();
    fireEvent.click(occupantsTab());
    // spinner only lives inside the Reading tab branch (EB_RoomOverview.jsx:320)
    expect(spinner(container)).not.toBeInTheDocument();
    expect(screen.getByText("Total Units")).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(0);
  });
});

describe("EB_RoomOverview - pagination", () => {
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1));

  it("pages readings 10 at a time", () => {
    setup({ state: loadedState({ readings: many(12, reading) }) });
    expect(screen.getByTestId("pagination")).toHaveTextContent("total 12 size 10 page 1");
    expect(bodyRows()).toHaveLength(10);
    fireEvent.click(screen.getByText("next"));
    expect(screen.getByTestId("pagination")).toHaveTextContent("page 2");
    expect(bodyRows()).toHaveLength(2);
    expect(cells(bodyRows()[0])[4]).toBe("1011");
  });

  it("page size change applies (the stub does not reset the page)", () => {
    setup({ state: loadedState({ readings: many(25, reading) }) });
    fireEvent.click(screen.getByText("size"));
    expect(screen.getByTestId("pagination")).toHaveTextContent("total 25 size 20 page 1");
    expect(bodyRows()).toHaveLength(20);
  });

  it("uses 20 per page on wide screens", () => {
    window.innerWidth = 1440;
    setup({ state: loadedState({ readings: many(25, reading) }) });
    expect(screen.getByTestId("pagination")).toHaveTextContent("size 20");
    expect(bodyRows()).toHaveLength(20);
  });

  it("resizing resets both tabs to page 1 and picks the size from the width", () => {
    setup({ state: loadedState({ readings: many(25, reading), customers: many(25, customer) }) });
    fireEvent.click(screen.getByText("next"));
    fireEvent.click(occupantsTab());
    fireEvent.click(screen.getByText("next"));
    expect(screen.getByTestId("pagination")).toHaveTextContent("size 10 page 2");
    act(() => {
      window.innerWidth = 1500;
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.getByTestId("pagination")).toHaveTextContent("total 25 size 20 page 1");
    fireEvent.click(readingTab());
    expect(screen.getByTestId("pagination")).toHaveTextContent("size 20 page 1");
    act(() => {
      window.innerWidth = 800;
      window.dispatchEvent(new Event("resize"));
    });
    expect(screen.getByTestId("pagination")).toHaveTextContent("size 10 page 1");
  });

  it("keeps a separate page per tab (switching tabs does not reset it)", () => {
    setup({ state: loadedState({ readings: many(12, reading), customers: many(12, customer) }) });
    fireEvent.click(screen.getByText("next"));
    fireEvent.click(occupantsTab());
    expect(screen.getByTestId("pagination")).toHaveTextContent("page 1");
    fireEvent.click(readingTab());
    expect(screen.getByTestId("pagination")).toHaveTextContent("page 2");
  });

  it("removes the resize listener on unmount", () => {
    const spy = vi.spyOn(window, "removeEventListener");
    const { unmount } = setup();
    unmount();
    expect(spy).toHaveBeenCalledWith("resize", expect.any(Function));
  });
});
