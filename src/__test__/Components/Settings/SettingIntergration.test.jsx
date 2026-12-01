/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import SettingIntergration from "../../../Pages/Settings/SettingIntergration";
import { renderWithStore } from "../../testUtils";

describe("SettingIntergration", () => {
  it("shows the heading and a coming soon placeholder", () => {
    renderWithStore(<SettingIntergration />);
    expect(screen.getByText("Integration")).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
  });
});
