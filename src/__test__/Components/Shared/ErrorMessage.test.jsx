/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ErrorMessage from "../../../Components/ErrorMessage";

describe("ErrorMessage", () => {
  it("renders nothing for empty message or empty array", () => {
    const { container, rerender } = render(<ErrorMessage message="" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<ErrorMessage message={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders a single message with error styling and default margin", () => {
    render(<ErrorMessage message="Required" />);
    const text = screen.getByText("Required");
    expect(text.className).toContain("text-field-error");
    expect(text.closest("div.w-fit").className).toContain("mt-1");
  });

  it("renders every message of an array", () => {
    render(<ErrorMessage message={["One", "Two"]} />);
    expect(screen.getByText("One")).toBeInTheDocument();
    expect(screen.getByText("Two")).toBeInTheDocument();
  });

  it("supports success and warning types and unknown type fallback", () => {
    const { rerender } = render(<ErrorMessage message="ok" type="success" />);
    expect(screen.getByText("ok").className).toContain("text-[#03A000]");
    rerender(<ErrorMessage message="warn" type="warning" />);
    expect(screen.getByText("warn").className).toContain("text-[#FF8C00]");
    rerender(<ErrorMessage message="bad" type="weird" />);
    expect(screen.getByText("bad").className).toContain("text-field-error");
  });

  it("overrides the top spacing via className", () => {
    render(<ErrorMessage message="x" className="mt-[6px]" />);
    expect(screen.getByText("x").closest("div.w-fit").className).toContain("mt-[6px]");
  });
});
