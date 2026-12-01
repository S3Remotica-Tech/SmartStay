/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import AssignAmenities from "../../../Pages/AmenitiesFile/AssignAmenities";

// The component declares object props as PropTypes.func (source oddity); drop them
// so every render does not log a warning.
AssignAmenities.propTypes = undefined;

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

const details = { amenityId: "am1", amenityName: "Wi-Fi", amenityAmount: 500 };

// Left list ("Unassigned") and right list ("Assigned") the server returns.
const unassigned = [
  { customerId: 1, customerName: "Alice", canAssign: true, isBooked: true, floorName: "Ground", roomName: "R1", bedName: "B1", profilePic: "http://p/a.png" },
  { customerId: 2, customerName: "Bob", canAssign: true, onNotice: true, profilePic: "0", initials: "BO" },
  { customerId: 3, customerName: "Carol", canAssign: false, mobile: "9990001111", countryCode: "+91" },
  { customerId: 4, customerName: "Dan", canAssign: false },
  { customerId: 5, customerName: "Eve", canAssign: true, ending: true },
];
const assigned = [
  { customerId: 10, customerName: "Zed", canAssign: true, floorName: "First", roomName: "R2", bedName: "B2", profilePic: "http://p/z.png" },
  { customerId: 11, customerName: "Yan", ending: true, endDate: "05/12/2026" },
  { customerId: 12, customerName: "Xi", canAssign: true, ending: true },
];

const setup = ({ loaded = true, show = true, createAccount = {}, invoice = {} } = {}) => {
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
      login: { selectedHostel_Id: "h1" },
      InvoiceList: {
        ...(loaded
          ? {
              getAssignAmenitiesSuccessStatusCode: 200,
              GetAssignAmenitiesList: assigned,
              GetUnAssignAmenitiesList: unassigned,
            }
          : {}),
        ...invoice,
      },
      createAccount,
    },
  );
  const handleClose = vi.fn();
  const utils = render(
    <Provider store={store}>
      <AssignAmenities show={show} handleClose={handleClose} assignAmenitiesDetails={details} />
    </Provider>,
  );
  const patch = (slice, values) =>
    act(() => {
      store.dispatched = dispatched;
      store.dispatch({ type: "TEST_PATCH", slice, patch: values });
    });
  return { store, dispatched, handleClose, patch, ...utils };
};

const ofType = (list, type) => list.filter((a) => a.type === type);
const tid = (id) => screen.getByTestId(id);
const left = (id) => tid(`assign-amenities-assigned-checkbox-change-checkbox-${id}`);
const right = (id) => tid(`assign-amenities-unassigned-checkbox-change-checkbox-${id}`);
const spinner = () => document.querySelector('div[style*="spin"]');
const ASSIGN_ERR = "Please Select at Least One User Before Assigning Amenities";
const UNASSIGN_ERR = "Please Select at Least One User Before Unassigning Amenities";

let warnSpy;
let errorSpy;
beforeEach(() => {
  // Source oddity: the name and amount spans in the header share key={amenityId},
  // so React logs a duplicate-key error on every render.
  const origError = console.error;
  errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => {
    if (args.map(String).join(" ").includes("two children with the same key")) return;
    origError(...args);
  });
  const origWarn = console.warn;
  warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => {
    if (String(args[0]).includes("returned the root state")) return;
    origWarn(...args);
  });
});
afterEach(() => {
  vi.useRealTimers();
  warnSpy.mockRestore();
  errorSpy.mockRestore();
});

