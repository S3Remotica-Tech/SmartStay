/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

// Children are tested in their own files; each stub shows its plain props as
// JSON and turns every function prop into a button.
const { stub } = vi.hoisted(() => ({
  stub: (id) => ({
    default: (props) => {
      const plain = {};
      const fns = [];
      Object.entries(props).forEach(([k, v]) => (typeof v === "function" ? fns.push(k) : (plain[k] = v)));
      return (
        <div data-testid={id} data-props={JSON.stringify(plain)}>
          {fns.map((k) => (
            <button key={k} data-testid={`${id}-${k}`} onClick={() => props[k]()}>
              {k}
            </button>
          ))}
        </div>
      );
    },
  }),
}));
vi.mock("../../../Pages/ElectrictyFile/EB_RoomOverview", () => stub("room-overview"));
vi.mock("../../../Pages/ElectrictyFile/EB_TenantOverview", () => stub("tenant-overview"));
vi.mock("../../../Pages/ElectrictyFile/AddRoomReading", () => stub("add-room-reading"));
vi.mock("../../../Pages/ElectrictyFile/AddHostelReading", () => stub("add-hostel-reading"));
vi.mock("../../../Pages/ElectrictyFile/DeleteReading", () => stub("delete-reading"));
vi.mock("../../../Pages/ElectrictyFile/ResetReading", () => stub("reset-reading"));
vi.mock("../../../Pages/ElectrictyFile/ResetNotify", () => stub("reset-notify"));
vi.mock("../../../Components/PaginationList", () => ({
  default: ({ totalItems, itemsPerPage, currentPage, onPageChange, onPageSizeChange }) => (
    <div data-testid="pagination">
      {`page ${currentPage} size ${itemsPerPage} of ${totalItems}`}
      <button data-testid="pagination-page-2" onClick={() => onPageChange(2)}>
        p2
      </button>
      <button data-testid="pagination-size-20" onClick={() => onPageSizeChange(20)}>
        s20
      </button>
    </div>
  ),
}));

import EbHostel from "../../../Pages/ElectrictyFile/EB_Hostel";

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
  Element.prototype.scrollIntoView = vi.fn();
});

const room = (n, extra = {}) => ({
  floorName: `Floor ${n}`,
  roomName: `Room ${n}`,
  roomId: n,
  hostelId: "h1",
  noOfTenants: 2,
  entryDate: "15/10/2026",
  startDate: "01/10/2026",
  endDate: "31/10/2026",
  consumption: 40,
  totalPrice: 400,
  currentReading: 1200,
  readingId: `r${n}`,
  ...extra,
});

const tenant = (n, extra = {}) => ({
  fullName: `Tenant ${n}`,
  profilePic: null,
  initials: `T${n}`,
  startDate: "01/10/2026",
  endDate: "31/10/2026",
  consumption: 10,
  unitPrice: 10,
  floorName: "Floor 1",
  roomName: "Room 1",
  bedName: `Bed ${n}`,
  totalUnits: 10,
  totalAmount: 100,
  customerId: n,
  ...extra,
});

const buildState = ({ perms = {}, subscription = true, users = {}, hostelId = "h1" } = {}) => {
  const p = permissionState(
    "Electricity",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscription,
  );
  return {
    login: { selectedHostel_Id: hostelId },
    AssetList: p.AssetList,
    UsersList: { ...p.UsersList, ...users },
  };
};

// Store with the room/tenant lists already loaded (status 200 on mount).
const loadedUsers = ({ rooms = [room(1)], tenants = [tenant(1)], extra = {} } = {}) => ({
  getRoomReadingStatus: 200,
  getRoomReadingList: { listReadings: rooms, isHostelBased: false },
  getCustomerReadingStatus: 200,
  getCustomerReadingList: tenants,
  ...extra,
});

// Swap the store state in place (the page reads status codes from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (stateOpts = {}) =>
  renderWithStore(<EbHostel allPageHostel_Id="h1" setAllPageHostel_Id={vi.fn()} />, {
    preloadedState: buildState(stateOpts),
  });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const props = (id) => JSON.parse(screen.getByTestId(id).dataset.props);
