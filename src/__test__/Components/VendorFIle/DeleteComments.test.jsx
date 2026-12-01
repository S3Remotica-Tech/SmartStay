/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteComments from "../../../Pages/VendorFIle/DeleteComments";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, ComplianceList = {}) =>
  renderWithStore(<DeleteComments open onClose={vi.fn()} selectedCommentId="c1" {...props} />, {
    preloadedState: { ComplianceList },
  });

describe("DeleteComments", () => {
  it("renders nothing when closed", () => {
    setup({ open: false });
    expect(screen.queryByText("Delete Comment?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text", () => {
    setup();
    expect(screen.getByText("Delete Comment?")).toBeInTheDocument();
  });

  it("closes from Cancel", () => {
    const onClose = vi.fn();
    setup({ onClose });
    fireEvent.click(screen.getByTestId("delete-comments-cancel-btn"));
    expect(onClose).toHaveBeenCalled();
  });

  it("dispatches the delete saga and shows Deleting...", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-comments-confirm-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETE_VENDOR_COMMENTS_SAGA",
      payload: { commentId: "c1" },
    });
    expect(screen.getByTestId("delete-comments-confirm-delete-btn")).toBeDisabled();
    expect(screen.getByTestId("delete-comments-confirm-delete-btn")).toHaveTextContent("Deleting...");
  });

  it("does nothing without a selected comment", () => {
    const { store } = setup({ selectedCommentId: undefined });
    fireEvent.click(screen.getByTestId("delete-comments-confirm-delete-btn"));
    expect(store.dispatched).toHaveLength(0);
  });
});
