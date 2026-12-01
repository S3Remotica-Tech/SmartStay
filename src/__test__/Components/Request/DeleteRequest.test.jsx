/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteRequest from "../../../Pages/Request/DeleteRequest";
import { renderWithStore } from "../../testUtils";

describe("DeleteRequest", () => {
  it("renders nothing when closed", () => {
    renderWithStore(<DeleteRequest open={false} onClose={vi.fn()} />);
    expect(screen.queryByText("Delete Request?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text when open", () => {
    renderWithStore(<DeleteRequest open onClose={vi.fn()} />);
    expect(screen.getByText("Delete Request?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete this request?")).toBeInTheDocument();
  });

  it("calls onClose from Cancel", () => {
    const onClose = vi.fn();
    renderWithStore(<DeleteRequest open onClose={onClose} />);
    fireEvent.click(screen.getByTestId("delete-request-cancel-btn"));
    expect(onClose).toHaveBeenCalled();
  });

  it("Delete dispatches nothing (not yet wired)", () => {
    const { store } = renderWithStore(<DeleteRequest open onClose={vi.fn()} />);
    fireEvent.click(screen.getByTestId("delete-request-confirm-delete-btn"));
    expect(store.dispatched).toHaveLength(0);
    expect(screen.getByTestId("delete-request-confirm-delete-btn")).toHaveTextContent("Delete");
  });
});
