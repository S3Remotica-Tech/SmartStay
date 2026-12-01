/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, waitFor, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import LongStayRecurringModal from "../../../Pages/Settings/BillingRule/LongStay";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

// react-select (used only by the development-only late fee table) as a button list.
vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = ({ options = [], value, onChange }) =>
    React.createElement(
      "div",
      null,
      React.createElement("span", { "data-role": "value" }, value?.label || ""),
      options.map((o) =>
        React.createElement(
          "button",
          { key: o.value, type: "button", onClick: () => onChange(o) },
          o.label,
        ),
      ),
    );
  return { default: Select };
});

const settings = (over = {}) => ({
  billStartDate: 5,
  typeOfBilling: "Fixed",
  billDueDate: 10,
  gracePeriod: 3,
  noticePeriod: 30,
  reminderDays: [3, 5],
  billingModel: "Prepaid",
  ...over,
});

// The server's answers are played through TEST_PATCH after the page is open.
const setup = ({
  loaded,
  hostel = "h1",
  canModify = true,
  settingsSlice = {},
  createAccount = {},
} = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    {
      login: { selectedHostel_Id: hostel },
      UsersList: { hotelDetailsinPg: { canModifyBilling: canModify } },
      Settings: { ...(loaded ? { SettingsBillsGetRecurring: loaded } : {}), ...settingsSlice },
      createAccount,
    },
  );
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <LongStayRecurringModal />
      </MemoryRouter>
    </Provider>,
  );
  const patch = (slice, values) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: values });
    });
  return { store, dispatched, patch, ...utils };
};

const ofType = (list, type) => list.filter((a) => a.type === type);
const id = (suffix) => screen.getByTestId(`long-stay-${suffix}`);
const queryId = (suffix) => screen.queryByTestId(`long-stay-${suffix}`);
const pad = (n) => String(n).padStart(2, "0");
const SAGA = "SETTINGSADD_RECURRING";
const REMOVE_ERR = "REMOVE_BILLING_RULE_ERROR";

// Opening each picker and choosing a day.
const START = { open: "action", day: (d) => `billing-date-btn-${d}` };
const GRACE = { open: "open-grace-picker-action", day: (d) => `errors-btn-${d}` };
const DUE = { open: "open-due-picker-action", day: (d) => `due-days-btn-${d}` };
const REMINDER = { open: "action-2", day: (d) => `toggle-reminder-day-btn-${d}` };
const NOTICE = { open: "open-notice-picker-action", day: (d) => `notice-days-btn-${d}` };
const choose = (picker, day) => {
  fireEvent.click(id(picker.open));
  fireEvent.click(id(picker.day(day)));
};

