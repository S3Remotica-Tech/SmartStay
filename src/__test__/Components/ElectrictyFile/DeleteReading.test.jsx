/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteReading from "../../../Pages/ElectrictyFile/DeleteReading";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, usersList = {}) =>
  renderWithStore(
    <DeleteReading show handleClose={vi.fn()} deleteDetails={{ readingId: "r1" }} {...props} />,
    { preloadedState: { login: { selectedHostel_Id: "h1" }, UsersList: usersList } },
  );

describe("DeleteReading", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Delete Reading")).not.toBeInTheDocument();
  });

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Delete Reading")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete the reading?")).toBeInTheDocument();
  });

  it("cancel closes and clears the error", () => {
    const close = vi.fn();
    const { store } = setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("delete-reading-cancel-btn"));
    expect(close).toHaveBeenCalled();
    expect(store.dispatched).toContainEqual({ type: "CLEAR_DELETE_ROOM_ERROR" });
  });

  it("dispatches DELETEREADING and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-reading-delete-confirm-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETEREADING",
      payload: { hostelId: "h1", readingId: "r1" },
    });
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
    expect(screen.getByTestId("delete-reading-delete-confirm-btn")).toBeDisabled();
  });

  it("falls back to deleteDetails.id", () => {
    const { store } = setup({ deleteDetails: { id: "x9" } });
    fireEvent.click(screen.getByTestId("delete-reading-delete-confirm-btn"));
    expect(store.dispatched[store.dispatched.length - 1].payload.readingId).toBe("x9");
  });

  it("does not dispatch without a reading id", () => {
    const { store } = setup({ deleteDetails: {} });
    fireEvent.click(screen.getByTestId("delete-reading-delete-confirm-btn"));
    expect(store.dispatched.find((a) => a.type === "DELETEREADING")).toBeUndefined();
  });

  it("clears the error from the store", () => {
    const { store } = setup({}, { deleteReadingError: "boom" });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_READING_ERROR" });
  });
});
