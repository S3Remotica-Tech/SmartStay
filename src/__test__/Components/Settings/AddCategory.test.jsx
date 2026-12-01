/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AddCategory from "../../../Pages/Settings/Expense/AddCategory";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}, extra = {}) =>
  renderWithStore(<AddCategory show handleCloseForm={vi.fn()} {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, Settings: {}, UsersList: {}, ...extra },
  });

const input = () => screen.getByTestId("add-category-category-input");
const submit = () => screen.getByTestId("add-category-submit-btn");

describe("AddCategory", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add Category")).not.toBeInTheDocument();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleCloseForm: close });
    fireEvent.click(screen.getByTestId("add-category-close-form-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("validates an empty category on submit", () => {
    const { store } = setup();
    fireEvent.click(submit());
    expect(screen.getByText("Please enter category")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EXPENCES-CATEGORY-ADD")).toBeUndefined();
  });

  it("shows inline validation while clearing the field", () => {
    setup();
    fireEvent.change(input(), { target: { value: "a" } });
    fireEvent.change(input(), { target: { value: " " } });
    expect(screen.getByText("Please enter category")).toBeInTheDocument();
  });

  it("dispatches the add saga with a trimmed name and shows Saving", () => {
    const { store } = setup();
    fireEvent.change(input(), { target: { value: "  Food " } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "EXPENCES-CATEGORY-ADD",
      payload: { hostelId: "h1", categoryName: "Food" },
    });
    expect(submit()).toBeDisabled();
    expect(submit()).toHaveTextContent("Saving...");
  });

  it("edit mode prefills, rejects unchanged name and dispatches edit", () => {
    const { store } = setup({ editCategory: { categoryName: "Food", categoryId: "c1" } });
    expect(screen.getByText("Edit Category")).toBeInTheDocument();
    expect(input()).toHaveValue("Food");
    fireEvent.click(submit());
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
    fireEvent.change(input(), { target: { value: "Travel" } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "EDIT_EXPENCES_CATEGORY",
      payload: { hostelId: "h1", newCategoryName: "Travel", categoryId: "c1" },
    });
  });

  it("shows the duplicate error from the store", () => {
    setup({}, { Settings: { alreadycategoryerror: "Category already exists" } });
    expect(screen.getByText("Category already exists")).toBeInTheDocument();
  });
});
