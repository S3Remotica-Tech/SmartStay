/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AddFloor from "../../../Pages/PayingGuestFile/AddFloor";
import AddRoom from "../../../Pages/PayingGuestFile/AddRoom";
import AddBed from "../../../Pages/PayingGuestFile/AddBed";
import { renderWithStore } from "../../testUtils";

const baseState = { UsersList: {}, PgList: {}, createAccount: {} };
const type = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });

describe("AddFloor", () => {
  const setup = (props = {}, state = baseState) =>
    renderWithStore(<AddFloor show handleClose={vi.fn()} hostelFloor="h1" {...props} />, {
      preloadedState: state,
    });

  it("shows Add Floor title and validates empty name", () => {
    const { store } = setup();
    expect(screen.getByRole("button", { name: "Add Floor" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("add-floor-create-floor-btn"));
    expect(screen.getByText("Please Enter a Valid Floor Name or No")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "CREATEFLOOR")).toBe(false);
  });

  it("dispatches CREATEFLOOR and shows loading", () => {
    const { store } = setup();
    type("add-floor-floor-name-or-no-input", "First");
    fireEvent.click(screen.getByTestId("add-floor-create-floor-btn"));
    expect(store.dispatched).toContainEqual({
      type: "CREATEFLOOR",
      payload: { hostelId: "h1", floorName: "First" },
    });
    expect(screen.getByTestId("add-floor-create-floor-btn")).toBeDisabled();
  });

  it("edit mode prefills, detects no changes, then dispatches UPDATEFLOOR", () => {
    const { store } = setup({ updateFloor: true, editFloor: { floorName: "Old", floor_Id: 3 } });
    expect(screen.getByText("Edit Floor")).toBeInTheDocument();
    expect(screen.getByTestId("add-floor-floor-name-or-no-input")).toHaveValue("Old");
    fireEvent.click(screen.getByTestId("add-floor-create-floor-btn"));
    expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    type("add-floor-floor-name-or-no-input", "New");
    fireEvent.click(screen.getByTestId("add-floor-create-floor-btn"));
    expect(store.dispatched).toContainEqual({
      type: "UPDATEFLOOR",
      payload: { floorName: "New", isActive: true, id: 3 },
    });
  });

  it("shows the already-exists error from the store and closes via the icon", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { ...baseState, UsersList: { alreadyFloorHere: "Floor already exists" } });
    expect(screen.getByText("Floor already exists")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("add-floor-close-icon"));
    expect(close).toHaveBeenCalled();
  });
});

describe("AddRoom", () => {
  const setup = (props = {}, state = baseState) =>
    renderWithStore(
      <AddRoom show handleClose={vi.fn()} hostelDetails={{ floor_Id: 2, hostel_Id: 5 }} {...props} />,
      { preloadedState: state },
    );

  it("clears stale errors on mount and validates empty name", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "CLEAR_ALREADY_ROOM_ERROR" });
    fireEvent.click(screen.getByTestId("pg-add-room-submit"));
    expect(screen.getByText("Please Enter a Room No or Name")).toBeInTheDocument();
  });

  it("dispatches CREATEROOM with stringified ids", () => {
    const { store } = setup();
    type("pg-room-name-input", "101");
    fireEvent.click(screen.getByTestId("pg-add-room-submit"));
    expect(store.dispatched).toContainEqual({
      type: "CREATEROOM",
      payload: { hostelId: "5", floorId: "2", roomName: "101" },
    });
    expect(screen.getByTestId("pg-add-room-submit")).toBeDisabled();
  });

  it("shows a floor error when no floor is selected", () => {
    setup({ hostelDetails: {} });
    type("pg-room-name-input", "101");
    fireEvent.click(screen.getByTestId("pg-add-room-submit"));
    expect(screen.getByText("Please Select Floor")).toBeInTheDocument();
  });

  it("edit mode: no-change message then UPDATEROOM", () => {
    const { store } = setup({
      editRoom: { Room_Name: "A1", room_Id: 8, floor_Id: 2, hostel_Id: 5 },
    });
    expect(screen.getAllByText("Edit Room")).toHaveLength(2);
    expect(screen.getByTestId("pg-room-name-input")).toHaveValue("A1");
    fireEvent.click(screen.getByTestId("pg-add-room-submit"));
    expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    type("pg-room-name-input", "A2");
    fireEvent.click(screen.getByTestId("pg-add-room-submit"));
    expect(store.dispatched).toContainEqual({
      type: "UPDATEROOM",
      payload: { hostelId: "5", roomName: "A2", isActive: true, roomId: 8 },
    });
  });

  it("strips leading whitespace and shows the store error", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { ...baseState, PgList: { alreadyRoomHere: "Room exists" } });
    type("pg-room-name-input", "  12");
    expect(screen.getByTestId("pg-room-name-input")).toHaveValue("12");
    expect(screen.getByText("Room exists")).toBeInTheDocument();
  });

  it("closes via the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("pg-add-room-close"));
    expect(close).toHaveBeenCalled();
  });
});

