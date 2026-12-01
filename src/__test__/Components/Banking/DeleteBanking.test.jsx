/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteBanking from "../../../Pages/Banking/DeleteBanking";
import { renderWithStore } from "../../testUtils";

const baseState = {
  login: { selectedHostel_Id: "h1" },
  bankingDetails: {},
};

const setup = (props = {}, state = baseState) =>
  renderWithStore(
    <DeleteBanking
      deleteShow
      handleCloseDelete={vi.fn()}
      deleteBankId="b1"
      {...props}
    />,
    { preloadedState: state },
  );

describe("DeleteBanking", () => {
  it("renders nothing when deleteShow is false", () => {
    setup({ deleteShow: false });
    expect(screen.queryByText("Delete Banking?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text and both buttons", () => {
    setup();
    expect(screen.getByText("Delete Banking?")).toBeInTheDocument();
    expect(screen.getByTestId("delete-banking-cancel-btn")).toBeInTheDocument();
    expect(screen.getByTestId("delete-banking-delete-bank-btn")).toHaveTextContent("Delete");
  });

  it("calls handleCloseDelete on Cancel", () => {
    const close = vi.fn();
    setup({ handleCloseDelete: close });
    fireEvent.click(screen.getByTestId("delete-banking-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("dispatches the delete saga with bank and hostel id and shows the loading state", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-banking-delete-bank-btn"));
    expect(store.dispatched).toEqual([
      { type: "REMOVE_DELETE_V2_BANKING_ERROR" },
      { type: "DELETE_V2_BANKING_SAGA", payload: { bankId: "b1", hostelId: "h1" } },
    ]);
    const btn = screen.getByTestId("delete-banking-delete-bank-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Deleting...");
  });

  it("does not dispatch the saga without a hostel id", () => {
    const { store } = setup({}, { login: {}, bankingDetails: {} });
    fireEvent.click(screen.getByTestId("delete-banking-delete-bank-btn"));
    expect(store.dispatched.some((a) => a.type === "DELETE_V2_BANKING_SAGA")).toBe(false);
  });

  it("closes the dialog when the store reports a 204 success", () => {
    const close = vi.fn();
    setup({ handleCloseDelete: close }, {
      ...baseState,
      bankingDetails: { deleteBankingSuccess: 204 },
    });
    expect(close).toHaveBeenCalled();
  });
});