beforeEach(() => {
  navigate.mockClear();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("LongStayRecurringModal", () => {
  describe("header", () => {
    it("renders the title and breadcrumb", () => {
      setup();
      expect(screen.getByText("Billing Rule", { selector: "label" })).toBeInTheDocument();
      expect(screen.getByText("Long Stay Recurring")).toBeInTheDocument();
    });

    it("goes back to the billing rules for the selected hostel", () => {
      const { dispatched } = setup();
      fireEvent.click(id("navigate-billing-rule-billing-icon"));
      expect(navigate).toHaveBeenCalledWith("/settings/h1/billing-rule");
      expect(ofType(dispatched, REMOVE_ERR).length).toBeGreaterThan(0);
    });

    it("goes back without a hostel id when none is selected", () => {
      setup({ hostel: "" });
      fireEvent.click(id("navigate-billing-rule-billing-icon"));
      expect(navigate).toHaveBeenCalledWith("/settings/billing-rule");
    });

    it("clears form errors when going back", () => {
      setup();
      fireEvent.click(id("save-configuration-btn"));
      expect(screen.getByText("Please select billing date of month")).toBeInTheDocument();
      fireEvent.click(id("navigate-billing-rule-billing-icon"));
      expect(screen.queryByText("Please select billing date of month")).not.toBeInTheDocument();
    });
  });

  describe("loading the saved rule", () => {
    it("asks for the saved rule for the selected hostel", () => {
      const { dispatched } = setup();
      expect(ofType(dispatched, "SETTINGS_GET_RECURRING")[0].payload).toEqual({ hostelId: "h1" });
    });

    it("does not ask without a hostel", () => {
      const { dispatched } = setup({ hostel: "" });
      expect(ofType(dispatched, "SETTINGS_GET_RECURRING")).toHaveLength(0);
    });

    it("clears billing errors when the page is left", () => {
      const { dispatched, unmount } = setup();
      dispatched.length = 0;
      unmount();
      expect(ofType(dispatched, REMOVE_ERR)).toHaveLength(1);
    });

    it("fills every field from the saved rule", () => {
      setup({ loaded: settings() });
      expect(id("how-rent-invoices-are-generated-radio")).toBeChecked();
      expect(id("billing-period-radio")).toBeChecked();
      expect(id("action")).toHaveTextContent("05");
      expect(id("open-grace-picker-action")).toHaveTextContent("03");
      expect(id("open-due-picker-action")).toHaveTextContent("10");
      expect(id("open-notice-picker-action")).toHaveTextContent("30");
      expect(id("action-2")).toHaveTextContent("03");
      expect(id("action-2")).toHaveTextContent("05");
    });

    it("reads a joining-date based, postpaid rule", () => {
      setup({ loaded: settings({ typeOfBilling: "Joining Date", billingModel: "Postpaid" }) });
      expect(id("how-rent-invoices-are-generated-radio-2")).toBeChecked();
      // joining-date based forces prepaid
      expect(id("billing-period-radio")).toBeChecked();
    });

    it("reads a postpaid fixed rule", () => {
      setup({ loaded: settings({ billingModel: "postpaid" }) });
      expect(id("billing-period-radio-2")).toBeChecked();
    });

    it("treats the saved type case-insensitively", () => {
      setup({ loaded: settings({ typeOfBilling: "  FIXED " }) });
      expect(id("how-rent-invoices-are-generated-radio")).toBeChecked();
    });

    it("starts empty when there is no saved rule", () => {
      setup();
      expect(id("action")).toHaveTextContent("Select Date");
      expect(id("open-grace-picker-action")).toHaveTextContent("Select Grace Period");
      expect(id("open-due-picker-action")).toHaveTextContent("Select Due Days");
      expect(id("open-notice-picker-action")).toHaveTextContent("Select Notice Days");
      expect(id("action-2")).toHaveTextContent("Select Reminder Days");
    });
  });

  describe("billing method", () => {
    it("shows both methods with Monthly Recurring selected by default", () => {
      setup();
      expect(screen.getByText("Monthly Recurring")).toBeInTheDocument();
      expect(screen.getByText("Tenant Joining Based")).toBeInTheDocument();
      expect(id("how-rent-invoices-are-generated-radio")).toBeChecked();
      expect(id("how-rent-invoices-are-generated-radio-2")).not.toBeChecked();
    });

    it("switches to Tenant Joining Based and back", () => {
      setup();
      fireEvent.click(id("tenant-joining-based-invoices-action"));
      expect(id("how-rent-invoices-are-generated-radio-2")).toBeChecked();
      fireEvent.click(id("monthly-recurring-its-action"));
      expect(id("how-rent-invoices-are-generated-radio")).toBeChecked();
    });

    it("clears billing errors when the method changes", () => {
      const { dispatched } = setup();
      dispatched.length = 0;
      fireEvent.click(id("tenant-joining-based-invoices-action"));
      expect(ofType(dispatched, REMOVE_ERR)).toHaveLength(1);
    });

    it("cannot be changed without billing permission", () => {
      setup({ canModify: false });
      fireEvent.click(id("tenant-joining-based-invoices-action"));
      expect(id("how-rent-invoices-are-generated-radio")).toBeChecked();
      expect(id("how-rent-invoices-are-generated-radio")).toBeDisabled();
      expect(id("how-rent-invoices-are-generated-radio-2")).toBeDisabled();
      expect(id("monthly-recurring-its-action").className).toContain("cursor-not-allowed");
    });

    describe("Tenant Joining Based", () => {
      const joining = () => fireEvent.click(id("tenant-joining-based-invoices-action"));

      it("explains that the cycle cannot be edited", () => {
        setup();
        joining();
        expect(screen.getByText(/This method doesn’t allow to edit/)).toBeInTheDocument();
      });

      it("hides the grace period section", () => {
        setup();
        expect(screen.getByText("Full Rent Grace Period")).toBeInTheDocument();
        joining();
        expect(screen.queryByText("Full Rent Grace Period")).not.toBeInTheDocument();
      });

      it("hides the fixed-cycle hints", () => {
        setup();
        expect(screen.getByText("Select a day between 1–28")).toBeInTheDocument();
        expect(screen.getByText("(Auto-calculated)")).toBeInTheDocument();
        expect(screen.getByText("Automatically calculated based on start date")).toBeInTheDocument();
        joining();
        expect(screen.queryByText("Select a day between 1–28")).not.toBeInTheDocument();
        expect(screen.queryByText("(Auto-calculated)")).not.toBeInTheDocument();
        expect(screen.queryByText("Automatically calculated based on start date")).not.toBeInTheDocument();
      });

      it("locks the start date picker", () => {
        setup();
        joining();
        fireEvent.click(id("action"));
        expect(queryId("billing-date-btn-1")).not.toBeInTheDocument();
        expect(id("action").className).toContain("cursor-not-allowed");
      });

      it("forces prepaid and locks both billing schedule options", () => {
        setup({ loaded: settings({ billingModel: "Postpaid" }) });
        expect(id("billing-period-radio-2")).toBeChecked();
        joining();
        expect(id("billing-period-radio")).toBeChecked();
        expect(id("billing-period-radio")).toBeDisabled();
        expect(id("billing-period-radio-2")).toBeDisabled();
        fireEvent.click(id("postpaid-invoices-will-generate-action"));
        expect(id("billing-period-radio")).toBeChecked();
      });
    });
  });

  describe("billing start date", () => {
    it("opens a 1 to 28 day picker", () => {
      setup();
      fireEvent.click(id("action"));
      expect(screen.getAllByTestId(/^long-stay-billing-date-btn-/)).toHaveLength(28);
      expect(queryId("billing-date-btn-29")).not.toBeInTheDocument();
    });

    it("picks a day, shows it padded and closes", () => {
      setup();
      choose(START, 7);
      expect(id("action")).toHaveTextContent("07");
      expect(queryId("billing-date-btn-7")).not.toBeInTheDocument();
    });

    it("highlights the chosen day when reopened", () => {
      setup();
      choose(START, 7);
      fireEvent.click(id("action"));
      expect(id("billing-date-btn-7").className).toContain("bg-blue-600");
      expect(id("billing-date-btn-8").className).not.toContain("bg-blue-600");
    });

    it("closes on a click outside", () => {
      setup();
      fireEvent.click(id("action"));
      fireEvent.mouseDown(document.body);
      expect(queryId("billing-date-btn-1")).not.toBeInTheDocument();
    });

    it("cannot be opened without billing permission", () => {
      setup({ canModify: false });
      fireEvent.click(id("action"));
      expect(queryId("billing-date-btn-1")).not.toBeInTheDocument();
    });

    it("clears the missing-date warning when a day is chosen", () => {
      setup();
      fireEvent.click(id("save-configuration-btn"));
      expect(screen.getByText("Please select billing date of month")).toBeInTheDocument();
      choose(START, 3);
      expect(screen.queryByText("Please select billing date of month")).not.toBeInTheDocument();
    });
  });

  describe("billing end date", () => {
    it("shows a dash until a start date is chosen", () => {
      setup();
      const box = screen.getByText("Billing End Date", { exact: false }).parentElement.querySelector(".bg-gray-100");
      expect(box).toHaveTextContent("—");
    });

    it("is the day before the start date", () => {
      setup();
      choose(START, 5);
      const box = screen.getByText("Billing End Date", { exact: false }).parentElement.querySelector(".bg-gray-100");
      expect(box).toHaveTextContent("04");
    });

    it("is the last day of the month when the start date is the 1st", () => {
      setup();
      choose(START, 1);
      const now = new Date();
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const box = screen.getByText("Billing End Date", { exact: false }).parentElement.querySelector(".bg-gray-100");
      expect(box).toHaveTextContent(pad(lastDay));
    });
  });

  describe("billing schedule", () => {
    it("starts as prepaid", () => {
      setup();
      expect(id("billing-period-radio")).toBeChecked();
      expect(screen.getByText("Invoices will generate at the start date of month")).toBeInTheDocument();
      expect(screen.getByText("Invoices will generate at the end date of month")).toBeInTheDocument();
    });

    it("switches to postpaid and back", () => {
      setup();
      fireEvent.click(id("postpaid-invoices-will-generate-action"));
      expect(id("billing-period-radio-2")).toBeChecked();
      fireEvent.click(id("prepaid-invoices-will-generate-action"));
      expect(id("billing-period-radio")).toBeChecked();
    });

    it("cannot be changed without billing permission", () => {
      setup({ canModify: false });
      fireEvent.click(id("postpaid-invoices-will-generate-action"));
      expect(id("billing-period-radio")).toBeChecked();
      expect(id("billing-period-radio")).toBeDisabled();
      expect(id("billing-period-radio-2")).toBeDisabled();
    });

    it("clears billing errors when changed", () => {
      const { dispatched } = setup();
      dispatched.length = 0;
      fireEvent.click(id("postpaid-invoices-will-generate-action"));
      expect(ofType(dispatched, REMOVE_ERR)).toHaveLength(1);
    });
  });

  describe("Save Configuration", () => {
    it("is enabled with billing permission and disabled without", () => {
      setup();
      expect(id("save-configuration-btn")).toBeEnabled();
    });

    it("is disabled without billing permission", () => {
      setup({ canModify: false });
      expect(id("save-configuration-btn")).toBeDisabled();
    });

    it("asks for a start date and does not save without one", () => {
      const { dispatched } = setup();
      fireEvent.click(id("save-configuration-btn"));
      expect(screen.getByText("Please select billing date of month")).toBeInTheDocument();
      expect(ofType(dispatched, SAGA)).toHaveLength(0);
    });

    it("saves the start date, method and schedule", () => {
      const { dispatched } = setup();
      choose(START, 5);
      fireEvent.click(id("postpaid-invoices-will-generate-action"));
      fireEvent.click(id("save-configuration-btn"));
      expect(ofType(dispatched, SAGA)[0].payload).toEqual({
        hostelId: "h1",
        startDate: 5,
        calculationType: "fixed",
        billingModel: "postpaid",
      });
    });

    it("saves a joining-date based rule", () => {
      const { dispatched } = setup({ loaded: settings({ typeOfBilling: "Joining" }) });
      fireEvent.click(id("save-configuration-btn"));
      expect(ofType(dispatched, SAGA)[0].payload).toMatchObject({
        calculationType: "joining_date_based",
        billingModel: "prepaid",
        startDate: 5,
      });
    });

    it("clears old billing errors first", () => {
      const { dispatched } = setup();
      choose(START, 5);
      dispatched.length = 0;
      fireEvent.click(id("save-configuration-btn"));
      const types = dispatched.map((a) => a.type);
      expect(types.indexOf(REMOVE_ERR)).toBeLessThan(types.indexOf(SAGA));
    });

    it("shows a spinner while saving", () => {
      const { container } = setup();
      choose(START, 5);
      fireEvent.click(id("save-configuration-btn"));
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("sends an empty hostel id when none is selected", () => {
      const { dispatched } = setup({ hostel: "" });
      choose(START, 5);
      fireEvent.click(id("save-configuration-btn"));
      expect(ofType(dispatched, SAGA)[0].payload.hostelId).toBe("");
    });
  });

  describe("grace period (fixed cycle)", () => {
    it("opens a 1 to 28 day picker", () => {
      setup();
      fireEvent.click(id("open-grace-picker-action"));
      expect(screen.getAllByTestId(/^long-stay-errors-btn-/)).toHaveLength(28);
    });

    it("picks a day, shows it padded and closes", () => {
      setup();
      choose(GRACE, 4);
      expect(id("open-grace-picker-action")).toHaveTextContent("04");
      expect(queryId("errors-btn-4")).not.toBeInTheDocument();
    });

    it("explains which join days pay full rent and when proration starts", () => {
      setup();
      choose(START, 5);
      choose(GRACE, 3);
      // billing starts on the 5th with 3 grace days: full rent 5th-7th, prorated from the 8th
      const note = screen.getByText(/Full rent will apply if tenant joins from/).closest("div");
      const bold = within(note).getAllByText(/^\d+$/).map((b) => b.textContent);
      expect(bold).toEqual(["5", "7", "8"]);
    });

    it("has no explanation until a grace period is chosen", () => {
      setup();
      choose(START, 5);
      expect(screen.queryByText(/Full rent will apply/)).not.toBeInTheDocument();
    });

    it("can be cleared with the X button", () => {
      setup({ loaded: settings() });
      fireEvent.click(id("btn"));
      expect(id("open-grace-picker-action")).toHaveTextContent("Select Grace Period");
      expect(screen.queryByText(/Full rent will apply/)).not.toBeInTheDocument();
      expect(queryId("btn")).not.toBeInTheDocument();
    });

    it("clearing does not open the picker", () => {
      setup({ loaded: settings() });
      fireEvent.click(id("btn"));
      expect(queryId("errors-btn-1")).not.toBeInTheDocument();
    });

    it("closes on a click outside", () => {
      setup();
      fireEvent.click(id("open-grace-picker-action"));
      fireEvent.mouseDown(document.body);
      expect(queryId("errors-btn-1")).not.toBeInTheDocument();
    });
  });

  describe("due days and reminders", () => {
    it("opens a 1 to 28 day picker for due days", () => {
      setup();
      fireEvent.click(id("open-due-picker-action"));
      expect(screen.getAllByTestId(/^long-stay-due-days-btn-/)).toHaveLength(28);
    });

    it("picks due days, shows them and closes", () => {
      setup();
      choose(DUE, 12);
      expect(id("open-due-picker-action")).toHaveTextContent("12");
      expect(queryId("due-days-btn-12")).not.toBeInTheDocument();
    });

    it("clears billing errors when due days change", () => {
      const { dispatched } = setup();
      dispatched.length = 0;
      choose(DUE, 12);
      expect(ofType(dispatched, REMOVE_ERR)).toHaveLength(1);
    });

    it("shows the due date and when overdue starts", () => {
      setup();
      choose(START, 5);
      choose(DUE, 10);
      // due 10 days from the 5th: due on the 14th, overdue from the 15th
      const note = screen.getByText(/Due date is/).closest("div");
      expect(within(note).getByText("14")).toBeInTheDocument();
      expect(within(note).getByText("15")).toBeInTheDocument();
    });

    it("shows no due-date note without a start date", () => {
      setup();
      choose(DUE, 10);
      expect(screen.queryByText(/Due date is/)).not.toBeInTheDocument();
    });

    it("keeps the reminder picker locked until due days are chosen", () => {
      setup();
      fireEvent.click(id("action-2"));
      expect(queryId("toggle-reminder-day-btn-1")).not.toBeInTheDocument();
      expect(id("action-2").className).toContain("cursor-not-allowed");
    });

    it("offers reminder days from 1 up to the due days", () => {
      setup();
      choose(DUE, 4);
      fireEvent.click(id("action-2"));
      expect(screen.getAllByTestId(/^long-stay-toggle-reminder-day-btn-/)).toHaveLength(4);
      expect(queryId("toggle-reminder-day-btn-5")).not.toBeInTheDocument();
    });

    it("toggles reminder days on and off, showing them as chips", () => {
      setup();
      choose(DUE, 6);
      fireEvent.click(id("action-2"));
      fireEvent.click(id("toggle-reminder-day-btn-2"));
      fireEvent.click(id("toggle-reminder-day-btn-4"));
      expect(id("action-2")).toHaveTextContent("02");
      expect(id("action-2")).toHaveTextContent("04");
      expect(id("toggle-reminder-day-btn-2").className).toContain("bg-blue-600");
      fireEvent.click(id("toggle-reminder-day-btn-2"));
      expect(id("action-2")).not.toHaveTextContent("02");
    });

    it("removes a reminder with its chip X without opening the picker", () => {
      setup({ loaded: settings() });
      fireEvent.click(id("btn-2-3"));
      expect(id("action-2")).not.toHaveTextContent("03");
      expect(id("action-2")).toHaveTextContent("05");
      expect(queryId("toggle-reminder-day-btn-1")).not.toBeInTheDocument();
    });

    it("clears the reminders when the due days change", () => {
      setup({ loaded: settings() });
      expect(id("action-2")).toHaveTextContent("03");
      choose(DUE, 12);
      expect(id("action-2")).toHaveTextContent("Select Reminder Days");
    });

    it("closes both pickers on a click outside", () => {
      setup();
      choose(DUE, 6);
      fireEvent.click(id("action-2"));
      fireEvent.mouseDown(document.body);
      expect(queryId("toggle-reminder-day-btn-1")).not.toBeInTheDocument();
      fireEvent.click(id("open-due-picker-action"));
      fireEvent.mouseDown(document.body);
      expect(queryId("due-days-btn-1")).not.toBeInTheDocument();
    });
  });

  describe("notice period", () => {
    it("opens a 1 to 31 day picker", () => {
      setup();
      fireEvent.click(id("open-notice-picker-action"));
      expect(screen.getAllByTestId(/^long-stay-notice-days-btn-/)).toHaveLength(31);
    });

    it("picks a notice period, shows it and explains it", () => {
      setup();
      choose(NOTICE, 15);
      expect(id("open-notice-picker-action")).toHaveTextContent("15");
      expect(screen.getByText(/Tenants must serve the notice period days/)).toBeInTheDocument();
    });

    it("has no explanation until one is chosen", () => {
      setup();
      expect(screen.queryByText(/Tenants must serve the notice period days/)).not.toBeInTheDocument();
    });

    it("closes on a click outside", () => {
      setup();
      fireEvent.click(id("open-notice-picker-action"));
      fireEvent.mouseDown(document.body);
      expect(queryId("notice-days-btn-1")).not.toBeInTheDocument();
    });

    it("clears billing errors when changed", () => {
      const { dispatched } = setup();
      dispatched.length = 0;
      choose(NOTICE, 15);
      expect(ofType(dispatched, REMOVE_ERR)).toHaveLength(1);
    });
  });

  describe("Save Changes", () => {
    it("asks for due days and notice days", () => {
      const { dispatched } = setup();
      fireEvent.click(id("save-changes-btn"));
      expect(screen.getByText("Please select billing due days of month")).toBeInTheDocument();
      expect(screen.getByText("Please select notice days")).toBeInTheDocument();
      expect(ofType(dispatched, SAGA)).toHaveLength(0);
    });

    it("clears each warning when its field is chosen", () => {
      setup();
      fireEvent.click(id("save-changes-btn"));
      choose(DUE, 10);
      expect(screen.queryByText("Please select billing due days of month")).not.toBeInTheDocument();
      expect(screen.getByText("Please select notice days")).toBeInTheDocument();
      choose(NOTICE, 30);
      expect(screen.queryByText("Please select notice days")).not.toBeInTheDocument();
    });

    it("says 'No changes detected' when nothing differs from the saved rule", () => {
      const { dispatched } = setup({ loaded: settings() });
      fireEvent.click(id("save-changes-btn"));
      expect(screen.getByText("No changes detected")).toBeInTheDocument();
      expect(ofType(dispatched, SAGA)).toHaveLength(0);
    });

    it("scrolls the 'No changes detected' message into view", async () => {
      setup({ loaded: settings() });
      fireEvent.click(id("save-changes-btn"));
      await waitFor(() =>
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" }),
      );
    });

    it("clears 'No changes detected' when a field changes", () => {
      setup({ loaded: settings() });
      fireEvent.click(id("save-changes-btn"));
      choose(NOTICE, 15);
      expect(screen.queryByText("No changes detected")).not.toBeInTheDocument();
    });

    it("clears 'No changes detected' when a reminder is toggled or removed", () => {
      setup({ loaded: settings() });
      fireEvent.click(id("save-changes-btn"));
      fireEvent.click(id("btn-2-3"));
      expect(screen.queryByText("No changes detected")).not.toBeInTheDocument();
    });

    it("clears 'No changes detected' when the grace period is cleared", () => {
      setup({ loaded: settings() });
      fireEvent.click(id("save-changes-btn"));
      fireEvent.click(id("btn"));
      expect(screen.queryByText("No changes detected")).not.toBeInTheDocument();
    });

    it("clears 'No changes detected' when the start date changes", () => {
      setup({ loaded: settings() });
      fireEvent.click(id("save-changes-btn"));
      choose(START, 9);
      expect(screen.queryByText("No changes detected")).not.toBeInTheDocument();
    });

    it("saves changed due days, grace period, reminders and notice period", () => {
      const { dispatched } = setup({ loaded: settings() });
      choose(NOTICE, 15);
      fireEvent.click(id("save-changes-btn"));
      expect(ofType(dispatched, SAGA)[0].payload).toEqual({
        hostelId: "h1",
        dueDate: 10,
        gracePeriodDays: 3,
        reminderDays: [3, 5],
        noticeDays: 15,
      });
    });

    it("sends an empty grace period when it was cleared", () => {
      const { dispatched } = setup({ loaded: settings() });
      fireEvent.click(id("btn"));
      fireEvent.click(id("save-changes-btn"));
      expect(ofType(dispatched, SAGA)[0].payload.gracePeriodDays).toBe("");
    });

    it("sends the chosen reminders", () => {
      const { dispatched } = setup({ loaded: settings() });
      choose(DUE, 12);
      fireEvent.click(id("action-2"));
      fireEvent.click(id("toggle-reminder-day-btn-2"));
      fireEvent.click(id("save-changes-btn"));
      expect(ofType(dispatched, SAGA)[0].payload).toMatchObject({ dueDate: 12, reminderDays: [2] });
    });

    it("counts a changed billing method as a change", () => {
      const { dispatched } = setup({ loaded: settings() });
      fireEvent.click(id("tenant-joining-based-invoices-action"));
      fireEvent.click(id("save-changes-btn"));
      expect(ofType(dispatched, SAGA)).toHaveLength(1);
    });

    it("does not count a different reminder order as a change", () => {
      setup({ loaded: settings({ reminderDays: [3, 5] }) });
      fireEvent.click(id("btn-2-3"));
      fireEvent.click(id("action-2"));
      fireEvent.click(id("toggle-reminder-day-btn-3")); // back: now [5, 3]
      fireEvent.click(id("save-changes-btn"));
      expect(screen.getByText("No changes detected")).toBeInTheDocument();
    });

    it("saves when there is no saved rule yet", () => {
      const { dispatched } = setup();
      choose(DUE, 10);
      choose(NOTICE, 30);
      fireEvent.click(id("save-changes-btn"));
      expect(ofType(dispatched, SAGA)[0].payload).toEqual({
        hostelId: "h1",
        dueDate: 10,
        gracePeriodDays: "",
        reminderDays: [],
        noticeDays: 30,
      });
    });

    it("is disabled while a save is in progress", () => {
      setup({ loaded: settings() });
      choose(NOTICE, 15);
      fireEvent.click(id("save-changes-btn"));
      expect(id("save-changes-btn")).toBeDisabled();
    });

    it("is available even without billing permission", () => {
      setup({ canModify: false });
      expect(id("save-changes-btn")).toBeEnabled();
    });
  });

  describe("server results", () => {
    it("refreshes the rule and hostel details and clears the status after a successful save", async () => {
      const { dispatched, patch } = setup({ loaded: settings() });
      choose(NOTICE, 15);
      fireEvent.click(id("save-changes-btn"));
      dispatched.length = 0;
      patch("Settings", { SettingsRecurringAddSuccess: 200 });
      expect(ofType(dispatched, "SETTINGS_GET_RECURRING")[0].payload).toEqual({ hostelId: "h1" });
      expect(ofType(dispatched, "PARTICULAR_HOSTEL_DETAILS")[0].payload).toEqual({ hostel_id: "h1" });
      expect(id("save-changes-btn")).toBeEnabled();
      await waitFor(() => expect(ofType(dispatched, "CLEAR_SETTINGSADDRECURRING_STATUS_CODE")).toHaveLength(1));
    });

    it("shows a server billing error and stops saving", () => {
      const { patch } = setup({ loaded: settings() });
      choose(NOTICE, 15);
      fireEvent.click(id("save-changes-btn"));
      patch("Settings", { billingRuleError: "Billing date is locked" });
      expect(screen.getByText("Billing date is locked")).toBeInTheDocument();
      expect(id("save-changes-btn")).toBeEnabled();
    });

    it("clears a network or billing error flag after three seconds", () => {
      vi.useFakeTimers();
      const { dispatched } = setup({ createAccount: { networkError: true } });
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });

    it("shows a billing error that is already in the store", () => {
      setup({ settingsSlice: { billingRuleError: "Not allowed" } });
      expect(screen.getByText("Not allowed")).toBeInTheDocument();
    });
  });

  describe("late fee configuration (development only)", () => {
    it("is not shown outside development", () => {
      setup();
      expect(screen.queryByText("Late Fee Configuration (Fine Amount)")).not.toBeInTheDocument();
    });

    describe("in development", () => {
      beforeEach(() => {
        vi.stubEnv("MODE", "development");
      });

      it("shows the section with late fees off", () => {
        setup();
        expect(screen.getByText("Late Fee Configuration (Fine Amount)")).toBeInTheDocument();
        expect(screen.getByText("Off")).toBeInTheDocument();
        expect(screen.queryByText("Late Fee Type")).not.toBeInTheDocument();
      });

      it("switches late fees on and off", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        expect(screen.getByText("On")).toBeInTheDocument();
        expect(screen.getByText("Late Fee Type")).toBeInTheDocument();
        fireEvent.click(id("late-fee-enabled-btn"));
        expect(screen.getByText("Off")).toBeInTheDocument();
      });

      it("starts on a flat fee of 300", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        expect(id("late-fee-type-radio")).toBeChecked();
        expect(id("flat-fee-amount-input")).toHaveValue(300);
      });

      it("edits the flat fee amount", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.change(id("flat-fee-amount-input"), { target: { value: "450" } });
        expect(id("flat-fee-amount-input")).toHaveValue(450);
      });

      it("switches to a daily fee with an amount and a cap", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.click(id("daily-fee-fixed-amount-action"));
        expect(id("late-fee-type-radio-2")).toBeChecked();
        expect(queryId("flat-fee-amount-input")).not.toBeInTheDocument();
        fireEvent.change(id("daily-fee-amount-input"), { target: { value: "50" } });
        fireEvent.change(id("maximum-late-fee-cap-input"), { target: { value: "500" } });
        expect(id("daily-fee-amount-input")).toHaveValue(50);
        expect(id("maximum-late-fee-cap-input")).toHaveValue(500);
      });

      it("switches to tiered fees with one empty slab", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.click(id("tiered-daily-fee-variable-action"));
        expect(id("late-fee-type-radio-3")).toBeChecked();
        ["FROM DAY", "TO DAY", "AMOUNT PER DAY (₹)", "ACTION"].forEach((h) =>
          expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument(),
        );
        expect(screen.getAllByTestId(/^long-stay-amount-per-day-input-/)).toHaveLength(1);
      });

      it("adds and removes slabs", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.click(id("tiered-daily-fee-variable-action"));
        fireEvent.click(id("add-slab-btn"));
        fireEvent.click(id("add-slab-btn"));
        expect(screen.getAllByTestId(/^long-stay-amount-per-day-input-/)).toHaveLength(3);
        fireEvent.click(id("remove-btn-1"));
        expect(screen.getAllByTestId(/^long-stay-amount-per-day-input-/)).toHaveLength(2);
        fireEvent.click(id("remove-btn-0"));
        fireEvent.click(id("remove-btn-0"));
        expect(screen.queryAllByTestId(/^long-stay-amount-per-day-input-/)).toHaveLength(0);
      });

      it("fills a slab's from day, to day and amount", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.click(id("tiered-daily-fee-variable-action"));
        fireEvent.click(within(id("input-change-select-0")).getByText("03"));
        fireEvent.click(within(id("input-change-select-2-0")).getByText("07"));
        fireEvent.change(id("amount-per-day-input-0"), { target: { value: "25" } });
        expect(within(id("input-change-select-0")).getByText("03", { selector: "span" })).toBeInTheDocument();
        expect(within(id("input-change-select-2-0")).getByText("07", { selector: "span" })).toBeInTheDocument();
        expect(id("amount-per-day-input-0")).toHaveValue("25");
      });

      it("offers 31 days in the slab pickers", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.click(id("tiered-daily-fee-variable-action"));
        expect(within(id("input-change-select-0")).getAllByRole("button")).toHaveLength(31);
      });

      it("shows the maximum late fee field and the slab note", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.click(id("tiered-daily-fee-variable-action"));
        expect(id("maximum-late-fee-amount-input")).toBeInTheDocument();
        expect(screen.getByText("Payment Amount will applies from 12 of the Month")).toBeInTheDocument();
      });

      it("keeps the late fee choices while switching types", () => {
        setup();
        fireEvent.click(id("late-fee-enabled-btn"));
        fireEvent.change(id("flat-fee-amount-input"), { target: { value: "999" } });
        fireEvent.click(id("daily-fee-fixed-amount-action"));
        fireEvent.click(id("flat-fee-one-time-action"));
        expect(id("flat-fee-amount-input")).toHaveValue(999);
      });

      it("does not send late fee settings with Save Changes (display only)", () => {
        const { dispatched } = setup({ loaded: settings() });
        fireEvent.click(id("late-fee-enabled-btn"));
        choose(NOTICE, 15);
        fireEvent.click(id("save-changes-btn"));
        expect(Object.keys(ofType(dispatched, SAGA)[0].payload)).toEqual([
          "hostelId",
          "dueDate",
          "gracePeriodDays",
          "reminderDays",
          "noticeDays",
        ]);
      });
    });
  });
});
