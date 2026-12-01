/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import ComplaintsRegister from "../../../Reports/ComplaintsRegister/ComplaintsRegister";
import { renderWithStore } from "../../testUtils";

// ComplaintsRegister is currently a placeholder: the full page (date range, report
// switcher, table) is commented out in the source. These tests pin the placeholder
// so they fail, and get replaced, when the real page is switched back on.
describe("ComplaintsRegister (placeholder)", () => {
  it("renders the placeholder text", () => {
    renderWithStore(<ComplaintsRegister />);
    expect(screen.getByText("ComplaintsRegister")).toBeInTheDocument();
  });

  it("renders without any store state", () => {
    expect(() => renderWithStore(<ComplaintsRegister />, { preloadedState: {} })).not.toThrow();
  });

  it("does not dispatch any action", () => {
    const { store } = renderWithStore(<ComplaintsRegister />, {
      preloadedState: { login: { selectedHostel_Id: "h1" } },
    });
    expect(store.dispatched).toHaveLength(0);
  });

  it("renders a single root element", () => {
    const { container } = renderWithStore(<ComplaintsRegister />);
    expect(container.children).toHaveLength(1);
    expect(container.firstChild.tagName).toBe("DIV");
  });
});