describe("AddBed", () => {
  const item = { item: { hostel_Id: 5 }, Room_Id: 7 };
  const setup = (props = {}, state = baseState) => {
    const setShowBed = vi.fn();
    const r = renderWithStore(<AddBed show setShowBed={setShowBed} currentItem={item} {...props} />, {
      preloadedState: state,
    });
    return { ...r, setShowBed };
  };

  it("validates bed name and amount", () => {
    setup();
    fireEvent.click(screen.getByTestId("pg-add-bed-submit"));
    expect(screen.getByText("Please Enter a Valid Bed Number")).toBeInTheDocument();
    expect(screen.getByText("Please Enter a Valid Amount")).toBeInTheDocument();
  });

  it("only accepts digits in amount", () => {
    setup();
    type("pg-bed-amount-input", "12a");
    expect(screen.getByTestId("pg-bed-amount-input")).toHaveValue("");
    type("pg-bed-amount-input", "1200");
    expect(screen.getByTestId("pg-bed-amount-input")).toHaveValue("1200");
  });

  it("dispatches CREATEBED", () => {
    const { store } = setup();
    type("pg-bed-name-input", "B1");
    type("pg-bed-amount-input", "4000");
    fireEvent.click(screen.getByTestId("pg-add-bed-submit"));
    expect(store.dispatched).toContainEqual({
      type: "CREATEBED",
      payload: { hostelId: 5, roomId: 7, bedName: "B1", amount: "4000" },
    });
    expect(screen.getByTestId("pg-add-bed-submit")).toBeDisabled();
  });

  it("edit mode prefills, reports no changes, then UPDATEBED", () => {
    const { store } = setup({
      editBedMode: true,
      isOccupied: { bedId: 3, bedName: "B1", rentAmount: 4000 },
    });
    expect(screen.getByText("Edit bed")).toBeInTheDocument();
    expect(screen.getByTestId("pg-bed-name-input")).toHaveValue("B1");
    fireEvent.click(screen.getByTestId("pg-add-bed-submit"));
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
    type("pg-bed-amount-input", "5000");
    fireEvent.click(screen.getByTestId("pg-add-bed-submit"));
    expect(store.dispatched).toContainEqual({
      type: "UPDATEBED",
      payload: { bedName: "B1", isActive: true, amount: "5000", bedId: 3 },
    });
  });

  it("closes and clears the already-bed error; shows store error", () => {
    const { store, setShowBed } = setup({}, { ...baseState, PgList: { alreadyBedAvailable: "Bed taken" } });
    expect(screen.getByText("Bed taken")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("pg-add-bed-close"));
    expect(setShowBed).toHaveBeenCalledWith(false);
    expect(store.dispatched).toContainEqual({ type: "CLEAR_ALREADY_BED" });
  });
});