describe("AssignAmenities", () => {
  describe("rendering", () => {
    it("renders nothing when hidden", () => {
      setup({ show: false });
      expect(screen.queryByTestId("assign-amenities-modal")).not.toBeInTheDocument();
    });

    it("shows the amenity name and monthly amount", () => {
      setup();
      expect(screen.getByText("Wi-Fi")).toBeInTheDocument();
      expect(screen.getByText("₹500/m")).toBeInTheDocument();
    });

    it("loads the amenity users on mount", () => {
      const { dispatched } = setup({ loaded: false });
      expect(ofType(dispatched, "GET_PARTICULAR_AMENITIES")).toEqual([
        { type: "GET_PARTICULAR_AMENITIES", payload: { hostelId: "h1", amenityId: "am1" } },
      ]);
    });

    it("shows 'No users found' in both lists before data arrives", () => {
      setup({ loaded: false });
      expect(screen.getAllByText("No users found")).toHaveLength(2);
    });

    it("renders both lists from the server answer", () => {
      setup();
      ["Alice", "Bob", "Carol", "Dan", "Eve", "Zed", "Yan", "Xi"].forEach((name) =>
        expect(screen.getByText(name)).toBeInTheDocument(),
      );
      expect(screen.queryByText("No users found")).not.toBeInTheDocument();
    });

    it("shows a profile picture or the initials (dash when none)", () => {
      setup();
      expect(document.querySelector('img[src="http://p/a.png"]')).toBeInTheDocument();
      expect(document.querySelector('img[src="http://p/z.png"]')).toBeInTheDocument();
      expect(screen.getByText("BO")).toBeInTheDocument(); // "0" picture means none
      expect(screen.getAllByText("-").length).toBeGreaterThan(0);
    });

    it("shows floor/room/bed chips with N/A fallbacks for assignable users", () => {
      setup();
      expect(screen.getByText("Ground")).toBeInTheDocument();
      expect(screen.getByText("R1 -")).toBeInTheDocument();
      expect(screen.getByText("B1")).toBeInTheDocument();
      // Bob has no floor / room / bed
      expect(screen.getAllByText("N/A").length).toBeGreaterThanOrEqual(3);
    });

    it("shows the phone number (or a dash) instead of chips for users who cannot be assigned", () => {
      setup();
      expect(screen.getByText("+91 9990001111")).toBeInTheDocument();
      // Dan: no mobile -> "-"
      expect(screen.getAllByText("-").length).toBeGreaterThan(0);
      expect(screen.getByText("+91 9990001111")).toBeInTheDocument();
    });

    it("marks users who are ending and shows the end date", () => {
      setup();
      expect(screen.getByText("Ending on 05/12/2026")).toBeInTheDocument();
      // Xi has no end date
      expect(screen.getByText("Ending on -")).toBeInTheDocument();
    });

    it("has no checkbox for users who cannot be assigned, and disables ending users", () => {
      setup();
      expect(screen.queryByTestId("assign-amenities-assigned-checkbox-change-checkbox-3")).not.toBeInTheDocument();
      expect(screen.queryByTestId("assign-amenities-assigned-checkbox-change-checkbox-4")).not.toBeInTheDocument();
      expect(left(1)).not.toBeDisabled();
      expect(left(5)).toBeDisabled();
      expect(right(10)).not.toBeDisabled();
      expect(right(11)).toBeDisabled();
    });

    it("closes from the close icon", () => {
      const { handleClose } = setup();
      fireEvent.click(tid("assign-amenities-close-icon"));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("server answer handling", () => {
    it("fills the lists when the answer arrives later", () => {
      const { patch } = setup({ loaded: false });
      patch("InvoiceList", {
        getAssignAmenitiesSuccessStatusCode: 200,
        GetAssignAmenitiesList: assigned,
        GetUnAssignAmenitiesList: unassigned,
      });
      expect(screen.getByText("Alice")).toBeInTheDocument();
      expect(screen.getByText("Zed")).toBeInTheDocument();
    });

    it("falls back to empty lists when the answer has none", () => {
      const { patch } = setup({ loaded: false });
      patch("InvoiceList", {
        getAssignAmenitiesSuccessStatusCode: 200,
        GetAssignAmenitiesList: undefined,
        GetUnAssignAmenitiesList: undefined,
      });
      expect(screen.getAllByText("No users found")).toHaveLength(2);
    });

    it("resets both select-all boxes when the lists refresh", () => {
      const { patch } = setup();
      fireEvent.click(tid("assign-amenities-global-select-all-checkbox"));
      fireEvent.click(tid("assign-amenities-assigned-global-select-all-checkbox"));
      patch("InvoiceList", { getAssignAmenitiesSuccessStatusCode: 201 });
      patch("InvoiceList", { getAssignAmenitiesSuccessStatusCode: 200 });
      expect(tid("assign-amenities-global-select-all-checkbox")).not.toBeChecked();
      expect(tid("assign-amenities-assigned-global-select-all-checkbox")).not.toBeChecked();
    });

    it("acknowledges the status code half a second after each change", () => {
      vi.useFakeTimers();
      const { dispatched } = setup();
      expect(ofType(dispatched, "REMOVE_GET_ASSIGN_AMENITIES_STATUS_CODE")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(500));
      expect(ofType(dispatched, "REMOVE_GET_ASSIGN_AMENITIES_STATUS_CODE")).toHaveLength(1);
    });
  });

  describe("search", () => {
    it("filters the left list by name, ignoring case and surrounding spaces", () => {
      setup();
      fireEvent.change(tid("assign-amenities-search-by-name-input"), { target: { value: "  aLi " } });
      expect(screen.getByText("Alice")).toBeInTheDocument();
      expect(screen.queryByText("Bob")).not.toBeInTheDocument();
      expect(screen.getByText("Zed")).toBeInTheDocument(); // right list untouched
    });

    it("filters the right list by name and shows 'No users found' for no match", () => {
      setup();
      fireEvent.change(tid("assign-amenities-search-by-name-input-2"), { target: { value: "zzz" } });
      expect(screen.queryByText("Zed")).not.toBeInTheDocument();
      expect(screen.getByText("No users found")).toBeInTheDocument();
      expect(screen.getByText("Alice")).toBeInTheDocument();
      fireEvent.change(tid("assign-amenities-search-by-name-input-2"), { target: { value: "xi" } });
      expect(screen.getByText("Xi")).toBeInTheDocument();
    });
  });

  describe("selection", () => {
    it("the left select-all ticks every assignable user (ending ones included) and toggles off", () => {
      setup();
      const all = tid("assign-amenities-global-select-all-checkbox");
      fireEvent.click(all);
      expect(all).toBeChecked();
      expect(left(1)).toBeChecked();
      expect(left(2)).toBeChecked();
      expect(left(5)).toBeChecked();
      fireEvent.click(all);
      expect(all).not.toBeChecked();
      expect(left(1)).not.toBeChecked();
    });

    it("ticking every assignable user one by one ticks select-all, unticking one clears it", () => {
      setup();
      const all = tid("assign-amenities-global-select-all-checkbox");
      fireEvent.click(left(1));
      fireEvent.click(left(2));
      expect(all).not.toBeChecked();
      // Eve is disabled for clicking in a browser; fireEvent still toggles, so use select-all instead
      fireEvent.click(all);
      expect(all).toBeChecked();
      fireEvent.click(left(1));
      expect(left(1)).not.toBeChecked();
      expect(all).not.toBeChecked();
    });

    it("the right select-all ticks every assigned user and toggles off", () => {
      setup();
      const all = tid("assign-amenities-assigned-global-select-all-checkbox");
      fireEvent.click(all);
      expect(all).toBeChecked();
      expect(right(10)).toBeChecked();
      expect(right(11)).toBeChecked();
      expect(right(12)).toBeChecked();
      fireEvent.click(all);
      expect(all).not.toBeChecked();
      expect(right(10)).not.toBeChecked();
    });

    it("the right select-all follows the assignable count when boxes are ticked one by one", () => {
      setup();
      const all = tid("assign-amenities-assigned-global-select-all-checkbox");
      fireEvent.click(right(10));
      expect(right(10)).toBeChecked();
      expect(all).not.toBeChecked();
      fireEvent.click(right(12));
      // 2 ticked == 2 users with canAssign, so the header box reads as "all"
      expect(all).toBeChecked();
      fireEvent.click(right(12));
      expect(right(12)).not.toBeChecked();
      expect(all).not.toBeChecked();
    });
  });

  describe("assign", () => {
    it("asks for at least one user when none is ticked", () => {
      const { dispatched } = setup();
      fireEvent.click(tid("assign-amenities-assign-user-icon"));
      expect(screen.getByText(ASSIGN_ERR)).toBeInTheDocument();
      expect(ofType(dispatched, "ASSIGNAMENITIES")).toHaveLength(0);
    });

    it("the error clears when a user is ticked", () => {
      setup();
      fireEvent.click(tid("assign-amenities-assign-user-icon"));
      fireEvent.click(left(1));
      expect(screen.queryByText(ASSIGN_ERR)).not.toBeInTheDocument();
    });

    it("dispatches ASSIGNAMENITIES with the ticked customers and shows the spinner", () => {
      const { dispatched } = setup();
      fireEvent.click(left(1));
      fireEvent.click(left(2));
      fireEvent.click(tid("assign-amenities-assign-user-icon"));
      expect(ofType(dispatched, "ASSIGNAMENITIES")).toEqual([
        { type: "ASSIGNAMENITIES", payload: { hostelId: "h1", amenityId: "am1", customers: [1, 2] } },
      ]);
      expect(spinner()).toBeInTheDocument();
    });

    it("on success it stops the spinner, reloads the users, acknowledges and clears the ticks", () => {
      vi.useFakeTimers();
      const { dispatched, patch } = setup();
      fireEvent.click(left(1));
      fireEvent.click(tid("assign-amenities-assign-user-icon"));
      const loads = ofType(dispatched, "GET_PARTICULAR_AMENITIES").length;
      patch("InvoiceList", { assignAmenitiesSuccessStatusCode: 200 });
      expect(spinner()).not.toBeInTheDocument();
      expect(ofType(dispatched, "GET_PARTICULAR_AMENITIES").length).toBe(loads + 1);
      expect(left(1)).not.toBeChecked();
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(dispatched, "REMOVE_ASSIGN_AMENITIES_STATUS_CODE")).toHaveLength(1);
    });
  });

  describe("unassign", () => {
    it("asks for at least one user when none is ticked", () => {
      const { dispatched } = setup();
      fireEvent.click(tid("assign-amenities-un-assign-user-icon"));
      expect(screen.getByText(UNASSIGN_ERR)).toBeInTheDocument();
      expect(ofType(dispatched, "UNASSIGNAMENITIES")).toHaveLength(0);
    });

    it("the error clears when a user is ticked", () => {
      setup();
      fireEvent.click(tid("assign-amenities-un-assign-user-icon"));
      fireEvent.click(right(10));
      expect(screen.queryByText(UNASSIGN_ERR)).not.toBeInTheDocument();
    });

    it("assign and unassign clear each other's error message", () => {
      setup();
      fireEvent.click(tid("assign-amenities-assign-user-icon"));
      expect(screen.getByText(ASSIGN_ERR)).toBeInTheDocument();
      fireEvent.click(tid("assign-amenities-un-assign-user-icon"));
      expect(screen.queryByText(ASSIGN_ERR)).not.toBeInTheDocument();
      expect(screen.getByText(UNASSIGN_ERR)).toBeInTheDocument();
      fireEvent.click(tid("assign-amenities-assign-user-icon"));
      expect(screen.queryByText(UNASSIGN_ERR)).not.toBeInTheDocument();
    });

    it("dispatches UNASSIGNAMENITIES with the ticked customers and shows the spinner", () => {
      const { dispatched } = setup();
      fireEvent.click(right(10));
      fireEvent.click(right(12));
      fireEvent.click(tid("assign-amenities-un-assign-user-icon"));
      expect(ofType(dispatched, "UNASSIGNAMENITIES")).toEqual([
        { type: "UNASSIGNAMENITIES", payload: { hostelId: "h1", amenityId: "am1", customers: [10, 12] } },
      ]);
      expect(spinner()).toBeInTheDocument();
    });

    it("the right select-all sends every assigned user, ending ones included", () => {
      const { dispatched } = setup();
      fireEvent.click(tid("assign-amenities-assigned-global-select-all-checkbox"));
      fireEvent.click(tid("assign-amenities-un-assign-user-icon"));
      expect(ofType(dispatched, "UNASSIGNAMENITIES")[0].payload.customers).toEqual([10, 11, 12]);
    });

    it("on success it stops the spinner, reloads the users, acknowledges and clears the ticks", () => {
      vi.useFakeTimers();
      const { dispatched, patch } = setup();
      fireEvent.click(right(10));
      fireEvent.click(tid("assign-amenities-un-assign-user-icon"));
      const loads = ofType(dispatched, "GET_PARTICULAR_AMENITIES").length;
      patch("InvoiceList", { UnAssignAmenitiesSuccessStatusCode: 200 });
      expect(spinner()).not.toBeInTheDocument();
      expect(ofType(dispatched, "GET_PARTICULAR_AMENITIES").length).toBe(loads + 1);
      expect(right(10)).not.toBeChecked();
      act(() => vi.advanceTimersByTime(100));
      expect(ofType(dispatched, "REMOVE_UN_ASSIGN_AMENITIES_STATUS_CODE")).toHaveLength(1);
    });
  });

  describe("network errors", () => {
    it("stops the spinner and clears the error after three seconds", () => {
      vi.useFakeTimers();
      const { dispatched, patch } = setup();
      fireEvent.click(left(1));
      fireEvent.click(tid("assign-amenities-assign-user-icon"));
      expect(spinner()).toBeInTheDocument();
      patch("createAccount", { networkError: "offline" });
      expect(spinner()).not.toBeInTheDocument();
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => vi.advanceTimersByTime(3000));
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });
});
