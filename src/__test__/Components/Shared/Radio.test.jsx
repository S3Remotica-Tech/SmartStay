/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Radio from "../../../Utils/Radio";

describe("Radio", () => {
  it("renders label, name, value and test id", () => {
    render(<Radio data-testid="r" name="g" value="a" label="Option A" description="desc" />);
    const r = screen.getByTestId("r");
    expect(r).toHaveAttribute("type", "radio");
    expect(r).toHaveAttribute("name", "g");
    expect(r).toHaveAttribute("value", "a");
    expect(screen.getByText("Option A")).toBeInTheDocument();
    expect(screen.getByText("desc")).toBeInTheDocument();
  });

  it("reflects checked and fires onChange", () => {
    const onChange = vi.fn();
    const { rerender } = render(<Radio data-testid="r" checked={false} onChange={onChange} />);
    expect(screen.getByTestId("r")).not.toBeChecked();
    fireEvent.click(screen.getByTestId("r"));
    expect(onChange).toHaveBeenCalledTimes(1);
    rerender(<Radio data-testid="r" checked onChange={onChange} />);
    expect(screen.getByTestId("r")).toBeChecked();
  });

  it("supports disabled and error", () => {
    render(<Radio data-testid="r" disabled error />);
    expect(screen.getByTestId("r")).toBeDisabled();
    expect(screen.getByTestId("r")).toHaveAttribute("aria-invalid", "true");
  });
});
