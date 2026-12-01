/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import dayjs from "dayjs";
import DirectCheckin from "../../../Pages/CustomerFile/DirectCheckin";

Element.prototype.scrollIntoView = vi.fn();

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

vi.mock("../../../Pages/PayingGuestFile/PgLayoutView", () => ({
  default: ({ show, selectedBedDetails }) =>
    show ? (
      <button
        data-testid="layout-pick"
        onClick={() => selectedBedDetails({ floorId: 1, roomId: 11, bedId: 111 })}
      >
        layout
      </button>
    ) : null,
}));

vi.mock("../../../Pages/PayingGuestFile/TenantAmenitiesSection", () => ({
  default: () => <div data-testid="amenities-stub" />,
}));

const listBeds = [
  { floorId: 1, floorName: "Ground", roomId: 11, roomName: "R1", bedId: 111, bedName: "B1", rentAmount: 5000 },
  { floorId: 1, floorName: "Ground", roomId: 11, roomName: "R1", bedId: 112, bedName: "B2", rentAmount: 5500, showWarning: true, warningMessage: "Bed reserved soon" },
  { floorId: 2, floorName: "First", roomId: 21, roomName: "R2", bedId: 211, bedName: "C1", rentAmount: 6000 },
];

const baseState = (over = {}) => ({
  login: { selectedHostel_Id: "h1" },
  UsersList: { availableBedList: { listBeds }, ...over.UsersList },
  PgList: {},
  Settings: { SettingsBillsGetRecurring: {}, ...over.Settings },
  createAccount: { ...over.createAccount },
});

const tenant = { customerId: "c1", firstName: "Asha", mobile: "9876543210", initials: "A" };

// Store whose state can be swapped with { type: "TEST_SET", state }.
const setup = (props = {}, state = baseState()) => {
  const dispatched = [];
  const store = createStore((s, a) => {
    if (a?.type && !String(a.type).startsWith("@@redux")) dispatched.push(a);
    return a.type === "TEST_SET" ? a.state : s;
  }, state);
  store.dispatched = dispatched;
  const handleClose = vi.fn();
  const r = render(
    <Provider store={store}>
      <DirectCheckin tenantDetails={tenant} show handleClose={handleClose} {...props} />
    </Provider>,
  );
  return { store, handleClose, ...r };
};

const id = (suffix) => screen.getByTestId(`direct-checkin-${suffix}`);
const pick = (suffix, value) =>
  fireEvent.change(within(id(suffix)).getByRole("combobox"), { target: { value: String(value) } });
const type = (suffix, value) => fireEvent.change(id(suffix), { target: { value } });
const setState = (store, state) => act(() => store.dispatch({ type: "TEST_SET", state }));
const find = (store, t) => store.dispatched.filter((a) => a.type === t);

const fillValid = () => {
  pick("floor-select", 1);
  pick("room-select", 11);
  pick("bed-select", 111);
  type("advance-amount-input", "10000");
  type("rental-amount-base-inr-input", "5000");
  fireEvent.click(id("is-confirmed-checkbox"));
};

afterEach(() => vi.useRealTimers());

