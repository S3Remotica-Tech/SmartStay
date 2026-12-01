/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

vi.mock("../../../Pages/CustomerFile/Addbookingform", () => ({
  default: (props) => <div data-testid="add-booking-stub" data-show={String(props.show)} />,
}));

vi.mock("../../../Pages/CustomerFile/Assignbooking", () => ({
  default: (props) => (
    <div data-testid="assign-booking-stub" data-modal-type={String(props.modalType)}>
      {props.assignBooking?.first_name}
    </div>
  ),
}));

vi.mock("antd", () => ({
  DatePicker: (props) => <div data-testid={props["data-testid"]} />,
}));

vi.mock("browser-image-compression", () => ({ default: vi.fn() }));

import Booking from "../../../Pages/CustomerFile/UserlistBookings";

const makeBookings = (n) =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    first_name: `Guest${String(i + 1).padStart(2, "0")}`,
    last_name: "Kumar",
    email_id: i === 0 ? "" : `guest${i + 1}@example.com`,
    phone_number: `91987654${String(1000 + i)}`,
    joining_date: "2026-03-05T12:00:00",
    booking_date: "2026-02-01T12:00:00",
    amount: 5000 + i,
    hostel_id: "h1",
  }));

const adminRole = [{ user_details: { user_type: "admin" } }];
const staffRole = (perms) => [
  {
    user_details: { user_type: "staff" },
    role_permissions: [{ permission_name: "Bookings", per_view: 1, per_edit: 1, per_delete: 1, ...perms }],
  },
];

const setup = ({ bookings = makeBookings(3), statusCode = 200, planStatus = 1, props = {}, booking = {} } = {}) =>
  renderWithStore(
    <Booking
      customerrolePermission={adminRole}
      uniqueostel_Id="h1"
      customerBookingAddPermission={false}
      search=""
      filterStatus=""
      filteredUsers={[]}
      {...props}
    />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1", planStatus },
        Booking: { statusCodeGetBooking: statusCode, CustomerBookingList: { bookings }, ...booking },
        createAccount: {},
      },
    },
  );

const t = (id) => screen.getByTestId(id);
const openDots = (id) => fireEvent.click(t(`userlist-bookings-dots-click-action-${id}`));
const sent = (store, type) => store.dispatched.filter((a) => a.type === type);

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe("UserlistBookings: mount and list states", () => {
  it("requests the booking list for the selected hostel on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "GET_BOOKING_LIST", payload: { hostel_id: "h1" } });
  });

  it("renders booking rows from the store", () => {
    setup({ bookings: makeBookings(3) });
    expect(screen.getByText(/Guest01\s+Kumar/)).toBeInTheDocument();
    expect(screen.getByText(/Guest03\s+Kumar/)).toBeInTheDocument();
    expect(screen.getByText("guest2@example.com")).toBeInTheDocument();
    expect(screen.getByText("5002")).toBeInTheDocument();
  });

  it("shows N/A when a booking has no email", () => {
    setup({ bookings: makeBookings(1) });
    expect(screen.getByText("N/A")).toBeInTheDocument();
  });

  it("shows the empty state when there are no bookings", () => {
    setup({ bookings: [] });
    expect(screen.getByText("No Bookings available")).toBeInTheDocument();
    expect(screen.getByText("There are no Bookings added.")).toBeInTheDocument();
  });

  it("shows neither rows nor empty state while the list is still loading", () => {
    setup({ statusCode: 0 });
    expect(screen.queryByText(/Guest01/)).not.toBeInTheDocument();
    expect(screen.queryByText("No Bookings available")).not.toBeInTheDocument();
  });

  it("does not render pagination for 10 or fewer bookings", () => {
    setup({ bookings: makeBookings(10) });
    expect(screen.queryByTestId("userlist-bookings-page-change-btn")).not.toBeInTheDocument();
  });
});

