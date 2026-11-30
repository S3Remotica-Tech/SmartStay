// Notifications v2 — what gets sent automatically, to whom and on which
// channel. Two matrices share this model (Figma Notifications 160:6054):
//   · Settings → Notifications: messages the property sends its tenants.
//   · My profile → Overview: where updates reach the signed-in person.
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

// ---- Messages to tenants (per property) -------------------------------------

export const TENANT_CHANNELS = [
  { key: "whatsapp", label: "WhatsApp" },
  { key: "sms", label: "SMS" },
  { key: "email", label: "Email" },
  { key: "app", label: "Tenant app" },
];

/**
 * `legacyWhatsApp` = the index of the same switch in the old screen's
 * InvoiceList.whatsappSettings (Redux + localStorage). Those four WhatsApp
 * switches keep using it, so Assign booking still reads index 3.
 */
export const TENANT_EVENTS = [
  { key: "advance", title: "Advance generated", description: "When an advance invoice is raised", legacyWhatsApp: 0 },
  { key: "bill", title: "Bill generated", description: "Monthly rent and electricity bills", legacyWhatsApp: 1 },
  { key: "receipt", title: "Payment receipt", description: "After every payment is recorded", legacyWhatsApp: 2 },
  {
    key: "welcome",
    title: "Welcome message",
    description: "When a booking is assigned or the tenant checks in",
    legacyWhatsApp: 3,
    // The tenant has no app account until they've joined.
    unavailable: ["app"],
  },
  { key: "rent_due", title: "Rent due reminder", description: "3 days before the due date" },
  { key: "rent_overdue", title: "Rent overdue", description: "The day after the due date, then weekly" },
  { key: "complaint", title: "Complaint updates", description: "Whenever a complaint's status changes" },
  { key: "requests", title: "Request updates", description: "Bed change and move-out notice requests from the tenant app" },
];

export const TENANT_DEFAULTS = {
  advance: { whatsapp: false, sms: false, email: true, app: true },
  bill: { whatsapp: false, sms: false, email: true, app: true },
  receipt: { whatsapp: false, sms: false, email: true, app: true },
  welcome: { whatsapp: false, sms: true, email: true },
  rent_due: { whatsapp: true, sms: false, email: false, app: true },
  rent_overdue: { whatsapp: true, sms: true, email: false, app: true },
  complaint: { whatsapp: false, sms: false, email: false, app: true },
  requests: { whatsapp: false, sms: false, email: false, app: true },
};

// ---- Your alerts (per person) ----------------------------------------------

export const PERSONAL_CHANNELS = [
  { key: "email", label: "Email" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "sms", label: "SMS" },
  { key: "push", label: "App push" },
];

export const PERSONAL_EVENTS = [
  { key: "payment", title: "Rent payment received", description: "Tenant pays via UPI, card or cash entry" },
  { key: "overdue", title: "Rent overdue", description: "3 days after due date, then weekly" },
  { key: "booking", title: "New booking or enquiry", description: "From website, app or walk-in" },
  { key: "complaint", title: "Complaint raised or updated", description: "Any status change on tenant complaints" },
  { key: "stay", title: "Check-in and check-out", description: "Including notice period start" },
  { key: "tenant_requests", title: "Tenant app requests", description: "Bed change and move-out notice requests" },
  { key: "summary", title: "Daily summary", description: "Collections, vacancies and open complaints at 9:00 AM" },
  {
    key: "security",
    title: "Security alerts",
    description: "New sign-in, password, m-PIN or 2FA change",
    locked: true,
    lockedReason: "Security alerts are always on",
  },
];

export const PERSONAL_DEFAULTS = {
  payment: { email: true, whatsapp: true, sms: false, push: true },
  overdue: { email: true, whatsapp: true, sms: true, push: true },
  booking: { email: false, whatsapp: true, sms: false, push: true },
  complaint: { email: false, whatsapp: true, sms: false, push: true },
  stay: { email: true, whatsapp: false, sms: false, push: true },
  tenant_requests: { email: false, whatsapp: true, sms: false, push: true },
  summary: { email: true, whatsapp: true, sms: false, push: false },
};

// ---- Helpers ---------------------------------------------------------------

export const withCell = (value, row, column, next) => ({ ...value, [row]: { ...value[row], [column]: next } });

/**
 * Loads a matrix and saves each switch the moment it changes (optimistic:
 * the switch moves at once, goes back with a toast if the save fails).
 * `saved` turns true for a moment after each save, for a quiet "Saved".
 */
export function useInstantToggles(load, save, deps) {
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");
  const [value, setValue] = useState(null);
  const [pending, setPending] = useState(() => new Set());
  const [saved, setSaved] = useState(false);
  const [loadCount, setLoadCount] = useState(0);
  const timer = useRef(null);
  const mounted = useRef(true);
  // Bumped on every (re)load: a save that finishes after the data was
  // reloaded (e.g. another property) must not touch the new data.
  const generation = useRef(0);
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    let cancelled = false;
    generation.current += 1;
    setPending(new Set());
    setStatus("loading");
    load()
      .then((next) => {
        if (cancelled) return;
        setValue(next);
        setStatus("ready");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || "Couldn't load these settings. Please try again.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, loadCount]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  const markSaved = useCallback(() => {
    if (!mounted.current) return;
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaved(false), 2000);
  }, []);

  const toggle = useCallback(async (row, column, next) => {
    const key = `${row}:${column}`;
    const started = generation.current;
    const current = () => mounted.current && started === generation.current;
    setValue((prev) => withCell(prev, row, column, next));
    setPending((prev) => new Set(prev).add(key));
    try {
      await saveRef.current(row, column, next);
      if (current()) markSaved();
    } catch (err) {
      if (current()) setValue((prev) => withCell(prev, row, column, !next));
      toast.error(err?.message || "Couldn't save that change. Please try again.");
    } finally {
      if (current()) setPending((prev) => {
        const rest = new Set(prev);
        rest.delete(key);
        return rest;
      });
    }
  }, [markSaved]);

  const reload = useCallback(() => setLoadCount((count) => count + 1), []);
  return { status, error, value, pending, saved, toggle, reload, markSaved };
}
