/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import DeleteVendorCategory from "../../../Pages/Settings/Vendor/DeleteVendorCategory";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, settings = {}) =>
  renderWithStore(<DeleteVendorCategory show handleClose={vi.fn()} deleteId="c1" {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, Settings: settings },
  });

describe("DeleteVendorCategory", () => {
  it("renders the confirmation", () => {
    setup();
    expect(screen.getByText("Delete Category ?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to delete the Category ?")).toBeInTheDocument();
  });

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Delete Category ?")).not.toBeInTheDocument();
  });

  it("closes on cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("delete-vendor-category-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("dispatches the delete saga and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("delete-vendor-category-delete-btn"));
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_VENDOR_CATEGORY_ERROR" });
    expect(store.dispatched).toContainEqual({
      type: "DELETE_VENDOR_CATEGORY_SAGA",
      payload: { categoryId: "c1", hostelId: "h1" },
    });
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
    expect(screen.getByTestId("delete-vendor-category-delete-btn")).toBeDisabled();
  });

  it("does not dispatch the delete without an id", () => {
    const { store } = setup({ deleteId: "" });
    fireEvent.click(screen.getByTestId("delete-vendor-category-delete-btn"));
    expect(store.dispatched.find((a) => a.type === "DELETE_VENDOR_CATEGORY_SAGA")).toBeUndefined();
  });

  it("stops loading when the API reports an error", () => {
    setup({}, { deleteCategoryError: "In use" });
    expect(screen.getByTestId("delete-vendor-category-delete-btn")).toBeEnabled();
  });
});
