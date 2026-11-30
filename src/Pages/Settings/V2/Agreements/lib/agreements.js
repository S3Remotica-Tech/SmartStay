// Agreements & policies v2 — the model behind the list, the editor and the
// preview. A property can keep several agreements active at the same time;
// at check-in the team picks the ones the tenant signs.
import { plainText, sanitize, toTree } from "../../BillTemplates/lib/richText";

// ---- Rich text -------------------------------------------------------------

/** Tags the agreement editor keeps (no attributes, see BillTemplates/lib/richText.js). */
export const AGREEMENT_TEXT = {
  keep: { P: "p", BR: "br", B: "b", I: "i", U: "u", S: "s", H2: "h2", H3: "h3", UL: "ul", OL: "ol", LI: "li", HR: "hr" },
  rename: { STRONG: "B", EM: "I", DIV: "P", STRIKE: "S", DEL: "S", H1: "H2", H4: "H3", H5: "H3", H6: "H3" },
};
export const cleanBody = (html) => sanitize(html, AGREEMENT_TEXT);
export const bodyTree = (html) => toTree(html, AGREEMENT_TEXT);
export const BODY_LIMIT = 20000;
export const DESCRIPTION_LIMIT = 300;
export const TITLE_LIMIT = 80;

// ---- Variables -------------------------------------------------------------

/** Placeholders filled in from the tenant's check-in when the agreement is generated. */
export const VARIABLES = [
  { key: "tenant_name", label: "Tenant name", sample: "Arjun Kumar" },
  { key: "tenant_mobile", label: "Tenant mobile", sample: "+91 98765 43210" },
  { key: "tenant_address", label: "Tenant permanent address", sample: "12, Gandhi Street, Madurai 625001" },
  { key: "tenant_id_proof", label: "Tenant ID proof", sample: "Aadhaar XXXX XXXX 4321" },
  { key: "guardian_name", label: "Guardian name", sample: "Suresh Kumar" },
  { key: "guardian_mobile", label: "Guardian mobile", sample: "+91 98400 12345" },
  { key: "institution_name", label: "College / institution", sample: "Anna University" },
  { key: "company_name", label: "Company name", sample: "Infosys Ltd" },
  { key: "property_name", label: "Property name", sample: null },
  { key: "property_address", label: "Property address", sample: null },
  { key: "room_number", label: "Room number", sample: "204" },
  { key: "bed_number", label: "Bed number", sample: "B2" },
  { key: "checkin_date", label: "Check-in date", sample: "01 Apr 2026" },
  { key: "checkout_date", label: "Check-out date", sample: "05 Apr 2026" },
  { key: "agreement_duration", label: "Agreement period", sample: "11 months" },
  { key: "lock_in_period", label: "Lock-in period", sample: "3 months" },
  { key: "monthly_rent", label: "Monthly rent", sample: "₹ 9,500" },
  { key: "daily_rent", label: "Daily tariff", sample: "₹ 800" },
  { key: "advance_amount", label: "Advance amount", sample: "₹ 19,000" },
  { key: "notice_period", label: "Notice period", sample: "30 days" },
  { key: "owner_name", label: "Owner name", sample: "Ravi Shankar" },
  { key: "agreement_date", label: "Agreement date", sample: "01 Apr 2026" },
];
const VARIABLE_KEYS = new Set(VARIABLES.map((item) => item.key));
export const VARIABLE_PATTERN = /\{\{\s*([a-z_]+)\s*\}\}/g;
export const token = (key) => `{{${key}}}`;
export const variableLabel = (key) => VARIABLES.find((item) => item.key === key)?.label;

/** Sample values for the preview (property name / address come from Manage PG). */
export function sampleValues(hostel) {
  const values = {};
  VARIABLES.forEach((item) => {
    values[item.key] = item.sample;
  });
  values.property_name = hostel.name;
  values.property_address = hostel.address;
  return values;
}

/** Placeholders in the text that are not in VARIABLES (typos like {{tenent_name}}). */
export function unknownVariables(html) {
  const found = new Set();
  plainText(html).replace(VARIABLE_PATTERN, (match, key) => {
    if (!VARIABLE_KEYS.has(key)) found.add(match);
    return match;
  });
  return [...found];
}

// ---- Options ---------------------------------------------------------------

export const APPLIES_TO = [
  { value: "all", label: "All tenants" },
  { value: "long", label: "Long stay" },
  { value: "short", label: "Short stay" },
];
export const appliesToLabel = (value) => (APPLIES_TO.find((item) => item.value === value) || APPLIES_TO[0]).label;

export const SIGNATURES = [
  { key: "tenant", label: "Tenant signature", short: "Tenant", description: "The tenant signs when they check in." },
  { key: "owner", label: "Proprietor signature", short: "Proprietor", description: "You or your property manager countersign." },
  { key: "witness", label: "Witness signature", short: "Witness", description: "Adds a witness line with name and date." },
];

// ---- Content and templates -------------------------------------------------

export const STARTER_BODY = [
  "<h2>Rules &amp; Regulations</h2>",
  "<ol><li>The tenant shall maintain cleanliness and hygiene within the premises.</li>",
  "<li>The tenant shall not cause disturbance to other occupants.</li>",
  "<li>Smoking, alcohol, illegal activities or prohibited substances are not allowed inside the property.</li>",
  "<li>Guests are permitted only as per the property guest policy.</li>",
  "<li>Any damage caused to property assets shall be recovered from the tenant.</li></ol>",
  "<h2>Rent Payment Terms</h2>",
  "<ol><li>{{tenant_name}} agrees to pay a monthly rent of {{monthly_rent}} on or before the due date.</li>",
  "<li>Late payment penalties may apply according to the property's billing settings.</li></ol>",
  "<h2>Security Deposit</h2>",
  "<ol><li>An advance of {{advance_amount}} is refundable subject to deduction of:<ul><li>Outstanding rent</li><li>Electricity charges</li><li>Property damages</li></ul></li>",
  "<li>Deposit refunds will be processed after final settlement.</li></ol>",
  "<h2>Termination &amp; Checkout</h2>",
  "<ol><li>The tenant shall give {{notice_period}} notice before vacating.</li>",
  "<li>All dues must be cleared before vacating the premises.</li></ol>",
].join("");

