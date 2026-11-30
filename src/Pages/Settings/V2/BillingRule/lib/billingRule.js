// Billing rule v2 — pure helpers (no React, no API): the two long stay
// billing methods, API <-> form mapping, validation, the plain-language
// help for each field and the "This month at a glance" timeline.

export const METHODS = {
  FIXED: "fixed",
  JOINING: "joining_date_based",
};

export const MODELS = {
  PREPAID: "prepaid",
  POSTPAID: "postpaid",
};

// The edit screens. "setup" is the first-time screen with every section.
export const SECTIONS = {
  CYCLE: "cycle",
  GRACE: "grace",
  PAYMENTS: "payments",
  SETUP: "setup",
};

export const METHOD_OPTIONS = [
  {
    value: METHODS.FIXED,
    title: "Monthly recurring",
    description: "Every tenant is billed on the same day each month.",
    detail:
      "Pick a billing start day, e.g. the 4th. All bills are created on the 4th and cover the 4th to the 3rd of next month. Tenants who join mid-period pay full or prorated rent based on the grace period.",
  },
  {
    value: METHODS.JOINING,
    title: "Tenant joining based",
    description: "Each tenant is billed on the day they joined.",
    detail:
      "A tenant who joins on the 12th is billed on the 12th every month, for the 12th to the 11th. Each tenant has their own period, so there is no common start day and no grace period. Always prepaid.",
  },
];

export const MODEL_OPTIONS = [
  {
    value: MODELS.PREPAID,
    title: "Prepaid",
    description: "The bill is created at the start of the billing period, before the stay.",
  },
  {
    value: MODELS.POSTPAID,
    title: "Postpaid",
    description: "The bill is created at the end of the billing period, after the stay.",
  },
];

// Ranges offered in the dropdowns (no typed numbers anywhere).
export const START_DAY_MAX = 28; // a day that exists in every month
export const DUE_DAYS_MAX = 28; // same range the old screen offered
export const GRACE_DAYS_MAX = 31;
export const NOTICE_DAYS_MAX = 31;
export const range = (max) => Array.from({ length: max }, (_, index) => index + 1);

export const methodOption = (method) => METHOD_OPTIONS.find((option) => option.value === method) || METHOD_OPTIONS[0];
export const modelOption = (model) => MODEL_OPTIONS.find((option) => option.value === model) || MODEL_OPTIONS[0];

const positive = (value) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
};

/** 1 → "1st", 22 → "22nd". */
export function ordinal(day) {
  const n = Number(day);
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
}

export const plural = (count, word) => `${count} ${word}${Number(count) === 1 ? "" : "s"}`;

/**
 * GET /v2/hostel/config/billing/:hostelId body → the rule the screen uses.
 * Returns null when nothing is set up yet.
 */
export function normaliseRule(data) {
  if (!data || typeof data !== "object") return null;
  const type = String(data.typeOfBilling || "").toLowerCase().trim();
  if (!type && !positive(data.billStartDate)) return null;
  const method = type === "fixed" || !type ? METHODS.FIXED : METHODS.JOINING;
  const model =
    method === METHODS.JOINING || String(data.billingModel || "").toLowerCase().trim() !== "postpaid"
      ? MODELS.PREPAID
      : MODELS.POSTPAID;
  return {
    method,
    startDay: positive(data.billStartDate),
    model,
    dueDays: positive(data.billDueDate),
    graceDays: positive(data.gracePeriod),
    noticeDays: positive(data.noticePeriod),
    reminderDays: [...new Set((data.reminderDays || []).map(positive).filter(Boolean))].sort((a, b) => a - b),
  };
}

/** Form values for an edit screen; a new rule starts as Monthly recurring, prepaid. */
export function formFromRule(rule) {
  return {
    method: rule?.method || METHODS.FIXED,
    startDay: rule?.startDay || null,
    model: rule?.model || MODELS.PREPAID,
    dueDays: rule?.dueDays || null,
    graceDays: rule?.graceDays || null,
    noticeDays: rule?.noticeDays || null,
    reminderDays: rule?.reminderDays || [],
  };
}

