/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Preview from "../../../Pages/Settings/Agreement/Preview";
import { renderWithStore } from "../../testUtils";

describe("Agreement Preview", () => {
  it("renders the HTML content", () => {
    renderWithStore(<Preview handleClose={vi.fn()} content="<h1>Rental Terms</h1><p>Pay on time</p>" />);
    expect(screen.getByText("Preview Agreement")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Rental Terms" })).toBeInTheDocument();
    expect(screen.getByText("Pay on time")).toBeInTheDocument();
  });

  it("shows a placeholder without content", () => {
    renderWithStore(<Preview handleClose={vi.fn()} />);
    expect(screen.getByText("No agreement content available")).toBeInTheDocument();
  });

  it("calls handleClose from the back button", () => {
    const close = vi.fn();
    renderWithStore(<Preview handleClose={close} content="x" />);
    fireEvent.click(screen.getByTestId("preview-close-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("renders the export actions", () => {
    renderWithStore(<Preview handleClose={vi.fn()} content="x" />);
    expect(screen.getByTestId("preview-export-as-pdf-btn")).toBeInTheDocument();
    expect(screen.getByTestId("preview-disclose-btn")).toBeInTheDocument();
  });
});
