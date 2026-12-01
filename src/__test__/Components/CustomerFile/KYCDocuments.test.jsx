/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import KYCDocuments from "../../../Pages/CustomerFile/KYCDocuments";
import { renderWithStore } from "../../testUtils";

const docs = [
  { documentId: "i1", url: "http://x/a.png", type: "IMAGE", canDelete: true },
  { documentId: "p1", url: "http://x/b.pdf", type: "PDF", canDelete: false },
];

const setup = (details = {}, documents = docs) =>
  renderWithStore(<KYCDocuments documents={documents} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      UsersList: { customerdetails: { customerId: "c1", ...details } },
    },
  });

describe("KYCDocuments", () => {
  it("renders no tiles for an empty list", () => {
    setup({}, []);
    expect(screen.queryByTestId("kycdocuments-icon-0")).not.toBeInTheDocument();
  });

  it("shows an eye for images and a download link for other types", () => {
    setup();
    expect(screen.getByTestId("kycdocuments-preview-img-icon-0")).toBeInTheDocument();
    expect(screen.getByTestId("kycdocuments-link-1")).toHaveAttribute("href", "http://x/b.pdf");
  });

  it("previews an image and closes the preview", () => {
    setup();
    fireEvent.click(screen.getByTestId("kycdocuments-preview-img-0"));
    expect(screen.getByAltText("Preview")).toHaveAttribute("src", "http://x/a.png");
    fireEvent.click(screen.getByTestId("kycdocuments-preview-img-btn"));
    expect(screen.queryByAltText("Preview")).not.toBeInTheDocument();
  });

  it("deletes a deletable document through the confirm dialog", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("kycdocuments-icon-0"));
    fireEvent.click(screen.getByTestId("delete-tenant-document-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETETENANTDOCUMENT",
      payload: { hostelId: "h1", customerId: "c1", documentId: "i1" },
    });
  });

  it("does not open the dialog for non-deletable documents", () => {
    setup();
    fireEvent.click(screen.getByTestId("kycdocuments-icon-1"));
    expect(screen.queryByText("Delete Document")).not.toBeInTheDocument();
  });

  it("does not open the dialog for cancelled stays", () => {
    setup({ hostelInfo: { currentStatus: "CANCELLED" } });
    fireEvent.click(screen.getByTestId("kycdocuments-icon-0"));
    expect(screen.queryByText("Delete Document")).not.toBeInTheDocument();
  });
});
