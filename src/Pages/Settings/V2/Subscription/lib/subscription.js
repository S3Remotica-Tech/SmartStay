// Subscription & billing v2 — plan catalogue, state rules and formatters.
// Pure functions only (no React, no API) so the rules are easy to test and
// the same file can map real API responses once the endpoints exist.
// Plan contents are a placeholder: the real list comes from the backend /
// SmartStay sales console (see src/Pages/Settings/V2/Subscription/plan.md).
import dayjs from "dayjs";

export const GST_RATE = 0.18;
/** Yearly billing discount shown on the Monthly / Yearly switch. */
export const YEARLY_DISCOUNT = 0.2;
/** A trial in its last N days is "ending soon" (amber). */
export const TRIAL_ENDING_DAYS = 5;
/** A paid plan renewing within N days shows the renewal banner. */
export const RENEWAL_WARNING_DAYS = 7;

export const BILLING_CYCLES = [
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
];

// theme drives the card accent: blue (basic), amber (premium), violet (enterprise).
export const PLAN_TIERS = [
  {
    id: "basic",
    name: "Basic",
    rank: 1,
    theme: "blue",
    tagline: "For small hostels & PGs",
    monthly: 599,
    includesLabel: "Everything in Starter, and more:",
    features: [
      "3 Properties",
      "15 Staff Accounts",
      "200 Active Tenants",
      "WhatsApp Notifications",
      "Recurring Billing",
      "Complaint Management",
      "EB Calculation",
    ],
    moreFeatures: ["Basic Reports", "Email Notifications", "Due Reminders"],
    limits: { properties: 3, staff: 15, tenants: 200 },
  },
  {
    id: "premium",
    name: "Premium",
    rank: 2,
    theme: "amber",
    badge: "Beta",
    tagline: "Most popular for growing hostels",
    monthly: 999,
    includesLabel: "Everything in Basic, and more:",
    features: [
      "10 Properties",
      "50 Staff Accounts",
      "1,000 Active Tenants",
      "WhatsApp + SMS",
      "Custom Branding",
      "Banking Module",
      "Recurring Billing",
    ],
    moreFeatures: [
      "Settlement Module",
      "Payment Gateway",
      "Bill Discounts",
      "Digital Agreements",
      "Digital KYC",
      "Advanced Reports",
    ],
    limits: { properties: 10, staff: 50, tenants: 1000 },
  },
  {
    id: "enterprise",
    name: "Enterprise",
    rank: 3,
    theme: "violet",
    tagline: "For large chains & tiny stays",
    custom: true,
    priceNote: "Tailored to your needs",
    includesLabel: "Everything in Premium, and more:",
    features: [
      "Unlimited Properties",
      "Unlimited Staff",
      "Unlimited Tenants",
      "Dedicated CSM",
      "White Labelling",
      "API Access",
      "Full Audit Logs",
    ],
    moreFeatures: ["Multi Branch", "Custom Integrations", "Custom Dashboards", "Priority Onboarding", "SLA"],
    limits: null,
  },
];

export const planById = (id) => PLAN_TIERS.find((plan) => plan.id === id) || null;

/**
 * "Compare all features" table (Figma 5220:139553). Each value is per plan id:
 * true = included, false = not included, string = shown as text.
 * Placeholder: the backend / sales console sends the real matrix per customer.
 */
const all = { basic: true, premium: true, enterprise: true };
const fromPremium = { basic: false, premium: true, enterprise: true };
const fromBasic = all;
const enterpriseOnly = { basic: false, premium: false, enterprise: true };
const row = (label, values) => ({ label, values });

export const PLAN_COMPARISON = [
  {
    key: "essentials",
    title: "Essentials",
    rows: [
      row("Max properties", { basic: "3", premium: "10", enterprise: "Unlimited" }),
      row("Max staff accounts", { basic: "15", premium: "50", enterprise: "Unlimited" }),
      row("Max active tenants", { basic: "200", premium: "1,000", enterprise: "Unlimited" }),
      row("Cloud storage", { basic: "5 GB", premium: "25 GB", enterprise: "Unlimited" }),
      row("Dashboard & analytics", all),
      row("Tenant management", all),
      row("Room management", all),
    ],
  },
  {
    key: "billing",
    title: "Billing & payments",
    rows: [
      row("Recurring billing", all),
      row("Banking module", all),
      row("Settlement module", fromPremium),
      row("EB calculation", fromBasic),
      row("Payment gateway", fromBasic),
      row("Bill discounts", fromBasic),
    ],
  },
  {
    key: "notifications",
    title: "Notifications",
    rows: [
      row("WhatsApp notifications", fromBasic),
      row("SMS notifications", fromPremium),
      row("Email notifications", all),
      row("Due reminders", all),
    ],
  },
  {
    key: "documents",
    title: "Documents & compliance",
    rows: [
      row("Digital agreements", fromPremium),
      row("Digital KYC", fromPremium),
      row("Custom branding", fromPremium),
      row("GST invoices", fromBasic),
    ],
  },
  {
    key: "reports",
    title: "Reports & analytics",
    rows: [
      row("Basic reports", all),
      row("Advanced reports", fromPremium),
      row("Audit logs", enterpriseOnly),
      row("Custom dashboards", fromPremium),
    ],
  },
  {
    key: "access",
    title: "Access & integration",
    rows: [
      row("Multi branch", fromPremium),
      row("API access", enterpriseOnly),
      row("White labelling", enterpriseOnly),
      row("Custom integrations", enterpriseOnly),
    ],
  },
  {
    key: "support",
    title: "Support",
    rows: [
      row("Support type", { basic: "Email", premium: "Priority", enterprise: "Dedicated CSM" }),
      row("Onboarding", fromPremium),
      row("SLA", enterpriseOnly),
    ],
  },
];

