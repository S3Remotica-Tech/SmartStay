/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Badge from "../../../Utils/Badge";

describe("Badge", () => {
  it("renders children with default soft/default/md classes", () => {
    render(<Badge>Paid</Badge>);
    const el = screen.getByText("Paid");
    expect(el.className).toContain("bg-ink-100");
    expect(el.className).toContain("h-[24px]");
  });

  it("applies tone, variant and size", () => {
    render(<Badge tone="success" variant="solid" size="lg">Active</Badge>);
    const el = screen.getByText("Active");
    expect(el.className).toContain("bg-success-600");
    expect(el.className).toContain("h-[28px]");
  });

  it("adds outline border for outline variant", () => {
    render(<Badge tone="danger" variant="outline">Overdue</Badge>);
    expect(screen.getByText("Overdue").className).toContain("border-field-error");
    expect(screen.getByText("Overdue").className).toContain("bg-white");
  });

  it("falls back for unknown tone and shows icon and className", () => {
    render(
      <Badge tone="nope" size="xx" icon={<i data-testid="ic" />} className="extra">
        X
      </Badge>,
    );
    expect(screen.getByTestId("ic")).toBeInTheDocument();
    expect(screen.getByText("X").className).toContain("extra");
    expect(screen.getByText("X").className).toContain("bg-ink-100");
  });
});
