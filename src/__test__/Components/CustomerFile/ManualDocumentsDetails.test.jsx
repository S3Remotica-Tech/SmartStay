/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ManualDocumentsDetails from "../../../Pages/CustomerFile/ManualDocumentsDetails";
import { renderWithStore } from "../../testUtils";

const docs = [
  { documentId: "i1", name: "photo", url: "http://x/p.png", type: "IMAGE" },
  { documentId: "p1", name: "file", url: "http://x/f.pdf", type: "PDF" },
];

const setup = (details = {}, documents = docs) =>
  renderWithStore(<ManualDocumentsDetails documents={documents} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      UsersList: { customerdetails: { customerId: "c1", ...details } },
    },
  });

describe("ManualDocumentsDetails", () => {
  it("renders nothing for an empty list", () => {
    setup({}, []);
    expect(screen.queryByAltText("photo")).not.toBeInTheDocument();
  });

  it("shows view icon for images and a download link for other types", () => {
    setup();
    expect(screen.getByTestId("manual-documents-details-preview-img-icon-i1")).toBeInTheDocument();
    expect(screen.queryByTestId("manual-documents-details-link-i1")).not.toBeInTheDocument();
    expect(screen.getByTestId("manual-documents-details-link-p1")).toHaveAttribute("href", "http://x/f.pdf");
  });

  it("opens and closes the image preview", () => {
    setup();
    fireEvent.click(screen.getByTestId("manual-documents-details-preview-img-icon-i1"));
    // the overlay is rendered once per document row inside the list
    expect(screen.getAllByAltText("Preview")[0]).toHaveAttribute("src", "http://x/p.png");
    fireEvent.click(screen.getByTestId("manual-documents-details-preview-img-btn-i1"));
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });

  it("opens the delete dialog and dispatches the delete", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("manual-documents-details-icon-p1"));
    expect(screen.getByText("Delete Document")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("delete-tenant-document-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETETENANTDOCUMENT",
      payload: { hostelId: "h1", customerId: "c1", documentId: "p1" },
    });
  });

  it("blocks deletion for vacated tenants", () => {
    setup({ customerCurrentStatus: "VACATED" });
    fireEvent.click(screen.getByTestId("manual-documents-details-icon-p1"));
    expect(screen.queryByText("Delete Document")).not.toBeInTheDocument();
  });
});
