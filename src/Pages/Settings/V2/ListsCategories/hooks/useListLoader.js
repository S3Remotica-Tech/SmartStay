/* eslint-disable react-hooks/exhaustive-deps */
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { listErrorMessage } from "../lib/listService";

/**
 * Loads one property's list for a Lists & categories screen.
 * `status` is loading | ready | error; `reload` is the Retry action.
 * `refresh(savedFor)` reloads in place after a save (no loading flash) and does
 * nothing when the property was switched meanwhile, since its own load already ran.
 */
function useListLoader(load, hostelId, enabled) {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [loadError, setLoadError] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const reload = useCallback(() => setLoadCount((count) => count + 1), []);
  const hostelRef = useRef(hostelId);
  hostelRef.current = hostelId;

  useEffect(() => {
    if (!hostelId || !enabled) return undefined;
    let cancelled = false;
    setStatus("loading");
    load(hostelId)
      .then((list) => {
        if (cancelled) return;
        setItems(list);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(listErrorMessage(error, dispatch));
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [hostelId, enabled, loadCount]);

  const refresh = async (savedFor) => {
    try {
      const list = await load(savedFor);
      if (hostelRef.current === savedFor) setItems(list);
    } catch (error) {
      if (hostelRef.current !== savedFor) return;
      // Saved, but the fresh list didn't load: show the error state with Retry.
      setLoadError(listErrorMessage(error, dispatch));
      setStatus("error");
    }
  };

  return { items, status, loadError, reload, refresh };
}

export default useListLoader;
