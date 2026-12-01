/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import dayjs from "dayjs";
import BankTransactionRegister from "../../../Reports/BankTransactionRegister/BankTransactionRegister";
import { renderWithStore } from "../../testUtils";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

// antd RangePicker replaced by a read-only input with buttons that drive onChange,
// and data attributes that expose what disabledDate returns for a few dates.
vi.mock("antd", async () => {
  const React = await import("react");
  const dayjs = (await import("dayjs")).default;
  const RangePicker = ({ value, onChange, disabledDate, ...rest }) =>
    React.createElement(
      "div",
      null,
      React.createElement("input", {
        "data-testid": rest["data-testid"],
        readOnly: true,
        value: value ? `${value[0].format("YYYY-MM-DD")}|${value[1].format("YYYY-MM-DD")}` : "",
        "data-future-disabled": String(Boolean(disabledDate(dayjs().add(2, "day")))),
        "data-past-disabled": String(Boolean(disabledDate(dayjs("2000-01-01")))),
        "data-start-disabled": String(
          Boolean(disabledDate(value ? value[0] : dayjs("2000-01-01"))),
        ),
      }),
      React.createElement(
        "button",
        {
          type: "button",
          "data-testid": "pick-range",
          onClick: () => onChange([dayjs("2025-01-01"), dayjs("2025-01-31")]),
        },
        "pick",
      ),
      React.createElement(
        "button",
        { type: "button", "data-testid": "clear-range", onClick: () => onChange(null) },
        "clear",
      ),
    );
  return { DatePicker: { RangePicker } };
});

const setup = (over = {}) =>
  renderWithStore(<BankTransactionRegister />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, ...over },
  });

const id = (suffix) => screen.getByTestId(`bank-transaction-register-${suffix}`);
const openDropdown = () => fireEvent.click(id("bank-transaction-register-action"));

beforeEach(() => {
  navigate.mockClear();
});

