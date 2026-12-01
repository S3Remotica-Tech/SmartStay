/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import SidebarQuickActions from "../../../Components/SidebarQuickActions";
import "./matchMediaStub";
import { renderWithStore } from "../../testUtils";

const NAMES = ["Tenant", "Asset", "Vendor", "Banking", "Bills", "Complaint", "Expense"];

const setup = ({ selected = "h1", hostelId = "h1", show = true } = {}) => {
  const setShowMenuModal = vi.fn();
  const navigate = vi.fn();
  const utils = renderWithStore(
    <SidebarQuickActions
      showMenuModal={show}
      setShowMenuModal={setShowMenuModal}
      navigate={navigate}
      hostelId={hostelId}
    />,
    { preloadedState: { login: { selectedHostel_Id: selected } } },
  );
  return { ...utils, setShowMenuModal, navigate };
};

afterEach(() => window.history.pushState({}, "", "/"));

describe("SidebarQuickActions", () => {
  it("renders nothing while closed", () => {
    setup({ show: false });
    expect(screen.queryByTestId("sidebar-quick-actions-action-0")).not.toBeInTheDocument();
  });

  it("lists every quick action", () => {
    setup();
    NAMES.forEach((n) => expect(screen.getByText(n)).toBeInTheDocument());
  });

  it("filters by search text, case-insensitively", () => {
    setup();
    fireEvent.change(screen.getByTestId("sidebar-quick-actions-search-query-input"), { target: { value: "VEN" } });
    expect(screen.getByText("Vendor")).toBeInTheDocument();
    expect(screen.queryByText("Tenant")).not.toBeInTheDocument();
  });

  it("shows an empty message when nothing matches", () => {
    setup();
    fireEvent.change(screen.getByTestId("sidebar-quick-actions-search-query-input"), { target: { value: "zzz" } });
    expect(screen.getByText("No items found")).toBeInTheDocument();
  });

  it("closes and clears the search with the cross", () => {
    const { setShowMenuModal } = setup();
    const input = screen.getByTestId("sidebar-quick-actions-search-query-input");
    fireEvent.change(input, { target: { value: "ten" } });
    fireEvent.click(screen.getByTestId("sidebar-quick-actions-show-menu-modal-action"));
    expect(setShowMenuModal).toHaveBeenCalledWith(false);
    expect(input).toHaveValue("");
  });

  it.each([
    [0, "/tenant", "isTenantForm"],
    [1, "/asset", "isAssetForm"],
    [2, "/vendor", "isVendorForm"],
    [3, "/banking", "isBankingForm"],
    [4, "/invoice", "isBillsForm"],
    [5, "/compliance", "isComplaintForm"],
    [6, "/expense", "isExpenseForm"],
  ])("item %i navigates to %s with the %s flag", (index, path, flag) => {
    const { navigate, setShowMenuModal } = setup();
    fireEvent.click(screen.getByTestId(`sidebar-quick-actions-action-${index}`));
    expect(setShowMenuModal).toHaveBeenCalledWith(false);
    const [target, opts] = navigate.mock.calls[0];
    expect(target).toBe(`${path}/h1`);
    const truthy = Object.entries(opts.state)
      .filter(([, v]) => v)
      .map(([k]) => k);
    expect(truthy).toEqual([flag]);
    expect(opts.state.isReportsForm).toBe(false);
  });

  it("navigates without a hostel suffix when hostelId is empty", () => {
    const { navigate } = setup({ hostelId: "" });
    fireEvent.click(screen.getByTestId("sidebar-quick-actions-action-0"));
    expect(navigate.mock.calls[0][0]).toBe("/tenant");
  });

  it("does nothing when no hostel is selected in the store", () => {
    const { navigate, setShowMenuModal } = setup({ selected: "" });
    fireEvent.click(screen.getByTestId("sidebar-quick-actions-action-0"));
    expect(navigate).not.toHaveBeenCalled();
    expect(setShowMenuModal).not.toHaveBeenCalled();
  });

  it("highlights the entry matching the current url", () => {
    // NOTE: the component reads the global window.location, not the router location.
    window.history.pushState({}, "", "/vendor/h1");
    setup();
    expect(screen.getByText("Vendor").className).toContain("bg-indigo-50 text-indigo-600");
    expect(screen.getByText("Tenant").className).toContain("text-gray-900");
  });

  it("highlights the clicked entry", () => {
    setup();
    fireEvent.click(screen.getByText("Asset"));
    expect(screen.getByText("Asset").className).toContain("bg-indigo-50 text-indigo-600");
  });
});
