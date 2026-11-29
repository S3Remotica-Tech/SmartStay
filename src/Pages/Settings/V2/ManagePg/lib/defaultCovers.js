import cover1 from "../../../../../Assets/v2Images/covers/cover-1.png";
import cover2 from "../../../../../Assets/v2Images/covers/cover-2.webp";
import cover3 from "../../../../../Assets/v2Images/covers/cover-3.png";
import cover4 from "../../../../../Assets/v2Images/covers/cover-4.png";

/** Default hero covers, shown when a property has no uploaded photo. */
export const DEFAULT_COVERS = [
  { key: "cover-1", label: "Cover 1", src: cover1 },
  { key: "cover-2", label: "Cover 2", src: cover2 },
  { key: "cover-3", label: "Cover 3", src: cover3 },
  { key: "cover-4", label: "Cover 4", src: cover4 },
];

export const DEFAULT_COVER_KEY = DEFAULT_COVERS[0].key;

export const defaultCoverSrc = (key) =>
  (DEFAULT_COVERS.find((cover) => cover.key === key) || DEFAULT_COVERS[0]).src;

const storageKey = (hostelId) => `smartstay.managepg.defaultCover.${hostelId}`;

// DUMMY: replace with API — the backend has no field for the default cover, so
// the choice lives in this browser only. Proposed payload:
//   PATCH /v2/hostel/:hostelId  { hostelId, defaultCover: "cover-1" | "cover-2" | "cover-3" | "cover-4" }
export function readDefaultCover(hostelId) {
  try {
    const stored = window.localStorage.getItem(storageKey(hostelId));
    return DEFAULT_COVERS.some((cover) => cover.key === stored) ? stored : DEFAULT_COVER_KEY;
  } catch {
    return DEFAULT_COVER_KEY;
  }
}

// DUMMY: replace with API — the backend keeps no "cover photo" choice and may not keep the order of
// additionalImages, so the chosen gallery photo is remembered in this browser (the hero and Gallery
// follow it). Proposed payload: PATCH /v2/hostel/:hostelId  { hostelId, coverImageId }
const coverPhotoKey = (hostelId) => `smartstay.managepg.coverPhoto.${hostelId}`;

export function readCoverPhotoId(hostelId) {
  try {
    return window.localStorage.getItem(coverPhotoKey(hostelId)) || "";
  } catch {
    return "";
  }
}

export function saveCoverPhotoId(hostelId, photoId) {
  try {
    if (photoId) window.localStorage.setItem(coverPhotoKey(hostelId), photoId);
    else window.localStorage.removeItem(coverPhotoKey(hostelId));
  } catch {
    // Storage blocked (private window): the choice only lasts for this visit.
  }
}

export function saveDefaultCover(hostelId, key) {
  try {
    window.localStorage.setItem(storageKey(hostelId), key);
  } catch {
    // Storage blocked (private window): the choice only lasts for this visit.
  }
}