describe("BankTransactionRegister", () => {
  it("renders the title, breadcrumb and action buttons", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Bank Transaction Register" })).toBeInTheDocument();
    expect(screen.getByText("Reports / Bank Transaction Register")).toBeInTheDocument();
    expect(id("filter-btn")).toBeInTheDocument();
    expect(id("export-btn")).toBeInTheDocument();
  });

  it("renders the summary cards", () => {
    setup();
    expect(screen.getByText("Total Credits")).toBeInTheDocument();
    expect(screen.getByText("Total Debits")).toBeInTheDocument();
    expect(screen.getByText("Net Balance")).toBeInTheDocument();
    expect(screen.getByText("Unmapped Transactions")).toBeInTheDocument();
    expect(screen.getByText("32000")).toBeInTheDocument();
    expect(screen.getByText("₹61,500")).toBeInTheDocument();
    expect(screen.getByText("↑ 12%")).toBeInTheDocument();
    expect(screen.getByText("↑ 8%")).toBeInTheDocument();
    // only the last two cards are clickable filters
    expect(screen.getAllByText("Click to filter")).toHaveLength(2);
  });

  it("renders the table headers and rows", () => {
    setup();
    ["date", "Reference", "Bank Acc", "Mode", "Description", "Credit", "Debit", "STATUS"].forEach(
      (h) => expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument(),
    );
    expect(screen.getAllByRole("row")).toHaveLength(3); // header + 2 rows
    expect(screen.getByText("INV-01-26-002")).toBeInTheDocument();
    expect(screen.getByText("ADV-003")).toBeInTheDocument();
    expect(screen.getByText("Wilson Calzoni")).toBeInTheDocument();
    expect(screen.getByText("₹ ₹9,300")).toBeInTheDocument();
  });

  it("goes back to the reports list for the selected hostel", () => {
    setup();
    fireEvent.click(id("navigate-reports-icon"));
    expect(navigate).toHaveBeenCalledWith("/reports/h1");
  });

  describe("date range", () => {
    it("defaults to the current month", () => {
      setup();
      expect(id("input")).toHaveValue(
        `${dayjs().startOf("month").format("YYYY-MM-DD")}|${dayjs().endOf("month").format("YYYY-MM-DD")}`,
      );
    });

    it("updates when a new range is picked", () => {
      setup();
      fireEvent.click(screen.getByTestId("pick-range"));
      expect(id("input")).toHaveValue("2025-01-01|2025-01-31");
    });

    it("clears when the range is cleared", () => {
      setup();
      fireEvent.click(screen.getByTestId("clear-range"));
      expect(id("input")).toHaveValue("");
    });

    it("disables future dates and dates before the range start", () => {
      setup();
      const input = id("input");
      expect(input).toHaveAttribute("data-future-disabled", "true");
      expect(input).toHaveAttribute("data-past-disabled", "true"); // before the month start
      expect(input).toHaveAttribute("data-start-disabled", "false"); // the range start itself stays selectable
    });

    it("only disables future dates once the range is cleared", () => {
      setup();
      fireEvent.click(screen.getByTestId("clear-range"));
      const input = id("input");
      expect(input).toHaveAttribute("data-future-disabled", "true");
      expect(input).toHaveAttribute("data-past-disabled", "false");
    });
  });

  describe("report switcher", () => {
    it("is closed by default", () => {
      setup();
      expect(screen.queryByText("Receipt Register")).not.toBeInTheDocument();
    });

    it("opens and lists the other reports (not itself)", () => {
      setup();
      openDropdown();
      [
        "Receipt Register",
        "Tenant Register",
        "Occupancy",
        "Expense Register",
        "Vendor Ledger",
        "Electricity Billing Register",
        "Complaint Register",
        "Request Register",
        "Final Settlement",
        "Invoice Register",
      ].forEach((t) => expect(screen.getByText(t)).toBeInTheDocument());
      expect(screen.getByTestId("bank-transaction-register-navigate-register-action-9")).toBeInTheDocument();
      expect(screen.queryByTestId("bank-transaction-register-navigate-register-action-10")).not.toBeInTheDocument();
    });

    it("toggles closed when the title is clicked again", () => {
      setup();
      openDropdown();
      openDropdown();
      expect(screen.queryByText("Receipt Register")).not.toBeInTheDocument();
    });

    it("closes on a click outside", () => {
      setup();
      openDropdown();
      expect(screen.getByText("Receipt Register")).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByText("Receipt Register")).not.toBeInTheDocument();
    });

    it("stays open on a click inside the list", () => {
      setup();
      openDropdown();
      fireEvent.mouseDown(screen.getByText("Receipt Register"));
      expect(screen.getByText("Receipt Register")).toBeInTheDocument();
    });

    it.each([
      [0, "/reports/receipt-register/h1"],
      [1, "/reports/tenant-register/h1"],
      [2, "/reports/occupancy-register/h1"],
      [3, "/reports/expense-register/h1"],
      [4, "/reports/vendor-register/h1"],
      [5, "/reports/electricity-billing-register/h1"],
      [6, "/reports/complaint-register/h1"],
      [7, "/reports/request-register/h1"],
      [8, "/reports/final-settlement-register/h1"],
      [9, "/reports/invoice-register/h1"],
    ])("item %i navigates to %s and closes the list", (index, path) => {
      setup();
      openDropdown();
      fireEvent.click(screen.getByTestId(`bank-transaction-register-navigate-register-action-${index}`));
      expect(navigate).toHaveBeenCalledWith(path);
      expect(screen.queryByText("Receipt Register")).not.toBeInTheDocument();
    });
  });

  describe("column settings panel", () => {
    const openPanel = () => fireEvent.click(id("open-icon"));

    it("is closed by default", () => {
      setup();
      expect(screen.queryByTestId("bank-transaction-register-search-input")).not.toBeInTheDocument();
    });

    it("opens from the settings icon with the column options", () => {
      setup();
      openPanel();
      expect(id("search-input")).toBeInTheDocument();
      ["Sharing", "Check-in Date", "Checkout date", "Stay Duration", "Room", "Bed", "Status", "Last Payment"].forEach(
        (label) => expect(screen.getByText(label)).toBeInTheDocument(),
      );
      expect(id("reset-btn")).toBeInTheDocument();
      expect(id("apply-filters-btn")).toBeInTheDocument();
    });

    it("pre-checks the default columns", () => {
      setup();
      openPanel();
      ["sharing", "checkin", "checkout", "room", "status", "payment"].forEach((key) =>
        expect(id(`checkbox-${key}`)).toBeChecked(),
      );
      expect(id("checkbox-stay")).not.toBeChecked();
      expect(id("checkbox-bed")).not.toBeChecked();
    });

    it("lets a column be toggled", () => {
      setup();
      openPanel();
      fireEvent.click(id("checkbox-bed"));
      expect(id("checkbox-bed")).toBeChecked();
      fireEvent.click(id("checkbox-room"));
      expect(id("checkbox-room")).not.toBeChecked();
    });

    it("accepts typing in the search box", () => {
      setup();
      openPanel();
      fireEvent.change(id("search-input"), { target: { value: "room" } });
      expect(id("search-input")).toHaveValue("room");
    });

    it("closes when the backdrop is clicked", () => {
      setup();
      openPanel();
      fireEvent.click(id("open-action"));
      expect(screen.queryByTestId("bank-transaction-register-search-input")).not.toBeInTheDocument();
    });

    it("closes when the settings icon is clicked again", () => {
      setup();
      openPanel();
      // backdrop covers the page in a browser; here the icon is still reachable
      fireEvent.click(id("open-icon"));
      expect(screen.queryByTestId("bank-transaction-register-search-input")).not.toBeInTheDocument();
    });
  });

  it("filter and export buttons are inert (do not navigate or throw)", () => {
    const { store } = setup();
    fireEvent.click(id("filter-btn"));
    fireEvent.click(id("export-btn"));
    expect(navigate).not.toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
  });
});
