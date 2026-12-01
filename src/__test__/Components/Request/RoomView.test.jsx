/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import RoomView from "../../../Pages/Request/RoomView";
import { renderWithStore } from "../../testUtils";

vi.mock("../../../Pages/Request/BedView", () => ({
  default: ({ room }) => <div>beds of {room.name}</div>,
}));

const setup = (props = {}, PgList = {}) =>
  renderWithStore(<RoomView floorID={3} hostel_Id="h1" {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, PgList },
  });

describe("RoomView", () => {
  it("requests the rooms for the floor", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({
      type: "GETALLROOMSLIST",
      payload: { floor_Id: 3 },
    });
  });

  it("does not request without a floor", () => {
    const { store } = setup({ floorID: undefined });
    expect(store.dispatched).toHaveLength(0);
  });

  it("shows the empty state when there are no rooms", () => {
    setup();
    expect(screen.getByText(/No Room found yet/)).toBeInTheDocument();
  });

  it("renders a card per room once the rooms load", () => {
    const { store } = setup(
      {},
      {
        getAllRoomSuccessStatus: 200,
        roomsList: [
          { id: 1, name: "G001" },
          { id: 2, name: "G002" },
        ],
      },
    );
    expect(screen.getByText("beds of G001")).toBeInTheDocument();
    expect(screen.getByText("beds of G002")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_GET_ALL_ROOMS_STATUS_CODE" });
  });
});
