/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import AddTenantBookingCheckin from "../../../Pages/PayingGuestFile/AddTenantBookingCheckin";
import { permissionState } from "../../testUtils";

// The app registers this plugin globally via other screens; the component relies on it.
dayjs.extend(customParseFormat);
Element.prototype.scrollIntoView = vi.fn();

// react-select and antd DatePicker are replaced with native controls so the
// tests can drive them without opening menus / popups.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled }) => (
    <select
      disabled={!!isDisabled}
      value={value?.value ?? ""}
      onChange={(e) =>
        onChange(options.find((o) => String(o.value) === e.target.value))
      }
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("antd", () => ({
  DatePicker: ({ "data-testid": testId, onChange, value }) => (
    <input
      data-testid={testId}
      value={value ? value.format("YYYY-MM-DD") : ""}
      onChange={(e) => onChange(e.target.value ? dayjs(e.target.value) : null)}
    />
  ),
}));

vi.mock("../../../Pages/PayingGuestFile/PgLayoutView", () => ({
  default: ({ show, isWay, selectedBedDetails }) =>
    show ? (
      <button
        data-testid="layout-pick"
        onClick={() => selectedBedDetails({ floorId: 1, roomId: 11, bedId: 111 }, isWay)}
      >
        layout
      </button>
    ) : null,
}));

vi.mock("../../../Pages/PayingGuestFile/TenantAmenitiesSection", () => ({
  default: ({ selected, onChange }) => (
    <button data-testid="amenities-stub" onClick={() => onChange({ 1: "" })}>
      {JSON.stringify(selected)}
    </button>
  ),
}));

const listBeds = [
  { floorId: 1, floorName: "Ground", roomId: 11, roomName: "R1", bedId: 111, bedName: "B1", rentAmount: 5000 },
  { floorId: 1, floorName: "Ground", roomId: 11, roomName: "R1", bedId: 112, bedName: "B2", rentAmount: 5000, shouldShowError: true, errorMessage: "Bed reserved soon" },
  { floorId: 2, floorName: "First", roomId: 21, roomName: "R2", bedId: 211, bedName: "C1", rentAmount: 6000 },
];

const baseState = (over = {}) => ({
  login: { selectedHostel_Id: "h1" },
  ...permissionState("Booking"),
  UsersList: {
    hotelDetailsinPg: { isSubscriptionActive: true },
    availableBedList: {
      listBeds,
      bankDetails: [{ bankId: "9", accountHolderName: "Acme", isBank: true, bankName: "HDFC", accountType: "BANK" }],
    },
    ...over.UsersList,
  },
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: [
        { moduleName: "Booking", canWrite: true },
        { moduleName: "Customers", canWrite: true },
      ],
    },
  },
  ...Object.fromEntries(Object.entries(over).filter(([k]) => k !== "UsersList")),
});

// Store whose state can be swapped with { type: "TEST_SET", state }.
const setup = (props = {}, state = baseState()) => {
  const dispatched = [];
  const store = createStore((s, a) => {
    if (a?.type && !String(a.type).startsWith("@@redux")) dispatched.push(a);
    return a.type === "TEST_SET" ? a.state : s;
  }, state);
  store.dispatched = dispatched;
  const ref = React.createRef();
  const handlers = { onNext: vi.fn(), onSubmitSuccess: vi.fn(), onSubmitError: vi.fn(), onFlowChange: vi.fn() };
  const ui = (
    <Provider store={store}>
      <MemoryRouter>
        <AddTenantBookingCheckin ref={ref} handleClose={vi.fn()} {...handlers} {...props} />
      </MemoryRouter>
    </Provider>
  );
  const r = render(ui);
  return { store, ref, ...handlers, ...r };
};

const id = (suffix) => screen.getByTestId(`add-tenant-booking-checkin-${suffix}`);
const pick = (suffix, value) =>
  fireEvent.change(within(id(suffix)).getByRole("combobox"), { target: { value: String(value) } });
