/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { useLocation } from "react-router-dom";
import SettingAllPages from "../../../Pages/Settings/SettingAllPages";
import { renderWithStore } from "../../testUtils";

function Probe() {
  const location = useLocation();
  return <div data-testid="probe">{location.pathname}</div>;
}

const setup = ({ route = "/settings/general", login = { selectedHostel_Id: "h1" }, PgList = {} } = {}) =>
  renderWithStore(
    <>
      <SettingAllPages isVisibleSidebar={false} />
      <Probe />
    </>,
    { route, preloadedState: { login, PgList } },
  );

const path = () => screen.getByTestId("probe").textContent;

afterEach(() => vi.unstubAllEnvs());

describe("SettingAllPages", () => {
  it("renders the settings header and the main menu", () => {
    setup();
    expect(screen.getByText("Close Settings")).toBeInTheDocument();
    ["General", "Organization", "PG Configuration", "Lists & Categories", "User Management", "Tenant App Controls"].forEach(
      (label) => expect(screen.getAllByText(label).length).toBeGreaterThan(0),
    );
  });

  it("closes to the hostel dashboard", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-all-pages-close-settings-btn"));
    expect(path()).toBe("/dashboard/h1");
  });

  it("closes to the plain dashboard without a hostel", () => {
    setup({ login: {} });
    fireEvent.click(screen.getByTestId("setting-all-pages-close-settings-btn"));
    expect(path()).toBe("/dashboard");
  });

  it("filters the main menu by the search text", () => {
    setup();
    fireEvent.change(screen.getByTestId("setting-all-pages-settings-filter-input"), { target: { value: "organ" } });
    expect(screen.getByTestId("setting-all-pages-active-menu-btn-organization")).toBeInTheDocument();
    expect(screen.queryByTestId("setting-all-pages-active-menu-btn-general")).not.toBeInTheDocument();
  });

  it("navigates to the first sub page of a menu under the hostel", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-all-pages-active-menu-btn-organization"));
    expect(path()).toBe("/settings/h1/manage-pg");
    expect(screen.getByTestId("setting-all-pages-settings-navigate-btn-security")).toBeInTheDocument();
  });

  it("navigates without a hostel id", () => {
    setup({ login: {} });
    fireEvent.click(screen.getByTestId("setting-all-pages-active-menu-btn-user-management"));
    expect(path()).toBe("/settings/user");
  });

  it("goes directly to tenant app controls and hides the sub menu", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-all-pages-active-menu-btn-tenant-app-controls"));
    expect(path()).toBe("/settings/h1/tenant-app-controls");
    expect(screen.queryByTestId("setting-all-pages-settings-navigate-btn-tenant-app-controls")).not.toBeInTheDocument();
  });

  it("navigates between sub pages", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-all-pages-active-menu-btn-organization"));
    fireEvent.click(screen.getByTestId("setting-all-pages-settings-navigate-btn-security"));
    expect(path()).toBe("/settings/h1/security");
  });

  // Suspected app bug: the URL effect destructures `([route])` from `[label, route]` pairs,
  // so it compares the label (e.g. "Expense Category") to the url segment and never matches.
  // Opening a deep link therefore does not open the matching sub menu.
  it("does not open the matching sub menu from a deep link (current behaviour)", () => {
    setup({ route: "/settings/h1/expenses" });
    expect(screen.queryByTestId("setting-all-pages-settings-navigate-btn-vendor-category")).not.toBeInTheDocument();
  });

  it("hides the menus on the new bill templates page", () => {
    setup({ route: "/settings/h1/bill-templates" });
    expect(screen.queryByTestId("setting-all-pages-settings-filter-input")).not.toBeInTheDocument();
  });

  it("redirects to manage pg when manage is enabled", () => {
    setup({ route: "/settings/h1/general", PgList: { isManageEnable: true } });
    expect(path()).toBe("/settings/manage-pg");
  });

  it("lists dev-only sub menus in development", () => {
    vi.stubEnv("MODE", "development");
    setup();
    fireEvent.click(screen.getByTestId("setting-all-pages-active-menu-btn-organization"));
    expect(screen.getByTestId("setting-all-pages-settings-navigate-btn-manage-pg-new")).toBeInTheDocument();
  });
});
