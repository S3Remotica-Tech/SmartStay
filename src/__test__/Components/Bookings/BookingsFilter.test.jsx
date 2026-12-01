/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

// react-select -> a native <select>; values compared as strings. Multi selects become
// <select multiple>; toggling one option calls onChange(newValue, actionMeta) the way
// react-select does (select-option / deselect-option), honouring isOptionSelected.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, placeholder, isMulti, isOptionSelected }) => {
    if (!isMulti) {
      return (
        <select
          aria-label={placeholder}
          value={value?.value ?? ""}
          onChange={(e) =>
            onChange(options.find((o) => String(o.value) === e.target.value) || null)
          }
        >
          <option value="">--</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    }
    const selectValue = value || [];
    const current = options.filter((o) =>
      isOptionSelected
        ? isOptionSelected(o, selectValue)
        : selectValue.some((v) => String(v.value) === String(o.value)),
    );
    return (
      <select
        multiple
        aria-label={placeholder}
        value={current.map((o) => String(o.value))}
        onChange={(e) => {
          const picked = Array.from(e.target.selectedOptions).map((el) => el.value);
          const added = options.find(
            (o) => picked.includes(String(o.value)) && !current.includes(o),
          );
          const removed = current.find((o) => !picked.includes(String(o.value)));
          if (added) {
            onChange([...selectValue, added], { action: "select-option", option: added });
          } else if (removed) {
            onChange(
              selectValue.filter((v) => String(v.value) !== String(removed.value)),
              { action: "deselect-option", option: removed },
            );
          }
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  },
  components: { Option: ({ children }) => <div>{children}</div> },
}));

import BookingsFilter from "../../../Pages/Bookings/BookingsFilter";

// react-bootstrap Offcanvas reads window.matchMedia, which jsdom lacks.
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

const filterOptions = {
  status: [
    { name: "Booked", type: "BOOKED" },
    { name: "Cancelled", type: "CANCELLED" },
  ],
  period: [
    { name: "This Month", type: "THIS_MONTH" },
    { name: "Last Month", type: "LAST_MONTH" },
  ],
  floors: [
    { name: "1st Floor", type: "f1" },
    { name: "2nd Floor", type: "f2" },
  ],
  rooms: [
    { roomName: "101", roomId: "r1", floorId: "f1" },
    { roomName: "201", roomId: "r2", floorId: "f2" },
    { roomName: "901", roomId: "r9", floorId: "f9" },
  ],
};

// BookingReducer's initialState.bookingFilters (empty strings everywhere).
const reducerDefaultFilters = {
  period: "",
  periodLabel: "",
  status: "",
  statusLabel: "",
  paymentMode: "",
  name: "",
  floor: "",
  room: "",
  minPaidAmount: "",
  maxPaidAmount: "",
  floorId: "",
  roomId: "",
};

