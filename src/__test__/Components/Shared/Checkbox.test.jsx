/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Checkbox from "../../../Utils/Checkbox";

describe("Checkbox", () => {
  it("renders label and description and forwards test id", () => {
    render(<Checkbox data-testid="cb" label="Accept" description="Terms" />);
    expect(screen.getByTestId("cb")).toHaveAttribute("type", "checkbox");
    expect(screen.getByText("Accept")).toBeInTheDocument();
    expect(screen.getByText("Terms")).toBeInTheDocument();
  });

  it("reflects checked and fires onChange", () => {
    const onChange = vi.fn();
    render(<Checkbox data-testid="cb" checked onChange={onChange} />);
    expect(screen.getByTestId("cb")).toBeChecked();
    fireEvent.click(screen.getByTestId("cb"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("sets indeterminate on the native input", () => {
    render(<Checkbox data-testid="cb" indeterminate onChange={() => {}} />);
    expect(screen.getByTestId("cb").indeterminate).toBe(true);
  });

  it("supports disabled and error", () => {
    render(<Checkbox data-testid="cb" disabled error onChange={() => {}} />);
    const cb = screen.getByTestId("cb");
    expect(cb).toBeDisabled();
    expect(cb).toHaveAttribute("aria-invalid", "true");
  });
});
