// Expense categories v2: pure helpers (API shape → screen shape, search,
// duplicate names, starter suggestions). No React, no API calls.
import { fold, unusedNames } from "../../ListsCategories/lib/listUtils";

/**
 * GET /v2/expense/category/:hostelId → [{ id, rawId, name, subs: [{ id, rawId, name }] }].
 * `id` (string) is for keys and comparisons; `rawId` is the server's value, sent back as is.
 */
export function normaliseCategories(data) {
  const list = Array.isArray(data) ? data : [];
  return list.map((category) => ({
    id: String(category.categoryId),
    rawId: category.categoryId,
    name: String(category.categoryName || "").trim(),
    subs: (category.listSubcategories || []).map((sub) => ({
      id: String(sub.subCategoryId),
      rawId: sub.subCategoryId,
      name: String(sub.subCategoryName || "").trim(),
    })),
  }));
}

/**
 * Search over category and sub-category names. A category whose own name
 * matches keeps all its sub-categories; otherwise only the matching ones
 * show, and `partial` tells the row it is a filtered view.
 */
export function searchCategories(categories, query) {
  const wanted = fold(query);
  if (!wanted) return categories.map((category) => ({ ...category, partial: false }));
  return categories.reduce((found, category) => {
    if (fold(category.name).includes(wanted)) {
      found.push({ ...category, partial: false });
    } else {
      const subs = category.subs.filter((sub) => fold(sub.name).includes(wanted));
      if (subs.length > 0) found.push({ ...category, subs, partial: true });
    }
    return found;
  }, []);
}

/** "1 sub-category", "4 sub-categories". */
export const subCount = (count) => `${count} sub-categor${count === 1 ? "y" : "ies"}`;

// Where a hostel's money usually goes. Offered as one-tap starters; each
// still goes through the normal "Add category" call.
export const STARTER_CATEGORIES = [
  "Electricity & water",
  "Groceries & food",
  "Staff salary",
  "Maintenance & repairs",
  "Housekeeping supplies",
  "Internet & cable",
  "Rent & lease",
  "Laundry",
];

/** Starter names not yet used by this property. */
export const unusedStarters = (categories) => unusedNames(STARTER_CATEGORIES, categories);
