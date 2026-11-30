// Complaint types v2: the ONLY place this screen talks to the server.
// Same Action functions and payloads as the COMPLAINT-TYPE-* sagas.
import {
  Addcomplainttype,
  Complainttypelist,
  DeletecomplaintType,
  Editcomplainttype,
} from "../../../../../Redux/Action/SettingsAction";
import { unwrap } from "./listService";

/** GET /v2/ComplaintType/all-complaintTypes/:hostelId → [{ id, rawId, name }] */
export async function getComplaintTypes(hostelId) {
  const response = unwrap(await Complainttypelist(hostelId), 200);
  const list = Array.isArray(response.data) ? response.data : [];
  return list.map((item) => ({
    id: String(item.complaintTypeId),
    rawId: item.complaintTypeId,
    name: String(item.complaintTypeName || "").trim(),
  }));
}

/** POST /v2/ComplaintType { complaintTypeName, hostelId } */
export async function addComplaintType(hostelId, name) {
  unwrap(await Addcomplainttype({ complaintTypeName: name, hostelId }), 201);
}

/**
 * PUT /v2/ComplaintType/:id { complaintTypeName, isActive: true, hostelId }.
 * The old saga treated a 201 here as "name already exists".
 */
export async function renameComplaintType(hostelId, item, name) {
  const response = await Editcomplainttype({ id: item.rawId, complaintTypeName: name, isActive: true, hostelId });
  if (response?.status === 201) {
    const error = new Error(response?.data?.message || "This complaint type already exists.");
    error.response = { status: 400, data: response?.data?.message || error.message };
    throw error;
  }
  unwrap(response, 200);
}

/** DELETE /v2/ComplaintType/:id (400 when complaints still use it; the message says so). */
export async function deleteComplaintType(hostelId, item) {
  unwrap(await DeletecomplaintType(item.rawId), 200);
}

/** Same rule as the old form: letters and single spaces only. */
export const sanitizeComplaintType = (value) =>
  value.replace(/^\s+/, "").replace(/\s+/g, " ").replace(/[^a-zA-Z\s]/g, "");
