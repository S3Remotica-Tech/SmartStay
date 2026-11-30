import React from "react";
import { TruckIcon } from "@heroicons/react/24/outline";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import NamedListV2 from "./NamedListV2";
import {
  addVendorCategory,
  deleteVendorCategory,
  getVendorCategories,
  renameVendorCategory,
  sanitizeVendorCategory,
} from "./lib/vendorCategoryService";

const CONFIG = {
  title: "Vendor categories",
  description: "Kinds of suppliers this property buys from. You pick one when you add a vendor.",
  module: "Vendor",
  noun: { one: "vendor category", many: "vendor categories", One: "Vendor category" },
  icon: TruckIcon,
  emptyMessage:
    "Group your suppliers, like the grocery shop or the plumber, so vendors are easy to find and pay. Start with a common one or add your own.",
  deleteMessage: "It's removed from this property's list and can't be picked for new vendors. This can't be undone.",
  placeholder: "e.g. Grocery supplier",
  helper: "Letters, numbers, spaces and & ( ) / _ -",
  sanitize: sanitizeVendorCategory,
  starters: [
    "Grocery supplier",
    "Milk & dairy",
    "Gas cylinder",
    "Plumber",
    "Electrician",
    "Cleaning supplies",
    "Laundry service",
    "Internet provider",
  ],
  load: getVendorCategories,
  add: addVendorCategory,
  rename: renameVendorCategory,
  remove: deleteVendorCategory,
};

/** Settings → Lists & categories → Vendor categories on Design System v2, behind VITE_VENDOR_CATEGORIES_V2. */
function VendorCategoriesV2() {
  return <NamedListV2 config={CONFIG} />;
}

export default withErrorBoundary(VendorCategoriesV2);
