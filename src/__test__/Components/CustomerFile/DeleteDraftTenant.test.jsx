/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteDraftTenant from "../../../Pages/CustomerFile/DeleteDraftTenant";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, users = {}) =>
  renderWithStore(<DeleteDraftTenant open onClose={vi.fn()} deleteTenantId="c1" {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, UsersList: users },
  });

describe("DeleteDraftTenant", () => {
  it("renders nothing when closed", () => {
    setup({ open: false });
    expect(screen.queryByText("Delete Draft Tenant?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Delete Draft Tenant?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete this tenant?")).toBeInTheDocument();
  });

  it("calls onClose from Cancel", () => {
    const onClose = vi.fn();
    setup({ onClose });
    fireEvent.click(screen.getByTestId("delete-draft-tenant-cancel-btn"));
    expect(onClose).toHaveBeenCalled();
  });

  it("dispatches the delete saga and shows the loading state", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-draft-tenant-confirm-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETE_DRAFT_TENANT_SAGA",
      payload: { customerId: "c1", hostelId: "h1" },
    });
    const btn = screen.getByTestId("delete-draft-tenant-confirm-delete-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Deleting...");
  });

  it("does nothing without a tenant id", () => {
    const { store } = setup({ deleteTenantId: undefined });
    fireEvent.click(screen.getByTestId("delete-draft-tenant-confirm-delete-btn"));
    expect(store.dispatched).toHaveLength(0);
  });
});
