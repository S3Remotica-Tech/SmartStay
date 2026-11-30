// Notifications v2 — the ONLY place these screens talk to the server.
// DUMMY: replace with API. There are no endpoints for notification
// preferences yet (/v2/notification/:hostelId is the inbox, not settings),
// so they live in memory and reset on a full page reload. Every function is
// async and returns what the screen shows, so real endpoints change this file only.
import { PERSONAL_DEFAULTS, TENANT_DEFAULTS, withCell } from "./notifications";

/** Saving works only in development until the API exists; elsewhere the screens are view-only. */
export const PREFERENCES_LIVE = import.meta.env.MODE === "development";

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (value) => JSON.parse(JSON.stringify(value));

const tenantStores = new Map();
let personalStore = null;

/** Messages a property sends its tenants: { [event]: { [channel]: boolean } }. */
export async function loadTenantNotifications(hostelId) {
  await wait(300);
  if (!tenantStores.has(hostelId)) tenantStores.set(hostelId, clone(TENANT_DEFAULTS));
  return clone(tenantStores.get(hostelId));
}

export async function saveTenantNotification(hostelId, event, channel, enabled) {
  await wait();
  const current = tenantStores.get(hostelId) || clone(TENANT_DEFAULTS);
  tenantStores.set(hostelId, withCell(current, event, channel, enabled));
}

/** Where updates reach the signed-in person (the same for every property). */
export async function loadMyNotifications() {
  await wait(300);
  if (!personalStore) personalStore = clone(PERSONAL_DEFAULTS);
  return clone(personalStore);
}

export async function saveMyNotification(event, channel, enabled) {
  await wait();
  personalStore = withCell(personalStore || clone(PERSONAL_DEFAULTS), event, channel, enabled);
}