/** Fields each edit screen owns. */
const FIELDS = {
  [SECTIONS.CYCLE]: ["method", "startDay", "model"],
  [SECTIONS.GRACE]: ["graceDays"],
  [SECTIONS.PAYMENTS]: ["dueDays", "reminderDays", "noticeDays"],
};
FIELDS[SECTIONS.SETUP] = [...FIELDS.cycle, ...FIELDS.grace, ...FIELDS.payments];

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** True when the section's fields differ from the saved rule. */
export function isSectionChanged(section, values, rule) {
  if (!rule) return true;
  const saved = formFromRule(rule);
  return FIELDS[section].some((key) => !same(values[key], saved[key]));
}

/** Validation messages (same wording as the old Billing Rule screen). */
export function validateSection(section, values) {
  const errors = {};
  const cycle = section === SECTIONS.CYCLE || section === SECTIONS.SETUP;
  const payments = section === SECTIONS.PAYMENTS || section === SECTIONS.SETUP;
  if (cycle && values.method === METHODS.FIXED && !values.startDay) {
    errors.startDay = "Please select billing date of month";
  }
  if (payments && !values.dueDays) errors.dueDays = "Please select billing due days of month";
  if (payments && !values.noticeDays) errors.noticeDays = "Please select notice days";
  return errors;
}

/** Save 1 — PUT /v2/hostel/config/billing/:hostelId with the billing cycle. */
export function cycleToApi(hostelId, values) {
  return {
    hostelId,
    startDate: values.startDay,
    calculationType: values.method,
    // Joining based is always prepaid (same as the old screen).
    billingModel: values.method === METHODS.JOINING ? MODELS.PREPAID : values.model,
  };
}

/** Save 2 — same endpoint with the payment, grace and notice settings. */
export function paymentsToApi(hostelId, values) {
  return {
    hostelId,
    dueDate: Number(values.dueDays),
    gracePeriodDays: Number(values.graceDays) || "",
    reminderDays: [...(values.reminderDays || [])].sort((a, b) => a - b),
    noticeDays: values.noticeDays || "",
  };
}

// ---- Dates ---------------------------------------------------------------

const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
export const formatDay = (date) => date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Billing end day for a start day: the day before, or the month's last day for the 1st. */
export function endDayFor(startDay, today = new Date()) {
  if (!startDay) return null;
  if (Number(startDay) === 1) return new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  return Number(startDay) - 1;
}

/** Where the period ends, in words: the 1st runs to the month's last day, any other day to the day before next month. */
export function endDayLabel(startDay) {
  if (!startDay) return "";
  if (Number(startDay) === 1) return "Last day of the month";
  return `${ordinal(Number(startDay) - 1)} of next month`;
}

// Example join day used for Tenant joining based (no common start day).
export const EXAMPLE_JOIN_DAY = 12;

/** Dates of the current period for the rule (or form values). */
export function cycleDates(values, today = new Date()) {
  const joining = values.method === METHODS.JOINING;
  const day = joining ? EXAMPLE_JOIN_DAY : values.startDay;
  if (!day) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), day);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, day - 1);
  const postpaid = !joining && values.model === MODELS.POSTPAID;
  const billDate = postpaid ? end : start;
  const due = values.dueDays ? addDays(billDate, values.dueDays - 1) : null;
  return { start, end, billDate, due, joining, postpaid };
}

/**
 * "This month at a glance": the dated steps of the current period, in order.
 * Each item: { key, date, title, detail, tone } (tone: primary | info | warning | danger | neutral).
 */
