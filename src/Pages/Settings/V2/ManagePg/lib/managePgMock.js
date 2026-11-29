// DUMMY: replace with API — placeholder data for the Manage PG fields the
// backend does not return yet (property type / audience, tax, services &
// rules, documents). Same shape as the onboarding draft (onboardingConfig.js
// EMPTY_DRAFT) so the onboarding payload builders can be reused when the
// endpoints exist.

export const PROFILE_MOCK = {
  propertyType: "PG",
  audience: "MENS",
  flatBhk: "",
};

export const TAX_MOCK = {
  taxType: "GST",
  gstin: "33ABCDE1234F1Z5",
  legalBusinessName: "Royal Grand Hospitality Pvt Ltd",
  tradeName: "Royal Grand Hostel",
  taxPercent: "12",
  principalPlace: "",
  sameAsPropertyAddress: true,
};

export const SERVICES_MOCK = {
  essentialRules: ["NO_SMOKING", "NO_DRINKING", "QUIET_HOURS", "ID_PROOF_MANDATORY"],
  guestPolicy: "OVERNIGHT_WITH_APPROVAL",
  visitingFrom: "10:00",
  visitingTo: "20:00",
  gateFrom: "05:30",
  gateTo: "22:30",
  noticePeriod: "30_DAYS",
  customRules: ["Keep common areas clean after use", "Inform the warden before late entry"],
  roomCleaning: { enabled: true, frequency: "DAILY" },
  food: { enabled: true, includedMeals: ["BREAKFAST", "DINNER"], additional: ["ON_REQUEST_PAID"] },
  wifi: true,
  laundry: false,
  lift: false,
  maintenance: true,
  powerBackup: true,
  hotWater: true,
  drinkingWater: true,
  security: true,
  parking: false,
  customServices: [],
};

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export const DOCUMENTS_MOCK = [
  { id: "doc-1", name: "Rental agreement.pdf", size: 184320, uploadedAt: daysAgo(40), url: "" },
  { id: "doc-2", name: "Trade licence.pdf", size: 348160, uploadedAt: daysAgo(37), url: "" },
  { id: "doc-3", name: "Fire safety NOC.pdf", size: 215040, uploadedAt: daysAgo(37), url: "" },
  { id: "doc-4", name: "Building photo.jpg", size: 87040, uploadedAt: daysAgo(42), url: "" },
];
