/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import ShortStayRecurringModal from "../../../Pages/Settings/BillingRule/ShortStay";

// react-select replaced by a plain list of buttons: clicking one calls onChange(option).
vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = ({ options = [], onChange, placeholder }) =>
    React.createElement(
      "div",
      { "data-placeholder": placeholder },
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

const handleClose = vi.fn();

const setup = (props = {}) => render(<ShortStayRecurringModal show handleClose={handleClose} {...props} />);

const t = (suffix) => screen.getByTestId(`short-stay-${suffix}`);
const queryT = (suffix) => screen.queryByTestId(`short-stay-${suffix}`);
const pick = (selectId, label) => fireEvent.click(within(t(selectId)).getByText(label));

// Check-in time: the "To" pickers are shown by default, the "From" pickers after focusing From.
const CHECK_IN_FROM = ["hh-select", "mm-select", "am-pm-select"];
const CHECK_IN_TO = ["hh-select-2", "mm-select-2", "am-pm-select-2"];
const CHECK_OUT_FROM = ["check-out-time-select", "check-out-time-select-2", "check-out-time-select-3"];
const CHECK_OUT_TO = ["check-out-time-select-4", "check-out-time-select-5", "check-out-time-select-6"];

const shown = (ids) => ids.every((id) => queryT(id));
const hidden = (ids) => ids.every((id) => !queryT(id));

beforeEach(() => handleClose.mockClear());

describe("ShortStayRecurringModal", () => {
  describe("rendering", () => {
    it("renders nothing when hidden", () => {
      setup({ show: false });
      expect(screen.queryByText("Short Stay Recurring")).not.toBeInTheDocument();
    });

    it("renders the title and every section", () => {
      setup();
      expect(screen.getByText("Short Stay Recurring")).toBeInTheDocument();
      expect(screen.getByText("Check-in Time")).toBeInTheDocument();
      expect(screen.getByText("Check-Out Time")).toBeInTheDocument();
      expect(screen.getAllByText("From")).toHaveLength(2);
      expect(screen.getAllByText("To")).toHaveLength(2);
      expect(screen.getByText("Late Fee")).toBeInTheDocument();
      expect(screen.getByText("/hr")).toBeInTheDocument();
      expect(screen.getByText("Add a penalty amount. If the tenant checks out late.")).toBeInTheDocument();
    });

    it("starts with empty time inputs and the Late Fee placeholder", () => {
      setup();
      ["from-input", "to-input", "from-input-2", "to-input-2"].forEach((id) => {
        expect(t(id)).toHaveValue("");
        expect(t(id)).toHaveAttribute("placeholder", "HH:MM AM/PM");
      });
      expect(t("late-fee-input")).toHaveAttribute("placeholder", "₹ 0.00");
    });

    it("shows the Save and Cancel buttons", () => {
      setup();
      expect(t("save-btn")).toHaveTextContent("Save");
      expect(t("cancel-btn")).toHaveTextContent("Cancel");
    });
  });

  describe("time pickers", () => {
    it("shows the 'To' pickers by default for both check-in and check-out", () => {
      setup();
      expect(shown(CHECK_IN_TO)).toBe(true);
      expect(hidden(CHECK_IN_FROM)).toBe(true);
      expect(shown(CHECK_OUT_TO)).toBe(true);
      expect(hidden(CHECK_OUT_FROM)).toBe(true);
    });

    it("offers 12 hours, 60 minutes and AM/PM", () => {
      setup();
      const labels = (id) => within(t(id)).getAllByRole("button").map((b) => b.textContent);
      expect(labels("hh-select-2")).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0")));
      expect(labels("mm-select-2")).toHaveLength(60);
      expect(labels("mm-select-2")[0]).toBe("00");
      expect(labels("mm-select-2")[59]).toBe("59");
      expect(labels("am-pm-select-2")).toEqual(["AM", "PM"]);
    });

    it("switches the check-in pickers to 'From' when the From input is focused, and back on To", () => {
      setup();
      fireEvent.focus(t("from-input"));
      expect(shown(CHECK_IN_FROM)).toBe(true);
      expect(hidden(CHECK_IN_TO)).toBe(true);
      fireEvent.focus(t("to-input"));
      expect(shown(CHECK_IN_TO)).toBe(true);
      expect(hidden(CHECK_IN_FROM)).toBe(true);
    });

    it("switches the check-out pickers the same way", () => {
      setup();
      fireEvent.focus(t("from-input-2"));
      expect(shown(CHECK_OUT_FROM)).toBe(true);
      expect(hidden(CHECK_OUT_TO)).toBe(true);
      fireEvent.focus(t("to-input-2"));
      expect(shown(CHECK_OUT_TO)).toBe(true);
      expect(hidden(CHECK_OUT_FROM)).toBe(true);
    });

    it("keeps check-in and check-out pickers independent", () => {
      setup();
      fireEvent.focus(t("from-input"));
      expect(shown(CHECK_OUT_TO)).toBe(true);
      expect(hidden(CHECK_OUT_FROM)).toBe(true);
      fireEvent.focus(t("from-input-2"));
      expect(shown(CHECK_IN_FROM)).toBe(true);
      expect(shown(CHECK_OUT_FROM)).toBe(true);
    });
  });

  describe("entering a time", () => {
    it("builds the check-in 'To' time from hour, minute and AM/PM", () => {
      setup();
      pick("hh-select-2", "05");
      pick("mm-select-2", "30");
      pick("am-pm-select-2", "PM");
      expect(t("to-input")).toHaveValue("05:30 PM");
    });

    it("builds the check-in 'From' time after focusing From", () => {
      setup();
      fireEvent.focus(t("from-input"));
      pick("hh-select", "09");
      pick("mm-select", "15");
      pick("am-pm-select", "AM");
      expect(t("from-input")).toHaveValue("09:15 AM");
    });

    it("builds the check-out 'From' and 'To' times", () => {
      setup();
      fireEvent.focus(t("from-input-2"));
      pick("check-out-time-select", "11");
      pick("check-out-time-select-2", "00");
      pick("check-out-time-select-3", "AM");
      expect(t("from-input-2")).toHaveValue("11:00 AM");

      fireEvent.focus(t("to-input-2"));
      pick("check-out-time-select-4", "12");
      pick("check-out-time-select-5", "45");
      pick("check-out-time-select-6", "PM");
      expect(t("to-input-2")).toHaveValue("12:45 PM");
    });

    it("shows a partial time as the parts are chosen", () => {
      setup();
      pick("hh-select-2", "07");
      expect(t("to-input")).toHaveValue("07: ");
      pick("mm-select-2", "05");
      expect(t("to-input")).toHaveValue("07:05 ");
      pick("am-pm-select-2", "AM");
      expect(t("to-input")).toHaveValue("07:05 AM");
    });

    it("can show just a minute or just AM/PM", () => {
      setup();
      pick("am-pm-select-2", "PM");
      expect(t("to-input")).toHaveValue(": PM");
    });

    it("clears a time when its input is focused again", () => {
      setup();
      pick("hh-select-2", "05");
      pick("mm-select-2", "30");
      pick("am-pm-select-2", "PM");
      fireEvent.focus(t("to-input"));
      expect(t("to-input")).toHaveValue("");
    });

    it("clears the From time when From is focused again", () => {
      setup();
      fireEvent.focus(t("from-input"));
      pick("hh-select", "09");
      fireEvent.focus(t("from-input"));
      expect(t("from-input")).toHaveValue("");
    });

    it("clears check-out times when their inputs are focused again", () => {
      setup();
      pick("check-out-time-select-4", "06");
      fireEvent.focus(t("to-input-2"));
      expect(t("to-input-2")).toHaveValue("");
      fireEvent.focus(t("from-input-2"));
      pick("check-out-time-select", "08");
      fireEvent.focus(t("from-input-2"));
      expect(t("from-input-2")).toHaveValue("");
    });

    it("keeps the four times independent of each other", () => {
      setup();
      pick("hh-select-2", "01");
      pick("check-out-time-select-4", "02");
      fireEvent.focus(t("from-input"));
      pick("hh-select", "03");
      fireEvent.focus(t("from-input-2"));
      pick("check-out-time-select", "04");
      expect(t("from-input")).toHaveValue("03: ");
      expect(t("to-input")).toHaveValue("01: ");
      expect(t("from-input-2")).toHaveValue("04: ");
      expect(t("to-input-2")).toHaveValue("02: ");
    });

    it("keeps the times typed in the other focus state while switching pickers", () => {
      setup();
      pick("hh-select-2", "10");
      fireEvent.focus(t("from-input")); // swaps pickers but does not touch the To time
      expect(t("to-input")).toHaveValue("10: ");
    });
  });

  describe("late fee", () => {
    it("accepts typing", () => {
      setup();
      fireEvent.change(t("late-fee-input"), { target: { value: "150" } });
      expect(t("late-fee-input")).toHaveValue("150");
    });
  });

  describe("closing", () => {
    it("closes from the close icon", () => {
      setup();
      fireEvent.click(t("close-icon"));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("closes from Cancel", () => {
      setup();
      fireEvent.click(t("cancel-btn"));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("closes from Save (it does not send anything yet)", () => {
      setup();
      fireEvent.click(t("save-btn"));
      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it("does not close when the backdrop is clicked (static backdrop)", () => {
      setup();
      fireEvent.click(document.querySelector(".modal"));
      expect(handleClose).not.toHaveBeenCalled();
    });

    it("closes on Escape", () => {
      setup();
      fireEvent.keyDown(document.querySelector(".modal"), { key: "Escape", code: "Escape" });
      expect(handleClose).toHaveBeenCalledTimes(1);
    });
  });
});
