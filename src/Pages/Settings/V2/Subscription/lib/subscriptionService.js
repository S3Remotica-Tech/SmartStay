// Subscription & billing v2 — the ONLY place these screens talk to the server.
// DUMMY: replace with API. The backend has GET /v2/plans, GET /v2/plans/:hostelId,
// POST /v2/subscription/subscribe/:hostelId and GET /v2/subscription/download/…
// (SettingsAction.js / InvoiceAction.js), but not the billing profile, payment
// methods or invoice list, and their response shapes are not final. Everything
// here lives in memory and resets on a full reload. Every function is async and
// returns what the screen shows, so the real endpoints change this file only.
// Contract proposal: src/Pages/Settings/V2/Subscription/plan.md.
import dayjs from "dayjs";
import { checkoutSummary, planById } from "./subscription";

/** Dev-only "Preview state" switch on the page (shows every Figma state). */
export const PREVIEW_SCENARIOS = [
  { key: "trial", label: "Free trial" },
  { key: "trial-ending", label: "Trial ending soon" },
  { key: "active", label: "Active plan" },
  { key: "renewing", label: "Renews in 7 days" },
  { key: "expired", label: "Subscription expired" },
  { key: "trial-expired", label: "Trial expired" },
];
export const SHOW_PREVIEW_SWITCH = import.meta.env.MODE === "development";

const wait = (ms = 350) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = (value) => JSON.parse(JSON.stringify(value));
const iso = (date) => date.format("YYYY-MM-DD");

function scenarioSubscription(key) {
  const today = dayjs();
  const trial = (daysLeft) => ({
    planId: "premium",
    isTrial: true,
    status: daysLeft < 0 ? "expired" : "trial",
    startDate: iso(today.add(daysLeft - 30, "day")),
    endDate: iso(today.add(daysLeft, "day")),
    cycle: "monthly",
    autoRenew: false,
    paymentStatus: null,
    mandate: null,
  });
  const paid = (daysLeft) => ({
    planId: "premium",
    isTrial: false,
    status: daysLeft < 0 ? "expired" : "active",
    startDate: iso(today.add(daysLeft - 30, "day")),
    endDate: iso(today.add(daysLeft, "day")),
    cycle: "monthly",
    autoRenew: daysLeft >= 0,
    paymentStatus: daysLeft < 0 ? "failed" : "paid",
    mandate: { type: "upi", label: "UPI Auto Debit", handle: "owner@okhdfcbank" },
    previousPlanId: "premium",
  });
  switch (key) {
    case "trial":
      return trial(18);
    case "trial-ending":
      return trial(3);
    case "trial-expired":
      return trial(-2);
    case "renewing":
      return paid(7);
    case "expired":
      return { ...paid(-4), planId: "basic", previousPlanId: "basic" };
    default:
      return paid(24);
  }
}

function sampleInvoices(sub) {
  if (sub.isTrial) return [];
  const plan = planById(sub.planId);
  const summary = checkoutSummary(plan, "monthly");
  return [0, 1, 2].map((index) => {
    const date = dayjs(sub.startDate).subtract(index, "month");
    return {
      id: `inv-${index}`,
      number: `SS/${date.format("YY")}-${date.format("MM")}/${String(1042 - index).padStart(5, "0")}`,
      date: iso(date),
      description: `${plan.name} · Monthly`,
      amount: summary.total,
      status: index === 0 && sub.paymentStatus === "failed" ? "failed" : "paid",
    };
  });
}

function buildStore(key) {
  const subscription = scenarioSubscription(key);
  const paid = !subscription.isTrial;
  return {
    scenario: key,
    subscription,
    usage: { properties: 4, staff: 12, tenants: 186 },
    paymentMethods: paid
      ? [{ id: "pm-1", type: "upi", label: "UPI AutoPay", detail: "owner@okhdfcbank", isDefault: true, status: "active" }]
      : [],
    invoiceEmails: paid,
    billingAddress: paid
      ? {
          legalName: "Sunrise Hostels Pvt Ltd",
          gstin: "33ABCDE1234F1Z5",
          line1: "12, 4th Cross Street, Velachery",
          line2: "",
          city: "Chennai",
          state: "Tamil Nadu",
          pincode: "600042",
          email: "accounts@sunrisehostels.in",
        }
      : null,
    memo: "",
    invoices: sampleInvoices(subscription),
  };
}