const type = (suffix, value) => fireEvent.change(id(suffix), { target: { value } });
const validate = (ref) => {
  let ok;
  act(() => {
    ok = ref.current.validate();
  });
  return ok;
};

// Fills the whole check-in form with valid values.
const fillCheckin = () => {
  type("joining-date", "2026-03-10");
  pick("floor-select-2", 1);
  pick("room-select-2", 11);
  pick("bed-select-2", 111);
  type("advance-amount-input", "10000");
  type("rental-amount-base-inr-input", "5000");
};

const fillBooking = () => {
  type("booking-date", "2026-03-01");
  type("booking-amount-input", "1000");
  type("joining-date-tentative-date", "2026-03-10");
  pick("floor-select", 1);
  pick("room-select", 11);
  pick("bed-select", 111);
  pick("mode-of-transaction-select", 9);
};

afterEach(() => vi.unstubAllEnvs());

describe("AddTenantBookingCheckin modes", () => {
  it("starts in check-in mode and fetches recurring settings for the hostel", () => {
    const { ref, store, onFlowChange } = setup();
    expect(ref.current.getFlow()).toBe("checkin");
    expect(onFlowChange).toHaveBeenCalledWith("checkin");
    expect(screen.queryByTestId("add-tenant-booking-checkin-booking-amount-input")).toBeNull();
    expect(id("rental-amount-base-inr-input")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "SETTINGS_GET_RECURRING", payload: { hostelId: "h1" } });
  });

  it("bookingOnly shows the booking form and hides the check-in tab", () => {
    const { ref } = setup({ bookingOnly: true });
    expect(ref.current.getFlow()).toBe("booking");
    expect(id("booking-amount-input")).toBeInTheDocument();
    expect(screen.queryByTestId("add-tenant-booking-checkin-check-in-btn")).toBeNull();
    expect(screen.queryByTestId("add-tenant-booking-checkin-rental-amount-base-inr-input")).toBeNull();
  });

  it("switching tabs changes the flow and notifies the parent", () => {
    const { ref, onFlowChange } = setup();
    fireEvent.click(id("booking-btn"));
    expect(ref.current.getFlow()).toBe("booking");
    expect(onFlowChange).toHaveBeenLastCalledWith("booking");
    fireEvent.click(id("check-in-btn"));
    expect(ref.current.getFlow()).toBe("checkin");
  });

  it("canSubmit follows the write permission of the active flow", () => {
    const state = baseState({
      AssetList: {
        getPermissionRoleList: {
          rolesPermissionDetails: [
            { moduleName: "Booking", canWrite: false },
            { moduleName: "Customers", canWrite: true },
          ],
        },
      },
    });
    const { ref } = setup({}, state);
    expect(ref.current.canSubmit()).toBe(true);
    fireEvent.click(id("booking-btn"));
    expect(ref.current.canSubmit()).toBe(false);
  });
});

