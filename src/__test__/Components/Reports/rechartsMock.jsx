/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";

// jsdom has no layout, so recharts' ResponsiveContainer renders nothing. These stand-ins
// keep the chart tree visible to tests: every component renders a <div> carrying the
// component name, its data length and its dataKey, so a test can assert what the chart
// was given. Use as: vi.mock("recharts", async () => (await import("./rechartsMock")).default)
const make = (name) => {
  const Comp = ({ children, data, dataKey }) => (
    <div
      data-chart={name}
      data-rows={Array.isArray(data) ? data.length : undefined}
      data-key={typeof dataKey === "string" ? dataKey : undefined}
    >
      {children}
    </div>
  );
  Comp.displayName = `Mock${name}`;
  return Comp;
};

const rechartsMock = {
  ResponsiveContainer: make("ResponsiveContainer"),
  BarChart: make("BarChart"),
  Bar: make("Bar"),
  AreaChart: make("AreaChart"),
  Area: make("Area"),
  PieChart: make("PieChart"),
  Pie: make("Pie"),
  Cell: make("Cell"),
  XAxis: make("XAxis"),
  YAxis: make("YAxis"),
  CartesianGrid: make("CartesianGrid"),
  Tooltip: make("Tooltip"),
  Legend: make("Legend"),
};

export default rechartsMock;

// All elements of one chart component, e.g. charts("Bar") -> [<div data-chart="Bar">, ...]
export const charts = (container, name) =>
  Array.from(container.querySelectorAll(`[data-chart="${name}"]`));