/** Features that stop working once a trial or plan has lapsed (read-only mode). */
export const LOCKED_FEATURES = [
  "Dashboard & Property Management",
  "Asset and Expenses Management",
  "Complaint Management",
  "EB Calculation",
  "Tenant & Room Management",
  "Auto Recurring Invoices",
  "Due Reminders (In-App & Email)",
  "Rent Collection Tracking",
];

/** Accepted payment rails, shown on the empty payment-methods card. */
export const PAYMENT_RAILS = ["UPI", "Visa", "Mastercard", "RuPay", "Amex", "Net banking"];

/** Kinds of auto-debit mandate an owner can set up (all completed on the gateway's page). */
export const MANDATE_TYPES = [
  {
    key: "upi",
    title: "UPI AutoPay",
    description: "Approve once in any UPI app. Best for amounts up to ₹15,000.",
  },
  {
    key: "card",
    title: "Debit or credit card",
    description: "Card e-mandate as per RBI rules. You approve every renewal over ₹15,000.",
  },
  {
    key: "emandate",
    title: "Net banking (e-NACH)",
    description: "Bank mandate for larger plans. Takes 1–2 working days to activate.",
  },
];

// ---------- money and dates ----------

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** ₹1,199 — `withSpace` gives "₹ 999" as in the plan card meta row. */
export const formatINR = (amount, withSpace = false) => `₹${withSpace ? " " : ""}${inr.format(Math.round(Number(amount) * 100) / 100)}`;

export const formatDate = (iso) => (iso ? dayjs(iso).format("DD MMM YYYY") : "—");

/** Whole days from today to `iso` (negative once it has passed). */
export const daysUntil = (iso, today = dayjs()) => dayjs(iso).startOf("day").diff(dayjs(today).startOf("day"), "day");

/** Monthly price billed on the given cycle: { perMonth, total }. */
export function priceFor(plan, cycle) {
  if (!plan || plan.custom) return null;
  if (cycle === "yearly") {
    const perMonth = Math.round(plan.monthly * (1 - YEARLY_DISCOUNT));
    return { perMonth, total: perMonth * 12 };
  }
  return { perMonth: plan.monthly, total: plan.monthly };
}

/** Line items for the checkout summary. GST is added on top (18%). */
export function checkoutSummary(plan, cycle) {
  const price = priceFor(plan, cycle);
  if (!price) return null;
  const gst = Math.round(price.total * GST_RATE * 100) / 100;
  return { subtotal: price.total, gst, total: price.total + gst };
}

// ---------- state ----------

/**
 * What the page should show for a subscription record:
 *  trial · trial-ending · trial-expired · active · renewing · expired.
 * Kept in one place so the status card, banner and plan cards agree.
 */
export function subscriptionView(sub, today = dayjs()) {
  if (!sub) return { kind: "none" };
  const plan = planById(sub.planId);
  const daysLeft = daysUntil(sub.endDate, today);

  if (sub.isTrial) {
    const totalDays = Math.max(1, dayjs(sub.endDate).diff(dayjs(sub.startDate), "day"));
    const day = Math.min(totalDays, Math.max(1, totalDays - daysLeft));
    if (daysLeft < 0) return { kind: "trial-expired", plan, daysLeft, totalDays, day, locked: true };
    return {
      kind: daysLeft <= TRIAL_ENDING_DAYS ? "trial-ending" : "trial",
      plan,
      daysLeft,
      totalDays,
      day,
      percent: Math.round((day / totalDays) * 100),
      locked: false,
    };
  }

  if (daysLeft < 0 || sub.status === "expired") return { kind: "expired", plan, daysLeft, locked: true };
  return {
    kind: daysLeft <= RENEWAL_WARNING_DAYS ? "renewing" : "active",
    plan,
    daysLeft,
    locked: false,
  };
}

/** Usage rows ("4 of 10 properties") for the current plan. */
export function usageRows(usage, plan) {
  const limits = plan?.limits;
  return [
    { key: "properties", label: "Properties", used: usage?.properties ?? 0, limit: limits?.properties ?? null },
    { key: "staff", label: "Staff accounts", used: usage?.staff ?? 0, limit: limits?.staff ?? null },
    { key: "tenants", label: "Active tenants", used: usage?.tenants ?? 0, limit: limits?.tenants ?? null },
  ];
}

/** Light validation for the billing address form (GSTIN and email are optional). */
export function validateAddress(address) {
  const errors = {};
  if (!address.legalName?.trim()) errors.legalName = "Enter the business or legal name";
  if (!address.line1?.trim()) errors.line1 = "Enter the address";
  if (!address.city?.trim()) errors.city = "Enter the city";
  if (!address.state?.trim()) errors.state = "Enter the state";
  if (!/^\d{6}$/.test(address.pincode || "")) errors.pincode = "Enter a 6-digit PIN code";
  if (address.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(address.gstin.toUpperCase())) {
    errors.gstin = "Enter a valid 15-character GSTIN";
  }
  if (address.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) errors.email = "Enter a valid email";
  return errors;
}

export const formatAddress = (a) =>
  a ? [a.line1, a.line2, a.city, `${a.state} ${a.pincode}`.trim()].filter(Boolean).join(", ") : "";
