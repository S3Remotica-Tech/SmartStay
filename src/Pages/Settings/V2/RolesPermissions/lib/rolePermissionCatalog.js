// Roles & permissions v2: what each permission means on screen.
// Rows come from the server's module list (GET /v2/role/modules); this file
// only adds a label, a group, extra actions and a high-risk flag, matched by
// the server's moduleName (the names useHasPermission checks).
// Plan: docs/roles-permissions-v2-plan.md §2.

/** Standard permissions, in column order. `flag` is the server field. */
export const STANDARD = [
  { key: "view", label: "View", short: "V", flag: "canRead" },
  { key: "add", label: "Add", short: "C", flag: "canWrite" },
  { key: "edit", label: "Edit", short: "E", flag: "canUpdate" },
  { key: "delete", label: "Delete", short: "D", flag: "canDelete" },
];

export const GROUPS = [
  { key: "core", label: "Core" },
  { key: "tenants", label: "Tenant operations" },
  { key: "billing", label: "Billing & payments" },
  { key: "finance", label: "Finance" },
  { key: "assets", label: "Asset management" },
  { key: "admin", label: "Administration" },
  { key: "other", label: "Other" },
];

const extra = (key, label, requires = "view") => ({ key, label, requires });

/** Keyed by the server's moduleName. */
const MODULES = {
  Dashboard: { label: "Home", group: "core", extras: [extra("revenue", "View revenue figures")] },
  "Paying Guests": {
    label: "My PG",
    group: "core",
    extras: [extra("layout", "Manage floors, rooms & beds", "edit"), extra("rent", "Change room rent", "edit")],
  },
  Customers: {
    label: "Tenants",
    group: "tenants",
    extras: [
      extra("checkin", "Check-in tenant", "add"),
      extra("checkout", "Check-out tenant", "edit"),
      extra("bedChange", "Bed change approval", "edit"),
      extra("settlement", "Final settlement", "edit"),
      extra("notice", "Notice period", "edit"),
      extra("kyc", "View KYC documents"),
      extra("export", "Export tenant list"),
    ],
  },
  Booking: {
    label: "Bookings",
    group: "tenants",
    extras: [
      extra("convert", "Convert to check-in", "edit"),
      extra("cancel", "Cancel booking", "edit"),
      extra("refund", "Refund booking advance", "edit"),
    ],
  },
  Checkout: {
    label: "Check-out",
    group: "tenants",
    extras: [extra("approve", "Approve check-out", "edit"), extra("refund", "Refund deposit", "edit")],
  },
  "Walk in": { label: "Walk-ins", group: "tenants", extras: [extra("convert", "Convert to booking", "edit")] },
  Complaints: {
    label: "Complaints",
    group: "tenants",
    extras: [
      extra("assign", "Assign complaint", "edit"),
      extra("status", "Change status", "edit"),
      extra("close", "Close complaint", "edit"),
    ],
  },
  Announcement: { label: "Announcements", group: "tenants", extras: [extra("broadcast", "Send to all tenants", "add")] },
  Invoice: {
    label: "Invoices",
    group: "billing",
    highRisk: true,
    extras: [
      extra("payment", "Record payment", "edit"),
      extra("discount", "Apply discount / waiver", "edit"),
      extra("cancel", "Cancel invoice", "delete"),
      extra("reminder", "Send reminder"),
      extra("export", "Download / export"),
    ],
  },
  Receipt: {
    label: "Receipts",
    group: "billing",
    extras: [extra("share", "Download / share receipt"), extra("void", "Void receipt", "delete")],
  },
  Bills: {
    label: "Bills",
    group: "billing",
    extras: [extra("generate", "Generate bills", "add"), extra("send", "Send bills to tenants")],
  },
  "Recurring bills": { label: "Recurring bills", group: "billing", extras: [extra("pause", "Pause / resume recurring", "edit")] },
  Electricity: {
    label: "Electricity",
    group: "billing",
    extras: [extra("reading", "Add meter reading", "add"), extra("pastReadings", "Edit past readings", "edit")],
  },
  Banking: {
    label: "Banking",
    group: "finance",
    highRisk: true,
    extras: [
      extra("transfer", "Transfer between accounts", "add"),
      extra("default", "Set default account", "edit"),
      extra("balance", "View balances"),
    ],
  },
  Expense: {
    label: "Expenses",
    group: "finance",
    extras: [extra("approve", "Approve expense", "edit"), extra("export", "Export expenses")],
  },
  Vendor: { label: "Vendors", group: "finance", extras: [] },
  Reports: {
    label: "Reports",
    group: "finance",
    extras: [extra("export", "Export reports"), extra("financial", "View financial reports")],
  },
  Assets: {
    label: "Assets",
    group: "assets",
    extras: [extra("assign", "Assign to room", "edit"), extra("export", "Export assets")],
  },
  Amenities: { label: "Amenities", group: "admin", extras: [extra("assign", "Assign to tenants", "edit")] },
  Agreement: { label: "Agreements", group: "admin", extras: [] },
  User: {
    label: "Staff",
    group: "admin",
    highRisk: true,
    extras: [extra("resetPassword", "Reset staff password", "edit"), extra("block", "Block / unblock staff", "edit")],
  },
  Role: { label: "Roles & permissions", group: "admin", highRisk: true, extras: [] },
  Subscription: { label: "Subscription", group: "admin", highRisk: true, extras: [] },
};