export function glanceItems(values, today = new Date()) {
  const dates = cycleDates(values, today);
  if (!dates) return [];
  const { start, end, billDate, due, joining, postpaid } = dates;
  const items = [];

  items.push({
    key: "start",
    date: start,
    title: "Billing period starts",
    detail: joining ? "Their monthly period begins" : "New monthly period begins",
    tone: "neutral",
  });
  if (!joining && values.graceDays) {
    const lastFull = addDays(start, values.graceDays - 1);
    items.push({
      key: "grace",
      date: lastFull,
      title: "Last day for full rent",
      detail: "Joins after this pay prorated rent",
      tone: "info",
    });
  }
  items.push({
    key: "bill",
    date: billDate,
    title: "Bill created",
    detail: postpaid ? "Postpaid, for the month just stayed" : "Prepaid, for the month ahead",
    tone: "primary",
  });
  if (due) {
    (values.reminderDays || []).forEach((days) => {
      items.push({
        key: `reminder-${days}`,
        date: addDays(due, -days),
        title: "Reminder sent",
        detail: `${plural(days, "day")} before due`,
        tone: "neutral",
      });
    });
    items.push({
      key: "due",
      date: due,
      title: "Payment due",
      detail: `Last day to pay (${plural(values.dueDays, "day")} to pay)`,
      tone: "warning",
    });
    items.push({
      key: "overdue",
      date: addDays(due, 1),
      title: "Overdue",
      detail: "Unpaid bills are marked overdue",
      tone: "danger",
    });
  }
  if (!postpaid) {
    items.push({
      key: "end",
      date: end,
      title: "Billing period ends",
      detail: "Next period starts the day after",
      tone: "neutral",
    });
  }
  return items.sort((a, b) => a.date - b.date);
}

// ---- Help text: what each field means, with the chosen numbers ------------

export function startDayHelp(values) {
  if (!values.startDay) {
    return "Every tenant's bill is created on this day each month. Only the 1st to the 28th are offered so the day exists in every month.";
  }
  return `Every tenant's billing period runs from the ${ordinal(values.startDay)} to the ${endDayLabel(
    values.startDay,
  ).replace("Last day", "last day")}. Only the 1st to the 28th are offered so the day exists in every month.`;
}

export function graceHelp(values) {
  const start = values.method === METHODS.FIXED ? values.startDay : null;
  if (!values.graceDays) {
    return "No grace period: a tenant who joins after the billing start day pays prorated rent for the days they stay. Example: with 10 days, tenants who join in the first 10 days of the period pay full rent, and prorated rent applies from the 11th day.";
  }
  if (!start) {
    return `Tenants who join in the first ${plural(values.graceDays, "day")} of the billing period pay the full month's rent. From day ${
      values.graceDays + 1
    }, rent is prorated for the days they stay.`;
  }
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth(), start);
  const lastFull = addDays(first, values.graceDays - 1);
  return `Bills start on the ${ordinal(start)}. A tenant who joins between the ${ordinal(start)} and the ${ordinal(
    lastFull.getDate(),
  )} pays the full month's rent. From the ${ordinal(addDays(lastFull, 1).getDate())} (day ${
    values.graceDays + 1
  } of the period), rent is prorated for the days they stay.`;
}

export function dueHelp(values) {
  if (!values.dueDays) return "How many days tenants get to pay once a bill is created. The bill day counts as day 1.";
  const dates = cycleDates(values);
  if (!dates?.due) {
    return `Tenants have ${plural(values.dueDays, "day")} to pay, counting the bill day as day 1. Unpaid bills are overdue the day after.`;
  }
  const example = dates.joining
    ? `For a tenant billed on the ${ordinal(EXAMPLE_JOIN_DAY)}`
    : `With bills created on ${formatDay(dates.billDate)}`;
  return `${example}, payment is due by ${formatDay(dates.due)} and is overdue from ${formatDay(addDays(dates.due, 1))}.`;
}

export function reminderHelp(values) {
  if (!values.dueDays) return "Choose Due within first. Reminders can be sent up to that many days before the due date.";
  const days = values.reminderDays || [];
  if (days.length === 0) return "No reminders: tenants aren't reminded before the due date.";
  const dates = cycleDates(values);
  const list = days.map((day) => plural(day, "day")).join(", ");
  if (!dates?.due) return `A payment reminder is sent ${list} before the due date.`;
  const on = days.map((day) => formatDay(addDays(dates.due, -day))).join(", ");
  return `A payment reminder is sent ${list} before the due date (this month: ${on}).`;
}

export function noticeHelp(values) {
  if (!values.noticeDays) return "How many days before moving out a tenant must tell you they're leaving.";
  const today = new Date();
  return `Tenants must tell you ${plural(values.noticeDays, "day")} before they leave. A tenant who gives notice today (${formatDay(
    today,
  )}) can move out on ${formatDay(addDays(today, values.noticeDays))} at the earliest.`;
}
