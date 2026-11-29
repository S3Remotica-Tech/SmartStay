// Manage PG v2 — the ONLY place this screen talks to the server.
//
// Reads use the existing Redux saga flow: HOSTELLIST (GET /v2/hostel →
// state.UsersList.hostelList) and PARTICULAR_HOSTEL_DETAILS (dispatched by
// refreshProperty / switchProperty).
// Writes call the same Action functions the UPDATEPG / DELETEHOSTELIMAGES
// sagas call (updatePgList, deleteHostelImages), so a 4xx answer can be shown
// in the drawer instead of being swallowed, then refresh the Redux list.
// Everything the backend has no endpoint for yet is a dummy marked
// `DUMMY: replace with API`; flip its DUMMY_ACTIONS entry to false once the
// real branch is written.
import Cookies from "universal-cookie";
import { deleteHostelImages, updatePgList } from "../../../../../Redux/Action/PgListAction";
import { reportApiError, switchProperty } from "../../MyProfile/lib/myProfileService";
import { DOCUMENTS_MOCK, PROFILE_MOCK, SERVICES_MOCK, TAX_MOCK } from "./managePgMock";
import { splitMobile } from "./managePgUtils";

export { reportApiError, switchProperty };

export const DUMMY_ACTIONS = {
  updateDetails: false, // PUT /v2/hostel/:hostelId (name, contact, address)
  updateImages: false, // PUT /v2/hostel/:hostelId (logo + photos)
  deletePhoto: false, // DELETE /v2/hostel/:hostelId/additional-images/:imageId
  removeLogo: true, // no endpoint clears mainImage
  profile: true, // PATCH /v2/hostel/:hostelId/profile (type / audience)
  tax: true, // POST /v2/hostel/:hostelId/tax
  servicesRules: true, // POST /v2/hostel/:hostelId/services-rules
  documents: true, // no documents endpoints
  stats: true, // active tenants per property
};

// ---------------------------------------------------------------- dummies
// Fields with no backend yet (type / audience, tax, services & rules, active
// tenants) are shown with dummy data only in development builds; QA and
// production hide them until the real API exists.
export const SHOW_DUMMY_DATA = import.meta.env.MODE === "development";
const DUMMY_LATENCY_MS = 450;
// 0–1. Raise it to see every error state with dummy calls.
const DUMMY_FAIL_RATE = 0;

function dummyResponse(data, status = 200) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < DUMMY_FAIL_RATE) {
        const error = new Error("Something went wrong. Please try again.");
        error.response = { status: 400, data: { message: error.message } };
        reject(error);
        return;
      }
      resolve({ status, data });
    }, DUMMY_LATENCY_MS);
  });
}

// Dummy writes live in memory, per property, until the page reloads.
const store = new Map(); // hostelId → { profile, tax, services, documents }
const clone = (value) => JSON.parse(JSON.stringify(value));
function extrasOf(hostelId) {
  if (!store.has(hostelId)) {
    store.set(hostelId, {
      profile: clone(PROFILE_MOCK),
      tax: clone(TAX_MOCK),
      services: clone(SERVICES_MOCK),
      documents: clone(DOCUMENTS_MOCK),
    });
  }
  return store.get(hostelId);
}

// ------------------------------------------------------------- real calls
// Same token handling the sagas apply after every V2 call (PgListSaga refreshToken).
function applyRefreshToken(response) {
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
    const data = response?.data;
    const error = new Error(
      (typeof data === "string" && data.trim()) || data?.message || "Request failed. Please try again.",
    );
    error.response = response;
    throw error;
  }
  return response;
}

/** Re-reads the property list and the selected property's details (sagas). */
export function refreshProperty(dispatch, hostelId) {
  dispatch({ type: "HOSTELLIST" });
  if (hostelId) dispatch({ type: "PARTICULAR_HOSTEL_DETAILS", payload: { hostel_id: hostelId } });
}