/** Screen info for one server module; unknown names keep their own name under "Other". */
export function describeModule(moduleName) {
  const known = MODULES[String(moduleName || "").trim()];
  if (known) return { highRisk: false, ...known };
  return { label: String(moduleName || "Module"), group: "other", highRisk: false, extras: [] };
}

/** Settings permissions (the System control tab). All of them are high risk. */
export const SETTINGS_GROUPS = [
  {
    key: "account",
    label: "Account & security",
    items: [
      ["manageUsers", "Manage users"],
      ["manageRoles", "Manage roles"],
      ["resetPasswords", "Reset passwords"],
      ["blockUsers", "Block / unblock users"],
    ],
  },
  {
    key: "property",
    label: "Property setup",
    items: [
      ["pgDetails", "Manage PG details"],
      ["electricity", "Electricity settings"],
      ["billingRules", "Billing rules"],
      ["billTemplates", "Bill templates"],
      ["agreements", "Agreements & policies"],
      ["notifications", "Notifications"],
    ],
  },
  {
    key: "lists",
    label: "Lists & categories",
    items: [
      ["expenseCategories", "Expense categories"],
      ["vendorCategories", "Vendor categories"],
      ["complaintTypes", "Complaint types"],
      ["amenities", "Amenities"],
    ],
  },
  {
    key: "subscription",
    label: "Subscription & apps",
    items: [
      ["viewSubscription", "View subscription"],
      ["changePlan", "Change plan"],
      ["tenantApp", "Tenant app controls"],
      ["integrations", "Integrations"],
    ],
  },
];

export const SETTINGS_KEYS = SETTINGS_GROUPS.flatMap((group) => group.items.map(([key]) => key));

export const settingLabel = (key) =>
  SETTINGS_GROUPS.flatMap((group) => group.items).find(([itemKey]) => itemKey === key)?.[1] || key;

/** Names a new or renamed role can't take. */
export const RESERVED_NAMES = ["owner", "admin", "super admin", "master"];

/** Default roles every property starts with (used when the server sends no system flag). */
export const SYSTEM_ROLE_NAMES = ["owner", "admin", "super admin", "master", "co admin", "co-admin", "manager", "accountant", "receptionist", "warden"];

/** Full-access roles: view and duplicate only. */
export const LOCKED_ROLE_NAMES = ["owner", "admin", "super admin", "master"];
