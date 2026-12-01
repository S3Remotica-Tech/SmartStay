/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import SettingAgreement from "../../../Pages/Settings/Agreement/SettingAgreement";
import { renderWithStore, permissionState } from "../../testUtils";

function Probe() {
  const location = useLocation();
  return <div data-testid="probe">{location.pathname}</div>;
}

const setup = (perms) =>
  renderWithStore(
    <>
      <SettingAgreement />
      <Probe />
    </>,
    { preloadedState: permissionState("Agreement", perms), route: "/settings/agreement" },
  );

afterEach(() => vi.unstubAllEnvs());

describe("SettingAgreement", () => {
  it("shows the heading and Coming Soon outside development", () => {
    setup();
    expect(screen.getByText("Agreements & Policies")).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
  });

  it("navigates to the add template page", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-agreement-new-template-btn"));
    expect(screen.getByTestId("probe")).toHaveTextContent("/settings/add-template");
  });

  it("disables New Template without write permission", () => {
    setup({ canRead: true, canWrite: false, canUpdate: true, canDelete: true });
    expect(screen.getByTestId("setting-agreement-new-template-btn")).toBeDisabled();
  });

  it("shows permission denied without read access", () => {
    setup({ canRead: false, canWrite: true, canUpdate: true, canDelete: true });
    expect(screen.queryByText("Coming Soon")).not.toBeInTheDocument();
  });

  it("lists the sample policies in development", () => {
    vi.stubEnv("MODE", "development");
    setup();
    expect(screen.getByText("Standard Long Stay Agreement")).toBeInTheDocument();
    expect(screen.getByText("College Student Lease")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
  });

  it("updates the search text", () => {
    setup();
    const input = screen.getByTestId("setting-agreement-search-templates-input");
    fireEvent.change(input, { target: { value: "lease" } });
    expect(input).toHaveValue("lease");
  });
});
