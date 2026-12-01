/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

// Shared suite for the "This Month / Last Month ..." period dropdown that sits next to
// the chart on the Analytical* pages (open button + one button per period).
export function runPeriodDropdownSuite({ name, Component, prefix }) {
  describe(`${name} period dropdown`, () => {
    const options = ["Today", "This Week", "This Month", "Last Month", "Last 3 Months"];
    const setup = () =>
      renderWithStore(<Component />, {
        preloadedState: { login: { selectedHostel_Id: "h1" } },
      });
    const id = (suffix) => screen.getByTestId(`${prefix}-${suffix}`);
    const closed = () => expect(screen.queryByTestId(`${prefix}-selected-btn-Today`)).not.toBeInTheDocument();

    it("defaults to This Month and starts closed", () => {
      setup();
      expect(id("open-btn")).toHaveTextContent("This Month");
      closed();
    });

    it("lists every period and highlights the current one", () => {
      setup();
      fireEvent.click(id("open-btn"));
      options.forEach((o) => expect(id(`selected-btn-${o}`)).toHaveTextContent(o));
      expect(id("selected-btn-This Month").className).toContain("text-blue-600");
      expect(id("selected-btn-Today").className).toContain("text-gray-600");
    });

    it("picks a period, shows it on the button and closes", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("selected-btn-Last 3 Months"));
      expect(id("open-btn")).toHaveTextContent("Last 3 Months");
      closed();
    });

    it("keeps the new selection highlighted when reopened", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("selected-btn-Today"));
      fireEvent.click(id("open-btn"));
      expect(id("selected-btn-Today").className).toContain("text-blue-600");
      expect(id("selected-btn-This Month").className).toContain("text-gray-600");
    });

    it("closes when the button is clicked again", () => {
      setup();
      fireEvent.click(id("open-btn"));
      fireEvent.click(id("open-btn"));
      closed();
    });
  });
}

// Route each report in the switcher goes to, by its title.
export const ANALYTICAL_ROUTES = {
  "Month vs Month Revenue": "/reports/month-revenue/h1",
  "Collected vs Outstanding": "/reports/collected-outstanding/h1",
  "Vacant vs Occupied Beds": "/reports/vacant-occupied/h1",
  "Monthly Expense Trend": "/reports/expense-trend/h1",
  "Overdue Invoices Trend": "/reports/overdue-invoice-trend/h1",
  "Complaints Resolved": "/reports/complaints-resolved/h1",
};

// Shared suite for the title bar of the Analytical* chart pages: heading, back arrow
// and the report-switcher dropdown. `navigate` is the vi.fn() the test file wired into
// the mocked useNavigate. `others` lists the dropdown titles in the order the page
// shows them (the page's own report is not in its own dropdown).
export function runAnalyticalNavSuite({ name, Component, prefix, ownAction, title, others, navigate }) {
  describe(`${name} title bar`, () => {
    const setup = () =>
      renderWithStore(<Component />, {
        preloadedState: { login: { selectedHostel_Id: "h1" } },
      });
    const open = () => fireEvent.click(screen.getByTestId(`${prefix}-${ownAction}`));
    const item = (i) => screen.getByTestId(`${prefix}-navigate-register-action-${i}`);
    const anyItem = () => screen.queryByTestId(`${prefix}-navigate-register-action-0`);

    it("renders the page title", () => {
      setup();
      expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    });

    it("goes back to the analytical reports list for the selected hostel", () => {
      navigate.mockClear();
      setup();
      fireEvent.click(screen.getByTestId(`${prefix}-navigate-reports-icon`));
      expect(navigate).toHaveBeenCalledWith("/reports/h1", { state: { analytical: true } });
    });

    it("has the report switcher closed by default", () => {
      setup();
      expect(anyItem()).not.toBeInTheDocument();
    });

    it("opens the switcher and lists the other reports, not itself", () => {
      setup();
      open();
      others.forEach((t, i) => expect(item(i)).toHaveTextContent(t));
      expect(screen.getAllByTestId(new RegExp(`^${prefix}-navigate-register-action-`))).toHaveLength(
        others.length,
      );
      expect(others).not.toContain(title);
    });

    it("toggles closed when the title is clicked again", () => {
      setup();
      open();
      open();
      expect(anyItem()).not.toBeInTheDocument();
    });

    it("closes on a click outside the list", () => {
      setup();
      open();
      expect(anyItem()).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(anyItem()).not.toBeInTheDocument();
    });

    it("stays open on a click inside the list", () => {
      setup();
      open();
      fireEvent.mouseDown(item(0));
      expect(anyItem()).toBeInTheDocument();
    });

    others.forEach((t, i) => {
      it(`"${t}" navigates to ${ANALYTICAL_ROUTES[t]} and closes the list`, () => {
        navigate.mockClear();
        setup();
        open();
        fireEvent.click(item(i));
        expect(navigate).toHaveBeenCalledWith(ANALYTICAL_ROUTES[t]);
        expect(anyItem()).not.toBeInTheDocument();
      });
    });
  });
}