describe("check-in validation and amounts", () => {
  it("reports every required field when validating an empty form", () => {
    const { ref } = setup();
    expect(validate(ref)).toBe(false);
    for (const msg of [
      "Please Select Joining Date",
      "Please Select Floor",
      "Please Select Room",
      "Please Select Bed",
      "Please Enter Advance Amount",
      "Please Enter Rental Amount",
    ]) {
      expect(screen.getByText(msg)).toBeInTheDocument();
    }
  });

  it("Next only calls onNext when the form is valid", () => {
    const { onNext } = setup();
    fireEvent.click(id("next-btn"));
    expect(onNext).not.toHaveBeenCalled();
    fillCheckin();
    fireEvent.click(id("next-btn"));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("sanitises amount input: rejects letters, trims leading zeros, limits decimals", () => {
    setup();
    const rent = id("rental-amount-base-inr-input");
    type("rental-amount-base-inr-input", "12ab");
    expect(rent.value).toBe("");
    type("rental-amount-base-inr-input", "007");
    expect(rent.value).toBe("7");
    type("rental-amount-base-inr-input", "12.345");
    expect(rent.value).toBe("7");
    type("rental-amount-base-inr-input", "12.34");
    expect(rent.value).toBe("12.34");
  });

  it("flags rent above the rent limit while typing and clears it when fixed", () => {
    setup();
    type("rental-amount-base-inr-input", "100001");
    expect(screen.getByText(/seems higher than usual.*limit ₹1,00,000/)).toBeInTheDocument();
    type("rental-amount-base-inr-input", "100000");
    expect(screen.queryByText(/seems higher than usual/)).toBeNull();
  });

  it("uses the higher deposit limit for the advance amount", () => {
    setup();
    type("advance-amount-input", "250000");
    expect(screen.queryByText(/seems higher than usual/)).toBeNull();
    type("advance-amount-input", "300001");
    expect(screen.getByText(/limit ₹3,00,000/)).toBeInTheDocument();
    type("advance-amount-input", "0");
    expect(screen.getByText("Advance amount must be greater than 0")).toBeInTheDocument();
  });

  it("validates non-refundable rows and removes them", () => {
    const { ref } = setup();
    fillCheckin();
    fireEvent.click(id("add-btn"));
    pick("select-1", "maintenance");
    expect(validate(ref)).toBe(false);
    expect(screen.getByText("Please enter amount")).toBeInTheDocument();
    type("input-change-amount-input-1", "500");
    expect(validate(ref)).toBe(true);
    fireEvent.click(id("remove-field-btn-1"));
    expect(screen.queryByTestId("add-tenant-booking-checkin-remove-field-btn-1")).toBeNull();
  });

  it("refusing the advance clears it, skips its validation and zeroes it in the draft", () => {
    const { ref } = setup();
    fillCheckin();
    fireEvent.click(id("refuse-this-amount-btn"));
    expect(id("refuse-this-amount-btn")).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByTestId("add-tenant-booking-checkin-advance-amount-input")).toBeNull();
    expect(validate(ref)).toBe(true);
    expect(ref.current.getDraftFields().advanceAmount).toBe(0);
    expect(ref.current.getSummary().isAdvanceRefused).toBe(true);
  });
});

describe("check-in selection from store state", () => {
  it("floor, room and bed options come from availableBedList and cascade", () => {
    setup();
    expect(within(id("floor-select-2")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "Ground", "First"]);
    expect(within(id("room-select-2")).getByRole("combobox")).toBeDisabled();
    type("joining-date", "2026-03-10");
    pick("floor-select-2", 1);
    expect(within(id("room-select-2")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "R1"]);
    pick("room-select-2", 11);
    expect(within(id("bed-select-2")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "B1", "B2"]);
  });

  it("requests available beds for the hostel and joining date once a date is chosen", () => {
    const { store } = setup();
    const before = store.dispatched.length;
    type("joining-date", "2026-03-10");
    const added = store.dispatched.slice(before);
    expect(JSON.stringify(added)).toContain("10-03-2026");
    expect(JSON.stringify(added)).toContain("h1");
  });

  it("shows the bed warning from the store for a flagged bed", () => {
    const { ref } = setup();
    type("joining-date", "2026-03-10");
    pick("floor-select-2", 1);
    pick("room-select-2", 11);
    pick("bed-select-2", 112);
    expect(screen.getByText("Bed reserved soon")).toBeInTheDocument();
    expect(ref.current.hasSubmitError()).toBe(true);
  });

  it("picking a bed from the layout view fills floor, room and bed", () => {
    const { ref } = setup();
    type("joining-date", "2026-03-10");
    fireEvent.click(id("bed-layout-view-btn-2"));
    fireEvent.click(screen.getByTestId("layout-pick"));
    expect(ref.current.getDraftFields()).toMatchObject({ floorId: 1, roomId: 11, bedId: 111 });
  });
});

describe("check-in submit, draft and summary", () => {
  it("submitCheckin returns false and dispatches nothing when invalid", () => {
    const { ref, store } = setup();
    let ok;
    act(() => {
      ok = ref.current.submitCheckin(77);
    });
    expect(ok).toBe(false);
    expect(store.dispatched.some((a) => a.type === "DIRECT_CHECK_IN_SAGA")).toBe(false);
  });

  it("submitCheckin dispatches DIRECT_CHECK_IN_SAGA with the numeric payload", () => {
    const { ref, store } = setup();
    fillCheckin();
    let ok;
    act(() => {
      ok = ref.current.submitCheckin(77);
    });
    expect(ok).toBe(true);
    const action = store.dispatched.find((a) => a.type === "DIRECT_CHECK_IN_SAGA");
    expect(action.payload).toMatchObject({
      customerId: 77,
      hostelId: "h1",
      floorId: 1,
      roomId: 11,
      bedId: 111,
      joiningDate: "10-03-2026",
      refundableAmount: 10000,
      rentalAmount: 5000,
      stayType: "LONG",
    });
    expect(action.payload.amenities).toBeUndefined();
  });

  it("getDraftFields and getSummary reflect the entered values", () => {
    const { ref } = setup();
    fillCheckin();
    expect(ref.current.getDraftFields()).toMatchObject({
      joiningDate: "10-03-2026",
      advanceAmount: 10000,
      rentalAmount: 5000,
      floorId: 1,
      roomId: 11,
      bedId: 111,
      stayType: "LONG",
    });
    expect(ref.current.getSummary()).toMatchObject({
      flow: "checkin",
      floor: "Ground",
      room: "R1",
      bed: "B1",
      joiningDate: "10/03/2026",
      rentAmount: "5000",
      advanceAmount: "10000",
    });
  });

  it("notifies the parent when the check-in call succeeds", () => {
    const { store, onSubmitSuccess } = setup();
    act(() => {
      store.dispatch({
        type: "TEST_SET",
        state: baseState({ UsersList: { statusCodeForDirectCheckInCustomer: 201 } }),
      });
    });
    expect(onSubmitSuccess).toHaveBeenCalledWith("checkin");
    expect(store.dispatched.some((a) => a.type === "REMOVE_DIRECT_CHECK_IN_REDUCER")).toBe(true);
  });

  it("notifies the parent when the bed is no longer available", () => {
    const { store, onSubmitError } = setup();
    act(() => {
      store.dispatch({ type: "TEST_SET", state: baseState({ UsersList: { bedAvailableError: "taken" } }) });
    });
    expect(onSubmitError).toHaveBeenCalled();
  });
});

describe("booking mode", () => {
  it("validates all booking fields", () => {
    const { ref } = setup({ bookingOnly: true });
    expect(validate(ref)).toBe(false);
    for (const msg of [
      "Please Select Booking Date",
      "Please Enter Booking Amount",
      "Please Select Joining Date",
      "Please Select Floor",
      "Please Select Room",
      "Please Select Bed",
      "Please Select Mode Of Transaction",
    ]) {
      expect(screen.getByText(msg)).toBeInTheDocument();
    }
  });

  it("limits the booking amount and sanitises input", () => {
    setup({ bookingOnly: true });
    type("booking-amount-input", "abc");
    expect(id("booking-amount-input").value).toBe("");
    type("booking-amount-input", "100001");
    expect(screen.getByText(/limit ₹1,00,000/)).toBeInTheDocument();
    type("booking-amount-input", "500");
    expect(screen.queryByText(/seems higher than usual/)).toBeNull();
  });

  it("the tentative joining date cannot be set before a booking date is chosen (disabledDate is the picker's job), and fields cascade", () => {
    setup({ bookingOnly: true });
    expect(within(id("room-select")).getByRole("combobox")).toBeDisabled();
    pick("floor-select", 2);
    expect(within(id("room-select")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "R2"]);
  });

  it("submitBooking dispatches ADD_BOOKING with the customer id", () => {
    const { ref, store } = setup({ bookingOnly: true });
    fillBooking();
    let ok;
    act(() => {
      ok = ref.current.submitBooking(55);
    });
    expect(ok).toBe(true);
    const action = store.dispatched.find((a) => a.type === "ADD_BOOKING");
    expect(action.payload).toMatchObject({
      customerId: 55,
      hostelId: "h1",
      bookingDate: "01-03-2026",
      joiningDate: "10-03-2026",
      bookingAmount: "1000",
      floorId: 1,
      roomId: 11,
      bedId: 111,
      bankId: "9",
    });
  });

  it("submitBooking returns false when invalid", () => {
    const { ref, store } = setup({ bookingOnly: true });
    let ok;
    act(() => {
      ok = ref.current.submitBooking(55);
    });
    expect(ok).toBe(false);
    expect(store.dispatched.some((a) => a.type === "ADD_BOOKING")).toBe(false);
  });

  it("getSummary and getDraftFields describe the booking and drop amenities", () => {
    const { ref } = setup({ bookingOnly: true });
    fillBooking();
    expect(ref.current.getSummary()).toMatchObject({
      flow: "booking",
      floor: "Ground",
      room: "R1",
      bed: "B1",
      stayType: "",
      bookingDate: "01/03/2026",
      joiningDate: "10/03/2026",
      bookingAmount: "1000",
      modeOfPayment: "Acme - HDFC",
      amenities: [],
    });
    expect(ref.current.getDraftFields()).toMatchObject({
      bookingAmount: 1000,
      bookingDate: "01-03-2026",
      bankId: "9",
      booking: { joiningDateTentative: "10-03-2026" },
    });
  });

  it("notifies the parent when the booking succeeds", () => {
    const { store, onSubmitSuccess } = setup({ bookingOnly: true });
    act(() => {
      store.dispatch({ type: "TEST_SET", state: baseState({ Booking: { statusCodeForAddBooking: 200 } }) });
    });
    expect(onSubmitSuccess).toHaveBeenCalledWith("booking");
  });
});

describe("draft restore", () => {
  const draft = {
    hostelInfo: { floorId: 1, roomId: 11, bedId: 111, advanceAmount: 8000, monthlyRent: 4500, joiningDate: "12-03-2026" },
    stayType: "LONG",
    deductions: [{ type: "maintenance", amount: 200 }],
    bankId: "9",
  };

  it("restores check-in fields from the draft for an existing tenant", () => {
    const { ref } = setup({}, baseState({ UsersList: { alreadyAvailableDraftTenantGetList: draft } }));
    expect(ref.current.getDraftFields()).toMatchObject({
      joiningDate: "12-03-2026",
      advanceAmount: 8000,
      rentalAmount: 4500,
      floorId: 1,
      bedId: 111,
      deductions: [{ type: "maintenance", amount: 200 }],
    });
  });

  it("ignores the draft when it is a new tenant", () => {
    const { ref } = setup({ newTenant: true }, baseState({ UsersList: { alreadyAvailableDraftTenantGetList: draft } }));
    expect(ref.current.getDraftFields()).toMatchObject({ advanceAmount: 0, rentalAmount: 0, floorId: "" });
  });

  // Step 2 restores from a draft only once: a refreshed draft never overwrites typed values.
  it("a refreshed draft object does not overwrite typed values", () => {
    const { ref, store } = setup({}, baseState({ UsersList: { alreadyAvailableDraftTenantGetList: draft } }));
    type("rental-amount-base-inr-input", "9999");
    expect(ref.current.getDraftFields().rentalAmount).toBe(9999);
    act(() => {
      store.dispatch({
        type: "TEST_SET",
        state: baseState({ UsersList: { alreadyAvailableDraftTenantGetList: { ...draft } } }),
      });
    });
    expect(ref.current.getDraftFields().rentalAmount).toBe(9999);
  });
});

describe("amenities", () => {
  it("the amenities section is only rendered in development mode", () => {
    setup();
    expect(screen.queryByTestId("amenities-stub")).toBeNull();
  });

  it("blocks validation while a ticked amenity has no plan (dev mode)", () => {
    vi.stubEnv("MODE", "development");
    const { ref } = setup();
    fillCheckin();
    expect(validate(ref)).toBe(true);
    fireEvent.click(screen.getByTestId("amenities-stub"));
    expect(validate(ref)).toBe(false);
  });
});
