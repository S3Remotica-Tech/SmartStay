/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { toast } from "react-toastify";
import VendorCategory from "../../../Pages/Settings/Vendor/VendorCategory";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const list = [
  { id: 11, categoryName: "Cleaning" },
  { id: 12, categoryName: "Plumbing" },
];

const setup = ({ perms, hostel = "h1", settings = { vendorCategorySuccessCode: 200, vendorCategoryList: list } } = {}) =>
  renderWithStore(<VendorCategory />, {
    preloadedState: {
      ...permissionState("Vendor", perms),
      login: { selectedHostel_Id: hostel },
      Settings: settings,
    },
  });

beforeEach(() => vi.clearAllMocks());

describe("VendorCategory", () => {
  it("requests the category list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "VENDOR_CATEGORY_LIST_SAGA", payload: "h1" });
  });

  it("renders the categories", () => {
    setup();
    expect(screen.getByText("Vendor Category")).toBeInTheDocument();
    expect(screen.getAllByText("Cleaning").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Plumbing").length).toBeGreaterThan(0);
  });

  it("clears the list reducer after copying the list", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_VENDOR_CATEGORY_LIST_REDUCER" });
  });

  it("shows the empty state", () => {
    setup({ settings: { vendorCategorySuccessCode: 200, vendorCategoryList: [] } });
    expect(screen.queryByText("Cleaning")).not.toBeInTheDocument();
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("Cleaning")).not.toBeInTheDocument();
  });

  it("disables + Vendor Category without write permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: true, canDelete: true } });
    expect(screen.getByTestId("vendor-category-vendor-category-btn")).toBeDisabled();
  });

  it("opens the add form", () => {
    setup();
    fireEvent.click(screen.getByTestId("vendor-category-vendor-category-btn"));
    expect(screen.getByText("Add Category")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("add-category-close-btn"));
    expect(screen.queryByText("Add Category")).not.toBeInTheDocument();
  });

  it("warns when adding without a hostel", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("vendor-category-vendor-category-btn"));
    expect(toast.error).toHaveBeenCalled();
    expect(screen.queryByText("Add Category")).not.toBeInTheDocument();
  });

  it("opens the edit form for a category", () => {
    setup();
    fireEvent.click(screen.getByTestId("vendor-category-show-dots-btn-1"));
    fireEvent.click(screen.getByTestId("vendor-category-edit-btn-1"));
    expect(screen.getByText("Edit Category")).toBeInTheDocument();
    expect(screen.getByTestId("add-category-category-name-input")).toHaveValue("Plumbing");
  });

  it("opens the delete dialog and dispatches the delete saga", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("vendor-category-show-dots-btn-0"));
    fireEvent.click(screen.getByTestId("vendor-category-delete-btn-0"));
    expect(screen.getByText("Delete Category ?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("delete-vendor-category-delete-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETE_VENDOR_CATEGORY_SAGA",
      payload: { categoryId: 11, hostelId: "h1" },
    });
  });

  it("disables edit and delete without permission", () => {
    setup({ perms: { canRead: true, canWrite: true, canUpdate: false, canDelete: false } });
    fireEvent.click(screen.getByTestId("vendor-category-show-dots-btn-0"));
    expect(screen.getByTestId("vendor-category-edit-btn-0")).toBeDisabled();
    expect(screen.getByTestId("vendor-category-delete-btn-0")).toBeDisabled();
  });

  it("refreshes the list after a successful create", () => {
    const { store } = setup({
      settings: { vendorCategorySuccessCode: 200, vendorCategoryList: list, createVendorCategorySuccessStatus: 201 },
    });
    const calls = store.dispatched.filter((a) => a.type === "VENDOR_CATEGORY_LIST_SAGA");
    expect(calls.length).toBeGreaterThanOrEqual(2);
    expect(store.dispatched).toContainEqual({ type: "REMOVE_VENDOR_CATEGORY_REDUCER" });
  });
});
