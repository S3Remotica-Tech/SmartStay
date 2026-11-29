// Manage PG view-model helpers: API rows → what the screen shows, and the
// labels for the onboarding option values (property type, rules, services).
import imageCompression from "browser-image-compression";
import {
  IMAGE_COMPRESSION_OPTIONS,
  AUDIENCE_BY_TYPE,
  CLEANING_FREQUENCIES,
  ESSENTIAL_RULES,
  FOOD_ADDITIONAL,
  GUEST_POLICIES,
  MEALS,
  NOTICE_PERIODS,
  PROPERTY_TYPES,
  TIME_OPTIONS,
  FLAT_CUSTOM,
} from "../../../../OnboardingFile/onboardingConfig";

// The list API sends "0", "null" or "" when no image was uploaded.
export const hasImage = (value) =>
  typeof value === "string" && value.trim() !== "" && !["0", "null", "undefined"].includes(value.trim());

const text = (value) => (value === null || value === undefined || value === "undefined" ? "" : String(value).trim());

/** "919876543287" / "9876543287" → { prefix: "91", local: "9876543287" }. */
export function splitMobile(raw) {
  const digits = text(raw).replace(/\D/g, "");
  if (digits.length <= 10) return { prefix: "", local: digits };
  return { prefix: digits.slice(0, digits.length - 10), local: digits.slice(-10) };
}

export function formatMobile(raw) {
  const { prefix, local } = splitMobile(raw);
  if (!local) return "";
  const grouped = local.length === 10 ? `${local.slice(0, 5)} ${local.slice(5)}` : local;
  return `+${prefix || "91"} ${grouped}`;
}

/**
 * GET /v2/hostel item (state.UsersList.hostelList) → Manage PG view-model.
 * Fields: hostelId, name, mobile, emailId, houseNo, street, area, landmark,
 * city, state, pincode, mainImage, images[{id, image}], noOfOccupiedBeds,
 * noOfAvailableBeds, noOfRooms, noOfFloors.
 */
export function normaliseHostel(raw) {
  if (!raw) return null;
  const filled = Number(raw.noOfOccupiedBeds);
  const available = Number(raw.noOfAvailableBeds);
  const total = Number.isFinite(filled) && Number.isFinite(available) ? filled + available : NaN;
  const hasBeds = Number.isFinite(total) && total > 0;
  const photos = (Array.isArray(raw.images) ? raw.images : [])
    .filter((img) => hasImage(img?.image))
    .map((img) => ({ id: String(img.id), url: img.image }));
  return {
    id: String(raw.hostelId ?? raw.id),
    raw,
    name: text(raw.name || raw.hostelName),
    mobile: text(raw.mobile),
    email: text(raw.emailId),
    houseNo: text(raw.houseNo),
    street: text(raw.street),
    area: text(raw.area),
    landmark: text(raw.landmark),
    city: text(raw.city),
    state: text(raw.state),
    pincode: text(raw.pincode ?? raw.pinCode),
    logo: hasImage(raw.mainImage) ? raw.mainImage : "",
    photos,
    beds: hasBeds
      ? { total, filled, available, percent: Math.round((filled / total) * 100) }
      : null,
    rooms: Number.isFinite(Number(raw.noOfRooms)) ? Number(raw.noOfRooms) : null,
    floors: Number.isFinite(Number(raw.noOfFloors)) ? Number(raw.noOfFloors) : null,
  };
}

export const addressLine = (property) =>
  [property.houseNo, property.street, property.area].filter(Boolean).join(", ");

export const fullAddress = (property) =>
  [addressLine(property), property.landmark, property.city, property.state, property.pincode]
    .filter(Boolean)
    .join(", ");

/** "Anna Nagar, Chennai 600119" for the hero meta row. */
export const shortAddress = (property) =>
  [[property.area || property.street, property.city].filter(Boolean).join(", "), property.pincode]
    .filter(Boolean)
    .join(" ");

const labelOf = (options, value) => options.find((option) => option.value === value)?.label || "";

export const propertyTypeLabel = (type) => labelOf(PROPERTY_TYPES, type);
export const propertyTypeDescription = (type) =>
  PROPERTY_TYPES.find((option) => option.value === type)?.description || "";

export function audienceLabel(profile) {
  if (!profile?.audience) return "";
  if (profile.propertyType === "FLAT" && profile.audience === FLAT_CUSTOM) {
    return profile.flatBhk ? `${profile.flatBhk} BHK` : "";
  }
  return labelOf(AUDIENCE_BY_TYPE[profile.propertyType]?.options || [], profile.audience);
}

/** Hero badge: "PG · Mens". */
export const typeBadge = (profile) =>
  [propertyTypeLabel(profile?.propertyType), audienceLabel(profile)].filter(Boolean).join(" · ");

export const timeLabel = (value) => labelOf(TIME_OPTIONS, value);
export const timeRange = (from, to) => (from && to ? `${timeLabel(from)} – ${timeLabel(to)}` : "");

export const ruleLabel = (value) => labelOf(ESSENTIAL_RULES, value);
export const guestPolicyLabel = (value) => labelOf(GUEST_POLICIES, value);
export const noticePeriodLabel = (value) => labelOf(NOTICE_PERIODS, value);

export function cleaningDescription(roomCleaning) {
  const frequency = labelOf(CLEANING_FREQUENCIES, roomCleaning?.frequency);
  return frequency ? `Housekeeping · ${frequency}` : "Housekeeping";
}

export function foodDescription(food) {
  const meals = (food?.includedMeals || []).map((meal) => labelOf(MEALS, meal)).filter(Boolean);
  const parts = [];
  if (meals.length) {
    const list = meals.length > 1 ? `${meals.slice(0, -1).join(", ")} & ${meals[meals.length - 1].toLowerCase()}` : meals[0];
    parts.push(`${list} in rent`);
  }
  const extra = (food?.additional || []).map((item) => labelOf(FOOD_ADDITIONAL, item)).filter(Boolean);
  if (extra.length) parts.push(extra.join(", "));
  return parts.join(" · ") || "Meals";
}

export const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const formatDate = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export const fileExtension = (name = "") => {
  const parts = String(name).split(".");
  return parts.length > 1 ? parts.pop().toUpperCase() : "";
};

/**
 * Same compression Add PG / onboarding apply before upload (~1 MB, 800px).
 * Falls back to the original file if compression fails.
 */
export async function compressImage(file) {
  try {
    const blob = await imageCompression(file, IMAGE_COMPRESSION_OPTIONS);
    return new File([blob], file.name, { type: blob.type || file.type });
  } catch {
    return file;
  }
}

/** Name shown for an image URL: last path segment without the query string. */
export const fileNameFromUrl = (url = "") => {
  const last = String(url).split("?")[0].split("/").pop() || "";
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
};
