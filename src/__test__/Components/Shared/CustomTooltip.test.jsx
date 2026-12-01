/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CustomTooltip from "../../../Utils/CustomTooltip";

describe("CustomTooltip", () => {
  it("renders children and CSS-hover tooltip text (non-portal)", () => {
    render(
      <CustomTooltip text="Hint">
        <button>Go</button>
      </CustomTooltip>,
    );
    expect(screen.getByText("Go")).toBeInTheDocument();
    const tip = screen.getByText("Hint");
    expect(tip.className).toContain("hidden group-hover:block");
    expect(tip.className).toContain("top-full");
  });

  it("applies direction classes", () => {
    render(
      <CustomTooltip text="Hint" direction="left-full">
        <button>Go</button>
      </CustomTooltip>,
    );
    expect(screen.getByText("Hint").className).toContain("mr-2");
  });

  it("portal mode shows tooltip only while hovering", () => {
    render(
      <CustomTooltip text="Portal tip" usePortal>
        <button>Go</button>
      </CustomTooltip>,
    );
    expect(screen.queryByText("Portal tip")).not.toBeInTheDocument();
    const wrapper = screen.getByText("Go").parentElement;
    fireEvent.mouseEnter(wrapper);
    expect(screen.getByText("Portal tip")).toBeInTheDocument();
    expect(screen.getByText("Portal tip").style.position).toBe("fixed");
    fireEvent.mouseLeave(wrapper);
    expect(screen.queryByText("Portal tip")).not.toBeInTheDocument();
  });
});
