/* eslint-env vitest */
/* eslint-disable react/prop-types */
import { vi } from "vitest";
import RequestRegister from "../../../Reports/RequestRegister/RequestRegister.jsx";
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
  name: "RequestRegister",
  Component: RequestRegister,
  prefix: "request-register",
  title: "Request Register",
  breadcrumb: "Reports / Request Register",
  ownEntry: "request-register",
  navigate,
});
