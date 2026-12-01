/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));
vi.mock("../../../Pages/Request/RoomView", () => ({
  default: ({ floorID, hostel_Id }) => (
    <div data-testid="room-view">
      floor {String(floorID)} hostel {hostel_Id}
    </div>
  ),
}));

import ChangeBedPgView from "../../../Pages/Request/ChangeBedPgView";

const floors = [
  { id: 1, name: "Ground" },
  { id: 2, name: "First" },
  { id: 3, name: "Second" },
  { id: 4, name: "Third" },
];

const customer = {
  fullName: "Ravi Kumar",
  initials: "RK",
  hostelInfo: { floorName: "Ground", roomName: "R1", bedName: "B2" },
};

const buildState = ({ perms = {}, UsersList = {}, PgList = {}, hostelId = "h1" } = {}) => {
  const p = permissionState("Paying Guests", {
    canRead: true,
    canWrite: true,
    canUpdate: true,
    canDelete: true,
    ...perms,
  });
  return {
    login: { selectedHostel_Id: hostelId },
    UsersList: { ...p.UsersList, customerdetails: customer, ...UsersList },
    AssetList: p.AssetList,
    PgList,
  };
};

const withFloors = (list = floors) => ({ UsersList: { floorListStatusCode: 200, floorList: list } });

const setup = (opts) => renderWithStore(<ChangeBedPgView />, { preloadedState: buildState(opts) });
const floorTile = (id) => screen.queryByTestId(`change-bed-pg-view-floor-click-action-${id}`);
const isSelected = (id) => floorTile(id).className.includes("border-[#1E45E1]");

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe("ChangeBedPgView", () => {
  it("loads the floor list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "ALLFLOORLIST", payload: { hostel_id: "h1" } });
  });

  it("does not load without a hostel", () => {
    const { store } = setup({ hostelId: "" });
    expect(store.dispatched.filter((a) => a.type === "ALLFLOORLIST")).toHaveLength(0);
  });

  it("shows the tenant's current stay", () => {
    setup();
    expect(screen.getByText("Change Bed")).toBeInTheDocument();
    expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
    expect(screen.getByText("RK")).toBeInTheDocument();
    expect(screen.getByText("R1")).toBeInTheDocument();
    expect(screen.getByText("B2")).toBeInTheDocument();
  });

  it("shows the profile picture when there is one", () => {
    renderWithStore(<ChangeBedPgView />, {
      preloadedState: buildState({ UsersList: { customerdetails: { ...customer, profilePic: "https://x/p.png" } } }),
    });
    expect(screen.getByAltText("Tenant Profile")).toHaveAttribute("src", "https://x/p.png");
  });

  it("the back arrow goes back", () => {
    setup();
    fireEvent.click(screen.getByTestId("change-bed-pg-view-close-change-bed-icon"));
    expect(navigate).toHaveBeenCalledWith(-1);
  });

  it("without Paying Guests read access shows Permission Restricted", () => {
    setup({ perms: { canRead: false }, ...withFloors() });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(floorTile(1)).toBeNull();
  });

  it("shows the empty state when there are no floors", () => {
    setup();
    expect(screen.getByText("No Floor found yet")).toBeInTheDocument();
  });

  describe("with floors", () => {
    it("clears the floor-list status after 500ms", () => {
      const { store } = setup(withFloors());
      act(() => vi.advanceTimersByTime(500));
      expect(store.dispatched).toContainEqual({ type: "REMOVE_ALL_FLOOR_LIST" });
    });

    it("shows the first three floors and selects the first", () => {
      setup(withFloors());
      expect(floorTile(1)).not.toBeNull();
      expect(floorTile(3)).not.toBeNull();
      expect(floorTile(4)).toBeNull();
      expect(isSelected(1)).toBe(true);
      expect(screen.getByTestId("room-view")).toHaveTextContent("floor 1 hostel h1");
    });

    it("clicking a floor selects it and shows its name", () => {
      setup(withFloors());
      fireEvent.click(floorTile(2));
      expect(isSelected(2)).toBe(true);
      expect(isSelected(1)).toBe(false);
      expect(screen.getByTestId("room-view")).toHaveTextContent("floor 2");
      expect(screen.getAllByText("First").length).toBeGreaterThan(1); // tile + heading
    });

    it("next moves to the following floor and scrolls the list past the third", () => {
      setup(withFloors());
      const next = screen.getByTestId("change-bed-pg-view-next-action");
      fireEvent.click(next);
      fireEvent.click(next);
      expect(isSelected(3)).toBe(true);
      expect(floorTile(1)).not.toBeNull();
      fireEvent.click(next);
      expect(isSelected(4)).toBe(true);
      expect(floorTile(4)).not.toBeNull();
      expect(floorTile(1)).toBeNull();
    });

    it("next on the last floor stays there", () => {
      setup(withFloors(floors.slice(0, 2)));
      const next = screen.getByTestId("change-bed-pg-view-next-action");
      fireEvent.click(next);
      fireEvent.click(next);
      expect(isSelected(2)).toBe(true);
    });

    it("prev moves back and scrolls the list back", () => {
      setup(withFloors());
      const next = screen.getByTestId("change-bed-pg-view-next-action");
      [1, 2, 3].forEach(() => fireEvent.click(next));
      expect(floorTile(1)).toBeNull();
      const prev = screen.getByTestId("change-bed-pg-view-prev-action");
      [1, 2, 3].forEach(() => fireEvent.click(prev));
      expect(isSelected(1)).toBe(true);
      expect(floorTile(1)).not.toBeNull();
    });

    it("prev on the first floor does nothing", () => {
      setup(withFloors());
      fireEvent.click(screen.getByTestId("change-bed-pg-view-prev-action"));
      expect(isSelected(1)).toBe(true);
    });

    it("a numeric floor name is shown in full, a text name by its first letter", () => {
      setup(withFloors([{ id: 7, name: "5" }, { id: 8, name: "Terrace" }]));
      expect(floorTile(7)).toHaveTextContent("55");
      expect(floorTile(8)).toHaveTextContent("TTerrace");
    });

    it("a floor without a name falls back to its id", () => {
      setup(withFloors([{ id: 9, name: "" }]));
      expect(floorTile(9)).toHaveTextContent("99");
    });
  });

  it("clears the rooms status when rooms load", () => {
    const { store } = setup({ PgList: { getAllRoomSuccessStatus: 200 } });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_GET_ALL_ROOMS_STATUS_CODE" });
  });
});
