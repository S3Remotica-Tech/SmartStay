// Billing rule v2 — the ONLY place this screen talks to the server.
// Calls the same Action functions the SETTINGS_GET_RECURRING /
// SETTINGSADD_RECURRING sagas use, so a failed load or save is shown on the
// screen instead of being swallowed. After a save the Redux copies other
// screens read (billing rule, hostel details with canModifyBilling) are
// refreshed. Late fee has no API yet, so nothing here saves it.
import { SettingsAddRecurring, SettingsGetRecurring } from "../../../../../Redux/Action/SettingsAction";
import { applyRefreshToken } from "../../Electricity/lib/electricityService";
import { reportApiError } from "../../MyProfile/lib/myProfileService";
import { cycleToApi, normaliseRule, paymentsToApi } from "./billingRule";

function unwrap(response, okStatuses = [200]) {
  applyRefreshToken(response);
  if (!okStatuses.includes(response?.status)) {
    const error = new Error("Request failed. Please try again.");
    error.response = response;
    throw error;
  }
  return response;
}

/**
 * Message for a failed call. The billing endpoint answers 400/403 with a
 * plain string body (the old saga showed it as is). Also logs out / shows
 * the network banner like the sagas' handleApiError.
 */
export function billingRuleErrorMessage(error, dispatch) {
  const fallback = reportApiError(error, dispatch);
  const data = error?.response?.data;
  return (typeof data === "string" && data.trim()) || fallback;
}

/** The saved rule, or null when the property has none yet (the API answers 201). */
export async function getBillingRule(dispatch, hostelId) {
  const response = unwrap(await SettingsGetRecurring({ hostelId }), [200, 201]);
  const responseHostelId = String(response?.data?.hostelId || "");
  if (responseHostelId) dispatch({ type: "SAVE_RESPONSE_HOSTEL", payload: responseHostelId });
  if (response.status === 201) return null;
  return normaliseRule(response.data);
}

/** Refreshes the Redux copies the rest of the app reads; call once after the last save. */
export function refreshShared(dispatch, hostelId) {
  dispatch({ type: "SETTINGS_GET_RECURRING", payload: { hostelId } });
  dispatch({ type: "PARTICULAR_HOSTEL_DETAILS", payload: { hostel_id: hostelId } });
}

/** Save 1: billing method, start day and prepaid / postpaid. */
export async function saveBillingCycle(hostelId, values) {
  unwrap(await SettingsAddRecurring(cycleToApi(hostelId, values)));
}

/** Save 2: due days, grace period, reminders and notice period (always sent together). */
export async function savePaymentSettings(hostelId, values) {
  unwrap(await SettingsAddRecurring(paymentsToApi(hostelId, values)));
}