// PUT /v2/hostel/:id always takes the full record (AddPg edit payload):
// unchanged fields are sent back as they are, and additionalImages lists the
// photos to keep (existing URLs) plus new files.
function updatePayload(property, { details, logoFile, photos } = {}) {
  const d = details || {};
  const pick = (key) => (d[key] !== undefined ? d[key] : property[key]);
  const { prefix } = splitMobile(property.mobile);
  const mobile = d.mobile !== undefined ? `${prefix}${d.mobile}` : property.mobile;
  return {
    hostelId: property.id,
    mainImage: logoFile || (property.logo ? property.logo : null),
    additionalImages: photos || property.photos.map((photo) => photo.url),
    payloads: {
      hostelName: pick("name"),
      mobile: `${mobile}`,
      pincode: Number(pick("pincode")),
      city: pick("city"),
      state: pick("state"),
      emailId: pick("email"),
      houseNo: pick("houseNo"),
      street: pick("street"),
      landmark: pick("landmark"),
    },
  };
}

/** details: { name, mobile (10 digits), email, houseNo, street, landmark, city, state, pincode } */
export async function updateDetails(dispatch, property, details) {
  if (DUMMY_ACTIONS.updateDetails) {
    await dummyResponse({ statusCode: 200 });
  } else {
    unwrap(await updatePgList(updatePayload(property, { details })));
  }
  refreshProperty(dispatch, property.id);
}

export async function replaceLogo(dispatch, property, file) {
  if (DUMMY_ACTIONS.updateImages) await dummyResponse({ statusCode: 200 });
  else unwrap(await updatePgList(updatePayload(property, { logoFile: file })));
  refreshProperty(dispatch, property.id);
}

export async function removeLogo(dispatch, property) {
  // DUMMY: replace with API — PUT /v2/hostel/:id keeps mainImage when none is sent.
  await dummyResponse({ statusCode: 200, hostelId: property.id });
  refreshProperty(dispatch, property.id);
}

/** files: new photo Files, appended after the photos already uploaded. */
export async function addPhotos(dispatch, property, files) {
  const photos = [...property.photos.map((photo) => photo.url), ...files];
  if (DUMMY_ACTIONS.updateImages) await dummyResponse({ statusCode: 200 });
  else unwrap(await updatePgList(updatePayload(property, { photos })));
  refreshProperty(dispatch, property.id);
}

/**
 * New cover: the file goes in as the FIRST photo (the cover is photo 1). With
 * replaceFirst the current first photo is dropped, for when the gallery is full.
 * Assumes the API keeps the order of additionalImages (backend to confirm).
 */
export async function setCoverPhoto(dispatch, property, file, { replaceFirst = false } = {}) {
  const urls = property.photos.map((photo) => photo.url);
  const photos = [file, ...(replaceFirst ? urls.slice(1) : urls)];
  if (DUMMY_ACTIONS.updateImages) await dummyResponse({ statusCode: 200 });
  else unwrap(await updatePgList(updatePayload(property, { photos })));
  refreshProperty(dispatch, property.id);
}

/**
 * Makes an existing photo the cover by sending the photos back with it first.
 * Assumes the API keeps the order of additionalImages (backend to confirm).
 */
export async function makeCover(dispatch, property, photo) {
  const urls = property.photos.map((item) => item.url);
  const photos = [photo.url, ...urls.filter((url) => url !== photo.url)];
  if (DUMMY_ACTIONS.updateImages) await dummyResponse({ statusCode: 200 });
  else unwrap(await updatePgList(updatePayload(property, { photos })));
  refreshProperty(dispatch, property.id);
}

/** Swaps the photo at `index` for a new file, keeping the others as they are. */
export async function replacePhoto(dispatch, property, index, file) {
  const photos = property.photos.map((photo, i) => (i === index ? file : photo.url));
  if (DUMMY_ACTIONS.updateImages) await dummyResponse({ statusCode: 200 });
  else unwrap(await updatePgList(updatePayload(property, { photos })));
  refreshProperty(dispatch, property.id);
}

