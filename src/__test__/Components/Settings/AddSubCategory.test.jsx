/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AddSubCategory from "../../../Pages/Settings/Expense/AddSubCategory";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, extra = {}) =>
  renderWithStore(
    <AddSubCategory show handleCloseForm={vi.fn()} AddSubCategory={{ categoryId: "c1" }} {...props} />,
    { preloadedState: { login: { selectedHostel_Id: "h1" }, Settings: {}, UsersList: {}, ...extra } },
  );

const input = () => screen.getByTestId("add-sub-category-sub-category-input");
const submit = () => screen.getByTestId("add-sub-category-submit-btn");

describe("AddSubCategory", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add Sub Category")).not.toBeInTheDocument();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleCloseForm: close });
    fireEvent.click(screen.getByTestId("add-sub-category-close-form-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("validates empty input on submit", () => {
    const { store } = setup();
    fireEvent.click(submit());
    expect(screen.getByText("Please Enter Sub Category")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EXPENCES-CATEGORY-ADD")).toBeUndefined();
  });

  it("shows inline validation when cleared", () => {
    setup();
    fireEvent.change(input(), { target: { value: " " } });
    expect(screen.getByText("Please enter sub category")).toBeInTheDocument();
  });

  it("dispatches add saga with category id and shows Saving", () => {
    const { store } = setup();
    fireEvent.change(input(), { target: { value: " Snacks " } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "EXPENCES-CATEGORY-ADD",
      payload: { hostelId: "h1", categoryId: "c1", subCategory: "Snacks" },
    });
    expect(submit()).toBeDisabled();
    expect(screen.getByText("Saving...")).toBeInTheDocument();
  });

  it("edit mode prefills, rejects no change, dispatches edit", () => {
    const { store } = setup({ editSubCategory: { subCategoryName: "Snacks", subCategoryId: "s1" } });
    expect(screen.getByText("Edit Sub Category")).toBeInTheDocument();
    expect(input()).toHaveValue("Snacks");
    fireEvent.click(submit());
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
    fireEvent.change(input(), { target: { value: "Tea" } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "EDITSUBCATEGORYSAGA",
      payload: { subCategoryId: "s1", hostelId: "h1", newSubCategoryName: "Tea" },
    });
  });

  it("shows duplicate error from the store", () => {
    setup({}, { Settings: { alreadycategoryerror: "Already exists" } });
    expect(screen.getByText("Already exists")).toBeInTheDocument();
  });
});
