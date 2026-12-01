/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import VendorAddCategory from "../../../Pages/Settings/Vendor/AddCategory";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, settings = {}) =>
  renderWithStore(<VendorAddCategory show onClose={vi.fn()} {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, Settings: settings },
  });

const input = () => screen.getByTestId("add-category-category-name-input");
const submit = () => screen.getByTestId("add-category-submit-btn");

describe("Vendor AddCategory", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add Category")).not.toBeInTheDocument();
  });

  it("closes from the close button", () => {
    const close = vi.fn();
    setup({ onClose: close });
    fireEvent.click(screen.getByTestId("add-category-close-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("requires a category name", () => {
    const { store } = setup();
    fireEvent.click(submit());
    expect(screen.getByText("Please Enter Category Name")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "VENDOR_CATEGORY_SAGA")).toBeUndefined();
  });

  it("sanitises the typed value", () => {
    setup();
    fireEvent.change(input(), { target: { value: "  Food  @#  Items" } });
    // Invalid characters are stripped after whitespace collapsing, so a double space can remain.
    expect(input()).toHaveValue("Food  Items");
  });

  it("dispatches the create saga and shows Saving", () => {
    const { store } = setup();
    fireEvent.change(input(), { target: { value: "Cleaning" } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "VENDOR_CATEGORY_SAGA",
      payload: { categoryName: "Cleaning", hostelId: "h1" },
    });
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(submit()).toBeDisabled();
  });

  it("edit mode prefills, rejects no change and dispatches the update saga", () => {
    const { store } = setup({ updateDetails: { id: "c9", categoryName: "Cleaning" } });
    expect(screen.getByText("Edit Category")).toBeInTheDocument();
    expect(input()).toHaveValue("Cleaning");
    fireEvent.click(submit());
    expect(screen.getByText("No changes detected.")).toBeInTheDocument();
    fireEvent.change(input(), { target: { value: "Cleaners" } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "UPDATE_VENDOR_CATEGORY_SAGA",
      payload: { categoryName: "Cleaners", categoryId: "c9", hostelId: "h1" },
    });
  });

  it("shows the already exists error from the store", () => {
    setup({}, { vendorCategoryError: "x" });
    expect(screen.getByText("Category Name Already Exist")).toBeInTheDocument();
  });
});
