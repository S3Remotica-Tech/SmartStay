/* eslint-env vitest */
/* eslint-disable react/prop-types */
import { vi } from "vitest";
import FinalSettlementRegister from "../../../Reports/FianlSettlementRegister/FinalSettlementRegister.jsx";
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
  name: "FinalSettlementRegister",
  Component: FinalSettlementRegister,
  prefix: "final-settlement-register",
  title: "Final Settlement Register",
  breadcrumb: "Reports / Final Settlement Register",
  ownEntry: "final-settlement-register",
  navigate,
});
