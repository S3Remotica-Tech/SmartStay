/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import GenerateAllInvoices from "../../../../Pages/Bills/ReviewAndGenerate/GenerateAllInvoices";

const items = [
  { invoiceId: 1, invoiceAmount: 5000 },
  { invoiceId: 2, invoiceAmount: "145000" },
  { invoiceId: 3 },
];

const setup = (props = {}) => {
  const onClose = vi.fn();
  const onConfirmGenerate = vi.fn();
  const utils = render(
    <GenerateAllInvoices
      items={items}
      onClose={onClose}
      onConfirmGenerate={onConfirmGenerate}
      {...props}
    />,
  );
  return { ...utils, onClose, onConfirmGenerate };
};

const tid = (id) => screen.getByTestId(id);

describe("GenerateAllInvoices", () => {
  it("shows the title, explanation, ready count and the summed total", () => {
    setup();
    expect(screen.getByText("Generate All Eligible Invoices?")).toBeInTheDocument();
    expect(screen.getByText(/SmartStay will generate all invoices that are currently ready/)).toBeInTheDocument();
    expect(screen.getByText("Ready to Generate").nextSibling).toHaveTextContent("3");
    // string amounts are coerced, missing amounts count as 0
    expect(screen.getByText("₹1,50,000")).toBeInTheDocument();
    expect(tid("generate-all-invoices-generate-invoices-btn")).toHaveTextContent("Generate 3 Invoices");
  });

  it("counts every item as ready (no status filtering)", () => {
    // Suspicious: the copy says review/excluded invoices are skipped, but the
    // count and total include every item passed in.
    setup({ items: [{ invoiceId: 1, invoiceAmount: 100, status: "EXCLUDED" }] });
    expect(screen.getByText("Ready to Generate").nextSibling).toHaveTextContent("1");
    expect(screen.getByText("₹100")).toBeInTheDocument();
  });

  it("empty list shows zero and the plural label", () => {
    setup({ items: [] });
    expect(screen.getByText("₹0")).toBeInTheDocument();
    expect(tid("generate-all-invoices-generate-invoices-btn")).toHaveTextContent("Generate 0 Invoices");
  });

  it("generate is disabled until the review checkbox is ticked", () => {
    const { onConfirmGenerate } = setup();
    const btn = tid("generate-all-invoices-generate-invoices-btn");
    expect(tid("generate-all-invoices-reviewed-invoice-checkbox")).not.toBeChecked();
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(onConfirmGenerate).not.toHaveBeenCalled();

    fireEvent.click(tid("generate-all-invoices-reviewed-invoice-checkbox"));
    expect(btn).not.toBeDisabled();
    fireEvent.click(btn);
    expect(onConfirmGenerate).toHaveBeenCalledTimes(1);
    expect(onConfirmGenerate).toHaveBeenCalledWith();
  });

  it("unticking disables generate again", () => {
    setup();
    const box = tid("generate-all-invoices-reviewed-invoice-checkbox");
    fireEvent.click(box);
    fireEvent.click(box);
    expect(tid("generate-all-invoices-generate-invoices-btn")).toBeDisabled();
  });

  it.each([
    "generate-all-invoices-close-btn",
    "generate-all-invoices-close-btn-2",
    "generate-all-invoices-cancel-btn",
  ])("%s calls onClose", (id) => {
    const { onClose, onConfirmGenerate } = setup();
    fireEvent.click(tid(id));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirmGenerate).not.toHaveBeenCalled();
  });
});
