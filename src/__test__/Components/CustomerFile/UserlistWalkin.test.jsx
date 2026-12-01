/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

vi.mock("../../../Pages/CustomerFile/Addbookingform", () => ({
  default: (p) => (
    <div data-testid="add-booking-stub" data-customer={p.userDetail?.customerId}>
      <button data-testid="add-booking-close" onClick={p.handleCloseAddBooking} />
    </div>
  ),
}));
vi.mock("../../../Pages/CustomerFile/DirectCheckin", () => ({
  default: (p) => (
    <div data-testid="direct-checkin-stub" data-customer={p.tenantDetails?.customerId}>
      <button data-testid="direct-checkin-close" onClick={p.handleClose} />
    </div>
  ),
}));

import UserlistWalkin from "../../../Pages/CustomerFile/UserlistWalkin";

const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };
const NONE = { canRead: false, canWrite: false, canUpdate: false, canDelete: false };

const walkIn = (over = {}) => ({
  customerId: "c1",
  fullName: "Asha Rao",
  emailId: "asha@example.com",
  mobile: "9876543210",
  ...over,
});

const setup = ({ list, users = {}, walkinFlags = ALL, tenantFlags = ALL, bookingFlags = ALL, booking = {}, hostel = "h1" } = {}) => {
  const roles = [
    { moduleName: "Walk in", ...walkinFlags },
    { moduleName: "Customers", ...tenantFlags },
    { moduleName: "Booking", ...bookingFlags },
  ];
  return renderWithStore(<UserlistWalkin />, {
    preloadedState: {
      login: { selectedHostel_Id: hostel },
      AssetList: { getPermissionRoleList: { rolesPermissionDetails: roles } },
      Booking: booking,
      UsersList: {
        hotelDetailsinPg: { isSubscriptionActive: true },
        ...(list ? { TenantList: list } : {}),
        ...users,
      },
    },
  });
};

const openMenu = (id = "c1") => fireEvent.click(screen.getByTestId(`userlist-walkin-dots-click-action-${id}`));

