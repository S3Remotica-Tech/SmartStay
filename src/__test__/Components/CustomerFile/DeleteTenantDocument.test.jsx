/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteTenantDocument from "../../../Pages/CustomerFile/DeleteTenantDocument";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, users = {}) =>
  renderWithStore(
    <DeleteTenantDocument showDeleteDoc handleDeleteDocumentClose={vi.fn()} showDocumentId="d1" {...props} />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        UsersList: { customerdetails: { customerId: "c1" }, ...users },
      },
    },
  );

describe("DeleteTenantDocument", () => {
  it("renders nothing when hidden", () => {
    setup({ showDeleteDoc: false });
    expect(screen.queryByText("Delete Document")).not.toBeInTheDocument();
  });

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Delete Document")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete this uploaded document?")).toBeInTheDocument();
  });

  it("cancels", () => {
    const close = vi.fn();
    setup({ handleDeleteDocumentClose: close });
    fireEvent.click(screen.getByTestId("delete-tenant-document-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("dispatches the delete action", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-tenant-document-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETETENANTDOCUMENT",
      payload: { hostelId: "h1", customerId: "c1", documentId: "d1" },
    });
  });

  it("refreshes details and closes on 204", () => {
    const close = vi.fn();
    const { store } = setup({ handleDeleteDocumentClose: close }, { tenantDocumentDeleteStatusCode: 204 });
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c1" } });
    expect(close).toHaveBeenCalled();
  });
});
