/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import GenerationComplete from "../../../../Pages/Bills/ReviewAndGenerate/GenerationComplete";

const setup = (props = {}) => {
  const onDone = vi.fn();
  const utils = render(
    <GenerationComplete
      generatedCount={4}
      totalAmount={125000}
      billingPeriod="05/09/2026"
      onDone={onDone}
      {...props}
    />,
  );
  return { ...utils, onDone };
};

const tid = (id) => screen.getByTestId(id);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("GenerationComplete", () => {
  it("shows the success heading, count and formatted total", () => {
    setup();
    expect(screen.getByText("Generation Complete")).toBeInTheDocument();
    expect(screen.getByText("Invoices Generated Successfully")).toBeInTheDocument();
    expect(screen.getByText("Invoices generated").nextSibling).toHaveTextContent("4");
    expect(screen.getByText("₹1,25,000")).toBeInTheDocument();
  });

  it("formats a DD/MM/YYYY billing period as the short month", () => {
    setup();
    expect(screen.getByText("Billing cycle for Sep 2026 has been processed.")).toBeInTheDocument();
  });

  it("shows a non DD/MM/YYYY period as given", () => {
    setup({ billingPeriod: "2026-09" });
    expect(screen.getByText("Billing cycle for 2026-09 has been processed.")).toBeInTheDocument();
  });

  it("an empty period leaves a blank month", () => {
    setup({ billingPeriod: "" });
    expect(screen.getByText("Billing cycle for has been processed.")).toBeInTheDocument();
  });

  it("a missing total shows ₹0", () => {
    setup({ totalAmount: undefined });
    expect(screen.getByText("₹0")).toBeInTheDocument();
  });

  it.each(["generation-complete-done-btn", "generation-complete-done-btn-2"])(
    "%s calls onDone",
    (id) => {
      const { onDone } = setup();
      fireEvent.click(tid(id));
      expect(onDone).toHaveBeenCalledTimes(1);
    },
  );

  it("ignores onReviewRemaining (no Review Remaining button)", () => {
    // Suspicious: the drawer passes onReviewRemaining but this component
    // neither declares nor renders it.
    const onReviewRemaining = vi.fn();
    setup({ onReviewRemaining });
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.queryByText(/review remaining/i)).not.toBeInTheDocument();
  });
});
