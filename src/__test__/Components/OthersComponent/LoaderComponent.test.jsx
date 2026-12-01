/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import LoaderComponent from "../../../Pages/OthersComponent/LoaderComponent";

describe("LoaderComponent", () => {
  it("renders a fixed full-screen overlay with a spinner", () => {
    const { container } = render(<LoaderComponent />);
    const overlay = container.firstChild;
    expect(overlay).toHaveStyle({ position: "fixed" });
    expect(overlay.firstChild).toHaveStyle({ width: "40px", height: "40px" });
  });
});
