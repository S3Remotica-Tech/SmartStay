// Shared server helpers for the Lists & categories v2 screens (Expense,
// Vendor, Complaint). Each screen's own service calls the existing Action
// functions and runs the response through these, so failures can be shown on
// the screen instead of being swallowed by the sagas.
import { reportApiError } from "../../MyProfile/lib/myProfileService";
import { applyRefreshToken } from "../../Electricity/lib/electricityService";

/** Applies the refresh token, then throws unless the status is one of `okStatuses`. */
export function unwrap(response, ...okStatuses) {
  applyRefreshToken(response);
  if (!okStatuses.includes(response?.status)) {
    const error = new Error("Request failed. Please try again.");
    error.response = response;
    throw error;
  }
  return response;
}

/**
 * Message for a failed call. These endpoints answer 400 with a plain string
 * (e.g. a duplicate name), which the old sagas showed as is. Also logs out /
 * shows the network banner like the sagas' handleApiError.
 */
export function listErrorMessage(error, dispatch) {
  const fallback = reportApiError(error, dispatch);
  const data = error?.response?.data;
  if (typeof data === "string" && data.trim()) return data.trim();
  return data?.message || fallback;
}
