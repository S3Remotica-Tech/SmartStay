// Expense categories v2: the ONLY place this screen talks to the server.
// Calls the same Action functions the EXPENCES-CATEGORY-* sagas use, so a
// failed load or save shows on the screen (the sagas swallow 400s into
// Redux). Delete is not here: DeleteExpencesCategoryList is a stub with no
// endpoint, and the old screen's delete button was disabled ("Coming soon").
import {
  AddExpencesCategory,
  EditExpencesCategory,
  EditExpencesSubCategory,
  ExpencesCategorylist,
} from "../../../../../Redux/Action/SettingsAction";
// Errors: shown with listErrorMessage (ListsCategories/lib/listService).
import { unwrap } from "../../ListsCategories/lib/listService";
import { normaliseCategories } from "./expenseCategories";

/** GET /v2/expense/category/:hostelId */
export async function getExpenseCategories(hostelId) {
  const response = unwrap(await ExpencesCategorylist(hostelId), 200);
  return normaliseCategories(response.data);
}

/** POST /v2/expense/category/:hostelId { hostelId, categoryName } */
export async function addCategory(hostelId, name) {
  unwrap(await AddExpencesCategory({ hostelId, categoryName: name }), 201);
}

/** PUT /v2/expense/category/:hostelId/:categoryId { hostelId, categoryId, newCategoryName } */
export async function renameCategory(hostelId, categoryId, name) {
  unwrap(await EditExpencesCategory({ hostelId, categoryId, newCategoryName: name }), 200);
}

/** POST /v2/expense/category/:hostelId { hostelId, categoryId, subCategory } */
export async function addSubCategory(hostelId, categoryId, name) {
  unwrap(await AddExpencesCategory({ hostelId, categoryId, subCategory: name }), 201);
}

/** PUT /v2/expense/subCategory/:hostelId/:subCategoryId { hostelId, subCategoryId, newSubCategoryName } */
export async function renameSubCategory(hostelId, subCategoryId, name) {
  unwrap(await EditExpencesSubCategory({ hostelId, subCategoryId, newSubCategoryName: name }), 200);
}
