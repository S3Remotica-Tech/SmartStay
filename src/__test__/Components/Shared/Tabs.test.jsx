/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Tabs from "../../../Utils/Tabs";

const tabs = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Gamma", disabled: true },
];

describe("Tabs", () => {
  it("renders tabs and marks the selected one", () => {
    render(<Tabs data-testid="t" tabs={tabs} value="b" />);
    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.getByTestId("t-b")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("t-a")).toHaveAttribute("aria-selected", "false");
  });

  it("calls onChange with the tab value", () => {
    const onChange = vi.fn();
    render(<Tabs data-testid="t" tabs={tabs} value="a" onChange={onChange} />);
    fireEvent.click(screen.getByText("Beta"));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("disables tabs flagged disabled", () => {
    const onChange = vi.fn();
    render(<Tabs data-testid="t" tabs={tabs} value="a" onChange={onChange} />);
    fireEvent.click(screen.getByTestId("t-c"));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId("t-c")).toBeDisabled();
  });

  it("supports secondary variant and fill, and works without onChange", () => {
    render(<Tabs data-testid="t" tabs={tabs} value="a" variant="secondary" fill />);
    expect(screen.getByRole("tablist").className).toContain("w-full");
    expect(screen.getByRole("tablist").className).toContain("border-b-[1px]");
    fireEvent.click(screen.getByText("Beta"));
  });

  it("omits per-tab test ids when no data-testid is given", () => {
    render(<Tabs tabs={tabs} value="a" />);
    expect(screen.getByText("Alpha")).not.toHaveAttribute("data-testid");
  });
});
