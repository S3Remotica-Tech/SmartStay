/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithStore } from "../../../testUtils";
import SingleInvoiceGenerate from "../../../../Pages/Bills/ReviewAndGenerate/SingleInvoiceGenerate";

const items = [
  { invoiceId: 101, invoiceAmount: 5000 },
  { invoiceId: 102, invoiceAmount: "2500" },
  { invoiceId: 103, amount: 700 },
  { invoiceId: 104 },
];

const state = {
  InvoiceList: {
    getReviewGenerateRecurringbill: {
      billingStartDate: "01/09/2026",
      billingEndDate: "30/09/2026",
    },
  },
};

const setup = (props = {}, preloadedState = state) => {
  const onClose = vi.fn();
  const onConfirmGenerate = vi.fn();
  const utils = renderWithStore(
    <SingleInvoiceGenerate
      selectedIds={[101]}
      items={items}
      onClose={onClose}
      onConfirmGenerate={onConfirmGenerate}
      {...props}
    />,
    { preloadedState },
  );
  return { ...utils, onClose, onConfirmGenerate };
};

const tid = (id) => screen.getByTestId(id);
const genBtn = () => tid("single-invoice-generate-generate-invoice-btn");
const review = () => fireEvent.click(tid("single-invoice-generate-reviewed-invoice-checkbox"));

describe("SingleInvoiceGenerate", () => {
  it("one selection: singular title/button, counts, total and billing period", () => {
    setup();
    expect(screen.getByText("Generate 1 Invoice?")).toBeInTheDocument();
    expect(genBtn()).toHaveTextContent(/^Generate 1 Invoice$/);
    expect(screen.getByText("Selected invoices").nextSibling).toHaveTextContent("1");
    expect(screen.getByText("Ready to generate").nextSibling).toHaveTextContent("1");
    expect(screen.getByText("Total Amount").nextSibling).toHaveTextContent("₹5,000");
    expect(screen.getByText("Billing Period").nextSibling).toHaveTextContent("01/09/2026 – 30/09/2026");
  });

  it("several selections: plural labels, falls back to amount, missing amounts are 0", () => {
    setup({ selectedIds: [101, 102, 103, 104] });
    expect(screen.getByText("Generate 4 Invoices?")).toBeInTheDocument();
    expect(genBtn()).toHaveTextContent("Generate 4 Invoices");
    expect(screen.getByText("Selected invoices").nextSibling).toHaveTextContent("4");
    expect(screen.getByText("Total Amount").nextSibling).toHaveTextContent("₹8,200");
  });

  it("ids not in items count in the title but not in the summary, and are still sent", () => {
    // Suspicious: title/button use selectedIds.length while the summary uses
    // matched items; onConfirmGenerate receives the unmatched id too.
    const { onConfirmGenerate } = setup({ selectedIds: [101, 999] });
    expect(screen.getByText("Generate 2 Invoices?")).toBeInTheDocument();
    expect(screen.getByText("Selected invoices").nextSibling).toHaveTextContent("1");
    review();
    fireEvent.click(genBtn());
    expect(onConfirmGenerate).toHaveBeenCalledWith([101, 999]);
  });

  it("ids are matched strictly (string vs number does not match)", () => {
    setup({ selectedIds: ["101"] });
    expect(screen.getByText("Selected invoices").nextSibling).toHaveTextContent("0");
    expect(screen.getByText("Total Amount").nextSibling).toHaveTextContent("₹0");
  });

  it("billing period renders just the dash without store data", () => {
    setup({}, {});
    expect(screen.getByText("Billing Period").nextSibling).toHaveTextContent(/^–$/);
  });

  it("generate requires the review checkbox, then sends the selected ids", () => {
    const { onConfirmGenerate } = setup({ selectedIds: [101, 102] });
    expect(genBtn()).toBeDisabled();
    fireEvent.click(genBtn());
    expect(onConfirmGenerate).not.toHaveBeenCalled();
    review();
    expect(genBtn()).not.toBeDisabled();
    fireEvent.click(genBtn());
    expect(onConfirmGenerate).toHaveBeenCalledTimes(1);
    expect(onConfirmGenerate).toHaveBeenCalledWith([101, 102]);
  });

  it("with no selection the enabled button does nothing", () => {
    const { onConfirmGenerate } = setup({ selectedIds: [] });
    expect(screen.getByText("Generate 0 Invoice?")).toBeInTheDocument();
    review();
    expect(genBtn()).not.toBeDisabled();
    fireEvent.click(genBtn());
    expect(onConfirmGenerate).not.toHaveBeenCalled();
  });

  it.each([
    "single-invoice-generate-close-btn",
    "single-invoice-generate-close-btn-2",
    "single-invoice-generate-cancel-btn",
  ])("%s calls onClose", (id) => {
    const { onClose, onConfirmGenerate, store } = setup();
    fireEvent.click(tid(id));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirmGenerate).not.toHaveBeenCalled();
    expect(store.dispatched).toEqual([]);
  });
});
