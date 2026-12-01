/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import RecurringBillList from "../../../Pages/Recurring/RecurringBillList";
import { renderWithStore, permissionState } from "../../testUtils";

const item = {
  customerId: "c1",
  fullName: "Asha K",
  lastInvoiceNumber: "INV-9",
  lastInvoiceDate: "01 Jan 2026",
  nextInvoiceDate: "01 Feb 2026",
  invoiceAmount: 1234567,
};

const setup = (props = {}, flags) =>
  renderWithStore(
    <table>
      <tbody>
        <RecurringBillList
          item={item}
          handleDeleteRecurringbills={vi.fn()}
          onToggle={vi.fn()}
          checked={false}
          billrolePermission={{}}
          {...props}
        />
      </tbody>
    </table>,
    { preloadedState: permissionState("Recurring bills", flags) },
  );

describe("RecurringBillList", () => {
  it("renders the row with formatted amount", () => {
    setup();
    expect(screen.getByText("Asha K")).toBeInTheDocument();
    expect(screen.getByText("INV-9")).toBeInTheDocument();
    expect(screen.getByText("₹12,34,567")).toBeInTheDocument();
  });

  it("falls back to dashes and zero amount", () => {
    setup({ item: { customerId: "c2", fullName: "Zed" } });
    expect(screen.getAllByText("-")).toHaveLength(3);
    expect(screen.getByText("₹0")).toBeInTheDocument();
  });

  it("opens the menu and the delete confirmation when permitted", () => {
    setup();
    fireEvent.click(screen.getByTestId("recurring-bill-list-show-dots-action-c1"));
    fireEvent.click(screen.getByTestId("recurring-bill-list-delete-action-c1"));
    expect(screen.getByText("Delete Recurring Bill?")).toBeInTheDocument();
    // delete button is disabled ("Coming Soon")
    expect(screen.getByTestId("recurring-bill-list-coming-soon-btn")).toBeDisabled();
  });

  it("cancel closes the confirmation", async () => {
    setup();
    fireEvent.click(screen.getByTestId("recurring-bill-list-show-dots-action-c1"));
    fireEvent.click(screen.getByTestId("recurring-bill-list-delete-action-c1"));
    fireEvent.click(screen.getByTestId("recurring-bill-list-cancel-btn"));
    await vi.waitFor(() =>
      expect(screen.queryByText("Delete Recurring Bill?")).not.toBeInTheDocument(),
    );
  });

  it("blocks delete without the delete permission", () => {
    setup({}, { canRead: true, canWrite: true, canUpdate: true, canDelete: false });
    fireEvent.click(screen.getByTestId("recurring-bill-list-show-dots-action-c1"));
    fireEvent.click(screen.getByTestId("recurring-bill-list-delete-action-c1"));
    expect(screen.queryByText("Delete Recurring Bill?")).not.toBeInTheDocument();
  });
});
