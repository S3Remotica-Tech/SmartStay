/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import AmountInput from "../../../Utils/AmountInput";

describe("AmountInput", () => {
  it("renders the rupee prefix, value and decimal keypad", () => {
    render(<AmountInput data-testid="amt" value="1200" onChange={() => {}} />);
    const input = screen.getByTestId("amt");
    expect(input).toHaveValue("1200");
    expect(input).toHaveAttribute("inputmode", "decimal");
    expect(input).toHaveAttribute("placeholder", "0");
    expect(screen.getByText("₹")).toBeInTheDocument();
  });

  it("calls onChange when typing", () => {
    const onChange = vi.fn();
    render(<AmountInput data-testid="amt" value="" onChange={onChange} />);
    fireEvent.change(screen.getByTestId("amt"), { target: { value: "55" } });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("flags error and disabled states", () => {
    render(<AmountInput data-testid="amt" value="" onChange={() => {}} hasError disabled />);
    const input = screen.getByTestId("amt");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toBeDisabled();
  });

  it("renders children and treats null value as empty", () => {
    render(
      <AmountInput data-testid="amt" value={null} onChange={() => {}} ariaLabel="Rent">
        <span>suffix</span>
      </AmountInput>,
    );
    expect(screen.getByLabelText("Rent")).toHaveValue("");
    expect(screen.getByText("suffix")).toBeInTheDocument();
  });
});
