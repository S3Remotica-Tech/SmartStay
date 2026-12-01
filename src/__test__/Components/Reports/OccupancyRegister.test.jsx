/* eslint-env vitest */
/* eslint-disable react/prop-types */
import { vi } from "vitest";
import OccupancyRegister from "../../../Reports/OccupancyRegister/OccupancyRegister.jsx";
import { runComingSoonSuite } from "./comingSoonRegisterSuite";

const navigate = vi.hoisted(() => vi.fn());

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, useNavigate: () => navigate };
});

vi.mock("antd", async () => {
  const React = await import("react");
  const RangePicker = ({ value, ...rest }) =>
    React.createElement("input", {
      "data-testid": rest["data-testid"],
      readOnly: true,
      value: value ? value[0].format("DD/MM/YYYY") + " - " + value[1].format("DD/MM/YYYY") : "",
    });
  return { DatePicker: { RangePicker } };
});

runComingSoonSuite({
  name: "OccupancyRegister",
  Component: OccupancyRegister,
  prefix: "occupancy-register",
  title: "Occupancy Register",
  breadcrumb: "Reports / Occupancy Register",
  ownEntry: "occupancy-register",
  navigate,
});
