/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { toast } from "react-toastify";
import SettingExpenses from "../../../Pages/Settings/SettingExpenses";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

vi.mock("../../../Pages/Settings/Expense/AddCategory", () => ({
  default: ({ handleCloseForm, editCategory }) => (
    <div data-testid="mock-add-category">
      {editCategory ? `edit ${editCategory.categoryName}` : "add"}
      <button onClick={handleCloseForm}>close-category</button>
    </div>
  ),
}));

vi.mock("../../../Pages/Settings/Expense/AddSubCategory", () => ({
  default: ({ handleCloseForm, AddSubCategory, editSubCategory }) => (
    <div data-testid="mock-add-sub-category">
      {editSubCategory ? `edit ${editSubCategory.subCategoryName}` : `add to ${AddSubCategory.categoryName}`}
      <button onClick={handleCloseForm}>close-sub</button>
    </div>
  ),
}));

const categories = [
  {
    categoryId: 1,
    categoryName: "food",
    listSubcategories: [{ subCategoryId: 11, subCategoryName: "Snacks", cat_id: 1 }],
  },
  { categoryId: 2, categoryName: "travel", listSubcategories: [] },
];

const setup = ({ perms, hostel = "h1", settings = { getExpensesStatuscode: 200, Expences: categories } } = {}) =>
  renderWithStore(<SettingExpenses />, {
    preloadedState: {
      ...permissionState("Expense", perms),
      login: { selectedHostel_Id: hostel },
      Settings: settings,
      createAccount: {},
    },
  });

beforeEach(() => vi.clearAllMocks());

describe("SettingExpenses", () => {
  it("requests the category list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "EXPENCES-CATEGORY-LIST", payload: "h1" });
  });

  it("renders categories and sub categories", () => {
    setup();
    expect(screen.getByText("food")).toBeInTheDocument();
    expect(screen.getByText("travel")).toBeInTheDocument();
    expect(screen.getByText("Snacks")).toBeInTheDocument();
    expect(screen.getByText("No Subcategory Details are there!")).toBeInTheDocument();
  });

  it("shows the empty state with no categories", () => {
    setup({ settings: { getExpensesStatuscode: 200, Expences: [] } });
    expect(screen.queryByText("food")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Expense/).length).toBeGreaterThan(0);
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("food")).not.toBeInTheDocument();
  });

  it("disables + Category without write permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: true, canDelete: true } });
    expect(screen.getByTestId("setting-expenses-category-btn")).toBeDisabled();
  });

  it("opens and closes the add category form", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-expenses-category-btn"));
    expect(screen.getByTestId("mock-add-category")).toHaveTextContent("add");
    fireEvent.click(screen.getByText("close-category"));
    expect(screen.queryByTestId("mock-add-category")).not.toBeInTheDocument();
  });

  it("warns when adding a category without a hostel", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("setting-expenses-category-btn"));
    expect(toast.error).toHaveBeenCalled();
    expect(screen.queryByTestId("mock-add-category")).not.toBeInTheDocument();
  });

  it("opens the add sub category form for a category", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-expenses-icon-1"));
    expect(screen.getByTestId("mock-add-sub-category")).toHaveTextContent("add to food");
  });

  it("opens the edit category form from the menu", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-expenses-open-menu-id-icon-2"));
    fireEvent.click(screen.getByTestId("setting-expenses-edit-action-2"));
    expect(screen.getByTestId("mock-add-category")).toHaveTextContent("edit travel");
  });

  it("opens the edit sub category form", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-expenses-edit-img-11"));
    expect(screen.getByTestId("mock-add-sub-category")).toHaveTextContent("edit Snacks");
  });

  it("opens the category delete dialog; Delete dispatches the delete saga and shows loading", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-expenses-open-menu-id-icon-1"));
    fireEvent.click(screen.getByTestId("setting-expenses-delete-action-1"));
    expect(screen.getByText("Delete Category?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setting-expenses-delete-btn"));
    expect(store.dispatched.find((a) => a.type === "DELETE_EXPENSE_CATEGORY_SAGA")).toBeDefined();
    expect(screen.getByTestId("setting-expenses-delete-btn")).toBeDisabled();
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("Cancel closes the category delete dialog without dispatching", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-expenses-open-menu-id-icon-1"));
    fireEvent.click(screen.getByTestId("setting-expenses-delete-action-1"));
    fireEvent.click(screen.getByTestId("setting-expenses-cancel-btn"));
    expect(store.dispatched.find((a) => a.type === "DELETE_EXPENSE_CATEGORY_SAGA")).toBeUndefined();
  });

  it("opens the sub category delete dialog", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-expenses-delete-img-11"));
    expect(screen.getByText("Delete Sub-Category?")).toBeInTheDocument();
  });

  it("does nothing on edit or delete without permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: false, canDelete: false } });
    fireEvent.click(screen.getByTestId("setting-expenses-icon-1"));
    fireEvent.click(screen.getByTestId("setting-expenses-edit-img-11"));
    fireEvent.click(screen.getByTestId("setting-expenses-delete-img-11"));
    expect(screen.queryByTestId("mock-add-sub-category")).not.toBeInTheDocument();
    expect(screen.queryByText("Delete Sub-Category?")).not.toBeInTheDocument();
  });

  it("refreshes the list after a successful add", () => {
    vi.useFakeTimers();
    const { store } = setup({ settings: { getExpensesStatuscode: 200, Expences: categories, addexpencesStatuscode: 201 } });
    vi.advanceTimersByTime(200);
    const calls = store.dispatched.filter((a) => a.type === "EXPENCES-CATEGORY-LIST");
    expect(calls.length).toBeGreaterThanOrEqual(2);
    vi.useRealTimers();
  });
});
