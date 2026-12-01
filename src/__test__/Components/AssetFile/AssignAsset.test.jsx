/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import AssignAsset from "../../../Pages/AssetFile/AssignAsset";

// AssignAsset parses "DD/MM/YYYY" with dayjs(str, format) but never registers the
// customParseFormat plugin itself; the app gets it from other modules loading first.
dayjs.extend(customParseFormat);

// The component declares object props as PropTypes.func (source oddity); drop them
// so every render does not log a warning.
AssignAsset.propTypes = undefined;

vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = ({ options = [], value, onChange, placeholder }) =>
    React.createElement(
      "div",
      null,
      React.createElement("span", { "data-role": "value" }, value?.label || ""),
      React.createElement(
        "button",
        { type: "button", onClick: () => onChange(null) },
        `clear ${placeholder}`,
      ),
      options.map((o) =>
        React.createElement(
          "button",
          { key: o.value, type: "button", onClick: () => onChange(o) },
          o.label,
        ),
      ),
    );
  return { default: Select };
});

vi.mock("antd", async () => {
  const React = await import("react");
  const dayjs = (await import("dayjs")).default;
  const DatePicker = ({ value, onChange, disabledDate, ...rest }) => (
    <div>
      <input
        readOnly
        data-testid={rest["data-testid"]}
        value={value ? value.format("YYYY-MM-DD") : ""}
        data-future-disabled={String(Boolean(disabledDate?.(dayjs().add(3, "day"))))}
        data-ancient-disabled={String(Boolean(disabledDate?.(dayjs("2000-01-01"))))}
        data-jan-disabled={String(Boolean(disabledDate?.(dayjs("2025-03-01"))))}
        data-popup-parent={String(
          Boolean(rest.getPopupContainer?.({ closest: () => "found" }) === "found"),
        )}
      />
      <button type="button" data-testid="pick-date" onClick={() => onChange(dayjs("2025-03-10"))}>
        pick
      </button>
      <button type="button" data-testid="pick-early" onClick={() => onChange(dayjs("2025-03-01"))}>
        early
      </button>
      <button type="button" data-testid="pick-later" onClick={() => onChange(dayjs("2025-04-12"))}>
        later
      </button>
      <button type="button" data-testid="clear-date" onClick={() => onChange(null)}>
        clear
      </button>
    </div>
  );
  return { DatePicker };
});

beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
});

const floors = [
  { id: 1, name: "Ground" },
  { id: 2, name: "First" },
];
const rooms = [
  { id: 11, name: "R-101", sharingType: 3 },
  { id: 12, name: "R-102" },
];

const newItem = { assetId: "a1", hostelId: "h1", purchaseDate: "05/03/2025", assignmentStatus: "Available" };
const assignedItem = {
  assetId: "a1",
  hostelId: "h1",
  purchaseDate: "01/01/2025",
  assignmentStatus: "Assigned",
  floorId: 1,
  roomId: 11,
  assignedAt: "10/03/2025",
};

const setup = ({ currentItem = newItem, hostel = "h1", extra = {}, floorList = floors } = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    {
      login: { selectedHostel_Id: hostel },
      UsersList: { floorList },
      PgList: { roomsList: rooms },
      AssetList: {},
      createAccount: {},
      ...extra,
    },
  );
  const handleClose = vi.fn();
  const utils = render(
    <Provider store={store}>
      <AssignAsset show handleClose={handleClose} currentItem={currentItem} />
    </Provider>,
  );
  const patch = (slice, values) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: values });
    });
  return { store, dispatched, handleClose, patch, ...utils };
};

const ofType = (list, type) => list.filter((a) => a.type === type);
const tid = (id) => screen.getByTestId(id);
const pick = (selectId, label) => fireEvent.click(within(tid(selectId)).getByText(label));
const submit = () => fireEvent.click(tid("assign-asset-add-assign-asset-btn"));
const spinner = () => document.querySelector(".animate-spin");

let warnSpy;
beforeEach(() => {
  const origWarn = console.warn;
  warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
    if (String(args[0]).includes("returned the root state")) return;
    origWarn(...args);
  });
});
afterEach(() => {
  vi.useRealTimers();
  warnSpy.mockRestore();
});