describe("UserlistBookings: pagination, sort, search", () => {
  it("pages through more than 10 bookings", () => {
    setup({ bookings: makeBookings(12) });
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
    expect(screen.queryByText(/Guest11\s/)).not.toBeInTheDocument();
    expect(t("userlist-bookings-page-change-btn")).toBeDisabled();

    fireEvent.click(t("userlist-bookings-page-change-btn-2"));
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    expect(screen.getByText(/Guest11\s+Kumar/)).toBeInTheDocument();
    expect(screen.queryByText(/Guest01\s/)).not.toBeInTheDocument();
    expect(t("userlist-bookings-page-change-btn-2")).toBeDisabled();

    fireEvent.click(t("userlist-bookings-page-change-btn"));
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
  });

  it("sorts by first name descending and ascending", () => {
    setup({ bookings: makeBookings(3) });
    const order = () => screen.getAllByText(/Guest0\d\s+Kumar/).map((el) => el.textContent.trim().slice(0, 7));
    fireEvent.click(t("userlist-bookings-sort-first-name-icon-2"));
    expect(order()).toEqual(["Guest03", "Guest02", "Guest01"]);
    fireEvent.click(t("userlist-bookings-sort-first-name-icon"));
    expect(order()).toEqual(["Guest01", "Guest02", "Guest03"]);
  });

  it("sorts by amount descending", () => {
    setup({ bookings: makeBookings(3) });
    fireEvent.click(t("userlist-bookings-sort-amount-icon-2"));
    expect(screen.getAllByText(/^500\d$/).map((el) => el.textContent)).toEqual(["5002", "5001", "5000"]);
  });

  it("shows only filteredUsers when a search is active", () => {
    const all = makeBookings(3);
    setup({ bookings: all, props: { search: "Guest02", filteredUsers: [all[1]] } });
    expect(screen.getByText(/Guest02\s+Kumar/)).toBeInTheDocument();
    expect(screen.queryByText(/Guest01\s/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Guest03\s/)).not.toBeInTheDocument();
  });

  it("shows the empty state when a search matches nothing", () => {
    setup({ props: { search: "zzz", filteredUsers: [] } });
    expect(screen.getByText("No Bookings available")).toBeInTheDocument();
  });

  it("clears the resetPage flag after resetting to page 1", () => {
    const setResetPage = vi.fn();
    setup({ bookings: makeBookings(12), props: { resetPage: true, setResetPage } });
    expect(setResetPage).toHaveBeenCalledWith(false);
  });
});

describe("UserlistBookings: row actions", () => {
  it("opens the actions menu and closes it when clicking outside", () => {
    setup();
    expect(screen.queryByText("Check In")).not.toBeInTheDocument();
    openDots(1);
    expect(screen.getByText("Check In")).toBeInTheDocument();
    expect(screen.getByText("Edit")).toBeInTheDocument();
    expect(screen.getByText("Delete")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText("Check In")).not.toBeInTheDocument();
  });

  it("hands the booking to the check-in (assign bed) modal", () => {
    setup();
    openDots(2);
    fireEvent.click(t("userlist-bookings-check-in-action-2"));
    const stub = t("assign-booking-stub");
    expect(stub).toHaveAttribute("data-modal-type", "true");
    expect(stub).toHaveTextContent("Guest02");
  });

  it("does not start check-in when customerBookingAddPermission blocks it", () => {
    setup({ props: { customerBookingAddPermission: true } });
    openDots(2);
    fireEvent.click(t("userlist-bookings-check-in-action-2"));
    expect(t("assign-booking-stub")).toHaveAttribute("data-modal-type", "false");
  });

  it("opens the edit modal prefilled with the booking", () => {
    setup();
    openDots(2);
    fireEvent.click(t("userlist-bookings-edit-action-2"));
    expect(screen.getByText("Edit Booking")).toBeInTheDocument();
    expect(t("userlist-bookings-first-name-input")).toHaveValue("Guest02");
    expect(t("userlist-bookings-last-name-input")).toHaveValue("Kumar");
    expect(t("userlist-bookings-mobile-number-input")).toHaveValue("9876541001");
    expect(t("userlist-bookings-email-id-input")).toHaveValue("guest2@example.com");
    expect(t("userlist-bookings-booking-amount-input")).toHaveValue("5001");
  });

  it("blocks Save with 'No Changes Detected' when nothing was edited", () => {
    const { store } = setup();
    openDots(2);
    fireEvent.click(t("userlist-bookings-edit-action-2"));
    fireEvent.click(t("userlist-bookings-save-changes-btn"));
    expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    expect(sent(store, "ADD_BOOKING")).toHaveLength(0);
  });

  it("validates the mobile number before saving", () => {
    const { store } = setup();
    openDots(2);
    fireEvent.click(t("userlist-bookings-edit-action-2"));
    fireEvent.change(t("userlist-bookings-mobile-number-input"), { target: { value: "12345" } });
    fireEvent.click(t("userlist-bookings-save-changes-btn"));
    expect(screen.getAllByText("Please Enter Valid Mobile Number").length).toBeGreaterThan(0);
    expect(sent(store, "ADD_BOOKING")).toHaveLength(0);
  });

  it("dispatches ADD_BOOKING with the edited values", () => {
    const { store } = setup();
    openDots(2);
    fireEvent.click(t("userlist-bookings-edit-action-2"));
    fireEvent.change(t("userlist-bookings-first-name-input"), { target: { value: "Renamed" } });
    fireEvent.click(t("userlist-bookings-save-changes-btn"));
    const [action] = sent(store, "ADD_BOOKING");
    expect(action).toBeTruthy();
    expect(action.payload).toMatchObject({
      f_name: "Renamed",
      l_name: "Kumar",
      id: 2,
      hostel_id: "h1",
      mob_no: "919876541001",
      joining_date: "2026-03-05",
      booking_date: "2026-02-01",
    });
  });

  it("ignores digits typed into the first name field", () => {
    setup();
    openDots(2);
    fireEvent.click(t("userlist-bookings-edit-action-2"));
    fireEvent.change(t("userlist-bookings-first-name-input"), { target: { value: "Ab12" } });
    expect(t("userlist-bookings-first-name-input")).toHaveValue("Guest02");
  });

  it("closes the edit modal from the close icon", async () => {
    setup();
    openDots(1);
    fireEvent.click(t("userlist-bookings-edit-action-1"));
    fireEvent.click(t("userlist-bookings-close-form-icon"));
    await waitFor(() => expect(screen.queryByText("Edit Booking")).not.toBeInTheDocument());
  });
});