const openRoomMenu = (i = 0) => fireEvent.click(screen.getByTestId(`eb-hostel-more-options-btn-${i}`));

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("EB_Hostel (Electricity page)", () => {
  describe("initial load", () => {
    it("dispatches room and tenant reading loads for the selected hostel", () => {
      const { store } = setup();
      expect(store.dispatched).toEqual([
        { type: "GETROOMREADING", payload: "h1" },
        { type: "GETCUSTOMERREADING", payload: "h1" },
      ]);
    });

    it("does not load without a selected hostel", () => {
      const { store } = setup({ hostelId: null });
      expect(ofType(store, "GETROOMREADING")).toHaveLength(0);
      expect(ofType(store, "GETCUSTOMERREADING")).toHaveLength(0);
    });

    it("does not reload on re-render with the same hostel, reloads when it changes", () => {
      const { store } = setup();
      updateState(store, buildState({ users: { other: 1 } }));
      expect(ofType(store, "GETROOMREADING")).toHaveLength(1);
      updateState(store, buildState({ hostelId: "h2" }));
      expect(ofType(store, "GETROOMREADING")).toEqual([
        { type: "GETROOMREADING", payload: "h1" },
        { type: "GETROOMREADING", payload: "h2" },
      ]);
      expect(ofType(store, "GETCUSTOMERREADING").at(-1)).toEqual({ type: "GETCUSTOMERREADING", payload: "h2" });
    });

    it("copies loaded lists and clears both status codes after 100ms", () => {
      const { store } = setup({ users: loadedUsers() });
      expect(screen.getByText("Room 1")).toBeInTheDocument();
      expect(ofType(store, "REMOVE_GET_ROOM_READING")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "REMOVE_GET_ROOM_READING")).toHaveLength(1);
      expect(ofType(store, "REMOVE_GET_CUSTOMER_READING")).toHaveLength(1);
    });

    it("ignores lists in the store until the status code is 200", () => {
      setup({ users: loadedUsers({ extra: { getRoomReadingStatus: 0 } }) });
      expect(screen.queryByText("Room 1")).not.toBeInTheDocument();
      expect(screen.getByText("No Room reading found yet")).toBeInTheDocument();
    });

    it("clears an access restriction error after 100ms", () => {
      const { store } = setup({ users: { accessRestrictionError: "nope" } });
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(1);
    });

    it("never shows the spinner on first load (later effects reset loading in the same commit)", () => {
      // EB_Hostel.jsx:219 sets loading=true but the effects at :232/:249 run in the
      // same commit and set it back to false, so the empty state shows immediately.
      setup();
      expect(document.querySelector(".animate-spin")).toBeNull();
      expect(screen.getByText("No Room reading found yet")).toBeInTheDocument();
    });
  });

  describe("header and tabs", () => {
    it("shows title, room tab active and filter icon for room-based hostels", () => {
      setup({ users: loadedUsers() });
      expect(screen.getByText("Electricity")).toBeInTheDocument();
      expect(screen.getByTestId("eb-hostel-active-tab-room-action")).toHaveTextContent("Room Reading");
      expect(screen.getByTestId("eb-hostel-active-tab-room-action").className).toContain("font-semibold");
      expect(document.querySelector("svg.opacity-100")).not.toBeNull(); // filter icon
    });

    it("switches to the tenant tab and back", () => {
      setup({ users: loadedUsers() });
      fireEvent.click(screen.getByTestId("eb-hostel-tenants-reading-action"));
      expect(screen.getByText("Tenant 1")).toBeInTheDocument();
      expect(screen.queryByTestId("eb-hostel-action-0")).not.toBeInTheDocument();
      expect(screen.getByTestId("eb-hostel-tenants-reading-action").className).toContain("font-semibold");
      fireEvent.click(screen.getByTestId("eb-hostel-active-tab-room-action"));
      expect(screen.getByTestId("eb-hostel-action-0")).toHaveTextContent("Room 1");
      expect(screen.queryByText("Tenant 1")).not.toBeInTheDocument();
    });

    it("has no filter chips (filters state is never populated)", () => {
      setup({ users: loadedUsers() });
      expect(screen.queryByTestId("eb-hostel-remove-filter-action-0")).not.toBeInTheDocument();
    });
  });

  describe("permissions", () => {
    it("shows the permission message without read access", () => {
      setup({ perms: { canRead: false }, users: loadedUsers() });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByText("Room 1")).not.toBeInTheDocument();
      expect(screen.getByAltText("search").className).toContain("pointer-events-none");
    });

    it("still loads data without read access", () => {
      const { store } = setup({ perms: { canRead: false } });
      expect(ofType(store, "GETROOMREADING")).toHaveLength(1);
    });

    it("disables add/edit/delete menu items without write/update/delete", () => {
      setup({ perms: { canWrite: false, canUpdate: false, canDelete: false }, users: loadedUsers() });
      openRoomMenu();
      expect(screen.getByTestId("eb-hostel-add-btn-0")).toBeDisabled();
      expect(screen.getByTestId("eb-hostel-edit-btn-0")).toBeDisabled();
      expect(screen.getByTestId("eb-hostel-delete-btn-0")).toBeDisabled();
    });

    it("reset EB reading is not permission gated", () => {
      // EB_Hostel.jsx:1048 — only styled as disabled, the button stays clickable.
      setup({ perms: { canWrite: false, canUpdate: false, canDelete: false }, users: loadedUsers() });
      openRoomMenu();
      expect(screen.getByTestId("eb-hostel-reset-eb-reading-btn-0")).not.toBeDisabled();
      fireEvent.click(screen.getByTestId("eb-hostel-reset-eb-reading-btn-0"));
      expect(screen.getByTestId("reset-reading")).toBeInTheDocument();
    });

    it("inactive subscription disables write actions but keeps read", () => {
      setup({ subscription: false, users: loadedUsers() });
      expect(screen.getByText("Room 1")).toBeInTheDocument();
      openRoomMenu();
      expect(screen.getByTestId("eb-hostel-add-btn-0")).toBeDisabled();
    });

    it("room name is styled as a link with read access", () => {
      setup({ users: loadedUsers() });
      expect(screen.getByTestId("eb-hostel-action-0").className).toContain("!text-[#1E45E1]");
    });
  });

  describe("room reading table", () => {
    it("renders a formatted row", () => {
      setup({ users: loadedUsers() });
      const cells = screen.getByText("Room 1").closest("tr").querySelectorAll("td");
      expect([...cells].map((c) => c.textContent)).toEqual([
        "Floor 1",
        "Room 1",
        "2",
        "Oct 2026",
        "01 Oct",
        "31 Oct",
        "40",
        "₹400",
        "",
      ]);
    });

    it("shows N/A for missing dates and ₹0 for missing price", () => {
      setup({
        users: loadedUsers({
          rooms: [room(1, { entryDate: "N/A", startDate: null, endDate: "N/A", totalPrice: 0 })],
        }),
      });
      const cells = [...screen.getByText("Room 1").closest("tr").querySelectorAll("td")].map((c) => c.textContent);
      expect(cells.slice(3, 6)).toEqual(["N/A", "N/A", "N/A"]);
      expect(cells[7]).toBe("₹0");
    });

    it("shows the empty state with no rows", () => {
      setup({ users: loadedUsers({ rooms: [] }) });
      expect(screen.getByText("No Room reading found yet")).toBeInTheDocument();
      expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    });

    it("crashes into the error boundary when listReadings is missing", () => {
      // EB_Hostel.jsx:225 stores undefined, then :834 reads formattedRoomReadings.length.
      vi.spyOn(console, "error").mockImplementation(() => {});
      setup({ users: loadedUsers({ extra: { getRoomReadingList: { isHostelBased: false } } }) });
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("opens the room overview and returns", () => {
      setup({ users: loadedUsers() });
      fireEvent.click(screen.getByTestId("eb-hostel-action-0"));
      expect(screen.queryByText("Electricity")).not.toBeInTheDocument();
      expect(props("room-overview").room).toEqual({
        floorName: "Floor 1",
        roomName: "Room 1",
        roomId: 1,
        hostelId: "h1",
        noOfTenants: 2,
        billingMonth: "Oct 2026",
        from: "01 Oct",
        to: "31 Oct",
        totalUnits: 40,
        totalPrice: 400,
        currentReading: 1200,
        entryDate: "15/10/2026",
        readingId: "r1",
      });
      fireEvent.click(screen.getByTestId("room-overview-onBack"));
      expect(screen.getByText("Electricity")).toBeInTheDocument();
      expect(screen.queryByTestId("room-overview")).not.toBeInTheDocument();
    });
  });

  describe("room row menu", () => {
    it("opens with add/edit/delete/reset when the row has a current reading", () => {
      setup({ users: loadedUsers() });
      openRoomMenu();
      expect(screen.getByTestId("eb-hostel-add-btn-0")).toBeInTheDocument();
      expect(screen.getByTestId("eb-hostel-edit-btn-0")).toBeInTheDocument();
      expect(screen.getByTestId("eb-hostel-delete-btn-0")).toBeInTheDocument();
      expect(screen.getByTestId("eb-hostel-reset-eb-reading-btn-0")).toBeInTheDocument();
    });

    it("only offers Add without a current reading", () => {
      setup({ users: loadedUsers({ rooms: [room(1, { currentReading: 0 })] }) });
      openRoomMenu();
      expect(screen.getByTestId("eb-hostel-add-btn-0")).toBeInTheDocument();
      expect(screen.queryByTestId("eb-hostel-edit-btn-0")).not.toBeInTheDocument();
      expect(screen.queryByTestId("eb-hostel-reset-eb-reading-btn-0")).not.toBeInTheDocument();
    });

    it("closes on mousedown outside", () => {
      setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByTestId("eb-hostel-add-btn-0")).not.toBeInTheDocument();
    });

    it("stays open on mousedown inside", () => {
      setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.mouseDown(screen.getByTestId("eb-hostel-add-btn-0"));
      expect(screen.getByTestId("eb-hostel-add-btn-0")).toBeInTheDocument();
    });

    it("Add opens AddRoomReading in add mode; close clears the error", () => {
      const { store } = setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.click(screen.getByTestId("eb-hostel-add-btn-0"));
      expect(screen.queryByTestId("eb-hostel-add-btn-0")).not.toBeInTheDocument();
      const p = props("add-room-reading");
      expect(p.show).toBe(true);
      expect(p.editRoomReading).toBe("");
      expect(p.finalSettlementWay).toBe(false);
      expect(p.selectedRowDetails.readingId).toBe("r1");
      fireEvent.click(screen.getByTestId("add-room-reading-handleClose"));
      expect(store.dispatched.at(-1)).toEqual({ type: "REMOVE_ROOM_READING_ERROR" });
      expect(screen.queryByTestId("add-room-reading")).not.toBeInTheDocument();
    });

    it("Edit opens AddRoomReading with the row as editRoomReading", () => {
      setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.click(screen.getByTestId("eb-hostel-edit-btn-0"));
      const p = props("add-room-reading");
      expect(p.editRoomReading.readingId).toBe("r1");
      expect(p.editRoomReading.currentReading).toBe(1200);
      // selectedRow was never set by Edit
      expect(p.selectedRowDetails).toBeNull();
    });

    it("Delete opens DeleteReading; close hides it", () => {
      setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.click(screen.getByTestId("eb-hostel-delete-btn-0"));
      expect(props("delete-reading").deleteDetails.readingId).toBe("r1");
      expect(screen.queryByTestId("eb-hostel-delete-btn-0")).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId("delete-reading-handleClose"));
      expect(screen.queryByTestId("delete-reading")).not.toBeInTheDocument();
    });

    it("Reset opens ResetReading; menu stays open (not closed by the handler)", () => {
      setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.click(screen.getByTestId("eb-hostel-reset-eb-reading-btn-0"));
      expect(props("reset-reading").resetDetails.readingId).toBe("r1");
      expect(screen.getByTestId("eb-hostel-reset-eb-reading-btn-0")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("reset-reading-handleClose"));
      expect(screen.queryByTestId("reset-reading")).not.toBeInTheDocument();
    });
  });

  describe("hostel-based (EB) view", () => {
    const hostelUsers = (overrides = {}) =>
      loadedUsers({
        extra: {
          getRoomReadingList: {
            isHostelBased: true,
            listReadings: [room(1)],
            hostelReadings: [{ lastReading: 500, consumption: 0, id: "hr1" }],
            hostelInfo: {
              hostelName: "Sunrise PG",
              initials: "SP",
              noOfOccupants: 12,
              billingMonth: "Oct 2026",
              totalAmount: 900,
            },
            ...overrides,
          },
        },
      });

    it("renames the tab, hides the filter and Action column, shows the hostel card", () => {
      setup({ users: hostelUsers() });
      expect(screen.getByTestId("eb-hostel-active-tab-room-action")).toHaveTextContent("Hostel Reading");
      expect(screen.queryByText("Action")).not.toBeInTheDocument();
      expect(screen.queryByTestId("eb-hostel-more-options-btn-0")).not.toBeInTheDocument();
      expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
      expect(screen.getByText("SP")).toBeInTheDocument();
      expect(screen.getByText("12")).toBeInTheDocument();
      expect(screen.getByText("500")).toBeInTheDocument();
      expect(screen.getByText("N/A")).toBeInTheDocument(); // consumption 0
      expect(screen.getByText("₹900")).toBeInTheDocument();
    });

    it("shows the hostel image when present and defaults occupants/amount", () => {
      setup({ users: hostelUsers({ hostelInfo: { hostelImage: "x.png", hostelName: "H" } }) });
      expect(screen.getByAltText("hostel_logo")).toHaveAttribute("src", "x.png");
      expect(screen.getByText("₹0")).toBeInTheDocument();
    });

    it("shows the empty hostel-readings card", () => {
      setup({ users: hostelUsers({ hostelReadings: [] }) });
      expect(screen.getByText("No readings available")).toBeInTheDocument();
    });

    it("dots menu Edit opens AddHostelReading with the row and room list", () => {
      setup({ users: hostelUsers() });
      fireEvent.click(screen.getByTestId("eb-hostel-show-dots-hostel-reading-icon-0"));
      fireEvent.click(screen.getByTestId("eb-hostel-edit-action-0"));
      const p = props("add-hostel-reading");
      expect(p.show).toBe(true);
      expect(p.editHostelReading).toEqual({ lastReading: 500, consumption: 0, id: "hr1" });
      expect(p.roomReadingList[0].readingId).toBe("r1");
    });

    it("AddHostelReading close dispatches REMOVE_ROOM_READING_ERROR", () => {
      const { store } = setup({ users: hostelUsers() });
      fireEvent.click(screen.getByTestId("eb-hostel-show-dots-hostel-reading-icon-0"));
      fireEvent.click(screen.getByTestId("eb-hostel-edit-action-0"));
      fireEvent.click(screen.getByTestId("add-hostel-reading-handleClose"));
      expect(store.dispatched.at(-1)).toEqual({ type: "REMOVE_ROOM_READING_ERROR" });
      expect(screen.queryByTestId("add-hostel-reading")).not.toBeInTheDocument();
    });

    it("dots menu Delete opens DeleteReading with the hostel row", () => {
      setup({ users: hostelUsers() });
      fireEvent.click(screen.getByTestId("eb-hostel-show-dots-hostel-reading-icon-0"));
      fireEvent.click(screen.getByTestId("eb-hostel-delete-action-0"));
      expect(props("delete-reading").deleteDetails.id).toBe("hr1");
    });

    it("Edit/Delete do nothing without update/delete permission", () => {
      setup({ perms: { canUpdate: false, canDelete: false }, users: hostelUsers() });
      fireEvent.click(screen.getByTestId("eb-hostel-show-dots-hostel-reading-icon-0"));
      fireEvent.click(screen.getByTestId("eb-hostel-edit-action-0"));
      fireEvent.click(screen.getByTestId("eb-hostel-delete-action-0"));
      expect(screen.queryByTestId("add-hostel-reading")).not.toBeInTheDocument();
      expect(screen.queryByTestId("delete-reading")).not.toBeInTheDocument();
    });
  });

  describe("tenant reading table", () => {
    const openTenants = () => fireEvent.click(screen.getByTestId("eb-hostel-tenants-reading-action"));

    it("renders a formatted row with initials", () => {
      setup({ users: loadedUsers() });
      openTenants();
      const cells = screen.getByText("Tenant 1").closest("tr").querySelectorAll("td");
      expect([...cells].map((c) => c.textContent)).toEqual([
        "T1Tenant 1",
        "Oct 2026",
        "01 Oct",
        "31 Oct",
        "Floor 1",
        "Room 1",
        "Bed 1",
        "10",
        "₹100",
      ]);
    });

    it("shows the profile picture when present", () => {
      setup({ users: loadedUsers({ tenants: [tenant(1, { profilePic: "p.png" })] }) });
      openTenants();
      expect(screen.getByAltText("profilepic")).toHaveAttribute("src", "p.png");
    });

    it("shows the empty state", () => {
      setup({ users: loadedUsers({ tenants: [] }) });
      openTenants();
      expect(screen.getByText("No Tenant reading found yet")).toBeInTheDocument();
    });

    it("opens the tenant overview and returns to the tenant tab", () => {
      setup({ users: loadedUsers() });
      openTenants();
      fireEvent.click(screen.getByTestId("eb-hostel-tenants-details-page-action-0"));
      const t = props("tenant-overview").tenant;
      expect(t).toMatchObject({ fullName: "Tenant 1", customerId: 1, amount: 100, billingMonth: "Oct 2026" });
      fireEvent.click(screen.getByTestId("tenant-overview-onBack"));
      expect(screen.queryByTestId("tenant-overview")).not.toBeInTheDocument();
      expect(screen.getByText("Tenant 1")).toBeInTheDocument();
    });
  });

  describe("pagination", () => {
    const rooms = Array.from({ length: 12 }, (_, i) => room(i + 1));
    const tenants = Array.from({ length: 12 }, (_, i) => tenant(i + 1));

    it("pages the room list client side (10 per page under 1440px)", () => {
      setup({ users: loadedUsers({ rooms, tenants }) });
      expect(screen.getByTestId("pagination")).toHaveTextContent("page 1 size 10 of 12");
      expect(screen.getAllByTestId(/^eb-hostel-action-/)).toHaveLength(10);
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      expect(screen.getByTestId("pagination")).toHaveTextContent("page 2 size 10 of 12");
      expect(screen.getAllByTestId(/^eb-hostel-action-/)).toHaveLength(2);
      expect(screen.getByText("Room 11")).toBeInTheDocument();
    });

    it("changes page size", () => {
      setup({ users: loadedUsers({ rooms, tenants }) });
      fireEvent.click(screen.getByTestId("pagination-size-20"));
      expect(screen.getAllByTestId(/^eb-hostel-action-/)).toHaveLength(12);
    });

    it("resize to >=1440px sets size 20 and page 1", () => {
      setup({ users: loadedUsers({ rooms, tenants }) });
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      const old = window.innerWidth;
      window.innerWidth = 1500;
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });
      expect(screen.getByTestId("pagination")).toHaveTextContent("page 1 size 20 of 12");
      window.innerWidth = old;
    });

    it("shares the page between tabs (page is not reset on tab switch)", () => {
      setup({ users: loadedUsers({ rooms, tenants }) });
      fireEvent.click(screen.getByTestId("pagination-page-2"));
      fireEvent.click(screen.getByTestId("eb-hostel-tenants-reading-action"));
      expect(screen.getByTestId("pagination")).toHaveTextContent("page 2 size 10 of 12");
      expect(screen.getByText("Tenant 11")).toBeInTheDocument();
      expect(screen.queryByText("Tenant 1")).not.toBeInTheDocument();
    });
  });

  describe("status-code follow-ups", () => {
    const reloads = (store) =>
      store.dispatched.filter((a) => a.type === "GETROOMREADING" || a.type === "GETCUSTOMERREADING");

    it("add reading 201 reloads, closes the modal and clears after 100ms", () => {
      const { store } = setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.click(screen.getByTestId("eb-hostel-add-btn-0"));
      store.dispatched.length = 0;
      updateState(store, buildState({ users: { ...loadedUsers(), addRoomReadingStatusCode: 201 } }));
      expect(reloads(store)).toEqual([
        { type: "GETROOMREADING", payload: "h1" },
        { type: "GETCUSTOMERREADING", payload: "h1" },
      ]);
      expect(screen.queryByTestId("add-room-reading")).not.toBeInTheDocument();
      expect(ofType(store, "REMOVE_ADD_ROOM_READING")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "REMOVE_ADD_ROOM_READING")).toHaveLength(1);
    });

    it("add reading 200 also reloads", () => {
      const { store } = setup({ users: loadedUsers() });
      store.dispatched.length = 0;
      updateState(store, buildState({ users: { ...loadedUsers(), addRoomReadingStatusCode: 200 } }));
      expect(reloads(store)).toHaveLength(2);
    });

    it("edit hostel reading 200 reloads, closes the hostel modal and clears", () => {
      const users = loadedUsers({
        extra: {
          getRoomReadingList: {
            isHostelBased: true,
            listReadings: [room(1)],
            hostelReadings: [{ lastReading: 1, id: "hr1" }],
            hostelInfo: {},
          },
        },
      });
      const { store } = setup({ users });
      fireEvent.click(screen.getByTestId("eb-hostel-show-dots-hostel-reading-icon-0"));
      fireEvent.click(screen.getByTestId("eb-hostel-edit-action-0"));
      store.dispatched.length = 0;
      updateState(store, buildState({ users: { ...users, editHostelStatusCode: 200 } }));
      expect(reloads(store)).toHaveLength(2);
      expect(screen.queryByTestId("add-hostel-reading")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "REMOVE_EDIT_HOSTEL_READING")).toHaveLength(1);
    });

    it("delete 204 reloads, closes the dialog and clears", () => {
      const { store } = setup({ users: loadedUsers() });
      openRoomMenu();
      fireEvent.click(screen.getByTestId("eb-hostel-delete-btn-0"));
      store.dispatched.length = 0;
      updateState(store, buildState({ users: { ...loadedUsers(), deleteReadingStatusCode: 204 } }));
      expect(reloads(store)).toHaveLength(2);
      expect(screen.queryByTestId("delete-reading")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(store, "REMOVE_DELETE_READING")).toHaveLength(1);
    });

    it("reset 200 reloads, clears immediately and shows ResetNotify", () => {
      const { store } = setup({ users: loadedUsers() });
      store.dispatched.length = 0;
      updateState(store, buildState({ users: { ...loadedUsers(), resetReadingSuccess: 200 } }));
      expect(store.dispatched.slice(0, 3)).toEqual([
        { type: "GETROOMREADING", payload: "h1" },
        { type: "GETCUSTOMERREADING", payload: "h1" },
        { type: "REMOVE_RESET_EB_METER_READING_REDUCER" },
      ]);
      expect(props("reset-notify").show).toBe(true);
      fireEvent.click(screen.getByTestId("reset-notify-handleClose"));
      expect(screen.queryByTestId("reset-notify")).not.toBeInTheDocument();
    });

    it("refreshed lists replace the table after a reload", () => {
      const { store } = setup({ users: loadedUsers() });
      updateState(store, buildState({ users: loadedUsers({ extra: { getRoomReadingStatus: 0 } }) }));
      updateState(store, buildState({ users: loadedUsers({ rooms: [room(7)] }) }));
      expect(screen.getByText("Room 7")).toBeInTheDocument();
      expect(screen.queryByText("Room 1")).not.toBeInTheDocument();
    });
  });
});