export async function deletePhoto(dispatch, property, photo) {
  if (DUMMY_ACTIONS.deletePhoto) await dummyResponse({ statusCode: 200 });
  else unwrap(await deleteHostelImages({ imageId: photo.id, hostelId: property.id }));
  refreshProperty(dispatch, property.id);
}

// ------------------------------------------------------------ extra fields
/** { profile, tax, services } for one property. */
export async function getPropertyExtras(hostelId) {
  // DUMMY: replace with API — no GET for type / tax / services & rules yet.
  if (!SHOW_DUMMY_DATA) return null;
  const { profile, tax, services } = extrasOf(hostelId);
  const response = await dummyResponse({ profile, tax, services });
  return clone(response.data);
}

/** profile: { propertyType, audience, flatBhk } */
export async function saveProfile(hostelId, profile) {
  // DUMMY: replace with API — PATCH /v2/hostel/:hostelId/profile
  // { hostelId, propertyType, audience } (onboardingUtils buildProfilePayload).
  await dummyResponse({ statusCode: 200 });
  extrasOf(hostelId).profile = clone(profile);
}

/** tax: onboarding draft.tax shape. */
export async function saveTax(hostelId, tax) {
  // DUMMY: replace with API — POST /v2/hostel/:hostelId/tax (buildTaxPayload).
  await dummyResponse({ statusCode: 200 });
  extrasOf(hostelId).tax = clone(tax);
}

/** services: onboarding draft.services shape (services + house rules). */
export async function saveServicesRules(hostelId, services) {
  // DUMMY: replace with API — POST /v2/hostel/:hostelId/services-rules (buildServicesPayload).
  await dummyResponse({ statusCode: 200 });
  extrasOf(hostelId).services = clone(services);
}

/** { activeTenants } — null when unknown. */
export async function getStats(property) {
  // DUMMY: replace with API — no active-tenant count per property yet; the
  // occupied bed count stands in for it (development only).
  if (!SHOW_DUMMY_DATA) return { activeTenants: null };
  const response = await dummyResponse({ activeTenants: property.beds ? property.beds.filled : null });
  return response.data;
}

// --------------------------------------------------------------- documents
export async function listDocuments(hostelId) {
  // DUMMY: replace with API — no documents endpoint yet.
  // Expected: GET /v2/hostel/:hostelId/documents
  //   → [{ id, name, size (bytes), uploadedAt (ISO), url }]
  const response = await dummyResponse(extrasOf(hostelId).documents);
  return clone(response.data);
}

/**
 * Uploads one file. onProgress(0–100) is called while it uploads; `signal`
 * (AbortSignal) cancels it. Resolves with the stored document.
 */
export function uploadDocument(hostelId, file, { onProgress, signal } = {}) {
  // DUMMY: replace with API — simulated progress, nothing leaves the browser.
  // Expected: POST /v2/hostel/:hostelId/documents, multipart { file } (PDF/JPG/PNG, max 10 MB);
  //   axios onUploadProgress → onProgress, `signal` → axios signal; → the stored document
  //   { id, name, size, uploadedAt, url }.
  return new Promise((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 20);
      onProgress?.(percent);
      if (percent < 100) return;
      clearInterval(timer);
      if (Math.random() < DUMMY_FAIL_RATE) {
        reject(new Error("Upload failed. Please try again."));
        return;
      }
      const doc = {
        id: `doc-${Date.now()}-${Math.round(Math.random() * 1000)}`,
        name: file.name,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        url: "",
      };
      extrasOf(hostelId).documents.unshift(doc);
      resolve(clone(doc));
    }, 250);
    signal?.addEventListener("abort", () => {
      clearInterval(timer);
      const error = new Error("Upload cancelled");
      error.name = "AbortError";
      reject(error);
    });
  });
}

export async function deleteDocument(hostelId, doc) {
  // DUMMY: replace with API — no documents endpoint yet.
  // Expected: DELETE /v2/hostel/:hostelId/documents/:documentId → 200.
  await dummyResponse({ statusCode: 200 });
  const extras = extrasOf(hostelId);
  extras.documents = extras.documents.filter((item) => item.id !== doc.id);
}
