/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import dayjs from "dayjs";
import ConsolidatedFilterDrawer from "../../../Reports/InvoiceRegister/ConsolidatedFilterDrawer";

// antd RangePicker replaced by a read-only input + a button that picks a fixed range.
vi.mock("antd", async () => {
  const React = await import("react");
  const dayjs = (await import("dayjs")).default;
  const RangePicker = ({ value, onChange, ...rest }) =>
    React.createElement(
      "div",
      null,
      React.createElement("input", {
        "data-testid": rest["data-testid"],
        readOnly: true,
        value: value ? `${value[0].format("YYYY-MM-DD")}|${value[1].format("YYYY-MM-DD")}` : "",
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
    );
  return { DatePicker: { RangePicker } };
});

// react-bootstrap Offcanvas reads window.matchMedia, which jsdom lacks.
beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
});

const statusOptions = [
  { key: "paid", label: "Paid" },
  { key: "pending", label: "Pending" },
];

const setup = (props = {}) => {
  const onClose = vi.fn();
  const onApply = vi.fn();
  const utils = render(
    <ConsolidatedFilterDrawer
      show
      onClose={onClose}
      onApply={onApply}
      filters={{ search: "", statuses: [], overdueOnly: false, floors: [] }}
      period={{ from: dayjs("2025-02-01"), to: dayjs("2025-02-28") }}
      floorOptions={["Ground", "First"]}
      statusOptions={statusOptions}
      {...props}
    />,
  );
  return { onClose, onApply, ...utils };
};

const id = (suffix) => screen.getByTestId(`consolidated-filter-drawer-${suffix}`);
const appliedArg = (onApply) => onApply.mock.calls[0][0];

describe("ConsolidatedFilterDrawer", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Advanced Filters")).not.toBeInTheDocument();
  });

  it("renders the title, search box, status and floor options", () => {
    setup();
    expect(screen.getByText("Advanced Filters")).toBeInTheDocument();
    expect(id("search-input")).toBeInTheDocument();
    expect(screen.getByText("Paid")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Ground")).toBeInTheDocument();
    expect(screen.getByText("First")).toBeInTheDocument();
  });

  it("seeds the date range from the period prop", () => {
    setup();
    expect(id("search-input-2")).toHaveValue("2025-02-01|2025-02-28");
  });

  it("renders without status options or floors", () => {
    setup({ statusOptions: undefined, floorOptions: [] });
    expect(screen.getByText("Collection Status")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("seeds the draft from the filters prop", () => {
    setup({
      filters: { search: "asha", statuses: ["paid"], overdueOnly: false, floors: ["Ground"] },
    });
    expect(id("search-input")).toHaveValue("asha");
    expect(id("toggle-in-list-statuses-checkbox-paid")).toBeChecked();
    expect(id("toggle-in-list-statuses-checkbox-pending")).not.toBeChecked();
    expect(id("toggle-in-list-floors-checkbox-Ground")).toBeChecked();
    expect(id("toggle-in-list-floors-checkbox-First")).not.toBeChecked();
  });

  it("applies the edited draft with the search trimmed", () => {
    const { onApply } = setup();
    fireEvent.change(id("search-input"), { target: { value: "  Asha  " } });
    fireEvent.click(id("toggle-in-list-statuses-checkbox-pending"));
    fireEvent.click(id("toggle-in-list-floors-checkbox-First"));
    fireEvent.click(id("apply-filters-btn"));

    const { filters, range } = appliedArg(onApply);
    expect(filters).toEqual({
      search: "Asha",
      statuses: ["pending"],
      overdueOnly: false,
      floors: ["First"],
    });
    expect(range[0].format("YYYY-MM-DD")).toBe("2025-02-01");
    expect(range[1].format("YYYY-MM-DD")).toBe("2025-02-28");
  });

  it("applies a newly picked date range", () => {
    const { onApply } = setup();
    fireEvent.click(screen.getByTestId("pick-range"));
    fireEvent.click(id("apply-filters-btn"));
    const { range } = appliedArg(onApply);
    expect(range[0].format("YYYY-MM-DD")).toBe("2025-01-01");
    expect(range[1].format("YYYY-MM-DD")).toBe("2025-01-31");
  });

  it("toggling an option twice removes it", () => {
    const { onApply } = setup();
    const box = id("toggle-in-list-floors-checkbox-Ground");
    fireEvent.click(box);
    expect(box).toBeChecked();
    fireEvent.click(box);
    expect(box).not.toBeChecked();
    fireEvent.click(id("apply-filters-btn"));
    expect(appliedArg(onApply).filters.floors).toEqual([]);
  });

  it("allows several options in the same group", () => {
    const { onApply } = setup();
    fireEvent.click(id("toggle-in-list-floors-checkbox-Ground"));
    fireEvent.click(id("toggle-in-list-floors-checkbox-First"));
    fireEvent.click(id("apply-filters-btn"));
    expect(appliedArg(onApply).filters.floors).toEqual(["Ground", "First"]);
  });

  it("reset clears the draft and sets the range to the current month", () => {
    const { onApply } = setup({
      filters: { search: "asha", statuses: ["paid"], overdueOnly: false, floors: ["Ground"] },
    });
    fireEvent.click(id("reset-btn"));
    expect(id("search-input")).toHaveValue("");
    expect(id("toggle-in-list-statuses-checkbox-paid")).not.toBeChecked();
    expect(id("toggle-in-list-floors-checkbox-Ground")).not.toBeChecked();
    expect(id("search-input-2")).toHaveValue(
      `${dayjs().startOf("month").format("YYYY-MM-DD")}|${dayjs().endOf("month").format("YYYY-MM-DD")}`,
    );

    fireEvent.click(id("apply-filters-btn"));
    expect(appliedArg(onApply).filters).toEqual({
      search: "",
      statuses: [],
      overdueOnly: false,
      floors: [],
    });
  });

  it("closing calls onClose without applying", () => {
    const { onClose, onApply } = setup();
    fireEvent.click(id("close-filters-btn"));
    expect(onClose).toHaveBeenCalled();
    expect(onApply).not.toHaveBeenCalled();
  });

  it("discards unapplied edits when reopened", () => {
    const props = {
      onClose: vi.fn(),
      onApply: vi.fn(),
      filters: { search: "", statuses: [], overdueOnly: false, floors: [] },
      period: { from: dayjs("2025-02-01"), to: dayjs("2025-02-28") },
      floorOptions: ["Ground"],
      statusOptions,
    };
    const { rerender } = render(<ConsolidatedFilterDrawer show {...props} />);
    fireEvent.change(id("search-input"), { target: { value: "temp" } });
    expect(id("search-input")).toHaveValue("temp");

    rerender(<ConsolidatedFilterDrawer show={false} {...props} />);
    rerender(<ConsolidatedFilterDrawer show {...props} />);
    expect(id("search-input")).toHaveValue("");
  });

  it("works without a period (no preset range)", () => {
    setup({ period: undefined });
    expect(id("search-input-2")).toHaveValue("");
  });
});
