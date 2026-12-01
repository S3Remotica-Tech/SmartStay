/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ConfirmDialog from "../../../Utils/ConfirmDialog";

describe("ConfirmDialog", () => {
  it("renders nothing when closed", () => {
    render(<ConfirmDialog open={false} title="T" />);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("shows title, message and default labels", () => {
    render(<ConfirmDialog open title="Remove?" message="Sure?" />);
    expect(screen.getByText("Remove?")).toBeInTheDocument();
    expect(screen.getByText("Sure?")).toBeInTheDocument();
    expect(screen.getByTestId("confirm-dialog-confirm-btn")).toHaveTextContent("Delete");
    expect(screen.getByTestId("confirm-dialog-cancel-btn")).toHaveTextContent("Cancel");
  });

  it("fires onConfirm and onCancel", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="T" onConfirm={onConfirm} onCancel={onCancel} />);
    fireEvent.click(screen.getByTestId("confirm-dialog-confirm-btn"));
    fireEvent.click(screen.getByTestId("confirm-dialog-cancel-btn"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("disables both buttons while loading", () => {
    render(<ConfirmDialog open title="T" loading />);
    expect(screen.getByTestId("confirm-dialog-confirm-btn")).toBeDisabled();
    expect(screen.getByTestId("confirm-dialog-cancel-btn")).toBeDisabled();
  });
});
