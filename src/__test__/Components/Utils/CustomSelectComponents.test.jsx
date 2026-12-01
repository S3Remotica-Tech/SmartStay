/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Select from "react-select";
import {
  Option,
  SingleValue,
  DropdownIndicator,
  GroupHeading,
  IndicatorSeparator,
} from "../../../Utils/CustomSelectComponents";

const options = [
  { value: "u", label: "Upi One", subLabel: "sub-u", type: "BANK", isUpi: true, icon: <i data-testid="ic-u" /> },
  { value: "b", label: "Bank One", subLabel: "sub-b", type: "BANK", icon: <i /> },
  { value: "c", label: "Cash One", type: "CASH" },
  { value: "o", label: "Other One", type: "CARD" },
  { value: "n", label: "No Type" },
];
const components = { Option, SingleValue, DropdownIndicator, GroupHeading, IndicatorSeparator };
const iconCircle = (label) => screen.getByText(label).closest(".flex-1").previousSibling;

describe("CustomSelectComponents", () => {
  it("renders custom options with type badges and colours", () => {
    render(<Select menuIsOpen options={options} components={components} />);
    expect(screen.getByText("Upi One")).toBeInTheDocument();
    expect(screen.getByText("sub-u")).toBeInTheDocument();
    expect(screen.getByTestId("ic-u")).toBeInTheDocument();
    const badges = screen.getAllByText("BANK");
    expect(badges[0].className).toContain("bg-purple-100 text-purple-700");
    expect(badges[1].className).toContain("bg-blue-100 text-blue-700");
    expect(screen.getByText("CASH").className).toContain("bg-green-100 text-green-700");
    expect(screen.getByText("CARD").className).toContain("bg-orange-100 text-orange-700");
    // option without a type renders no badge
    const row = screen.getByText("No Type").closest("div.justify-between");
    expect(row.querySelectorAll("span.rounded-full")).toHaveLength(0);
  });

  it("option icon circle colour per type", () => {
    render(<Select menuIsOpen options={options} components={components} />);
    expect(iconCircle("Upi One").className).toContain("bg-purple-100");
    expect(iconCircle("Bank One").className).toContain("bg-blue-100");
    expect(iconCircle("Cash One").className).toContain("bg-green-100");
    expect(iconCircle("Other One").className).toContain("bg-orange-100");
  });

  it("SingleValue shows label and subLabel with type colours", () => {
    const { rerender } = render(
      <Select value={options[0]} options={options} components={components} />,
    );
    expect(screen.getByText("sub-u")).toBeInTheDocument();
    expect(iconCircle("Upi One").className).toContain("bg-purple-100");
    for (const [i, cls] of [
      [1, "bg-blue-100"],
      [2, "bg-green-100"],
      [3, "bg-orange-100"],
    ]) {
      rerender(<Select value={options[i]} options={options} components={components} />);
      expect(iconCircle(options[i].label).className).toContain(cls);
    }
  });

  it("DropdownIndicator renders the arrow icon and the separator renders nothing", () => {
    const { container } = render(<Select options={options} components={components} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(IndicatorSeparator()).toBeNull();
  });

  it("GroupHeading renders the group label", () => {
    render(
      <Select
        menuIsOpen
        options={[{ label: "Group A", options: [options[1]] }]}
        components={components}
      />,
    );
    expect(screen.getByText("Group A")).toBeInTheDocument();
  });
});