const buildState = ({
  filters = reducerDefaultFilters,
  hostel = "h1",
  options = filterOptions,
  statusCode = 0,
  networkError = "",
} = {}) => ({
  login: { selectedHostel_Id: hostel },
  Booking: {
    tenantBookingList: options ? { filterOptions: options } : {},
    bookingFilters: filters,
    statusCodeGetBooking: statusCode,
  },
  createAccount: { networkError },
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (props = {}, stateOpts = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <BookingsFilter show handleClose={handleClose} size={10} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const sel = (name) => screen.getByTestId(`bookings-filter-${name}-select`).querySelector("select");
const pick = (name, value) => fireEvent.change(sel(name), { target: { value } });
const toggle = (name, value) => {
  const select = sel(name);
  const opt = Array.from(select.options).find((o) => o.value === String(value));
  opt.selected = !opt.selected;
  fireEvent.change(select);
};
const picked = (name) => Array.from(sel(name).selectedOptions).map((o) => o.value);
const optionLabels = (name) => Array.from(sel(name).options).map((o) => o.textContent);
const type = (testId, value) => fireEvent.change(screen.getByTestId(testId), { target: { value } });
const apply = () => fireEvent.click(screen.getByTestId("bookings-filter-apply-btn"));
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const spinner = () => document.querySelector('[style*="spin 1s linear infinite"]');
const MIN = "bookings-filter-paid-amount-range-input";
const MAX = "bookings-filter-paid-amount-range-input-2";
const NAME = "bookings-filter-tenant-name-input";

const emptySaved = {
  name: "",
  period: "",
  periodLabel: "",
  status: "",
  statusLabel: "",
  floor: [],
  room: [],
  floorId: [],
  roomId: [],
  minPaidAmount: "",
  maxPaidAmount: "",
};
const emptyList = {
  hostelId: "h1",
  page: 1,
  size: 10,
  name: "",
  period: null,
  status: "",
  floor: [],
  room: [],
  minAmount: "",
  maxAmount: "",
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  act(() => vi.runOnlyPendingTimers());
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("BookingsFilter - open / close", () => {
  it("renders the drawer when open", () => {
    setup();
    expect(screen.getByText("Filter")).toBeInTheDocument();
    for (const label of ["Tenant", "System Filter", "Status", "Period", "Floor", "Room", "Other Filter", "Paid Amount Range"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("System Filter")).not.toBeInTheDocument();
    expect(screen.queryByTestId("bookings-filter-apply-btn")).not.toBeInTheDocument();
  });

  it("closes from the close icon without applying", () => {
    const { store, handleClose } = setup();
    type(NAME, "Ravi");
    fireEvent.click(screen.getByTestId("bookings-filter-close-icon"));
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(store.dispatched).toHaveLength(0);
  });

  it("clicking the backdrop applies the filters and closes", () => {
    const { store, handleClose } = setup();
    type(NAME, "Ravi");
    fireEvent.click(document.querySelector(".offcanvas-backdrop"));
    expect(ofType(store, "GET_BOOKING_LIST")).toHaveLength(1);
    expect(ofType(store, "GET_BOOKING_LIST")[0].payload.name).toBe("Ravi");
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("Escape also applies and closes", () => {
    const { store, handleClose } = setup();
    fireEvent.keyDown(document, { key: "Escape", keyCode: 27 });
    expect(ofType(store, "GET_BOOKING_LIST")).toHaveLength(1);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("the backdrop closes without dispatching when no hostel is selected", () => {
    const { store, handleClose } = setup({}, { hostel: "" });
    fireEvent.click(document.querySelector(".offcanvas-backdrop"));
    expect(store.dispatched).toHaveLength(0);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("calls handleClose on mount when statusCodeGetBooking is already set", () => {
    // The close effect runs on mount too (BookingsFilter.jsx:224-229), so a stale
    // statusCodeGetBooking closes the drawer the moment it opens.
    const { handleClose } = setup({}, { statusCode: 200 });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});

describe("BookingsFilter - options", () => {
  it("builds every select's options from Booking.tenantBookingList.filterOptions", () => {
    setup();
    expect(optionLabels("status")).toEqual(["--", "Booked", "Cancelled"]);
    expect(optionLabels("period")).toEqual(["--", "This Month", "Last Month"]);
    expect(optionLabels("floor")).toEqual(["1st Floor", "2nd Floor"]);
    expect(optionLabels("room")).toEqual(["101", "201", "901"]);
  });

  it("renders empty selects when there are no filter options", () => {
    setup({}, { options: null });
    expect(optionLabels("status")).toEqual(["--"]);
    expect(optionLabels("period")).toEqual(["--"]);
    expect(optionLabels("floor")).toEqual([]);
    expect(optionLabels("room")).toEqual([]);
  });

  it("selecting a floor filters rooms against ALL floors, not the selected ones", () => {
    setup();
    toggle("floor", "f2");
    // roomOptions checks filterOptions.floors (every floor) instead of the selected
    // `floor` state (BookingsFilter.jsx:78-82): only rooms with an unknown floorId drop
    // out, and 1st-floor room 101 is still offered for "2nd Floor".
    expect(optionLabels("room")).toEqual(["101", "201"]);
    toggle("floor", "f2");
    expect(optionLabels("room")).toEqual(["101", "201", "901"]);
  });
});

describe("BookingsFilter - controls", () => {
  it("selects status/period and toggles floors/rooms", () => {
    setup();
    pick("status", "CANCELLED");
    pick("period", "LAST_MONTH");
    toggle("floor", "f1");
    toggle("floor", "f2");
    toggle("room", "r2");
    expect(sel("status")).toHaveValue("CANCELLED");
    expect(sel("period")).toHaveValue("LAST_MONTH");
    expect(picked("floor")).toEqual(["f1", "f2"]);
    expect(picked("room")).toEqual(["r2"]);
    toggle("floor", "f1");
    expect(picked("floor")).toEqual(["f2"]);
  });

  it("clearing the status select falls back to the empty status", () => {
    const { store } = setup();
    pick("status", "BOOKED");
    pick("status", "");
    apply();
    expect(ofType(store, "SET_BOOKING_FILTERS")[0].payload).toMatchObject({ status: "", statusLabel: "" });
  });
});

describe("BookingsFilter - paid amount validation", () => {
  it("shows the error when min > max (string comparison)", () => {
    setup();
    type(MIN, "500");
    type(MAX, "400");
    expect(screen.getByText("Max amount should be greater than Min")).toBeInTheDocument();
  });

  it("compares the amounts as strings, so 50 > 100 errors and 100 > 50 does not", () => {
    setup();
    // `paidAmountMin > paidAmountMax` compares input strings (BookingsFilter.jsx:452-454).
    type(MIN, "50");
    type(MAX, "100");
    expect(screen.getByText("Max amount should be greater than Min")).toBeInTheDocument();
    type(MIN, "100");
    type(MAX, "50");
    expect(screen.queryByText("Max amount should be greater than Min")).not.toBeInTheDocument();
  });

  it("does not show the error when only one bound is set", () => {
    setup();
    type(MIN, "500");
    expect(screen.queryByText("Max amount should be greater than Min")).not.toBeInTheDocument();
  });

  it("the error does not block Apply", () => {
    const { store } = setup();
    type(MIN, "500");
    type(MAX, "400");
    apply();
    // The message is display-only; handleFilterBills never checks it (BookingsFilter.jsx:141).
    expect(ofType(store, "GET_BOOKING_LIST")[0].payload).toMatchObject({ minAmount: "500", maxAmount: "400" });
  });
});

describe("BookingsFilter - apply", () => {
  it("does nothing without a selected hostel", () => {
    const { store, handleClose } = setup({}, { hostel: "" });
    apply();
    expect(store.dispatched).toHaveLength(0);
    expect(handleClose).not.toHaveBeenCalled();
    expect(spinner()).toBeNull();
  });

  it("applies with nothing selected", () => {
    const { store, handleClose } = setup();
    apply();
    expect(store.dispatched).toEqual([
      { type: "SET_BOOKING_FILTERS", payload: emptySaved },
      { type: "GET_BOOKING_LIST", payload: emptyList },
    ]);
    // Apply waits for statusCodeGetBooking before closing.
    expect(handleClose).not.toHaveBeenCalled();
  });

  it("sends every selected filter in both actions", () => {
    const { store } = setup({ size: 25 });
    type(NAME, " Ravi ");
    pick("status", "BOOKED");
    pick("period", "THIS_MONTH");
    toggle("floor", "f1");
    toggle("room", "r1");
    toggle("room", "r2");
    type(MIN, "100");
    type(MAX, "900");
    apply();
    expect(store.dispatched).toEqual([
      {
        type: "SET_BOOKING_FILTERS",
        payload: {
          // The name is sent untrimmed.
          name: " Ravi ",
          period: "THIS_MONTH",
          periodLabel: "This Month",
          status: "BOOKED",
          statusLabel: "Booked",
          floor: ["1st Floor"],
          room: ["101", "201"],
          floorId: ["f1"],
          roomId: ["r1", "r2"],
          minPaidAmount: "100",
          maxPaidAmount: "900",
        },
      },
      {
        type: "GET_BOOKING_LIST",
        payload: {
          hostelId: "h1",
          page: 1,
          size: 25,
          name: " Ravi ",
          period: "THIS_MONTH",
          status: "BOOKED",
          floor: ["f1"],
          room: ["r1", "r2"],
          // Amounts are sent as the raw input strings.
          minAmount: "100",
          maxAmount: "900",
        },
      },
    ]);
  });

  it("shows the loading overlay until statusCodeGetBooking arrives, then closes", () => {
    const { store, handleClose } = setup();
    expect(spinner()).toBeNull();
    apply();
    expect(spinner()).not.toBeNull();
    updateState(store, buildState({ statusCode: 200 }));
    expect(spinner()).toBeNull();
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});

describe("BookingsFilter - network error", () => {
  it("stops the loading overlay and clears the error after 3s", () => {
    const { store, handleClose } = setup();
    apply();
    expect(spinner()).not.toBeNull();
    updateState(store, buildState({ networkError: "Network down" }));
    expect(spinner()).toBeNull();
    expect(handleClose).not.toHaveBeenCalled();
    expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(3000));
    expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
  });
});

describe("BookingsFilter - reset", () => {
  it("clears every control without dispatching", () => {
    const { store } = setup();
    type(NAME, "Ravi");
    pick("status", "BOOKED");
    pick("period", "THIS_MONTH");
    toggle("floor", "f1");
    toggle("room", "r1");
    type(MIN, "500");
    type(MAX, "400");
    fireEvent.click(screen.getByTestId("bookings-filter-reset-btn"));
    expect(screen.getByTestId(NAME)).toHaveValue("");
    expect(sel("status")).toHaveValue("");
    expect(sel("period")).toHaveValue("");
    expect(picked("floor")).toEqual([]);
    expect(picked("room")).toEqual([]);
    expect(screen.getByTestId(MIN)).toHaveValue(null);
    expect(screen.getByTestId(MAX)).toHaveValue(null);
    expect(screen.queryByText("Max amount should be greater than Min")).not.toBeInTheDocument();
    expect(store.dispatched).toHaveLength(0);
  });

  it("applying after Reset sends the empty filters", () => {
    const { store } = setup();
    pick("status", "BOOKED");
    fireEvent.click(screen.getByTestId("bookings-filter-reset-btn"));
    apply();
    // Reset stores status as "" (not an object) (BookingsFilter.jsx:506); `""?.value || ""` still gives "".
    expect(store.dispatched).toEqual([
      { type: "SET_BOOKING_FILTERS", payload: emptySaved },
      { type: "GET_BOOKING_LIST", payload: emptyList },
    ]);
  });
});

describe("BookingsFilter - prefill from saved filters", () => {
  const saved = {
    ...reducerDefaultFilters,
    name: "Ravi",
    status: "CANCELLED",
    statusLabel: "Cancelled",
    period: "LAST_MONTH",
    periodLabel: "Last Month",
    floor: ["2nd Floor"],
    room: ["201"],
    floorId: ["f2"],
    roomId: ["r2"],
    minPaidAmount: "100",
    maxPaidAmount: "900",
  };

  it("restores every control from Booking.bookingFilters", () => {
    setup({}, { filters: saved });
    expect(screen.getByTestId(NAME)).toHaveValue("Ravi");
    expect(sel("status")).toHaveValue("CANCELLED");
    expect(sel("period")).toHaveValue("LAST_MONTH");
    expect(picked("floor")).toEqual(["f2"]);
    expect(picked("room")).toEqual(["r2"]);
    expect(screen.getByTestId(MIN)).toHaveValue(100);
    expect(screen.getByTestId(MAX)).toHaveValue(900);
  });

  it("re-applying restored filters sends them unchanged", () => {
    const { store } = setup({}, { filters: saved });
    apply();
    expect(ofType(store, "SET_BOOKING_FILTERS")[0].payload).toEqual({
      name: "Ravi",
      period: "LAST_MONTH",
      periodLabel: "Last Month",
      status: "CANCELLED",
      statusLabel: "Cancelled",
      floor: ["2nd Floor"],
      room: ["201"],
      floorId: ["f2"],
      roomId: ["r2"],
      minPaidAmount: "100",
      maxPaidAmount: "900",
    });
    expect(ofType(store, "GET_BOOKING_LIST")[0].payload).toMatchObject({
      period: "LAST_MONTH",
      status: "CANCELLED",
      floor: ["f2"],
      room: ["r2"],
    });
  });

  it("the reducer's empty defaults prefill nothing", () => {
    setup();
    expect(screen.getByTestId(NAME)).toHaveValue("");
    expect(sel("status")).toHaveValue("");
    expect(picked("floor")).toEqual([]);
  });

  it("keeps a saved status/period that is not in the options and still sends it", () => {
    const { store } = setup({}, { filters: { ...reducerDefaultFilters, status: "OLD", period: "GONE" } });
    // The second prefill effect builds {value,label} from the saved strings without
    // checking the options (BookingsFilter.jsx:238-257): the selects show nothing but
    // the stale values are re-sent.
    expect(sel("status")).toHaveValue("");
    apply();
    expect(ofType(store, "GET_BOOKING_LIST")[0].payload).toMatchObject({ status: "OLD", period: "GONE" });
    expect(ofType(store, "SET_BOOKING_FILTERS")[0].payload).toMatchObject({ statusLabel: "OLD", periodLabel: "GONE" });
  });

  it("does not prefill while hidden", () => {
    setup({ show: false }, { filters: saved });
    expect(screen.queryByTestId(NAME)).not.toBeInTheDocument();
  });

  it("matches saved floors/rooms by label, dropping unknown ones", () => {
    setup({}, { filters: { ...reducerDefaultFilters, floor: ["1st Floor", "Roof"], room: ["999"] } });
    expect(picked("floor")).toEqual(["f1"]);
    expect(picked("room")).toEqual([]);
  });
});
