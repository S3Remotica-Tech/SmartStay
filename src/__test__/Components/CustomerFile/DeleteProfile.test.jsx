/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteProfile from "../../../Pages/CustomerFile/DeleteProfile";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, users = {}) =>
  renderWithStore(<DeleteProfile show onCancel={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      UsersList: { customerdetails: { customerId: "c9" }, ...users },
    },
  });

describe("DeleteProfile", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the dialog text", () => {
    setup();
    expect(screen.getByText("Delete Photo?")).toBeInTheDocument();
  });

  it("cancels from Cancel and from the backdrop", () => {
    const onCancel = vi.fn();
    setup({ onCancel });
    fireEvent.click(screen.getByTestId("delete-profile-cancel-btn"));
    fireEvent.click(screen.getByTestId("delete-profile-action"));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("dispatches delete saga and shows loading; backdrop is then inert", () => {
    const onCancel = vi.fn();
    const { store } = setup({ onCancel });
    fireEvent.click(screen.getByTestId("delete-profile-confirm-btn"));
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_TENANT_PROFILE_PICTURE_ERROR" });
    expect(store.dispatched).toContainEqual({
      type: "DELETE_TENANT_PROFILE_PICTURE_SAGA",
      payload: { hostelId: "h1", customerId: "c9" },
    });
    expect(screen.getByTestId("delete-profile-confirm-btn")).toHaveTextContent("Deleting...");
    fireEvent.click(screen.getByTestId("delete-profile-action"));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("closes when the store reports success", () => {
    const onCancel = vi.fn();
    setup({ onCancel }, { deleteProfilePicSuccess: 200 });
    expect(onCancel).toHaveBeenCalled();
  });

  it("clears the error from the store", () => {
    const { store } = setup({}, { tenantProfileDeleteError: "boom" });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_TENANT_PROFILE_PICTURE_ERROR" });
  });
});
