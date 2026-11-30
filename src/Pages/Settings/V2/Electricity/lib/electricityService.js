// Electricity rule v2 — the ONLY place this screen talks to the server.
// Calls the same Action functions the EB-BILLING-UNIT-LIST / -ADD sagas use,
// so a failed load or save can be shown on the screen instead of being
// swallowed. After a save the Redux copy is refreshed for other screens.
import Cookies from "universal-cookie";
import { AddEBBillingUnit, GetEBBillingUnit } from "../../../../../Redux/Action/SettingsAction";
import { reportApiError } from "../../MyProfile/lib/myProfileService";
import { normaliseRule, ruleToApi } from "./electricityRule";

// Same token handling the sagas apply after every V2 call (also used by Billing rule v2).
export function applyRefreshToken(response) {
  const cookies = new Cookies();
  if (response?.data?.refresh_token) {
    cookies.set("token", response.data.refresh_token, { path: "/" });
  } else if (response?.status === 206) {
    cookies.set("access-denied", response.status, { path: "/" });
  }
}

function unwrap(response) {
  applyRefreshToken(response);
  if (response?.status !== 200) {
    const error = new Error("Request failed. Please try again.");
    error.response = response;
    throw error;
  }
  return response;
}

/**
 * Message for a failed call. The EB endpoints answer 400/403 with a plain
 * string body (the old saga showed it as is). Also logs out / shows the
 * network banner like the sagas' handleApiError.
 */
export function electricityErrorMessage(error, dispatch) {
  const fallback = reportApiError(error, dispatch);
  const data = error?.response?.data;
  return (typeof data === "string" && data.trim()) || fallback;
}

export async function getElectricityRule(dispatch, hostelId) {
  const response = unwrap(await GetEBBillingUnit(hostelId));
  const responseHostelId = String(response?.data?.hostelId || "");
  if (responseHostelId) dispatch({ type: "SAVE_RESPONSE_HOSTEL", payload: responseHostelId });
  return normaliseRule(response.data);
}

/** Saves the rule, then refreshes state.Settings.EBBillingUnitlist for the rest of the app. */
export async function saveElectricityRule(dispatch, hostelId, values) {
  unwrap(await AddEBBillingUnit({ hostelId, ebConfigs: ruleToApi(values) }));
  dispatch({ type: "EB-BILLING-UNIT-LIST", payload: hostelId });
}
