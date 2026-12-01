/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteFloor from "../../../Pages/PayingGuestFile/DeleteFloor";
import DeleteRoom from "../../../Pages/PayingGuestFile/DeleteRoom";
import DeleteBed from "../../../Pages/PayingGuestFile/DeleteBed";
import { renderWithStore } from "../../testUtils";

const baseState = { UsersList: {}, PgList: {} };

describe("DeleteFloor", () => {
  const setup = (props = {}, state = baseState) =>
    renderWithStore(
      <DeleteFloor show handleClose={vi.fn()} currentItem={{ floor_Id: 4, floor_Name: "Ground" }} {...props} />,
      { preloadedState: state },
    );

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Delete floor")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete the Ground?")).toBeInTheDocument();
  });

  it("closes and clears errors on Cancel", () => {
    const close = vi.fn();
    const { store } = setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("delete-floor-cancel-btn"));
    expect(close).toHaveBeenCalled();
    expect(store.dispatched).toContainEqual({ type: "CLEAR_DELETE_FLOOR_ERROR" });
  });

  it("dispatches DELETEFLOOR and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-floor-delete-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETEFLOOR", payload: { floor_Id: 4 } });
    expect(screen.getByTestId("delete-floor-delete-btn")).toBeDisabled();
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("does not dispatch without a floor id", () => {
    const { store } = setup({ currentItem: { floor_Name: "X" } });
    fireEvent.click(screen.getByTestId("delete-floor-delete-btn"));
    expect(store.dispatched.some((a) => a.type === "DELETEFLOOR")).toBe(false);
  });
});

describe("DeleteRoom", () => {
  const setup = (props = {}, state = baseState) =>
    renderWithStore(
      <DeleteRoom show handleClose={vi.fn()} deleteRoomDetails={{ Room_Id: 9 }} {...props} />,
      { preloadedState: state },
    );

  it("renders the prompt", () => {
    setup();
    expect(screen.getByText("Delete room")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete the room?")).toBeInTheDocument();
  });

  it("dispatches DELETEROOM with the room id and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-room-delete-room-confirm-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETEROOM", payload: { roomId: 9 } });
    expect(screen.getByTestId("delete-room-delete-room-confirm-btn")).toBeDisabled();
  });

  it("cancels via handleClose", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("delete-room-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("closes when the store reports a 200 delete", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { UsersList: {}, PgList: { statusCodeForDeleteRoom: 200 } });
    expect(close).toHaveBeenCalled();
  });
});

describe("DeleteBed", () => {
  const bedDetails = { bed: { id: 12 } };
  const setup = (props = {}, state = baseState) =>
    renderWithStore(
      <DeleteBed show handleClose={vi.fn()} deleteBedDetails={bedDetails} {...props} />,
      { preloadedState: state },
    );

  it("renders the prompt", () => {
    setup();
    expect(screen.getByText("Delete Bed ?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete the bed?")).toBeInTheDocument();
  });

  it("dispatches DELETEBED and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-bed-delete-bed-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETEBED", payload: { bedId: 12 } });
    expect(screen.getByTestId("delete-bed-delete-bed-btn")).toBeDisabled();
  });

  it("does not dispatch without a bed id", () => {
    const { store } = setup({ deleteBedDetails: { bed: {} } });
    fireEvent.click(screen.getByTestId("delete-bed-delete-bed-btn"));
    expect(store.dispatched.some((a) => a.type === "DELETEBED")).toBe(false);
  });

  it("cancels via handleClose", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("delete-bed-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("closes on a 204 success status", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { UsersList: {}, PgList: { statusCodeDeleteBed: 204 } });
    expect(close).toHaveBeenCalled();
  });
});
