/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

// Shared suite for the "Coming Soon" register placeholders. `navigate` is the
// vi.fn() the test file wired into the mocked useNavigate.
export function runComingSoonSuite({ name, Component, prefix, title, breadcrumb, ownEntry, navigate }) {
  describe(name, () => {
    const setup = () =>
      renderWithStore(<Component />, {
        preloadedState: { login: { selectedHostel_Id: "h1" } },
      });
    const open = () => fireEvent.click(screen.getByTestId(`${prefix}-${ownEntry}-action`));

    it("renders the title, breadcrumb and coming soon placeholder", () => {
      setup();
      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(screen.getByText(breadcrumb)).toBeInTheDocument();
      expect(screen.getByText("Coming Soon")).toBeInTheDocument();
      expect(screen.getByTestId(`${prefix}-filter-btn`)).toBeInTheDocument();
      expect(screen.getByTestId(`${prefix}-export-btn`)).toBeInTheDocument();
    });

    it("shows the default current-month range in the date picker", () => {
      setup();
      expect(screen.getByTestId(`${prefix}-input`).value).toMatch(
        /^01\/\d{2}\/\d{4} - \d{2}\/\d{2}\/\d{4}$/,
      );
    });

    it("navigates back to the reports page", () => {
      navigate.mockClear();
      setup();
      fireEvent.click(screen.getByTestId(`${prefix}-navigate-reports-icon`));
      expect(navigate).toHaveBeenCalledWith("/reports/h1");
    });

    it("opens the register dropdown and navigates to another register", () => {
      navigate.mockClear();
      setup();
      expect(screen.queryByTestId(`${prefix}-navigate-register-action-0`)).not.toBeInTheDocument();
      open();
      expect(screen.getAllByTestId(new RegExp(`^${prefix}-navigate-register-action-`))).toHaveLength(10);
      fireEvent.click(screen.getByText("Tenant Register"));
      expect(navigate).toHaveBeenCalledWith("/reports/tenant-register/h1");
      expect(screen.queryByTestId(`${prefix}-navigate-register-action-0`)).not.toBeInTheDocument();
    });

    it("routes Receipt and Invoice registers from the dropdown", () => {
      navigate.mockClear();
      setup();
      open();
      fireEvent.click(screen.getByText("Receipt Register"));
      expect(navigate).toHaveBeenLastCalledWith("/reports/receipt-register/h1");
      open();
      fireEvent.click(screen.getByText("Invoice Register"));
      expect(navigate).toHaveBeenLastCalledWith("/reports/invoice-register/h1");
    });

    it("closes the dropdown on an outside click", () => {
      setup();
      open();
      expect(screen.getByText("Tenant Register")).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByText("Tenant Register")).not.toBeInTheDocument();
    });
  });
}
