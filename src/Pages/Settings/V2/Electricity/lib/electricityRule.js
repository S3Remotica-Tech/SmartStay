// Electricity rule v2 — pure helpers (no React, no API): the three billing
// methods, API ↔ form mapping, validation and the sample bill.
import { BanknotesIcon, BuildingOfficeIcon, HomeModernIcon } from "@heroicons/react/24/outline";

export const METHODS = {
  ROOM: "room",
  HOSTEL: "hostel",
  FLAT: "flat",
};

export const FLAT_MODES = {
  INCLUDED: "included",
  FIXED: "fixed",
};

// Same three methods as the old Electricity Rule screen.
export const METHOD_OPTIONS = [
  {
    value: METHODS.ROOM,
    title: "Room based",
    description: "Each room has its own meter. Tenants pay for what their room uses.",
    icon: HomeModernIcon,
  },
  {
    value: METHODS.HOSTEL,
    title: "Property based",
    description: "One meter for the whole property. The total is shared across all tenants.",
    icon: BuildingOfficeIcon,
  },
  {
    value: METHODS.FLAT,
    title: "Flat rate",
    description: "No meter readings. Electricity is included in rent or charged as a fixed amount.",
    icon: BanknotesIcon,
  },
];

export const FLAT_MODE_OPTIONS = [
  { value: FLAT_MODES.INCLUDED, label: "Included in rent" },
  { value: FLAT_MODES.FIXED, label: "Fixed monthly charge" },
];

export const methodOption = (method) => METHOD_OPTIONS.find((option) => option.value === method) || null;
export const isMeterMethod = (method) => method === METHODS.ROOM || method === METHODS.HOSTEL;

// GET /v2/hostel/electricity/:hostelId → typeOfReading, chargerPerUnit, flatCharge, shouldIncludeInRent
const METHOD_FROM_API = {
  ROOM_READING: METHODS.ROOM,
  HOSTEL_READING: METHODS.HOSTEL,
  FLAT_RATE: METHODS.FLAT,
};

const toText = (value) => (value === null || value === undefined ? "" : String(value));

/** API response → the rule the screen shows (method "" = not set up yet). */
export function normaliseRule(data) {
  return {
    method: METHOD_FROM_API[data?.typeOfReading] || "",
    costPerUnit: toText(data?.chargerPerUnit),
    flatCharge: toText(data?.flatCharge),
    flatMode: data?.shouldIncludeInRent ? FLAT_MODES.INCLUDED : FLAT_MODES.FIXED,
  };
}

/** Form values for the edit drawer; a new rule starts on Room based. */
export function formFromRule(rule) {
  return {
    method: rule?.method || METHODS.ROOM,
    costPerUnit: rule?.costPerUnit || "",
    flatCharge: rule?.flatCharge || "",
    flatMode: rule?.method === METHODS.FLAT ? rule.flatMode : FLAT_MODES.INCLUDED,
  };
}

// Whole rupees only, like the old screen (it blocked "."); caps stop typos.
export const sanitizeWholeAmount = (value, maxDigits) => String(value).replace(/\D/g, "").slice(0, maxDigits);
export const UNIT_COST_DIGITS = 4; // up to ₹9,999 per unit
export const FLAT_CHARGE_DIGITS = 6; // up to ₹9,99,999 a month

/** Only the fields the chosen method uses are checked. */
export function validateRule(values) {
  const errors = {};
  if (!values.method) errors.method = "Choose how electricity is charged";
  if (isMeterMethod(values.method)) {
    if (values.costPerUnit === "") errors.costPerUnit = "Enter the cost per unit";
    else if (!(Number(values.costPerUnit) > 0)) errors.costPerUnit = "Cost per unit must be more than ₹0";
  }
  if (values.method === METHODS.FLAT && values.flatMode === FLAT_MODES.FIXED) {
    if (values.flatCharge === "") errors.flatCharge = "Enter the monthly charge";
    else if (!(Number(values.flatCharge) > 0)) errors.flatCharge = "Monthly charge must be more than ₹0";
  }
  return errors;
}

/** PUT /v2/hostel/electricity/config/:hostelId query params (same as the old screen). */
export function ruleToApi(values) {
  const fixed = values.method === METHODS.FLAT && values.flatMode === FLAT_MODES.FIXED;
  let charge = null;
  if (isMeterMethod(values.method)) charge = Number(values.costPerUnit);
  else if (fixed) charge = Number(values.flatCharge);
  return {
    typeofReading: values.method,
    charge,
    // The old screen sent this for every method; it only matters for Flat rate.
    shouldIncludeInRent: values.method === METHODS.FLAT ? values.flatMode === FLAT_MODES.INCLUDED : false,
  };
}

/** True when the form differs from the saved rule (only fields the method uses). */
export function isRuleChanged(values, rule) {
  if (!rule?.method) return true;
  const a = ruleToApi(values);
  const b = ruleToApi(formFromRule(rule));
  return a.typeofReading !== b.typeofReading || a.charge !== b.charge || a.shouldIncludeInRent !== b.shouldIncludeInRent;
}

const rupees = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const formatRupees = (value) => `₹${rupees.format(Number(value) || 0)}`;

// Sample bill: a ₹5,000 rent and, for meter methods, 50 units in the month.
export const SAMPLE_RENT = 5000;
export const SAMPLE_UNITS = 50;

/** Lines of the sample bill for a rule or form values. */
export function sampleBill(values) {
  let electricity = 0;
  let note = "";
  if (isMeterMethod(values.method)) {
    electricity = SAMPLE_UNITS * (Number(values.costPerUnit) || 0);
    note = `${SAMPLE_UNITS} units × ${formatRupees(values.costPerUnit)}`;
  } else if (values.method === METHODS.FLAT && values.flatMode === FLAT_MODES.FIXED) {
    electricity = Number(values.flatCharge) || 0;
    note = "Fixed charge";
  } else if (values.method === METHODS.FLAT) {
    note = "Included in rent";
  }
  return { rent: SAMPLE_RENT, electricity, note, total: SAMPLE_RENT + electricity };
}
