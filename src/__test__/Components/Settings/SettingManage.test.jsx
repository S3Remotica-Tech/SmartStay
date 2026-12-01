/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import SettingManage from "../../../Pages/Settings/SettingManage";
import { permissionState } from "../../testUtils";

// Children have their own behaviour (and tests); these stand-ins expose the props the page
// passes them and buttons that call the callbacks the page hands over.
vi.mock("../../../Pages/PayingGuestFile/PayingGuestMap", () => ({
  default: ({ hostel, OnSelectHostel, onRowVisiblity, OnEditHostel }) => (
    <div data-testid={`pg-${hostel.hostelId}`}>
      <span>{hostel.name}</span>
      <button
        type="button"
        data-testid={`pg-open-${hostel.hostelId}`}
        onClick={() => {
          OnSelectHostel(hostel.hostelId);
          onRowVisiblity(false);
        }}
      >
        open
      </button>
      <button type="button" data-testid={`pg-select-only-${hostel.hostelId}`} onClick={() => OnSelectHostel(hostel.hostelId)}>
        select only
      </button>
      <button type="button" data-testid={`pg-edit-${hostel.hostelId}`} onClick={() => OnEditHostel(hostel)}>
        edit
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/AddPg", () => ({
  default: ({ show, handleClose, currentItem }) => (
    <div data-testid="add-pg" data-show={String(show)} data-current={JSON.stringify(currentItem)}>
      <button type="button" data-testid="add-pg-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/AddFloor", () => ({
  default: ({ updateFloor, handleClose, hostelFloor, editFloor, openFloor }) => (
    <div
      data-testid="add-floor"
      data-update={String(updateFloor)}
      data-hostel={hostelFloor}
      data-edit={JSON.stringify(editFloor)}
    >
      <button type="button" data-testid="add-floor-close" onClick={handleClose}>
        close
      </button>
      <button type="button" data-testid="add-floor-open" onClick={openFloor}>
        open floor
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/DeleteFloor", () => ({
  default: ({ handleClose, currentItem }) => (
    <div data-testid="delete-floor" data-current={JSON.stringify(currentItem)}>
      <button type="button" data-testid="delete-floor-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/ParticularHostelDetails", () => ({
  default: ({ floorID, hostel_Id, phoneNumber }) => (
    <div data-testid="floor-details" data-floor={String(floorID)} data-hostel={hostel_Id} data-phone={phoneNumber} />
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/AddRoom", () => ({
  default: () => <div data-testid="add-room" />,
}));

const hostels = [
  { id: 1, hostelId: "H1", name: "Sunrise PG", hostel_PhoneNo: "9000000001" },
  { id: 2, hostelId: "H2", name: "Moonlight PG", hostel_PhoneNo: "9000000002" },
];

const floors = [
  { id: 10, name: "Ground" },
  { id: 11, name: "First" },
  { id: 12, name: "2" },
  { id: 13, name: "Fourth" },
  { id: 14, name: "Fifth" },
];

const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

// Reducer: TEST_PATCH merges into any store slice so a test can play the server's answers
// after the page is open.
const setup = ({ roleId = 1, perms = ALL, usersList = {}, pgList = {} } = {}) => {
  const dispatched = [];
  const perm = permissionState("Paying Guests", perms);
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    {
      ...perm,
      createAccount: { accountList: { roleId } },
      UsersList: { ...perm.UsersList, ...usersList },
      PgList: { ...pgList },
    },
  );
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <SettingManage />
      </MemoryRouter>
    </Provider>,
  );
  const patch = (slice, values) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: values });
    });
  return { store, dispatched, patch, ...utils };
};

const LOADED = { hostelList: hostels, hosteListStatusCode: 200 };
const WITH_FLOORS = { ...LOADED, floorList: floors, floorListStatusCode: 200 };

const ofType = (list, type) => list.filter((a) => a.type === type);
const id = (suffix) => screen.getByTestId(`setting-manage-${suffix}`);
const queryId = (suffix) => screen.queryByTestId(`setting-manage-${suffix}`);
const floorItem = (floorId) => queryId(`floor-click-icon-${floorId}`);
const headerName = (container) => container.querySelector('div[style*="font-size: 20px"]')?.textContent;
const visibleFloorIds = () => floors.filter((f) => floorItem(f.id)).map((f) => f.id);

// Opens a hostel's detail view, as clicking its card does.
const openHostel = (hostelId = "H1") => {
  fireEvent.click(screen.getByTestId(`pg-open-${hostelId}`));
};

describe("SettingManage", () => {
  describe("header and Add PG", () => {
    it("renders the title and + PG button", () => {
      setup();
      expect(screen.getByText("Manage PG")).toBeInTheDocument();
      expect(id("pg-btn")).toHaveTextContent("+ PG");
    });

    it.each([[1], [2]])("+ PG is enabled for role %i", (roleId) => {
      setup({ roleId });
      expect(id("pg-btn")).toBeEnabled();
      expect(id("pg-btn").className).toContain("bg-[#1E45E1]");
    });

    it.each([[3], [4], [null]])("+ PG is disabled for role %s", (roleId) => {
      setup({ roleId });
      expect(id("pg-btn")).toBeDisabled();
      expect(id("pg-btn").className).toContain("cursor-not-allowed");
    });

    it("opens Add PG for a new property and closes it again, clearing the manage flag", () => {
      const { dispatched } = setup();
      fireEvent.click(id("pg-btn"));
      expect(screen.getByTestId("add-pg")).toHaveAttribute("data-show", "true");
      expect(screen.getByTestId("add-pg")).toHaveAttribute("data-current", '""');
      fireEvent.click(screen.getByTestId("add-pg-close"));
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
      expect(ofType(dispatched, "REMOVE_MANAGE_PG")).toHaveLength(1);
    });
  });

  describe("property list", () => {
    it("asks for the property list once when the page opens", () => {
      const { dispatched } = setup();
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
    });

    it("shows a card for each property from the list", () => {
      setup({ usersList: LOADED });
      expect(screen.getByTestId("pg-H1")).toHaveTextContent("Sunrise PG");
      expect(screen.getByTestId("pg-H2")).toHaveTextContent("Moonlight PG");
    });

    it("shows the empty message when there are no properties", () => {
      setup();
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Paying guest found yet")).toBeInTheDocument();
    });

    it("clears the list status shortly after loading", async () => {
      const { dispatched } = setup({ usersList: LOADED });
      expect(ofType(dispatched, "CLEAR_HOSTELLIST_STATUS_CODE")).toHaveLength(0);
      await waitFor(() => expect(ofType(dispatched, "CLEAR_HOSTELLIST_STATUS_CODE")).toHaveLength(1), { timeout: 2500 });
    });

    it("shows nothing and clears the status when the account has no properties", async () => {
      const { dispatched } = setup({ usersList: { ...LOADED, noHosteListStatusCode: 201 } });
      expect(screen.queryByTestId("pg-H1")).not.toBeInTheDocument();
      expect(screen.getByText("No Paying guest found yet")).toBeInTheDocument();
      await waitFor(() => expect(ofType(dispatched, "CLEAR_NO_HOSTEL_STATUS_CODE").length).toBeGreaterThan(0), { timeout: 2500 });
    });

    it("clears an access-restriction error shortly after it appears", async () => {
      const { dispatched } = setup({ usersList: { accessRestrictionError: "denied" } });
      await waitFor(() => expect(ofType(dispatched, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(1));
    });

    it("shows permission denied, and no list, without read access", () => {
      setup({ perms: { ...ALL, canRead: false }, usersList: LOADED });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByTestId("pg-H1")).not.toBeInTheDocument();
    });

    it("keeps the + PG button visible without read access", () => {
      setup({ perms: { ...ALL, canRead: false } });
      expect(id("pg-btn")).toBeInTheDocument();
    });

    it("opens Add PG in edit mode with the property to edit", () => {
      setup({ usersList: LOADED });
      fireEvent.click(screen.getByTestId("pg-edit-H2"));
      expect(screen.getByTestId("add-pg")).toHaveAttribute("data-current", JSON.stringify(hostels[1]));
    });
  });

  describe("Add PG results", () => {
    it("refreshes the list, closes Add PG and clears the flags when a PG is created", async () => {
      const { dispatched, patch } = setup({ usersList: LOADED });
      fireEvent.click(id("pg-btn"));
      dispatched.length = 0;
      patch("PgList", { createPgStatusCode: 201 });
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      expect(ofType(dispatched, "REMOVE_MANAGE_PG")).toHaveLength(1);
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
      await waitFor(() => expect(ofType(dispatched, "CLEAR_PG_STATUS_CODE")).toHaveLength(1));
      expect(ofType(dispatched, "REMOVE_UPDATE_PG")).toHaveLength(1);
    });

    it("does the same when a PG is updated", () => {
      const { dispatched, patch } = setup({ usersList: LOADED });
      fireEvent.click(screen.getByTestId("pg-edit-H1"));
      dispatched.length = 0;
      patch("PgList", { updatePgStatusCode: 200 });
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
    });

    it("opens Add PG when the manage flag is raised", () => {
      const { patch } = setup({ usersList: LOADED, pgList: { isManageEnable: false } });
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
      patch("PgList", { isManageEnable: true });
      expect(screen.getByTestId("add-pg")).toHaveAttribute("data-current", '""');
    });

    it("closes Add PG and clears the flag after a plan upgrade", async () => {
      const { dispatched, patch } = setup();
      fireEvent.click(id("pg-btn"));
      patch("PgList", { UpgradestatusCode: 201 });
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
      await waitFor(() => expect(ofType(dispatched, "REMOVE_UPGRADE_PLAN")).toHaveLength(1));
    });

    it.each([
      ["a PG is deleted", { deletePgSuccessStatusCode: 200 }],
      ["a property image is deleted", { dleteHostelImagesStatusCode: 200 }],
    ])("refreshes the list and clears the flags when %s", async (_label, patchValues) => {
      const { dispatched, patch } = setup({ usersList: LOADED });
      dispatched.length = 0;
      patch("PgList", patchValues);
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      await waitFor(() => expect(ofType(dispatched, "CLEAR_DELETE_PG_STATUS_CODE")).toHaveLength(1), { timeout: 2500 });
      expect(ofType(dispatched, "CLEAR_DELETE_HOSTEL_IMAGES")).toHaveLength(1);
    });
  });

  describe("opening a property", () => {
    it("shows the property's name, back arrow and + Floor, and asks for its floors", () => {
      const { dispatched } = setup({ usersList: LOADED });
      openHostel("H1");
      expect(screen.getByText("Sunrise PG", { selector: "label" })).toBeInTheDocument();
      expect(id("handleback-to-pg-icon")).toBeInTheDocument();
      expect(id("floor-btn")).toHaveTextContent("+ Floor");
      expect(ofType(dispatched, "ALLFLOORLIST")[0].payload).toEqual({ hostel_id: "H1" });
    });

    it("hides the property list and + PG while a property is open", () => {
      setup({ usersList: LOADED });
      openHostel("H1");
      expect(screen.queryByText("Manage PG")).not.toBeInTheDocument();
      expect(queryId("pg-btn")).not.toBeInTheDocument();
      expect(screen.queryByTestId("pg-H2")).not.toBeInTheDocument();
    });

    it("keeps the list when the card only selects the property", () => {
      setup({ usersList: LOADED });
      fireEvent.click(screen.getByTestId("pg-select-only-H1"));
      expect(screen.getByText("Manage PG")).toBeInTheDocument();
      expect(screen.getByText("Sunrise PG", { selector: "label" })).toBeInTheDocument();
    });

    it("opens the right property", () => {
      setup({ usersList: LOADED });
      openHostel("H2");
      expect(screen.getByText("Moonlight PG", { selector: "label" })).toBeInTheDocument();
    });

    it("goes back to the list from the arrow", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      fireEvent.click(id("handleback-to-pg-icon"));
      expect(screen.getByText("Manage PG")).toBeInTheDocument();
      expect(screen.getByTestId("pg-H1")).toBeInTheDocument();
      expect(screen.queryByTestId("floor-details")).not.toBeInTheDocument();
    });

    it("shows a message when the property has no floors", () => {
      setup({ usersList: LOADED });
      openHostel("H1");
      expect(screen.getByText("No floors available")).toBeInTheDocument();
      expect(screen.getByText("There is no floor added to this paying guest.")).toBeInTheDocument();
      expect(screen.getByAltText("Empty state")).toBeInTheDocument();
    });

    it("clears the floor list status shortly after the floors load", async () => {
      const { dispatched } = setup({ usersList: WITH_FLOORS });
      await waitFor(() => expect(ofType(dispatched, "REMOVE_ALL_FLOOR_LIST")).toHaveLength(1), { timeout: 2500 });
    });
  });

  describe("floors", () => {
    it("selects the first floor and shows its details", () => {
      const { container } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      const details = screen.getByTestId("floor-details");
      expect(details).toHaveAttribute("data-floor", "10");
      expect(details).toHaveAttribute("data-hostel", "H1");
      expect(details).toHaveAttribute("data-phone", "9000000001");
      expect(floorItem(10).className).toContain("active-floor");
      expect(headerName(container)).toBe("Ground");
    });

    it("shows three floors at a time", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      expect(visibleFloorIds()).toEqual([10, 11, 12]);
    });

    it("labels a floor with its first letter and full name", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      const item = floorItem(10);
      expect(item.textContent).toBe("GGround");
    });

    it("labels a numeric floor with its number", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      expect(floorItem(12).textContent).toBe("22");
    });

    it("falls back to the id for a floor without a usable name", () => {
      setup({
        usersList: {
          ...LOADED,
          floorList: [
            { id: 31, name: null },
            { id: 32, name: "null" },
            { id: 33, name: "  " },
          ],
          floorListStatusCode: 200,
        },
      });
      openHostel("H1");
      expect(floorItem(31).textContent).toBe("3131"); // no name: id twice
      // the text 'null' keeps its initial (shown capitalised by CSS) but the label falls back to the id
      expect(floorItem(32).textContent).toBe("n32");
      // a blank name prints blank in the big label and falls back to the id below
      expect(floorItem(33).textContent).toBe("  33");
    });

    it("selects a floor when it is clicked", () => {
      const { container } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      fireEvent.click(floorItem(11));
      expect(floorItem(11).className).toContain("active-floor");
      expect(floorItem(10).className).not.toContain("active-floor");
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "11");
      expect(headerName(container)).toBe("First");
    });

    it("moves to the next floor with the down arrow, scrolling the list at the edge", () => {
      const { container } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      fireEvent.click(id("next-action"));
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "11");
      fireEvent.click(id("next-action"));
      fireEvent.click(id("next-action")); // 13: beyond the window
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "13");
      expect(visibleFloorIds()).toEqual([11, 12, 13]);
      expect(headerName(container)).toBe("Fourth");
    });

    it("stops at the last floor", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      for (let i = 0; i < 8; i += 1) fireEvent.click(id("next-action"));
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "14");
      expect(visibleFloorIds()).toEqual([12, 13, 14]);
    });

    it("moves back with the up arrow, scrolling the list at the edge", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      for (let i = 0; i < 4; i += 1) fireEvent.click(id("next-action")); // floor 14, window 12-14
      fireEvent.click(id("prev-action"));
      fireEvent.click(id("prev-action"));
      fireEvent.click(id("prev-action")); // floor 11: window moved up
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "11");
      expect(visibleFloorIds()).toEqual([11, 12, 13]);
    });

    it("stays on the first floor when going back from it", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      fireEvent.click(id("prev-action"));
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "10");
      expect(visibleFloorIds()).toEqual([10, 11, 12]);
    });

    it("selects the only floor of a single-floor property", () => {
      setup({ usersList: { ...LOADED, floorList: [floors[1]], floorListStatusCode: 200 } });
      openHostel("H1");
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "11");
    });
  });

  describe("+ Floor", () => {
    it("is disabled without write access", () => {
      setup({ usersList: LOADED, perms: { ...ALL, canWrite: false } });
      openHostel("H1");
      expect(id("floor-btn")).toBeDisabled();
    });

    it("opens Add Floor for a new floor", () => {
      setup({ usersList: LOADED });
      openHostel("H1");
      fireEvent.click(id("floor-btn"));
      const dialog = screen.getByTestId("add-floor");
      expect(dialog).toHaveAttribute("data-update", "false");
      expect(dialog).toHaveAttribute("data-hostel", "H1");
      expect(dialog).toHaveAttribute("data-edit", JSON.stringify({ hostel_Id: null, floor_Id: null, floorName: null }));
    });

    it("closes Add Floor and clears its errors", () => {
      const { dispatched } = setup({ usersList: LOADED });
      openHostel("H1");
      fireEvent.click(id("floor-btn"));
      fireEvent.click(screen.getByTestId("add-floor-close"));
      expect(screen.queryByTestId("add-floor")).not.toBeInTheDocument();
      expect(ofType(dispatched, "CLEAR_ALREADY_FLOOR_ERROR")).toHaveLength(1);
      expect(ofType(dispatched, "CLEAR_UPDATE_FLOOR_ERROR")).toHaveLength(1);
    });

    it("loses the selected floor when Add Floor asks to show the first floor (it reads floor_id, but floors use id)", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "10");
      fireEvent.click(id("floor-btn"));
      fireEvent.click(screen.getByTestId("add-floor-open"));
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "undefined");
    });
  });

  describe("floor menu", () => {
    const openMenu = () => fireEvent.click(id("show-dots-action"));

    it("is closed by default and toggles from the dots button", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      expect(queryId("edit-action")).not.toBeInTheDocument();
      openMenu();
      expect(id("edit-action")).toHaveTextContent("Edit");
      expect(id("delete-action")).toHaveTextContent("Delete");
      openMenu();
      expect(queryId("edit-action")).not.toBeInTheDocument();
    });

    it("closes on a click outside", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      openMenu();
      fireEvent.mouseDown(document.body);
      expect(queryId("edit-action")).not.toBeInTheDocument();
    });

    it("edits the selected floor", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      fireEvent.click(floorItem(11));
      openMenu();
      fireEvent.click(id("edit-action"));
      const dialog = screen.getByTestId("add-floor");
      expect(dialog).toHaveAttribute("data-update", "true");
      expect(dialog).toHaveAttribute("data-edit", JSON.stringify({ hostel_Id: "H1", floor_Id: 11, floorName: "First" }));
    });

    it("deletes the selected floor after confirming", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      openMenu();
      fireEvent.click(id("delete-action"));
      expect(screen.getByTestId("delete-floor")).toHaveAttribute(
        "data-current",
        JSON.stringify({ floor_Id: 10, hostel_Id: "H1", floor_Name: "Ground" }),
      );
      fireEvent.click(screen.getByTestId("delete-floor-close"));
      expect(screen.queryByTestId("delete-floor")).not.toBeInTheDocument();
    });

    it("greys out Edit without update access and does nothing when clicked", () => {
      setup({ usersList: WITH_FLOORS, perms: { ...ALL, canUpdate: false } });
      openHostel("H1");
      openMenu();
      expect(id("edit-action").style.cursor).toBe("not-allowed");
      expect(id("edit-action").style.opacity).toBe("0.5");
      fireEvent.click(id("edit-action"));
      expect(screen.queryByTestId("add-floor")).not.toBeInTheDocument();
    });

    it("greys out Delete without delete access and does nothing when clicked", () => {
      setup({ usersList: WITH_FLOORS, perms: { ...ALL, canDelete: false } });
      openHostel("H1");
      openMenu();
      expect(id("delete-action").style.cursor).toBe("not-allowed");
      fireEvent.click(id("delete-action"));
      expect(screen.queryByTestId("delete-floor")).not.toBeInTheDocument();
    });

    it("leaves Edit and Delete active with full access", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      openMenu();
      expect(id("edit-action").style.cursor).toBe("pointer");
      expect(id("delete-action").style.cursor).toBe("pointer");
    });
  });

  describe("floor results", () => {
    it("refreshes, closes Add Floor and selects the newest floor when a floor is created", async () => {
      const { dispatched, patch, container } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      fireEvent.click(id("floor-btn"));
      dispatched.length = 0;

      patch("UsersList", { createFloorSuccessStatusCode: 201 });

      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      expect(ofType(dispatched, "ALLFLOORLIST")[0].payload).toEqual({ hostel_id: "H1" });
      expect(screen.queryByTestId("add-floor")).not.toBeInTheDocument();
      // the last floor is selected and the window scrolls to it
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "14");
      expect(visibleFloorIds()).toEqual([12, 13, 14]);
      expect(headerName(container)).toBe("Fifth");
      await waitFor(() => expect(ofType(dispatched, "CLEAR_FLOOR_STATUS_CODE")).toHaveLength(1), { timeout: 2500 });
      expect(ofType(dispatched, "CLEAR_UPDATE_FLOOR_STATUS_CODE")).toHaveLength(1);
    });

    it("does the same when a floor is updated", () => {
      const { dispatched, patch } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      dispatched.length = 0;
      patch("PgList", { updateFloorSuccessStatusCode: 200 });
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "14");
    });

    it("refreshes and closes the delete dialog when a floor is deleted, then picks a floor", async () => {
      const { dispatched, patch, container } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      fireEvent.click(id("show-dots-action"));
      fireEvent.click(id("delete-action"));
      dispatched.length = 0;

      patch("UsersList", { deleteFloorSuccessStatusCode: 200 });

      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      expect(ofType(dispatched, "ALLFLOORLIST")[0].payload).toEqual({ hostel_id: "H1" });
      expect(screen.queryByTestId("delete-floor")).not.toBeInTheDocument();
      await waitFor(() => expect(ofType(dispatched, "CLEAR_DELETE_FLOOR")).toHaveLength(1), { timeout: 2500 });
      expect(screen.getByTestId("floor-details")).toHaveAttribute("data-floor", "10");
      expect(headerName(container)).toBe("Ground");
    });

    it("selects nothing after the last floor is deleted", async () => {
      const { dispatched, patch } = setup({ usersList: { ...LOADED, floorList: [], floorListStatusCode: 200 } });
      openHostel("H1");
      patch("UsersList", { deleteFloorSuccessStatusCode: 200 });
      await waitFor(() => expect(ofType(dispatched, "CLEAR_DELETE_FLOOR")).toHaveLength(1), { timeout: 2500 });
      expect(screen.getByText("No floors available")).toBeInTheDocument();
    });
  });

  describe("room results", () => {
    it("reloads the floor's rooms and counts after a room is deleted", async () => {
      const { dispatched, patch } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      dispatched.length = 0;
      patch("PgList", { statusCodeForDeleteRoom: 200 });
      expect(ofType(dispatched, "ROOMCOUNT")[0].payload).toEqual({ floor_Id: 10, hostel_Id: 1 });
      expect(ofType(dispatched, "GETALLROOMSLIST")[0].payload).toEqual({ floor_Id: 10 });
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      await waitFor(() => expect(ofType(dispatched, "CLEAR_DELETE_ROOM")).toHaveLength(1), { timeout: 5000 });
    }, 10000);

    it("does nothing visible when a room is created", () => {
      const { patch } = setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      patch("PgList", { statusCodeCreateRoom: 201 });
      expect(screen.queryByTestId("add-room")).not.toBeInTheDocument();
    });
  });

  describe("legend", () => {
    it("explains the bed colours next to the selected floor", () => {
      setup({ usersList: WITH_FLOORS });
      openHostel("H1");
      ["Available", "Occupied", "Reserved", "Overdue", "Notice Period"].forEach((label) =>
        expect(screen.getByText(label)).toBeInTheDocument(),
      );
    });
  });
});
