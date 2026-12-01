/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import UserListAmenities from "../../../Pages/CustomerFile/UserListAmenities";
import { renderWithStore, permissionState } from "../../testUtils";

const setup = (users = {}, { canRead = true, invoice = {}, createAccount = {} } = {}) => {
  const perm = permissionState("Amenities", { canRead });
  return renderWithStore(<UserListAmenities />, {
    preloadedState: {
      AssetList: perm.AssetList,
      createAccount,
      InvoiceList: invoice,
      UsersList: { ...perm.UsersList, ...users },
    },
  });
};

describe("UserListAmenities", () => {
  it("shows permission denied without read access", () => {
    setup({}, { canRead: false });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
  });

  it("shows the empty state", () => {
    setup({ customerdetails: { assignedAmenities: [] } });
    expect(screen.getByText("No amenities assigned")).toBeInTheDocument();
  });

  it("lists assigned amenities", () => {
    setup({
      customerdetails: {
        assignedAmenities: [
          { amenityId: "a1", amenityName: "wifi", amenityAmount: 200, endDate: "31/12/2030" },
          { amenityId: "a2", amenityName: "laundry", amenityAmount: 50, endDate: "30/11/2030" },
        ],
      },
    });
    expect(screen.getByText("wifi")).toBeInTheDocument();
    expect(screen.getByText("₹200/m")).toBeInTheDocument();
    expect(screen.getByText("Ending on 31/12/2030")).toBeInTheDocument();
    expect(screen.getByText("laundry")).toBeInTheDocument();
  });

  it("reloads the customer after a successful un-assign", () => {
    const { store } = setup(
      { customerdetails: { customerId: "c1" } },
      { invoice: { UnAssignAmenitiesSuccessStatusCode: 200 } },
    );
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c1" } });
  });

  it("clears the user-amenities error after a successful add", () => {
    const { store } = setup({ statusCustomerAddUser: 200 });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_ERROR_USER_AMENITIES" });
  });
});
