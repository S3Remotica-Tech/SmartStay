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
