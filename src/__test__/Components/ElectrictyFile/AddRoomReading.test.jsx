/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

vi.mock("antd", async () => {
  const React = await import("react");
  const dayjs = (await import("dayjs")).default;
  const DatePicker = React.forwardRef(function DatePicker(props, ref) {
    return (
      <input
        ref={ref}
        data-testid={props["data-testid"]}
        value={props.value ? props.value.format("YYYY-MM-DD") : ""}
        onChange={(e) => props.onChange(e.target.value ? dayjs(e.target.value) : null)}
      />
    );
  });
  return { DatePicker };
});

import AddRoomReading from "../../../Pages/ElectrictyFile/AddRoomReading";
import { renderWithStore } from "../../testUtils";

const room = { roomId: "r1", floorId: "f1", roomName: "Room 101", floorName: "Ground", lastReading: 200 };

const setup = (props = {}, usersList = {}) =>
  renderWithStore(
    <AddRoomReading show handleClose={vi.fn()} selectedRowDetails={room} {...props} />,
    { preloadedState: { login: { selectedHostel_Id: "h1" }, UsersList: usersList } },
  );

const typeReading = (v) =>
  fireEvent.change(screen.getByTestId("add-room-reading-reading-input"), { target: { value: v } });
const pickDate = (v) =>
  fireEvent.change(screen.getByTestId("add-room-reading-reading-date"), { target: { value: v } });
const submit = () => fireEvent.click(screen.getByTestId("add-room-reading-submit-btn"));

describe("AddRoomReading", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2025-03-10T10:00:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("shows room, floor and last reading", () => {
    setup();
    expect(screen.getByText("Add Room Reading")).toBeInTheDocument();
    expect(screen.getByText("Room 101")).toBeInTheDocument();
    expect(screen.getByText("Ground")).toBeInTheDocument();
    expect(screen.getByText("200")).toBeInTheDocument();
  });

  it("validates required fields", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("Please enter reading")).toBeInTheDocument();
    expect(screen.getByText("Please select reading date")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "ADDROOMREADING")).toBeUndefined();
  });

  it("dispatches ADDROOMREADING with room and floor", () => {
    const { store } = setup();
    pickDate("2025-03-04");
    typeReading("250");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "ADDROOMREADING",
      payload: { hostelId: "h1", reading: "250", readingDate: "04-03-2025", roomId: "r1", floorId: "f1" },
    });
    expect(screen.getByTestId("add-room-reading-submit-btn")).toBeDisabled();
  });

  it("edit mode reports no changes, then dispatches an edit", () => {
    const edit = { readingId: "rd1", entryDate: "04/03/2025", currentReading: 220, roomName: "R", floorName: "F" };
    const { store } = setup({ editRoomReading: edit, selectedRowDetails: undefined });
    expect(screen.getByText("Edit Room Reading")).toBeInTheDocument();
    submit();
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
    typeReading("230");
    submit();
    expect(store.dispatched).toContainEqual({
      type: "EDITHOSTELREADING",
      payload: { hostelId: "h1", readingId: "rd1", reading: 230, entryDate: "04-03-2025" },
    });
  });

  it("shows the API error", () => {
    setup({}, { roomReadingError: "Invalid reading" });
    expect(screen.getByText("Invalid reading")).toBeInTheDocument();
  });

  it("closes from icon and cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("add-room-reading-close-icon"));
    fireEvent.click(screen.getByTestId("add-room-reading-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });
});
