/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";

const navigateMock = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("../../../Pages/CustomerFile/UserListCheckoutForm", () => ({
  default: () => <div data-testid="checkout-form-stub" />,
}));
vi.mock("../../../Pages/CustomerFile/CheckoutProfile", () => ({
  default: () => <div data-testid="checkout-profile-stub" />,
}));
vi.mock("../../../Pages/CustomerFile/DueCustomerConfirmCheckout", () => ({
  default: (p) => <button data-testid="due-confirm-stub" onClick={p.handleClose} />,
}));

import CheckOut from "../../../Pages/CustomerFile/UserlistCheckout";

const person = (over = {}) => ({
  customerId: "c1",
  fullName: "Asha Rao",
  countryCode: "91",
  mobile: "9876543210",
  floorName: "F1",
  roomName: "R1",
  bedName: "B1",
  checkoutDate: "15/03/2024",
  currentStatus: "NOTICE",
  ...over,
});

const setup = ({ list, users = {}, canRead = true, hostel = "h1" } = {}) => {
  const perm = permissionState("Checkout", { canRead });
  return renderWithStore(<CheckOut />, {
    preloadedState: {
      login: { selectedHostel_Id: hostel },
      AssetList: perm.AssetList,
      UsersList: {
        ...perm.UsersList,
        ...(list
          ? { GetCheckOutCustomerStatusCode: 200, CheckOutCustomerList: { checkoutCustomers: list } }
          : {}),
        ...users,
      },
    },
  });
};

beforeEach(() => {
  navigateMock.mockClear();
});

describe("UserlistCheckout", () => {
  it("loads the checkout list and available customers for the hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "CHECKOUTCUSTOMERLIST", payload: { hostelId: "h1" } });
    expect(store.dispatched).toContainEqual({
      type: "AVAILABLECHECKOUTCUSTOMER",
      payload: { hostel_id: "h1" },
    });
  });

  it("does not load without a selected hostel", () => {
    const { store } = setup({ hostel: "" });
    expect(store.dispatched.find((a) => a.type === "CHECKOUTCUSTOMERLIST")).toBeUndefined();
    expect(store.dispatched.find((a) => a.type === "AVAILABLECHECKOUTCUSTOMER")).toBeUndefined();
  });

  it("shows permission denied without read access", () => {
    setup({ list: [person()], canRead: false });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.queryByText("Asha Rao")).not.toBeInTheDocument();
  });

  it("shows the empty state when there is nothing to check out", () => {
    setup({ list: [] });
    expect(screen.getByText("No Checkout found yet")).toBeInTheDocument();
  });

  it("shows the empty state when the server reports no data", () => {
    const { store } = setup({ users: { checkoutcustomeEmpty: 201 } });
    expect(screen.getByText("No Checkout found yet")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "CHECKOUTCUSTOMERLIST")).toBeDefined();
  });

  it("renders checkout rows from the store", () => {
    setup({ list: [person(), person({ customerId: "c2", fullName: "Ben Kumar", floorName: "", roomName: "", bedName: "", checkoutDate: "" })] });
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText("AR")).toBeInTheDocument();
    expect(screen.getAllByText("+91 9876543210", { exact: false })).toHaveLength(2);
    expect(screen.getByText("15/03/2024")).toBeInTheDocument();
    expect(screen.getAllByText("NOTICE")).toHaveLength(2);
    expect(screen.getByText("Ben Kumar")).toBeInTheDocument();
    expect(screen.getByText("N/A")).toBeInTheDocument();
    expect(screen.getAllByText("_")).toHaveLength(3);
  });

  it("ignores a non-array checkout list", () => {
    setup({ list: { not: "an array" } });
    // No rows and no crash (the empty message is not shown either, since an object has no length).
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("paginates large lists", () => {
    const many = Array.from({ length: 12 }, (_, i) => person({ customerId: `c${i}`, fullName: `Person${i}` }));
    setup({ list: many });
    expect(screen.getByText("Person9")).toBeInTheDocument();
    expect(screen.queryByText("Person10")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("pagination-list-change-page-btn-2"));
    expect(screen.getByText("Person10")).toBeInTheDocument();
    expect(screen.queryByText("Person0")).not.toBeInTheDocument();
  });

  it("opens the checkout details page for a row and hides the table", () => {
    const { store } = setup({ list: [person()] });
    fireEvent.click(screen.getByTestId("userlist-checkout-customer-profile-page-action-c1"));
    expect(navigateMock).toHaveBeenCalledWith("/tenant/checkout/details/c1");
    expect(store.dispatched).toContainEqual({ type: "SET_CHECKOUT_PROFILE", payload: false });
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c1" } });
    expect(screen.queryByText("Asha Rao")).not.toBeInTheDocument();
  });

  it("shows the due-customer confirmation when the server asks for it", () => {
    const { store } = setup({ list: [person()], users: { statusCodegetConfirmCheckout: 200 } });
    expect(screen.getByTestId("due-confirm-stub")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("due-confirm-stub"));
    expect(screen.queryByTestId("due-confirm-stub")).not.toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "CHECKOUTCUSTOMERLIST")).toBeDefined();
  });

  it("refreshes the list after a confirmed checkout", () => {
    const { store } = setup({ list: [person()], users: { statusCodeAddConfirmCheckout: 200 } });
    const calls = store.dispatched.filter((a) => a.type === "CHECKOUTCUSTOMERLIST");
    expect(calls.length).toBeGreaterThan(1);
    expect(screen.queryByTestId("due-confirm-stub")).not.toBeInTheDocument();
  });

  it("clears the access restriction error", () => {
    vi.useFakeTimers();
    try {
      const { store } = setup({ users: { accessRestrictionError: true } });
      vi.advanceTimersByTime(150);
      expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    } finally {
      vi.useRealTimers();
    }
  });
});