describe("AssignAsset", () => {
  describe("rendering", () => {
    it("renders nothing when hidden", () => {
      const store = createStore((s) => s, {
        login: {}, UsersList: {}, PgList: {}, AssetList: {}, createAccount: {},
      });
      render(
        <Provider store={store}>
          <AssignAsset show={false} handleClose={vi.fn()} currentItem={newItem} />
        </Provider>,
      );
      expect(screen.queryByTestId("assign-asset-modal")).not.toBeInTheDocument();
    });

    it("renders the assign form for an unassigned asset", () => {
      setup();
      expect(screen.getByText("Assign asset", { selector: ".modal-title" })).toBeInTheDocument();
      expect(tid("assign-asset-add-assign-asset-btn")).toHaveTextContent("Assign asset");
      expect(tid("assign-asset-date")).toHaveValue("");
    });

    it("renders the reassign form, prefilled, for an assigned asset", () => {
      setup({ currentItem: assignedItem });
      expect(screen.getByText("Reassign asset")).toBeInTheDocument();
      expect(tid("assign-asset-add-assign-asset-btn")).toHaveTextContent("Save Changes");
      expect(tid("assign-asset-date")).toHaveValue("2025-03-10");
      expect(within(tid("assign-asset-floor-select")).getAllByText("Ground")).toHaveLength(2);
      expect(within(tid("assign-asset-room-select")).getAllByText("R-101")).toHaveLength(2);
    });

    it("lists the floors and the rooms (with the sharing badge, 0 when missing)", () => {
      setup();
      const floorBox = within(tid("assign-asset-floor-select"));
      expect(floorBox.getByText("Ground")).toBeInTheDocument();
      expect(floorBox.getByText("First")).toBeInTheDocument();
      const roomBox = within(tid("assign-asset-room-select"));
      expect(roomBox.getByText("R-101")).toBeInTheDocument();
      expect(roomBox.getByText("3")).toBeInTheDocument();
      expect(roomBox.getByText("0")).toBeInTheDocument();
    });

    it("tolerates missing floor and room lists", () => {
      setup({ floorList: undefined, extra: { PgList: {} } });
      expect(tid("assign-asset-floor-select")).toBeInTheDocument();
    });

    it("closes from the close icon", () => {
      const { handleClose } = setup();
      fireEvent.click(tid("assign-asset-close-icon"));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("the date picker blocks future dates and, with a purchase date, earlier ones", () => {
      setup();
      const date = tid("assign-asset-date");
      expect(date).toHaveAttribute("data-future-disabled", "true");
      expect(date).toHaveAttribute("data-ancient-disabled", "true");
      expect(date).toHaveAttribute("data-jan-disabled", "true"); // 01 Mar is before 05 Mar
      expect(date).toHaveAttribute("data-popup-parent", "true");
    });

    it("for a reassign the lower bound is the current assignment date", () => {
      setup({ currentItem: { ...assignedItem, purchaseDate: "01/01/2020" } });
      const date = tid("assign-asset-date");
      expect(date).toHaveAttribute("data-ancient-disabled", "true");
      expect(date).toHaveAttribute("data-jan-disabled", "true"); // before 10 Mar assignment
    });

    it("without any lower bound only the future is blocked", () => {
      setup({ currentItem: { assetId: "a1", hostelId: "h1" } });
      const date = tid("assign-asset-date");
      expect(date).toHaveAttribute("data-future-disabled", "true");
      expect(date).toHaveAttribute("data-ancient-disabled", "false");
    });
  });

  describe("loading lists", () => {
    it("requests the floors of the selected hostel on mount", () => {
      const { dispatched } = setup();
      expect(ofType(dispatched, "ALLFLOORLIST")).toEqual([
        { type: "ALLFLOORLIST", payload: { hostel_id: "h1" } },
      ]);
    });

    it("choosing a floor requests its rooms", () => {
      const { dispatched } = setup();
      pick("assign-asset-floor-select", "First");
      expect(ofType(dispatched, "GETALLROOMSLIST")).toEqual([
        { type: "GETALLROOMSLIST", payload: { floor_Id: 2 } },
      ]);
    });

    it("clearing the floor does not request rooms", () => {
      const { dispatched } = setup();
      fireEvent.click(within(tid("assign-asset-floor-select")).getByText("clear Select a Floor"));
      expect(ofType(dispatched, "GETALLROOMSLIST")).toHaveLength(0);
    });

    it("a prefilled floor requests its rooms right away", () => {
      const { dispatched } = setup({ currentItem: assignedItem });
      expect(ofType(dispatched, "GETALLROOMSLIST")).toEqual([
        { type: "GETALLROOMSLIST", payload: { floor_Id: 1 } },
      ]);
    });

    it("selecting a room shows it; clearing it empties the selection", () => {
      setup();
      pick("assign-asset-room-select", "R-102");
      expect(within(tid("assign-asset-room-select")).getAllByText("R-102")).toHaveLength(2);
      fireEvent.click(within(tid("assign-asset-room-select")).getByText("clear Select a Room"));
      expect(within(tid("assign-asset-room-select")).getAllByText("R-102")).toHaveLength(1);
    });
  });

  describe("validation", () => {
    it("asks for all fields when even the hostel is missing", () => {
      const { dispatched } = setup({ hostel: "", currentItem: { assetId: "a1" } });
      submit();
      expect(screen.getByText("Please Enter All Required Fields")).toBeInTheDocument();
      expect(ofType(dispatched, "ASSIGNASSET")).toHaveLength(0);
    });

    it("on an empty form the floor and room errors show, and the date error is the later lowercase one", () => {
      const { dispatched } = setup();
      submit();
      expect(screen.getByText("Please Select a Floor")).toBeInTheDocument();
      expect(screen.getByText("Please Select a Room")).toBeInTheDocument();
      // "Please Select a Date" is immediately overwritten by "Please select a Date"
      expect(screen.getByText("Please select a Date")).toBeInTheDocument();
      expect(screen.queryByText("Please Select a Date")).not.toBeInTheDocument();
      expect(ofType(dispatched, "ASSIGNASSET")).toHaveLength(0);
    });

    it("clears each error as the field is filled", () => {
      setup();
      submit();
      pick("assign-asset-floor-select", "Ground");
      expect(screen.queryByText("Please Select a Floor")).not.toBeInTheDocument();
      pick("assign-asset-room-select", "R-101");
      expect(screen.queryByText("Please Select a Room")).not.toBeInTheDocument();
      fireEvent.click(tid("pick-date"));
      expect(screen.queryByText("Please select a Date")).not.toBeInTheDocument();
    });

    it("the general error goes away once a field is chosen", () => {
      setup({ hostel: "", currentItem: { assetId: "a1" } });
      submit();
      expect(screen.getByText("Please Enter All Required Fields")).toBeInTheDocument();
      pick("assign-asset-room-select", "R-101");
      expect(screen.queryByText("Please Enter All Required Fields")).not.toBeInTheDocument();
    });

    it("rejects a date before the purchase date", () => {
      const { dispatched } = setup();
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-early"));
      submit();
      expect(screen.getByText("Before purchase date not allowed")).toBeInTheDocument();
      expect(ofType(dispatched, "ASSIGNASSET")).toHaveLength(0);
    });

    it("clearing the date and submitting asks for a date again", () => {
      setup();
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-date"));
      fireEvent.click(tid("clear-date"));
      submit();
      expect(screen.getByText("Please select a Date")).toBeInTheDocument();
    });
  });

  describe("assign flow", () => {
    it("dispatches ASSIGNASSET with the formatted date and shows the spinner", () => {
      const { dispatched } = setup();
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-date"));
      submit();
      expect(ofType(dispatched, "ASSIGNASSET")).toEqual([
        {
          type: "ASSIGNASSET",
          payload: {
            assetId: "a1",
            hostelId: "h1",
            roomId: 11,
            assignedAt: "10/03/2025",
            floorId: 1,
          },
        },
      ]);
      expect(spinner()).toBeInTheDocument();
    });

    it("clears stale server errors before validating", () => {
      const { dispatched } = setup();
      submit();
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
      expect(ofType(dispatched, "CLEAR_ASSET_ERROR")).toHaveLength(1);
    });

    it("uses the hostel of the asset (not the selected one) in the payload", () => {
      const { dispatched } = setup({ currentItem: { ...newItem, hostelId: "other" } });
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-date"));
      submit();
      expect(ofType(dispatched, "ASSIGNASSET")[0].payload.hostelId).toBe("other");
    });

    it("silently does nothing when the asset has no hostelId (current behaviour)", () => {
      const { dispatched } = setup({ currentItem: { assetId: "a1", purchaseDate: "05/03/2025" } });
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-date"));
      submit();
      expect(ofType(dispatched, "ASSIGNASSET")).toHaveLength(0);
      expect(spinner()).not.toBeInTheDocument();
    });

    it("closes and resets when the server confirms", () => {
      const { patch, handleClose } = setup();
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-date"));
      submit();
      patch("AssetList", { addAssignAssetStatusCode: 200 });
      expect(handleClose).toHaveBeenCalledTimes(1);
      expect(spinner()).not.toBeInTheDocument();
      expect(tid("assign-asset-date")).toHaveValue("");
    });

    it("shows the server error and stops the spinner, then clears it after three seconds", () => {
      vi.useFakeTimers();
      const { dispatched, patch } = setup();
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-date"));
      submit();
      patch("AssetList", { assetError: "Asset already assigned" });
      expect(screen.getByText("Asset already assigned")).toBeInTheDocument();
      expect(spinner()).not.toBeInTheDocument();
      const clears = ofType(dispatched, "CLEAR_ASSET_ERROR").length;
      act(() => vi.advanceTimersByTime(3000));
      expect(ofType(dispatched, "CLEAR_ASSET_ERROR").length).toBe(clears + 1);
    });

    it("stops the spinner on a network error", () => {
      vi.useFakeTimers();
      const { dispatched, patch } = setup();
      pick("assign-asset-floor-select", "Ground");
      pick("assign-asset-room-select", "R-101");
      fireEvent.click(tid("pick-date"));
      submit();
      patch("createAccount", { networkError: "offline" });
      expect(spinner()).not.toBeInTheDocument();
      const clears = ofType(dispatched, "CLEAR_NETWORK_ERROR").length;
      act(() => vi.advanceTimersByTime(3000));
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR").length).toBe(clears + 1);
    });
  });

  describe("reassign flow", () => {
    it("reports 'No Changes Detected' when nothing changed and does not dispatch", () => {
      const { dispatched } = setup({ currentItem: assignedItem });
      submit();
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      expect(ofType(dispatched, "ASSIGNASSET")).toHaveLength(0);
    });

    it("the no-change message clears when a field changes", () => {
      setup({ currentItem: assignedItem });
      submit();
      pick("assign-asset-room-select", "R-102");
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });

    it("dispatches when the room changed", () => {
      const { dispatched } = setup({ currentItem: assignedItem });
      pick("assign-asset-room-select", "R-102");
      submit();
      expect(ofType(dispatched, "ASSIGNASSET")[0].payload).toEqual({
        assetId: "a1",
        hostelId: "h1",
        roomId: 12,
        assignedAt: "10/03/2025",
        floorId: 1,
      });
    });

    it("dispatches when the floor changed", () => {
      const { dispatched } = setup({ currentItem: assignedItem });
      pick("assign-asset-floor-select", "First");
      submit();
      expect(ofType(dispatched, "ASSIGNASSET")[0].payload.floorId).toBe(2);
    });

    it("dispatches when the date changed", () => {
      const { dispatched } = setup({ currentItem: assignedItem });
      fireEvent.click(tid("pick-later"));
      submit();
      expect(ofType(dispatched, "ASSIGNASSET")[0].payload.assignedAt).toBe("12/04/2025");
    });

    it("an unassigned asset is dispatched even when nothing differs from its initial values", () => {
      const { dispatched } = setup({
        currentItem: { ...assignedItem, assignmentStatus: "Available" },
      });
      submit();
      expect(ofType(dispatched, "ASSIGNASSET")).toHaveLength(1);
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });
  });
});