describe("UserlistBookings: delete flow", () => {
  it("asks for confirmation, can cancel, then dispatches DELETE_BOOKING_CUSTOMER", () => {
    const { store } = setup();
    openDots(3);
    fireEvent.click(t("userlist-bookings-delete-action-3"));
    expect(screen.getByText("Delete Booking?")).toBeInTheDocument();

    fireEvent.click(t("userlist-bookings-cancel-btn"));
    expect(sent(store, "DELETE_BOOKING_CUSTOMER")).toHaveLength(0);

    openDots(3);
    fireEvent.click(t("userlist-bookings-delete-action-3"));
    fireEvent.click(t("userlist-bookings-delete-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETE_BOOKING_CUSTOMER", payload: { id: 3 } });
  });

  it("refreshes the list once the delete succeeds", () => {
    const { store } = setup({ booking: { statusCodeForDeleteBooking: 200 } });
    expect(screen.queryByText("Delete Booking?")).not.toBeInTheDocument();
    expect(sent(store, "GET_BOOKING_LIST").length).toBeGreaterThanOrEqual(2);
  });
});

describe("UserlistBookings: permission gating", () => {
  it("shows Permission Denied instead of the list when staff cannot view bookings", () => {
    setup({ props: { customerrolePermission: staffRole({ per_view: 0 }) } });
    expect(screen.getByText("Permission Denied")).toBeInTheDocument();
    expect(screen.queryByText(/Guest01/)).not.toBeInTheDocument();
  });

  it("shows the list for staff with view permission", () => {
    setup({ props: { customerrolePermission: staffRole() } });
    expect(screen.getByText(/Guest01\s+Kumar/)).toBeInTheDocument();
    expect(screen.queryByText("Permission Denied")).not.toBeInTheDocument();
  });

  it("does not open the delete dialog for staff without delete permission", () => {
    const { store } = setup({ props: { customerrolePermission: staffRole({ per_delete: 0 }) } });
    openDots(1);
    fireEvent.click(t("userlist-bookings-delete-action-1"));
    expect(screen.queryByText("Delete Booking?")).not.toBeInTheDocument();
    expect(sent(store, "DELETE_BOOKING_CUSTOMER")).toHaveLength(0);
  });

  it("blocks delete for admins when the plan is inactive", () => {
    setup({ planStatus: 0 });
    openDots(1);
    fireEvent.click(t("userlist-bookings-delete-action-1"));
    expect(screen.queryByText("Delete Booking?")).not.toBeInTheDocument();
  });

  // The Edit action is styled as disabled and its click is ignored without edit permission.
  it("does not open the edit modal for staff without edit permission", () => {
    setup({ props: { customerrolePermission: staffRole({ per_edit: 0 }) } });
    openDots(1);
    const edit = t("userlist-bookings-edit-action-1");
    expect(edit).toHaveStyle({ opacity: "0.5" });
    fireEvent.click(edit);
    expect(screen.queryByText("Edit Booking")).not.toBeInTheDocument();
  });
});
