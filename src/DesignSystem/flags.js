// Design System v2 rollout switches. Each screen moves to v2 behind its own
// flag so it can be turned off without touching the screen code.
// Opt-in: Settings v2 renders only when VITE_SETTINGS_V2=true (e.g. in a local
// .env.development.local). Unset or anything else keeps the current screens.
export const SETTINGS_V2 = import.meta.env.VITE_SETTINGS_V2 === "true";
// Manage PG on v2 (Settings → Organization → Manage PG): VITE_MANAGE_PG_V2=true.
export const MANAGE_PG_V2 = import.meta.env.VITE_MANAGE_PG_V2 === "true";
// Electricity rule on v2 (Settings → PG configuration → Electricity): VITE_ELECTRICITY_V2=true.
export const ELECTRICITY_V2 = import.meta.env.VITE_ELECTRICITY_V2 === "true";
// Billing rule on v2 (Settings → PG configuration → Billing rule): VITE_BILLING_RULE_V2=true.
export const BILLING_RULE_V2 = import.meta.env.VITE_BILLING_RULE_V2 === "true";
// Bill templates (new) on v2 (Settings → PG configuration → Bill templates new): VITE_BILL_TEMPLATES_V2=true.
export const BILL_TEMPLATES_V2 = import.meta.env.VITE_BILL_TEMPLATES_V2 === "true";
// Agreements & policies on v2 (Settings → PG configuration → Agreements & policies): VITE_AGREEMENTS_V2=true.
export const AGREEMENTS_V2 = import.meta.env.VITE_AGREEMENTS_V2 === "true";
// Notifications on v2 (Settings → PG configuration → Notifications, plus the
// Notifications card in My profile): VITE_NOTIFICATIONS_V2=true.
export const NOTIFICATIONS_V2 = import.meta.env.VITE_NOTIFICATIONS_V2 === "true";
// Expense categories on v2 (Settings → Lists & categories → Expense category): VITE_EXPENSE_CATEGORIES_V2=true.
export const EXPENSE_CATEGORIES_V2 = import.meta.env.VITE_EXPENSE_CATEGORIES_V2 === "true";
// Vendor categories on v2 (Settings → Lists & categories → Vendor categories): VITE_VENDOR_CATEGORIES_V2=true.
export const VENDOR_CATEGORIES_V2 = import.meta.env.VITE_VENDOR_CATEGORIES_V2 === "true";
// Complaint types on v2 (Settings → Lists & categories → Complaints category): VITE_COMPLAINT_TYPES_V2=true.
export const COMPLAINT_TYPES_V2 = import.meta.env.VITE_COMPLAINT_TYPES_V2 === "true";
// Amenities on v2 (Settings → Lists & categories → Amenities, with the assign-to-tenants drawer): VITE_AMENITIES_V2=true.
export const AMENITIES_V2 = import.meta.env.VITE_AMENITIES_V2 === "true";
// Roles & permissions on v2: Settings → Roles & permissions → Roles & permissions replaces the old screen
// (route `role`); unset, the old screen renders. VITE_ROLES_PERMISSIONS_V2=true. Plan: docs/roles-permissions-v2-plan.md.
export const ROLES_PERMISSIONS_V2 = import.meta.env.VITE_ROLES_PERMISSIONS_V2 === "true";
// Staff on v2, laid out like Manage PG: Settings → Roles & permissions → Staff replaces the old screen
// (route `user`); unset, the old screen renders. VITE_STAFF_V2=true.
export const STAFF_V2 = import.meta.env.VITE_STAFF_V2 === "true";
// Subscription & billing on v2: Settings → Billing & plans → Billing (route `subscription`) and Plans
// (route `allplans`) replace the old screens; unset, the old screens render. VITE_SUBSCRIPTION_V2=true.
// Plan: src/Pages/Settings/V2/Subscription/plan.md.
export const SUBSCRIPTION_V2 = import.meta.env.VITE_SUBSCRIPTION_V2 === "true";
