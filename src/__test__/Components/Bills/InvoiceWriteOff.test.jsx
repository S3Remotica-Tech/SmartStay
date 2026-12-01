/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, render } from "@testing-library/react";
import WriteOffForm from "../../../Pages/Bills/InvoiceWriteOff";

describe("InvoiceWriteOff", () => {
  it("renders nothing when hidden", () => {
    render(<WriteOffForm WriteoffForm={false} handleCloseWriteOffForm={vi.fn()} />);
    expect(screen.queryByText("Write-off")).not.toBeInTheDocument();
  });

  it("shows the form with a disabled Coming Soon button", () => {
    render(<WriteOffForm WriteoffForm handleCloseWriteOffForm={vi.fn()} />);
    expect(screen.getByText("Write-off")).toBeInTheDocument();
    expect(
      screen.getByTestId("invoice-write-off-reason-write-off-note-textarea"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("invoice-write-off-coming-soon-btn")).toBeDisabled();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    render(<WriteOffForm WriteoffForm handleCloseWriteOffForm={close} />);
    fireEvent.click(screen.getByTestId("invoice-write-off-close-write-off-form-icon"));
    expect(close).toHaveBeenCalled();
  });
});
