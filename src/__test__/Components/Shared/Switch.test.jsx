/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Switch from "../../../Utils/Switch";

describe("Switch", () => {
  it("renders a switch role with label and description", () => {
    render(<Switch data-testid="sw" label="Notify" description="By email" />);
    expect(screen.getByRole("switch")).toBe(screen.getByTestId("sw"));
    expect(screen.getByText("Notify")).toBeInTheDocument();
    expect(screen.getByText("By email")).toBeInTheDocument();
  });

  it("reflects checked and fires onChange", () => {
    const onChange = vi.fn();
    render(<Switch data-testid="sw" checked onChange={onChange} />);
    expect(screen.getByTestId("sw")).toBeChecked();
    fireEvent.click(screen.getByTestId("sw"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("is disabled when disabled", () => {
    render(<Switch data-testid="sw" disabled onChange={() => {}} />);
    expect(screen.getByTestId("sw")).toBeDisabled();
  });

  it("falls back to md size for unknown size", () => {
    const { container } = render(<Switch size="huge" />);
    expect(container.innerHTML).toContain("h-[22px]");
  });
});
