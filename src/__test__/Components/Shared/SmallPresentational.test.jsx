/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ButtonSpinner from "../../../Utils/ButtonSpinner";
import Skeleton from "../../../Utils/Skeleton";
import FormSection from "../../../Utils/FormSection";
import ComingSoon from "../../../Utils/ComingSoon";
import FormComingSoon from "../../../Utils/FormComingSoon";
import { GlobalHostelId } from "../../../Utils/GlobalResponse";
import { BTN_PRIMARY, BTN_SM, BTN_DANGER } from "../../../Utils/ButtonStyles";
import { MENU_PANEL_CLASS, menuItemClass } from "../../../Utils/MenuStyles";

describe("ButtonSpinner", () => {
  it("shows the default label with a light ring", () => {
    const { container } = render(<ButtonSpinner />);
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(container.querySelector("span").className).toContain("border-white");
  });

  it("supports brand tone and custom label", () => {
    const { container } = render(<ButtonSpinner tone="brand" label="Loading" />);
    expect(screen.getByText("Loading")).toBeInTheDocument();
    expect(container.querySelector("span").className).toContain("border-primary-500");
  });
});

describe("Skeleton", () => {
  it("uses default and custom sizing", () => {
    const { container, rerender } = render(<Skeleton />);
    expect(container.firstChild.className).toContain("h-[16px] w-full");
    rerender(<Skeleton className="h-[8px]" rounded="rounded-full" />);
    expect(container.firstChild.className).toContain("h-[8px]");
    expect(container.firstChild.className).toContain("rounded-full");
  });
});

describe("FormSection", () => {
  it("renders title, children and optional description", () => {
    const { rerender } = render(
      <FormSection title="Personal">
        <span>child</span>
      </FormSection>,
    );
    expect(screen.getByRole("heading", { name: "Personal" })).toBeInTheDocument();
    expect(screen.getByText("child")).toBeInTheDocument();
    expect(screen.queryByText("helper")).not.toBeInTheDocument();
    rerender(<FormSection title="Personal" description="helper" />);
    expect(screen.getByText("helper")).toBeInTheDocument();
  });
});

describe("Coming soon screens", () => {
  it("ComingSoon shows the message", () => {
    render(<ComingSoon />);
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
    expect(screen.getByAltText("Coming Soon")).toBeInTheDocument();
  });
  it("FormComingSoon shows the message", () => {
    render(<FormComingSoon />);
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
  });
});

describe("GlobalHostelId", () => {
  it("returns hostelId as a string or empty", () => {
    expect(GlobalHostelId({ data: { hostelId: 12 } })).toBe("12");
    expect(GlobalHostelId({ data: {} })).toBe("");
    expect(GlobalHostelId(undefined)).toBe("");
  });
});

describe("style helpers", () => {
  it("button classes", () => {
    expect(BTN_PRIMARY).toContain("bg-primary-500");
    expect(BTN_DANGER).toContain("bg-field-error");
    expect(BTN_SM).toContain("!h-[32px]");
  });
  it("menu classes", () => {
    expect(MENU_PANEL_CLASS).toContain("bg-white");
    expect(menuItemClass()).toContain("text-ink");
    expect(menuItemClass({ selected: true })).toContain("bg-primary-50");
    expect(menuItemClass({ danger: true, selected: true })).toContain("text-field-error");
  });
});