describe("UserlistWalkin", () => {
  it("loads the walk-in list on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "TENANT_LIST_SAGA",
      payload: { hostelId: "h1", purpose: "WALK_IN" },
    });
  });

  it("does not load without a selected hostel", () => {
    const { store } = setup({ hostel: "" });
    expect(store.dispatched.find((a) => a.type === "TENANT_LIST_SAGA")).toBeUndefined();
  });

  it("shows permission denied without walk-in read access", () => {
    setup({ list: [walkIn()], walkinFlags: NONE });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.queryByText("Asha Rao")).not.toBeInTheDocument();
  });

  it("does not show the empty state while the list is still loading", () => {
    setup();
    expect(screen.queryByText("No Walk-In found yet")).not.toBeInTheDocument();
  });

  it("shows the empty state for an empty list", () => {
    setup({ list: [] });
    expect(screen.getByText("No Walk-In found yet")).toBeInTheDocument();
  });

  it("shows the empty state when the server reports no data", () => {
    setup({ users: { NoDataWalkInCustomerStatusCode: 201 } });
    expect(screen.getByText("No Walk-In found yet")).toBeInTheDocument();
  });

  it("renders walk-in rows and acknowledges the list", () => {
    const { store } = setup({ list: [walkIn(), walkIn({ customerId: "c2", fullName: "Ben Kumar", emailId: "" })] });
    expect(screen.getAllByText("Asha Rao").length).toBeGreaterThan(0);
    expect(screen.getByText("AR")).toBeInTheDocument();
    expect(screen.getAllByText("asha@example.com").length).toBeGreaterThan(0);
    expect(screen.getAllByText("9876543210").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ben Kumar").length).toBeGreaterThan(0);
    expect(screen.getAllByText("N/A").length).toBeGreaterThan(0);
    expect(store.dispatched).toContainEqual({ type: "CLEAR_WALK_IN_STATUS_CODE" });
  });

  it("paginates large lists", () => {
    const many = Array.from({ length: 12 }, (_, i) => walkIn({ customerId: `c${i}`, fullName: `Person${i}` }));
    setup({ list: many });
    expect(screen.getAllByText("Person9").length).toBeGreaterThan(0);
    expect(screen.queryByText("Person10")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("pagination-list-change-page-btn-2"));
    expect(screen.getAllByText("Person10").length).toBeGreaterThan(0);
    expect(screen.queryByText("Person0")).not.toBeInTheDocument();
  });

  it("toggles the row action menu", () => {
    setup({ list: [walkIn()] });
    expect(screen.queryByTestId("userlist-walkin-check-in-action-c1")).not.toBeInTheDocument();
    openMenu();
    expect(screen.getByTestId("userlist-walkin-check-in-action-c1")).toBeInTheDocument();
    expect(screen.getByTestId("userlist-walkin-add-booking-action-c1")).toBeInTheDocument();
    expect(screen.getByTestId("userlist-walkin-delete-action-c1")).toBeInTheDocument();
    openMenu();
    expect(screen.queryByTestId("userlist-walkin-check-in-action-c1")).not.toBeInTheDocument();
  });

  it("opens direct check-in for the chosen customer", () => {
    setup({ list: [walkIn()] });
    openMenu();
    fireEvent.click(screen.getByTestId("userlist-walkin-check-in-action-c1"));
    expect(screen.getByTestId("direct-checkin-stub")).toHaveAttribute("data-customer", "c1");
    fireEvent.click(screen.getByTestId("direct-checkin-close"));
    expect(screen.queryByTestId("direct-checkin-stub")).not.toBeInTheDocument();
  });

  it("opens the add-booking form for the chosen customer and closes it", () => {
    setup({ list: [walkIn()] });
    openMenu();
    fireEvent.click(screen.getByTestId("userlist-walkin-add-booking-action-c1"));
    expect(screen.getByTestId("add-booking-stub")).toHaveAttribute("data-customer", "c1");
    fireEvent.click(screen.getByTestId("add-booking-close"));
    expect(screen.queryByTestId("add-booking-stub")).not.toBeInTheDocument();
  });

  it("blocks check-in and booking without write permission", () => {
    setup({ list: [walkIn()], tenantFlags: NONE, bookingFlags: NONE });
    openMenu();
    fireEvent.click(screen.getByTestId("userlist-walkin-check-in-action-c1"));
    openMenu(); // the click bubbles to the toggle and closes the menu
    fireEvent.click(screen.getByTestId("userlist-walkin-add-booking-action-c1"));
    expect(screen.queryByTestId("direct-checkin-stub")).not.toBeInTheDocument();
    expect(screen.queryByTestId("add-booking-stub")).not.toBeInTheDocument();
  });

  it("blocks delete without delete permission", () => {
    setup({ list: [walkIn()], walkinFlags: { ...ALL, canDelete: false } });
    openMenu();
    fireEvent.click(screen.getByTestId("userlist-walkin-delete-action-c1"));
    expect(screen.queryByText("Delete Tenant?")).not.toBeInTheDocument();
  });

  it("confirms and deletes a walk-in tenant", () => {
    const { store } = setup({ list: [walkIn()] });
    openMenu();
    fireEvent.click(screen.getByTestId("userlist-walkin-delete-action-c1"));
    expect(screen.getByText("Delete Tenant?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("userlist-walkin-delete-customer-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETECUSTOMER",
      payload: { customerId: "c1", hostelId: "h1" },
    });
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
    expect(screen.getByTestId("userlist-walkin-delete-customer-btn")).toBeDisabled();
  });

  it("cancels the delete dialog without deleting", async () => {
    const { store } = setup({ list: [walkIn()] });
    openMenu();
    fireEvent.click(screen.getByTestId("userlist-walkin-delete-action-c1"));
    fireEvent.click(screen.getByTestId("userlist-walkin-cancel-btn"));
    await waitFor(() => expect(screen.queryByText("Delete Tenant?")).not.toBeInTheDocument());
    expect(store.dispatched.find((a) => a.type === "DELETECUSTOMER")).toBeUndefined();
  });

  it("refreshes the list after a booking, delete or check-in succeeds", () => {
    const { store } = setup({
      list: [walkIn()],
      booking: { statusCodeForAddBooking: 200 },
      users: { deleteWalkInCustomerStatusCode: 200, statusCodeForDirectCheckInCustomer: 201 },
    });
    const reloads = store.dispatched.filter((a) => a.type === "TENANT_LIST_SAGA");
    expect(reloads.length).toBeGreaterThan(3);
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DIRECT_CHECK_IN_REDUCER" });
  });
});