const stores = new Map();
const storeFor = (hostelId) => {
  if (!stores.has(hostelId)) stores.set(hostelId, buildStore("active"));
  return stores.get(hostelId);
};

/** Everything the Billing tab needs, in one call. */
export async function loadBilling(hostelId, scenario) {
  await wait();
  if (scenario && storeFor(hostelId).scenario !== scenario) stores.set(hostelId, buildStore(scenario));
  return clone(storeFor(hostelId));
}

export async function saveInvoiceEmails(hostelId, enabled) {
  await wait(250);
  storeFor(hostelId).invoiceEmails = enabled;
  return enabled;
}

export async function saveBillingAddress(hostelId, address) {
  await wait();
  const clean = { ...address, gstin: address.gstin?.toUpperCase() || "" };
  storeFor(hostelId).billingAddress = clean;
  return clone(clean);
}

export async function saveInvoiceMemo(hostelId, memo) {
  await wait();
  storeFor(hostelId).memo = memo.trim();
  return storeFor(hostelId).memo;
}

export async function setAutoRenew(hostelId, enabled) {
  await wait();
  storeFor(hostelId).subscription.autoRenew = enabled;
  return enabled;
}

/**
 * Real flow: POST creates a gateway subscription/mandate and returns the
 * gateway's hosted page; the method appears once the webhook confirms it.
 */
export async function addPaymentMethod(hostelId, type) {
  await wait(900);
  const store = storeFor(hostelId);
  const labels = { upi: ["UPI AutoPay", "owner@okicici"], card: ["Visa •••• 4242", "Expires 08/29"], emandate: ["e-NACH · HDFC Bank", "A/c ending 3021"] };
  const [label, detail] = labels[type] || labels.upi;
  const method = { id: `pm-${Date.now()}`, type, label, detail, isDefault: store.paymentMethods.length === 0, status: "active" };
  store.paymentMethods.push(method);
  return clone(store.paymentMethods);
}

export async function makeDefaultPaymentMethod(hostelId, id) {
  await wait(250);
  const store = storeFor(hostelId);
  store.paymentMethods = store.paymentMethods.map((method) => ({ ...method, isDefault: method.id === id }));
  return clone(store.paymentMethods);
}

export async function removePaymentMethod(hostelId, id) {
  await wait();
  const store = storeFor(hostelId);
  store.paymentMethods = store.paymentMethods.filter((method) => method.id !== id);
  if (store.paymentMethods.length && !store.paymentMethods.some((m) => m.isDefault)) store.paymentMethods[0].isDefault = true;
  return clone(store.paymentMethods);
}

/**
 * Real flow: POST /v2/subscription/subscribe/:hostelId → { orderId | subscriptionId,
 * gateway key } → open the gateway checkout → the server confirms by webhook →
 * re-load. Never trust the client callback alone. Here it "succeeds" after a pause.
 */
export async function startCheckout(hostelId, planId, cycle) {
  await wait(1200);
  const store = storeFor(hostelId);
  const today = dayjs();
  const plan = planById(planId);
  const summary = checkoutSummary(plan, cycle);
  store.subscription = {
    ...store.subscription,
    planId,
    isTrial: false,
    status: "active",
    cycle,
    startDate: iso(today),
    endDate: iso(today.add(1, cycle === "yearly" ? "year" : "month")),
    autoRenew: true,
    paymentStatus: "paid",
    mandate: store.subscription.mandate || { type: "upi", label: "UPI Auto Debit" },
    previousPlanId: planId,
  };
  store.scenario = "active";
  store.invoices.unshift({
    id: `inv-${Date.now()}`,
    number: `SS/${today.format("YY")}-${today.format("MM")}/${String(1043 + store.invoices.length).padStart(5, "0")}`,
    date: iso(today),
    description: `${plan.name} · ${cycle === "yearly" ? "Yearly" : "Monthly"}`,
    amount: summary.total,
    status: "paid",
  });
  return clone(store);
}

/** Real flow: creates a lead in the sales console (CRM) with the hostel and owner. */
export async function requestSalesCall(hostelId, note) {
  await wait(700);
  return { ok: true, hostelId, note };
}

/** Real flow: GET /v2/subscription/download/:hostelId/:subscriptionId (PDF blob). */
export async function downloadInvoice(hostelId, invoice) {
  await wait(500);
  return { ok: true, number: invoice.number };
}