export function emptyContent() {
  return {
    title: "",
    description: "",
    appliesTo: "all",
    body: STARTER_BODY,
    signatures: { tenant: true, owner: true, witness: false },
  };
}

const clone = (value) => JSON.parse(JSON.stringify(value));
const ADMIN = "Admin";

/** What the editor shows: the pending draft when there is one, else the live content. */
export const contentOf = (template) => (template ? clone(template.draft || template.published) : emptyContent());
/** What the list and the preview from the list show. */
export const liveContentOf = (template) => template.published || template.draft;
export const isDirty = (content, initial) => JSON.stringify(content) !== JSON.stringify(initial);
/** Every title a template holds (live and pending draft), lower-cased. */
const titlesOf = (template) => [template.published, template.draft].filter(Boolean).map((content) => content.title.trim().toLowerCase());

/**
 * The badge a template shows. "Active" agreements can be picked at
 * check-in; "Disabled" ones keep their history but can't be picked.
 */
export function statusOf(template) {
  if (!template.published) return { key: "draft", label: "Draft", tone: "warning" };
  if (!template.enabled) return { key: "disabled", label: "Disabled", tone: "neutral" };
  return { key: "active", label: "Active", tone: "success" };
}
export const hasPendingDraft = (template) => Boolean(template.published && template.draft);

export function newTemplate(content, existing, now = new Date().toISOString()) {
  const next = existing.reduce((max, item) => Math.max(max, Number(item.code.replace(/\D/g, "")) || 0), 0) + 1;
  return {
    id: `agr-${Date.now().toString(36)}-${next}`,
    code: `AGR-${String(next).padStart(3, "0")}`,
    enabled: true,
    published: null,
    draft: clone(content),
    version: 0,
    versions: [],
    createdAt: now,
    updatedAt: now,
    updatedBy: ADMIN,
  };
}

/** Draft saved; an active agreement stays live on its current version. */
export const applySaveDraft = (template, content, now = new Date().toISOString()) => ({
  ...template,
  draft: clone(content),
  updatedAt: now,
  updatedBy: ADMIN,
});

/** Content goes live as a new version (and the agreement is switched on). */
export function applyActivate(template, content, now = new Date().toISOString()) {
  const version = template.version + 1;
  return {
    ...template,
    enabled: true,
    published: clone(content),
    draft: null,
    version,
    versions: [...template.versions, { version, savedAt: now, by: ADMIN, content: clone(content) }],
    updatedAt: now,
    updatedBy: ADMIN,
  };
}

export const applyEnabled = (template, enabled, now = new Date().toISOString()) => ({ ...template, enabled, updatedAt: now, updatedBy: ADMIN });

/** A saved version comes back as a draft; nothing changes for tenants until it's activated. */
export function applyRestore(template, version, now = new Date().toISOString()) {
  const found = template.versions.find((item) => item.version === version);
  return found ? applySaveDraft(template, found.content, now) : template;
}

export const applyDeleteVersion = (template, version) =>
  version === template.version ? template : { ...template, versions: template.versions.filter((item) => item.version !== version) };

/** "Guest House Policy (Copy)", then "(Copy 2)"… as a new draft. */
export function makeCopy(content, existing, now = new Date().toISOString()) {
  const taken = new Set(existing.flatMap(titlesOf));
  const base = content.title.replace(/ \(Copy( \d+)?\)$/, "");
  let title = `${base} (Copy)`;
  for (let n = 2; taken.has(title.toLowerCase()); n += 1) title = `${base} (Copy ${n})`;
  return newTemplate({ ...clone(content), title: title.slice(0, TITLE_LIMIT) }, existing, now);
}

// ---- Validation ------------------------------------------------------------

/** Field errors for the editor; `others` are the property's other templates (titles must be unique). */
export function validateContent(content, others) {
  const errors = {};
  const title = content.title.trim();
  if (!title) errors.title = "Enter a template title";
  else if (title.length > TITLE_LIMIT) errors.title = `Keep it under ${TITLE_LIMIT} characters`;
  else if (others.some((item) => titlesOf(item).includes(title.toLowerCase()))) {
    errors.title = "Another template already uses this title";
  }
  if (content.description.length > DESCRIPTION_LIMIT) errors.description = `Keep it under ${DESCRIPTION_LIMIT} characters`;
  const text = plainText(content.body);
  if (!text) errors.body = "Write the agreement before saving";
  else if (text.length > BODY_LIMIT) errors.body = `Keep it under ${BODY_LIMIT.toLocaleString("en-IN")} characters`;
  else {
    const unknown = unknownVariables(content.body);
    if (unknown.length) errors.body = `Unknown variable ${unknown.join(", ")}. Insert variables from the list.`;
  }
  if (!Object.values(content.signatures).some(Boolean)) errors.signatures = "Keep at least one signature";
  return errors;
}

// ---- Display ---------------------------------------------------------------

export const formatDate = (iso) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

/** Matches a template against the list search (title, code, description). */
export function matches(template, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const content = liveContentOf(template);
  return [content.title, content.description, template.code].some((value) => value.toLowerCase().includes(needle));
}
