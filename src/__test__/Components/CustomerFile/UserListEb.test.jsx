/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import UserEb from "../../../Pages/CustomerFile/UserListEb";
import { renderWithStore, permissionState } from "../../testUtils";

const setup = (users = {}, { canRead = true, id = "c1" } = {}) => {
  const perm = permissionState("Electricity", { canRead });
  return renderWithStore(<UserEb id={id} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      AssetList: perm.AssetList,
      UsersList: { ...perm.UsersList, ...users },
    },
  });
};

describe("UserEb (tenant electricity tab)", () => {
  it("loads the tenant readings on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "GETPARTICULARCUSTOMERREADING",
      payload: { hostelId: "h1", customerId: "c1" },
    });
  });

  it("does not load without a customer id", () => {
    const { store } = setup({}, { id: null });
    expect(store.dispatched.find((a) => a.type === "GETPARTICULARCUSTOMERREADING")).toBeUndefined();
  });

  it("shows permission denied without read access", () => {
    setup({}, { canRead: false });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
  });

  it("shows the empty state with no readings", () => {
    setup();
    expect(screen.getByText("No Electricity found yet")).toBeInTheDocument();
  });

  it("renders readings once loaded and clears the reducer", () => {
    setup({
      getParticularCustomerReadingStatus: 200,
      getParticularCustomerReadingList: {
        floorName: "F1",
        roomName: "R1",
        bedName: "B1",
        electricityHistory: [
          { startDate: "01/03/2024", endDate: "31/03/2024", consumption: 42, amount: 420 },
        ],
      },
    });
    expect(screen.getByText("March 2024")).toBeInTheDocument();
    expect(screen.getByText("F1")).toBeInTheDocument();
    expect(screen.getByText("R1")).toBeInTheDocument();
    expect(screen.getByText("B1")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("420")).toBeInTheDocument();
    expect(screen.getByText("Total units")).toBeInTheDocument();
  });
});
