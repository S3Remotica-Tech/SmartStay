/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import dayjs from "dayjs";
import BookingModal from "../../../Pages/CustomerFile/Addbookingform";

Element.prototype.scrollIntoView = vi.fn();

const toastError = vi.hoisted(() => vi.fn());
vi.mock("react-toastify", () => ({ toast: { error: toastError } }));

// react-select and antd DatePicker are replaced with native controls.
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
          {typeof o.label === "string" ? o.label : String(o.value)}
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

const listBeds = [
  { floorId: 1, roomId: 11, bedId: 111, bedName: "B1" },
  { floorId: 1, roomId: 11, bedId: 112, bedName: "B2", shouldShowError: true, errorMessage: "Bed reserved soon" },
  { floorId: 1, roomId: 11, bedId: 113, bedName: "0" },
  { floorId: 2, roomId: 21, bedId: 211, bedName: "C1" },
];

const baseState = (over = {}) => ({
  login: { selectedHostel_Id: "h1" },
  UsersList: {
    floorList: [
      { id: 1, name: "Ground" },
      { id: 2, name: "First" },
    ],
    availableBedList: {
      listBeds,
      bankDetails: [{ bankId: "9", accountHolderName: "Acme", isBank: true, bankName: "HDFC", accountType: "BANK" }],
    },
    ...over.UsersList,
  },
  PgList: {
    roomsList: [
      { id: 11, name: "R1", sharingType: 2 },
      { id: 21, name: "R2", sharingType: 3 },
    ],
  },
  Booking: { ...over.Booking },
  createAccount: { ...over.createAccount },
});

const user = { customerId: "c1", fullName: "Asha Rao", mobile: "9876543210", initials: "AR" };

// Store whose state can be swapped with { type: "TEST_SET", state }.
const setup = (state = baseState()) => {
  const dispatched = [];
  const store = createStore((s, a) => {
    if (a?.type && !String(a.type).startsWith("@@redux")) dispatched.push(a);
    return a.type === "TEST_SET" ? a.state : s;
  }, state);
  store.dispatched = dispatched;
  const handleCloseAddBooking = vi.fn();
  const r = render(
    <Provider store={store}>
      <BookingModal userDetail={user} handleCloseAddBooking={handleCloseAddBooking} />
    </Provider>,
  );
  return { store, handleCloseAddBooking, ...r };
};

const id = (suffix) => screen.getByTestId(`addbookingform-${suffix}`);
const pick = (suffix, value) =>
  fireEvent.change(within(id(suffix)).getByRole("combobox"), { target: { value: String(value) } });
const type = (suffix, value) => fireEvent.change(id(suffix), { target: { value } });
const setState = (store, state) => act(() => store.dispatch({ type: "TEST_SET", state }));
const find = (store, t) => store.dispatched.filter((a) => a.type === t);

const fillDates = () => {
  type("booking-date", "2026-03-01");
  type("joining-date-tentative-date", "2026-03-10");
};

const fillValid = () => {
  fillDates();
  type("booking-amount-input", "1000");
  pick("mode-of-transaction-select", 9);
  pick("floor-select", 1);
  pick("room-select", 11);
  pick("bed-select", 111);
  type("transaction-id-input", "TX-1");
};

afterEach(() => {
  vi.useRealTimers();
  toastError.mockClear();
});

