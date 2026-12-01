/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import PgList from "../../../Pages/PayingGuestFile/PgList";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("../../../Pages/PayingGuestFile/ParticularHostelDetails", () => ({
  default: ({ floorID, hostel_Id }) => (
    <div data-testid="mock-hostel-details">{`floor:${floorID}|hostel:${hostel_Id}`}</div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/AddFloor", () => ({
  default: ({ updateFloor, editFloor, hostelFloor }) => (
    <div data-testid="mock-add-floor">
      {`${updateFloor ? "edit" : "add"}|${editFloor?.floor_Id}|${editFloor?.floorName}|${hostelFloor}`}
    </div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/DeleteFloor", () => ({
  default: ({ currentItem }) => (
    <div data-testid="mock-delete-floor">{`${currentItem.floor_Id}|${currentItem.floor_Name}`}</div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/AddPg", () => ({ default: () => <div /> }));
vi.mock("../../../Pages/PayingGuestFile/AddRoom", () => ({ default: () => <div /> }));
vi.mock("../../../Pages/PayingGuestFile/FilterModal", () => ({ default: () => <div /> }));
vi.mock("../../../Utils/PermissionDeniedMessage", () => ({
  default: () => <div data-testid="mock-permission-denied" />,
}));
vi.mock("../../../Utils/NoData", () => ({
  default: ({ handleAddFloor }) => (
    <button data-testid="mock-no-data" onClick={handleAddFloor}>
      No floors
    </button>
  ),
}));
vi.mock("react-toastify", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.IntersectionObserver = globalThis.IntersectionObserver || IO;

const FLOORS = [
  { id: 1, name: "Ground" },
  { id: 2, name: "First" },
  { id: 3, name: "Second" },
  { id: 4, name: "Third" },
];

// The sidebar shows four floors at a time; this list has one more than fits.
const FIVE_FLOORS = [...FLOORS, { id: 5, name: "Fourth" }];

const buildState = ({ floors = FLOORS, login = {}, usersList = {}, perm } = {}) => {
  const base = perm || permissionState("Paying Guests");
  return {
    ...base,
    login: { selectedHostel_Id: 7, isTrigger: false, ...login },
    UsersList: {
      ...base.UsersList,
      floorListStatusCode: 200,
      floorList: floors,
      hotelDetailsinPg: { id: 7, name: "Sunrise PG", hostel_PhoneNo: "999", isSubscriptionActive: true },
      ...usersList,
    },
    PgList: {},
  };
};

const setup = (opts) => renderWithStore(<PgList displaysettings={vi.fn()} />, { preloadedState: buildState(opts) });
const types = (store) => store.dispatched.map((a) => a.type);

describe("PgList", () => {
  it("dispatches hostel details, floor list and triggerPG on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "PARTICULAR_HOSTEL_DETAILS",
      payload: { hostel_id: 7 },
    });
    expect(store.dispatched).toContainEqual({ type: "ALLFLOORLIST", payload: { hostel_id: 7 } });
    expect(types(store)).toContain("TRIGGER_PG");
  });

  it("does not request hostel data when no hostel is selected", () => {
    const { store } = setup({ login: { selectedHostel_Id: "" } });
    expect(types(store)).not.toContain("ALLFLOORLIST");
    expect(types(store)).not.toContain("PARTICULAR_HOSTEL_DETAILS");
  });

  it("renders the hostel name and floors from the store", () => {
    setup();
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByTestId("pg-floor-Ground")).toBeInTheDocument();
    expect(screen.getByTestId("pg-floor-First")).toBeInTheDocument();
    expect(screen.getByTestId("pg-floor-Second")).toBeInTheDocument();
  });

  it("only shows a window of four floors at first", () => {
    setup({ floors: FIVE_FLOORS });
    ["Ground", "First", "Second", "Third"].forEach((name) =>
      expect(screen.getByTestId("pg-floor-" + name)).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("pg-floor-Fourth")).not.toBeInTheDocument();
  });

  it("selects the first floor and passes it to the details panel", async () => {
    setup();
    await waitFor(() =>
      expect(screen.getByTestId("mock-hostel-details")).toHaveTextContent("floor:1|hostel:7"),
    );
  });

  it("clicking a floor changes the selected floor", async () => {
    setup();
    fireEvent.click(screen.getByTestId("pg-floor-Second"));
    await waitFor(() =>
      expect(screen.getByTestId("mock-hostel-details")).toHaveTextContent("floor:3|"),
    );
  });

  it("next arrow selects the next floor and scrolls the window", async () => {
    setup({ floors: FIVE_FLOORS });
    const next = screen.getByTestId("pg-floors-next");
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next);
    fireEvent.click(next); // fifth floor: beyond the four-floor window
    await waitFor(() =>
      expect(screen.getByTestId("mock-hostel-details")).toHaveTextContent("floor:5|"),
    );
    expect(screen.getByTestId("pg-floor-Fourth")).toBeInTheDocument();
    expect(screen.queryByTestId("pg-floor-Ground")).not.toBeInTheDocument();
  });

  it("previous arrow goes back to the earlier floor", async () => {
    setup();
    fireEvent.click(screen.getByTestId("pg-floors-next"));
    await waitFor(() =>
      expect(screen.getByTestId("mock-hostel-details")).toHaveTextContent("floor:2|"),
    );
    fireEvent.click(screen.getByTestId("pg-floors-prev"));
    await waitFor(() =>
      expect(screen.getByTestId("mock-hostel-details")).toHaveTextContent("floor:1|"),
    );
  });

  it("shows the empty state when there are no floors and opens Add Floor from it", async () => {
    setup({ floors: [] });
    const empty = await screen.findByTestId("mock-no-data");
    expect(screen.queryByTestId("pg-floor-Ground")).not.toBeInTheDocument();
    fireEvent.click(empty);
    expect(screen.getByTestId("mock-add-floor")).toHaveTextContent("add|null|null|7");
  });

  it("+ Floor button opens the Add Floor modal for the selected hostel", () => {
    setup();
    fireEvent.click(screen.getByTestId("pg-add-floor-btn"));
    expect(screen.getByTestId("mock-add-floor")).toHaveTextContent("add|null|null|7");
  });

  it("disables + Floor without write permission", () => {
    setup({
      perm: permissionState("Paying Guests", {
        canRead: true,
        canWrite: false,
        canUpdate: false,
        canDelete: false,
      }),
    });
    expect(screen.getByTestId("pg-add-floor-btn")).toBeDisabled();
    expect(screen.getByTestId("pg-floor-Ground")).toBeInTheDocument();
  });

  it("shows permission denied instead of floors without read permission", () => {
    setup({
      perm: permissionState("Paying Guests", {
        canRead: false,
        canWrite: false,
        canUpdate: false,
        canDelete: false,
      }),
    });
    expect(screen.getByTestId("mock-permission-denied")).toBeInTheDocument();
    expect(screen.queryByTestId("pg-floor-Ground")).not.toBeInTheDocument();
  });

  it("Edit action opens AddFloor in edit mode for the current floor", async () => {
    setup();
    fireEvent.click(screen.getByTestId("pg-list-show-dots-action-2"));
    fireEvent.click(screen.getByTestId("pg-list-edit-action-2"));
    expect(await screen.findByTestId("mock-add-floor")).toHaveTextContent("edit|1|Ground|");
  });

  it("Delete action opens the delete dialog for the current floor", async () => {
    setup();
    fireEvent.click(screen.getByTestId("pg-list-show-dots-action-2"));
    fireEvent.click(screen.getByTestId("pg-list-delete-action-2"));
    expect(await screen.findByTestId("mock-delete-floor")).toHaveTextContent("1|Ground");
  });

  it("edit and delete do nothing without update/delete permission", () => {
    setup({
      perm: permissionState("Paying Guests", {
        canRead: true,
        canWrite: true,
        canUpdate: false,
        canDelete: false,
      }),
    });
    fireEvent.click(screen.getByTestId("pg-list-show-dots-action-2"));
    fireEvent.click(screen.getByTestId("pg-list-edit-action-2"));
    // the click bubbles to the dots toggle and closes the menu, so reopen it
    fireEvent.click(screen.getByTestId("pg-list-show-dots-action-2"));
    fireEvent.click(screen.getByTestId("pg-list-delete-action-2"));
    expect(screen.queryByTestId("mock-add-floor")).not.toBeInTheDocument();
    expect(screen.queryByTestId("mock-delete-floor")).not.toBeInTheDocument();
  });

  it("in Change Bed mode shows the tenant card and hides floor actions", () => {
    const { store } = renderWithStore(<PgList displaysettings={vi.fn()} />, {
      preloadedState: {
        ...buildState({ login: { isTrigger: true } }),
        UsersList: {
          ...buildState().UsersList,
          customerdetails: {
            fullName: "Ravi Kumar",
            initials: "RK",
            hostelInfo: { floorName: "Ground", roomName: "101", bedName: "B1" },
          },
        },
      },
    });
    expect(screen.getByText("Change Bed")).toBeInTheDocument();
    expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
    expect(screen.queryByTestId("pg-add-floor-btn")).not.toBeInTheDocument();
    expect(screen.queryByTestId("pg-list-show-dots-action-2")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("pg-list-close-change-bed-icon"));
    expect(store.dispatched.filter((a) => a.type === "TRIGGER_PG").length).toBeGreaterThan(1);
  });

  it("refreshes the floor list when floor creation succeeds", async () => {
    const { store } = setup({ usersList: { createFloorSuccessStatusCode: 201 } });
    await waitFor(() => {
      const refreshes = store.dispatched.filter((a) => a.type === "ALLFLOORLIST");
      expect(refreshes.length).toBeGreaterThanOrEqual(2);
    });
  });

  it("clears the access restriction error from the store", async () => {
    const { store } = setup({ usersList: { accessRestrictionError: "restricted" } });
    await waitFor(() => expect(types(store)).toContain("ACCESS_RESTRICTION_ERROR_REMOVE"));
  });
});
