/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import TenantAppControls from "../../../Pages/Settings/TenantAppControls";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange }) => (
    <select
      data-testid="mock-select"
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value) || null)}
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

afterEach(() => vi.unstubAllEnvs());

describe("TenantAppControls", () => {
  it("shows the heading and Coming Soon outside development", () => {
    renderWithStore(<TenantAppControls />);
    expect(screen.getByText("Tenant App Controls")).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
  });

  it("toggles bed change helper text in development", () => {
    vi.stubEnv("MODE", "development");
    renderWithStore(<TenantAppControls />);
    expect(screen.queryByTestId("tenant-app-controls-helper-text-input")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tenant-app-controls-is-enabled-btn"));
    expect(screen.getByTestId("tenant-app-controls-helper-text-input")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tenant-app-controls-is-enabled-btn"));
    expect(screen.queryByTestId("tenant-app-controls-helper-text-input")).not.toBeInTheDocument();
  });

  it("notice period is on by default, can be selected and turned off", () => {
    vi.stubEnv("MODE", "development");
    renderWithStore(<TenantAppControls />);
    expect(screen.getByTestId("tenant-app-controls-description-textarea")).toBeInTheDocument();
    const select = screen.getByTestId("mock-select");
    fireEvent.change(select, { target: { value: "7" } });
    expect(select.value).toBe("7");
    fireEvent.click(screen.getByTestId("tenant-app-controls-notice-enabled-btn"));
    expect(screen.queryByTestId("tenant-app-controls-description-textarea")).not.toBeInTheDocument();
  });
});