describe("DirectCheckin", () => {
  it("renders nothing when show is false", () => {
    setup({ show: false });
    expect(screen.queryByTestId("direct-checkin-close-icon")).toBeNull();
  });

  it("shows the tenant summary and dispatches mount actions", () => {
    const { store } = setup();
    expect(screen.getByText("Asha")).toBeTruthy();
    expect(screen.getByText("9876543210")).toBeTruthy();
    expect(id("joining-date").value).toBe(dayjs().format("YYYY-MM-DD"));
    expect(find(store, "AVAILBALEBEDDETAILS")[0].payload).toEqual({
      hostelId: "h1",
      joiningDate: dayjs().format("DD-MM-YYYY"),
    });
    expect(find(store, "SETTINGS_GET_RECURRING")[0].payload).toEqual({ hostelId: "h1" });
  });

  it("calls handleClose from the close icon", () => {
    const { handleClose } = setup();
    fireEvent.click(id("close-icon"));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("dispatches the new joining date and reloads available beds", () => {
    const { store } = setup();
    type("joining-date", "2026-01-15");
    expect(find(store, "SET_JOINING_DATE").at(-1).payload).toBeInstanceOf(Date);
    expect(find(store, "AVAILBALEBEDDETAILS").at(-1).payload.joiningDate).toBe("15-01-2026");
  });

  it("builds floor, room and bed options from the available bed list", () => {
    setup();
    const floors = within(id("floor-select")).getAllByRole("option").map((o) => o.textContent);
    expect(floors).toEqual(["--", "Ground", "First"]);
    expect(within(id("room-select")).getByRole("combobox").disabled).toBe(true);

    pick("floor-select", 1);
    expect(within(id("room-select")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "R1"]);
    pick("room-select", 11);
    expect(within(id("bed-select")).getAllByRole("option").map((o) => o.textContent)).toEqual(["--", "B1", "B2"]);
  });

  it("resets room and bed when the floor changes", () => {
    setup();
    pick("floor-select", 1);
    pick("room-select", 11);
    pick("bed-select", 111);
    pick("floor-select", 2);
    expect(within(id("room-select")).getByRole("combobox").value).toBe("");
    expect(within(id("bed-select")).getByRole("combobox").value).toBe("");
  });

  it("shows the selected bed rent as placeholder and a bed warning", () => {
    setup();
    pick("floor-select", 1);
    pick("room-select", 11);
    pick("bed-select", 111);
    expect(screen.getByPlaceholderText("Selected Bed Rent is 5000")).toBeTruthy();
    pick("bed-select", 112);
    expect(screen.getByText("Bed reserved soon")).toBeTruthy();
    pick("bed-select", 111);
    expect(screen.queryByText("Bed reserved soon")).toBeNull();
  });

  it("fills floor/room/bed from the bed layout view", () => {
    setup();
    fireEvent.click(id("bed-layout-view-btn"));
    fireEvent.click(screen.getByTestId("layout-pick"));
    expect(within(id("floor-select")).getByRole("combobox").value).toBe("1");
    expect(within(id("room-select")).getByRole("combobox").value).toBe("11");
    expect(within(id("bed-select")).getByRole("combobox").value).toBe("111");
  });

  it("sanitises advance and rent amounts", () => {
    setup();
    type("advance-amount-input", "abc");
    expect(id("advance-amount-input").value).toBe("");
    type("advance-amount-input", "012");
    expect(id("advance-amount-input").value).toBe("");
    type("advance-amount-input", "0");
    expect(id("advance-amount-input").value).toBe("0");
    type("advance-amount-input", "2500");
    expect(id("advance-amount-input").value).toBe("2500");

    type("rental-amount-base-inr-input", "0");
    expect(id("rental-amount-base-inr-input").value).toBe("");
    type("rental-amount-base-inr-input", "5a");
    expect(id("rental-amount-base-inr-input").value).toBe("");
    type("rental-amount-base-inr-input", "4500");
    expect(id("rental-amount-base-inr-input").value).toBe("4500");
  });

  it("keeps Check in disabled until the confirmation box is ticked", () => {
    setup();
    expect(id("save-userlist-add-user-btn").disabled).toBe(true);
    fireEvent.click(id("is-confirmed-checkbox"));
    expect(id("save-userlist-add-user-btn").disabled).toBe(false);
  });

  it("shows required-field errors and does not submit an empty form", () => {
    const { store } = setup();
    fireEvent.click(id("is-confirmed-checkbox"));
    fireEvent.click(id("save-userlist-add-user-btn"));
    expect(screen.getByText("Please Select Floor")).toBeTruthy();
    expect(screen.getByText("Please Select Room")).toBeTruthy();
    expect(screen.getByText("Please Select Bed")).toBeTruthy();
    expect(screen.getByText("Please Enter Advance Amount")).toBeTruthy();
    expect(screen.getByText(/Please Enter\s+Rental Amount/)).toBeTruthy();
    expect(find(store, "DIRECT_CHECK_IN_SAGA")).toHaveLength(0);
    expect(find(store, "REMOVE_BED_AVAILABLE_ERROR")).toHaveLength(1);
  });

  it("dispatches DIRECT_CHECK_IN_SAGA with the entered values and shows loading", () => {
    const { store } = setup();
    fillValid();
    fireEvent.click(id("save-userlist-add-user-btn"));
    const [action] = find(store, "DIRECT_CHECK_IN_SAGA");
    expect(action.payload).toEqual({
      customerId: "c1",
      hostelId: "h1",
      floorId: 1,
      bedId: 111,
      roomId: 11,
      joiningDate: dayjs().format("DD-MM-YYYY"),
      refundableAmount: 10000,
      rentalAmount: "5000",
      stayType: "LONG",
      deductions: [],
      shouldCollectFullRent: false,
      customRent: 0,
      oneTimeDeduction: null,
    });
    const btn = id("save-userlist-add-user-btn");
    expect(btn.disabled).toBe(true);
    expect(btn.textContent).toMatch(/Saving/);
  });

  it("clears the loading state when the check-in succeeds (201)", () => {
    const { store } = setup();
    fillValid();
    fireEvent.click(id("save-userlist-add-user-btn"));
    setState(store, baseState({ UsersList: { availableBedList: { listBeds }, statusCodeForDirectCheckInCustomer: 201 } }));
    expect(id("save-userlist-add-user-btn").textContent).toBe("Check in");
    expect(id("save-userlist-add-user-btn").disabled).toBe(false);
  });

  it("stops loading on a network error and clears it after 3 seconds", () => {
    vi.useFakeTimers();
    const { store } = setup();
    fillValid();
    fireEvent.click(id("save-userlist-add-user-btn"));
    expect(id("save-userlist-add-user-btn").textContent).toMatch(/Saving/);
    setState(store, baseState({ createAccount: { networkError: "Network down" } }));
    expect(id("save-userlist-add-user-btn").textContent).toBe("Check in");
    expect(find(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(3000));
    expect(find(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
  });

  it("displays the server bed-availability error", () => {
    const { store } = setup();
    setState(
      store,
      baseState({ UsersList: { availableBedList: { listBeds }, bedAvailableError: "Bed already taken" } }),
    );
    expect(screen.getByText("Bed already taken")).toBeTruthy();
  });

  it("refusing the advance hides it and sends null deductions and a zero refund", () => {
    const { store } = setup();
    pick("floor-select", 1);
    pick("room-select", 11);
    pick("bed-select", 111);
    type("rental-amount-base-inr-input", "5000");
    fireEvent.click(id("is-advance-refused-btn"));
    expect(screen.queryByTestId("direct-checkin-advance-amount-input")).toBeNull();
    fireEvent.click(id("is-confirmed-checkbox"));
    fireEvent.click(id("save-userlist-add-user-btn"));
    const { payload } = find(store, "DIRECT_CHECK_IN_SAGA")[0];
    expect(payload.refundableAmount).toBe(0);
    expect(payload.deductions).toBeNull();
    expect(payload.oneTimeDeduction).toEqual([]);
  });

  it("adds a non-refundable deduction row, sanitises its amount and sends it", () => {
    const { store } = setup();
    fireEvent.click(id("add-btn"));
    pick("select-0", "maintenance");
    type("input-change-amount-input-0", "0a500");
    expect(id("input-change-amount-input-0").value).toBe("500");
    fillValid();
    fireEvent.click(id("save-userlist-add-user-btn"));
    expect(find(store, "DIRECT_CHECK_IN_SAGA")[0].payload.deductions).toEqual([
      { type: "maintenance", amount: 500 },
    ]);
  });

  it("validates a deduction row that has a reason but no amount, and can remove it", () => {
    const { store } = setup();
    fireEvent.click(id("add-btn"));
    pick("select-0", "maintenance");
    fillValid();
    fireEvent.click(id("save-userlist-add-user-btn"));
    expect(screen.getByText("Please enter amount")).toBeTruthy();
    expect(find(store, "DIRECT_CHECK_IN_SAGA")).toHaveLength(0);
    fireEvent.click(id("remove-field-icon-0"));
    expect(screen.queryByTestId("direct-checkin-select-0")).toBeNull();
  });

  it("shows a custom reason input for Others and strips non-letters", () => {
    setup();
    fireEvent.click(id("add-btn"));
    pick("select-0", "others");
    type("custom-reason-input-0", "Key1!");
    expect(id("custom-reason-input-0").value).toBe("Key");
  });

  it("collect full rent with a custom rent is sent in the payload", () => {
    const { store } = setup();
    fireEvent.click(id("checkbox-change-checkbox"));
    fireEvent.click(id("custom-rent-enable-btn"));
    type("custom-rent-change-input", "-5");
    expect(id("custom-rent-change-input").value).toBe("");
    type("custom-rent-change-input", "1500");
    fireEvent.click(id("set-btn"));
    fillValid();
    fireEvent.click(id("save-userlist-add-user-btn"));
    const { payload } = find(store, "DIRECT_CHECK_IN_SAGA")[0];
    expect(payload.shouldCollectFullRent).toBe(true);
    expect(payload.customRent).toBe(1500);
  });

  it("hides the full-rent option for joining-date based billing", () => {
    setup({}, baseState({ Settings: { SettingsBillsGetRecurring: { typeOfBilling: "Joining Date Based" } } }));
    expect(screen.queryByTestId("direct-checkin-checkbox-change-checkbox")).toBeNull();
  });

  it("switches to the Short Stay tab, replacing the long-stay form", () => {
    setup();
    fireEvent.click(id("short-stay-btn"));
    expect(screen.queryByTestId("direct-checkin-joining-date")).toBeNull();
    fireEvent.click(id("long-stay-btn"));
    expect(id("joining-date")).toBeTruthy();
  });
});
