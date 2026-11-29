import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { reportApiError } from "../lib/managePgService";

/**
 * Runs one service call at a time: `busy` while it runs, a success toast,
 * and on failure the shared API error handling (401 / 403 / network) plus
 * the message. `run` resolves true when the call succeeded.
 * `inline`: a failure is not toasted; its message is kept in `error` for the
 * caller to show next to the form (cleared when the next call starts).
 */
export default function useServiceAction({ inline = false } = {}) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(
    async (call, successMessage) => {
      setBusy(true);
      setError("");
      try {
        await call();
        if (successMessage) toast.success(successMessage);
        return true;
      } catch (err) {
        const message = reportApiError(err, dispatch);
        if (inline) {
          if (mounted.current) setError(message);
        } else {
          toast.error(message);
        }
        return false;
      } finally {
        if (mounted.current) setBusy(false);
      }
    },
    [dispatch, inline],
  );

  const reset = useCallback(() => setError(""), []);

  return { busy, error, run, reset };
}
