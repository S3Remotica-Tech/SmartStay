/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Works from "../../../Pages/Banking/Works";

describe("Banking Works", () => {
  it("shows the credit card help text", () => {
    render(<Works label="Credit-Payment" />);
    expect(screen.getByText("How Credit Card Payment Works?")).toBeInTheDocument();
    expect(screen.getByText(/record a payment made towards your credit card bill/)).toBeInTheDocument();
  });

  it.each([
    ["Vendor-Payment", "How Vendor Payment Works?"],
    ["Tenant-Payment", "How Tenant Payment Works?"],
  ])("shows the title for %s", (label, title) => {
    render(<Works label={label} />);
    expect(screen.getByText(title)).toBeInTheDocument();
  });

  it("renders nothing for an unknown or missing label", () => {
    const { container, rerender } = render(<Works label="Other" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Works />);
    expect(container).toBeEmptyDOMElement();
  });
});
