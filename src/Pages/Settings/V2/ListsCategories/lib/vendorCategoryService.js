// Vendor categories v2: the ONLY place this screen talks to the server.
// Same Action functions and payloads as the VENDOR_CATEGORY_* sagas.
import {
  AddVendorCategory,
  DeleteVendorCategoryList,
  UpdateVendorCategory,
  VendorCategoryList,
} from "../../../../../Redux/Action/SettingsAction";
import { unwrap } from "./listService";

/** GET /v2/vendors/categories?hostelId → [{ id, rawId, name }] */
export async function getVendorCategories(hostelId) {
  const response = unwrap(await VendorCategoryList(hostelId), 200);
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map((item) => ({ id: String(item.id), rawId: item.id, name: String(item.categoryName || "").trim() }));
}

/** POST /v2/vendors/categories { categoryName, hostelId } */
export async function addVendorCategory(hostelId, name) {
  unwrap(await AddVendorCategory({ categoryName: name, hostelId }), 201);
}

/** PUT /v2/vendors/categories/:categoryId?hostelId { categoryName, categoryId, hostelId } */
export async function renameVendorCategory(hostelId, item, name) {
  unwrap(await UpdateVendorCategory({ categoryName: name, categoryId: item.rawId, hostelId }), 200);
}

/** POST /v2/vendors/categories/:categoryId/delete?hostelId */
export async function deleteVendorCategory(hostelId, item) {
  unwrap(await DeleteVendorCategoryList({ categoryId: item.rawId, hostelId }), 200);
}

/** Same characters the old form allowed: letters, digits, spaces and & ( ) / _ - */
export const sanitizeVendorCategory = (value) =>
  value.replace(/^\s+/, "").replace(/\s{2,}/g, " ").replace(/[^a-zA-Z0-9&()/_\-\s]/g, "");