describe("Addbookingform (BookingModal)", () => {
  it("shows the tenant details and loads the floor list on mount", () => {
    const { store } = setup();
    expect(screen.getByText("Asha Rao")).toBeTruthy();
    expect(screen.getByText("9876543210")).toBeTruthy();
    expect(screen.getByText("AR")).toBeTruthy();
    expect(find(store, "ALLFLOORLIST")[0].payload).toEqual({ hostel_id: "h1" });
  });

  it("disables floor, room, bed and payment until a joining date is chosen", () => {
    setup();
    for (const s of ["floor-select", "room-select", "bed-select", "mode-of-transaction-select"]) {
      expect(within(id(s)).getByRole("combobox").disabled).toBe(true);
    }
    expect(id("joining-date-tentative-date").value).toBe("");
  });

  it("rejects a joining date before the booking date", () => {
    setup();
    type("booking-date", "2026-03-10");
    type("joining-date-tentative-date", "2026-03-01");
    expect(screen.getByText("Joining Date cannot be before Booking Date")).toBeTruthy();
    expect(id("joining-date-tentative-date").value).toBe("");
  });

  it("loads available beds for the formatted joining date", () => {
    const { store } = setup();
    fillDates();
    expect(find(store, "AVAILBALEBEDDETAILS")[0].payload).toEqual({
      hostelId: "h1",
      joiningDate: "10-03-2026",
    });
    expect(within(id("floor-select")).getByRole("combobox").disabled).toBe(false);
  });

  it("resets the joining date when the booking date changes", () => {
    setup();
    fillDates();
    type("booking-date", "2026-03-02");
    expect(id("joining-date-tentative-date").value).toBe("");
    expect(within(id("floor-select")).getByRole("combobox").disabled).toBe(true);
  });

  it("selecting a floor loads its rooms, and rooms/beds come from the store", () => {
    const { store } = setup();
    fillDates();
    expect(within(id("floor-select")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "Ground", "First"]);
    expect(within(id("room-select")).getByRole("combobox").disabled).toBe(true);
    pick("floor-select", 1);
    expect(find(store, "GETALLROOMSLIST")[0].payload).toEqual({ floor_Id: 1 });
    expect(within(id("room-select")).getByRole("combobox").disabled).toBe(false);
    pick("room-select", 11);
    // bed "0" is filtered out, other floors' beds are not offered
    expect(within(id("bed-select")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "B1", "B2"]);
  });

  it("clears room and bed when the floor changes", () => {
    setup();
    fillDates();
    pick("floor-select", 1);
    pick("room-select", 11);
    pick("bed-select", 111);
    pick("floor-select", 2);
    expect(within(id("room-select")).getByRole("combobox").value).toBe("");
    expect(within(id("bed-select")).getByRole("combobox").value).toBe("");
  });

  it("only accepts digits in the booking amount", () => {
    setup();
    // The state starts as null (uncontrolled input), so a first invalid keystroke is not
    // reverted by React; once a valid value is in state, invalid input is rejected.
    type("booking-amount-input", "1200");
    expect(id("booking-amount-input").value).toBe("1200");
    type("booking-amount-input", "12ab");
    expect(id("booking-amount-input").value).toBe("1200");
    type("booking-amount-input", "12.5");
    expect(id("booking-amount-input").value).toBe("1200");
  });

  it("only accepts letters, digits, underscore, dot and dash in the transaction id", () => {
    setup();
    type("transaction-id-input", "AB-12.x_");
    expect(id("transaction-id-input").value).toBe("AB-12.x_");
    type("transaction-id-input", "a b#");
    expect(id("transaction-id-input").value).toBe("AB-12.x_");
  });

  it("shows every required-field message and does not submit an empty form", () => {
    const { store } = setup();
    fireEvent.click(id("book-btn"));
    for (const msg of [
      "Please Select Booking Date",
      "Please Enter Booking Amount",
      "Please Select Mode Of Transaction",
      "Please Select Joining Date",
      "Please Select Floor",
      "Please Select Room",
      "Please Select Bed",
    ]) {
      expect(screen.getByText(msg)).toBeTruthy();
    }
    expect(find(store, "ADD_BOOKING")).toHaveLength(0);
    expect(find(store, "ERROR_BOOKING_REMOVE")).toHaveLength(1);
  });

  it("rejects a booking amount of 0", () => {
    const { store } = setup();
    fillValid();
    type("booking-amount-input", "0");
    fireEvent.click(id("book-btn"));
    expect(screen.getByText("Booking Amount must be greater than 0")).toBeTruthy();
    expect(find(store, "ADD_BOOKING")).toHaveLength(0);
  });

  it("dispatches ADD_BOOKING with the exact payload and shows loading", () => {
    const { store } = setup();
    fillValid();
    fireEvent.click(id("book-btn"));
    const [action] = find(store, "ADD_BOOKING");
    expect(action.payload).toEqual({
      hostelId: "h1",
      joiningDate: "10-03-2026",
      bookingDate: "01-03-2026",
      bookingAmount: "1000",
      floorId: 1,
      roomId: 11,
      bedId: 111,
      customerId: "c1",
      bankId: "9",
      referenceNumber: "TX-1",
    });
    expect(id("book-btn").disabled).toBe(true);
  });

  it("re-enables Book and clears errors once the booking succeeds (200)", () => {
    vi.useFakeTimers();
    const { store } = setup();
    fillValid();
    fireEvent.click(id("book-btn"));
    expect(id("book-btn").disabled).toBe(true);
    setState(store, baseState({ Booking: { statusCodeForAddBooking: 200 } }));
    expect(id("book-btn").disabled).toBe(false);
    expect(find(store, "CLEAR_EMAIL_ERROR")).toHaveLength(1);
    expect(find(store, "CLEAR_PHONE_ERROR")).toHaveLength(1);
    act(() => vi.advanceTimersByTime(500));
    expect(find(store, "CLEAR_ADD_USER_BOOKING")).toHaveLength(1);
  });

  it("stops loading on a network error and clears it after 3 seconds", () => {
    vi.useFakeTimers();
    const { store } = setup();
    fillValid();
    fireEvent.click(id("book-btn"));
    setState(store, baseState({ createAccount: { networkError: "down" } }));
    expect(id("book-btn").disabled).toBe(false);
    act(() => vi.advanceTimersByTime(3000));
    expect(find(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
  });

  it("stops loading and clears a server phone error after 2 seconds", () => {
    vi.useFakeTimers();
    const { store } = setup();
    fillValid();
    fireEvent.click(id("book-btn"));
    setState(store, baseState({ Booking: { bookingPhoneError: "Phone exists" } }));
    expect(id("book-btn").disabled).toBe(false);
    act(() => vi.advanceTimersByTime(2000));
    expect(find(store, "CLEAR_PHONE_ERROR")).toHaveLength(1);
  });

  it("displays server errors from the Booking slice", () => {
    const { store } = setup();
    setState(
      store,
      baseState({
        Booking: {
          ErrorAssignBookingMobile: "Mobile problem",
          ErrorAssignBookingDate: "Date problem",
          bookingBedError: "Bed gone",
        },
      }),
    );
    expect(screen.getByText("Mobile problem")).toBeTruthy();
    // shown under both the booking date and the joining date
    expect(screen.getAllByText("Date problem")).toHaveLength(2);
    expect(screen.getByText("Bed gone")).toBeTruthy();
  });

  it("shows a bed warning for a flagged bed and removes it for a normal bed", () => {
    const { store } = setup();
    fillDates();
    pick("floor-select", 1);
    pick("room-select", 11);
    pick("bed-select", 112);
    expect(screen.getByText("Bed reserved soon")).toBeTruthy();
    expect(find(store, "ERROR_BOOKING_REMOVE")).toHaveLength(1);
    pick("bed-select", 111);
    expect(screen.queryByText("Bed reserved soon")).toBeNull();
  });

  it("toasts when there are no bank accounts once a joining date is set", () => {
    const { store } = setup();
    fillDates();
    expect(toastError).not.toHaveBeenCalled();
    // the toast effect re-runs only when bankDetails changes (reloaded after the joining date)
    setState(store, baseState({ UsersList: { availableBedList: { listBeds, bankDetails: [] } } }));
    expect(toastError).toHaveBeenCalledTimes(1);
  });

  it("closes through the close icon and Cancel, clearing booking errors", () => {
    const { store, handleCloseAddBooking } = setup();
    fireEvent.click(id("close-booking-icon"));
    fireEvent.click(id("cancel-btn"));
    expect(handleCloseAddBooking).toHaveBeenCalledTimes(2);
    expect(find(store, "ERROR_BOOKING_REMOVE")).toHaveLength(2);
  });
});
