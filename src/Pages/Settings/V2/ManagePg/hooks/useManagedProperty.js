import { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { getPropertyExtras, getStats } from "../lib/managePgService";
import { normaliseHostel } from "../lib/managePgUtils";

/**
 * The property Manage PG is showing: the one the app is switched to
 * (state.login.selectedHostel_Id), read from the HOSTELLIST list the viewer
 * hook keeps fresh. Falls back to the first property when none is selected.
 * Also loads the fields that have no API yet (type, tax, services & rules)
 * and the hero stats.
 */
export default function useManagedProperty(properties) {
  const selectedId = useSelector((state) => state.login?.selectedHostel_Id);
  const current =
    properties.find((item) => item.id === String(selectedId ?? "")) || (selectedId ? null : properties[0]) || null;
  const property = useMemo(() => normaliseHostel(current?.raw), [current]);
  const propertyId = property?.id;

  const [extras, setExtras] = useState(null);
  const [extrasStatus, setExtrasStatus] = useState("loading");
  const [extrasError, setExtrasError] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const reloadExtras = useCallback(() => setLoadCount((count) => count + 1), []);

  useEffect(() => {
    if (!propertyId) return undefined;
    let cancelled = false;
    setExtrasStatus("loading");
    getPropertyExtras(propertyId)
      .then((data) => {
        if (cancelled) return;
        setExtras(data);
        setExtrasStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setExtrasError(error?.message || "Couldn't load these details.");
        setExtrasStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [propertyId, loadCount]);

  const [stats, setStats] = useState(null);
  useEffect(() => {
    if (!property) return undefined;
    let cancelled = false;
    getStats(property)
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [property]);

  /** Merge a saved section (profile / tax / services) into the shown extras. */
  const patchExtras = useCallback((key, value) => {
    setExtras((prev) => ({ ...(prev || {}), [key]: value }));
  }, []);

  return { property, extras, extrasStatus, extrasError, reloadExtras, patchExtras, stats };
}
