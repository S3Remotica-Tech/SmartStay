// Amenities v2: the ONLY place this screen talks to the server.
// Same Action functions and payloads as the AMENITIESLIST / ADD_AMENITIY /
// AMENITIESUPDATE / DELETEAMENITIES / GET_PARTICULAR_AMENITIES /
// ASSIGNAMENITIES / UNASSIGNAMENITIES sagas.
import {
  AddAmenity,
  AssignAmenities,
  DeleteAmenities,
  GetAmenities,
  ParticularAmentityList,
  UnAssignAmenities,
  UpdateAmenities,
} from "../../../../../Redux/Action/InvoiceAction";
import {
  buildAmenityPayload,
  getAmenityPlans,
  isAmenityActive,
  toFormPlans,
} from "../../../../AmenitiesFile/amenityPlanUtils";
import { unwrap } from "../../ListsCategories/lib/listService";

/** One amenity for the screen. `raw` is the server object, kept for payloads. */
const toAmenity = (raw) => ({
  id: String(raw.amenityId),
  rawId: raw.amenityId,
  name: String(raw.amenityName || "").trim(),
  description: String(raw.description || "").trim(),
  proRate: Boolean(raw.proRate),
  active: isAmenityActive(raw),
  plans: getAmenityPlans(raw),
  raw,
});

/** GET /v2/amenity/:hostelId (201 = no amenities yet) → amenities */
export async function getAmenities(hostelId) {
  const response = unwrap(await GetAmenities(hostelId), 200, 201);
  if (response.status === 201) return [];
  const list = response.data?.amenities ?? response.data;
  return (Array.isArray(list) ? list : []).map(toAmenity);
}

/** POST /v2/amenity/:hostelId (body from buildAmenityPayload) */
export async function addAmenity(hostelId, payload) {
  unwrap(await AddAmenity(hostelId, payload), 200);
}

/** PUT /v2/amenity/:hostelId/:amenityId (body from buildAmenityPayload) */
export async function updateAmenity(hostelId, amenity, payload) {
  unwrap(await UpdateAmenities(hostelId, amenity.rawId, payload), 200);
}

/** The amenity's current details as a request body, so a partial change never drops plans or description. */
const currentBody = (amenity, overrides) =>
  buildAmenityPayload({
    amenityName: amenity.raw.amenityName,
    description: amenity.raw.description,
    plans: amenity.raw.plans?.length ? toFormPlans(amenity.raw) : [],
    proRate: Boolean(amenity.raw.proRate),
    legacyAmount: amenity.raw.amenityAmount,
    ...overrides,
  });

/** Same update the old list's Pro-Rate switch sent. */
export async function setAmenityProRate(hostelId, amenity, proRate) {
  await updateAmenity(hostelId, amenity, currentBody(amenity, { proRate }));
}

/** Same add the old menu's Duplicate sent: name suffixed "Copy". */
export async function duplicateAmenity(hostelId, amenity) {
  await addAmenity(hostelId, currentBody(amenity, { amenityName: `${amenity.raw.amenityName} Copy` }));
}

/** DELETE /v2/amenity/:amenityId/:hostelId. 400 = still given to tenants. */
export async function deleteAmenity(hostelId, amenity) {
  unwrap(await DeleteAmenities(amenity.rawId, hostelId), 200);
}

const toTenant = (raw) => ({
  id: String(raw.customerId),
  rawId: raw.customerId,
  name: String(raw.customerName || "").trim(),
  initials: raw.initials || "",
  photo: raw.profilePic && raw.profilePic !== "0" ? raw.profilePic : "",
  floor: raw.floorName || "",
  room: raw.roomName || "",
  bed: raw.bedName || "",
  mobile: raw.mobile ? `${raw.countryCode || ""} ${raw.mobile}`.trim() : "",
  booked: Boolean(raw.isBooked),
  onNotice: Boolean(raw.onNotice),
  // The server says who can be given the amenity (e.g. not before they have a bed).
  canAssign: raw.canAssign !== false,
  ending: Boolean(raw.ending),
  endDate: raw.endDate || "",
});

/** GET /v2/amenity/:hostelId/:amenityId → { assigned, unassigned } tenants */
export async function getAmenityTenants(hostelId, amenity) {
  const response = unwrap(await ParticularAmentityList(hostelId, amenity.rawId), 200);
  const list = (value) => (Array.isArray(value) ? value : []).map(toTenant);
  return {
    assigned: list(response.data?.assignedCustomers),
    unassigned: list(response.data?.unassignedCustomers),
  };
}

/** PUT /v2/amenity/assign/:hostelId/:amenityId { customers } */
export async function assignTenants(hostelId, amenity, tenants) {
  unwrap(await AssignAmenities(hostelId, amenity.rawId, tenants.map((tenant) => tenant.rawId)), 200);
}

/** PUT /v2/amenity/unAssign/:hostelId/:amenityId { customers } */
export async function unassignTenants(hostelId, amenity, tenants) {
  unwrap(await UnAssignAmenities(hostelId, amenity.rawId, tenants.map((tenant) => tenant.rawId)), 200);
}

/** Same rule as the old form: letters and single spaces, no leading space. */
export const sanitizeAmenityName = (value) =>
  value.replace(/^\s+/, "").replace(/\s{2,}/g, " ").replace(/[^a-zA-Z\s]/g, "");

/** Plan prices are whole rupees (the old form accepted digits only). */
export const sanitizePlanAmount = (value) => value.replace(/\D/g, "").slice(0, 7);
