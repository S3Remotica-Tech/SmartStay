import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { DsButton, DsDropzone } from "../../../../DesignSystem";

const MAX_BYTES = 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/svg+xml"];

/**
 * Logo / signature upload: a drop zone until there is an image, then a
 * preview with Replace and Remove. The image is kept as a data URL.
 * PNG, JPG or SVG up to 1 MB.
 */
function ImageField({ label, value, onChange, error, disabled = false, emptyTitle, hint = "PNG, JPG or SVG up to 1 MB" }) {
  const [problem, setProblem] = useState("");
  const [replacing, setReplacing] = useState(false);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  const take = (files) => {
    const file = files[0];
    if (!TYPES.includes(file.type)) {
      setProblem("Use a PNG, JPG or SVG image");
      return;
    }
    if (file.size > MAX_BYTES) {
      setProblem("The image must be 1 MB or smaller");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (!mounted.current) return;
      setProblem("");
      setReplacing(false);
      onChange(String(reader.result));
    };
    reader.onerror = () => setProblem("Couldn't read that file. Try another.");
    reader.readAsDataURL(file);
  };

  const message = problem || error;
  return (
    <div className="flex min-w-0 flex-col gap-[8px]">
      <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">{label}</span>
      {value && !replacing ? (
        <div className="flex items-center gap-[16px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[12px]">
          <span className="flex h-[56px] w-[120px] items-center justify-center rounded-[6px] bg-[var(--ds-bg-surface-muted)]">
            <img src={value} alt={`${label} preview`} className="max-h-[48px] max-w-[104px] object-contain" />
          </span>
          <div className="flex flex-1 flex-wrap justify-end gap-[8px]">
            <DsButton size="sm" disabled={disabled} onClick={() => setReplacing(true)}>Replace</DsButton>
            <DsButton size="sm" variant="danger" disabled={disabled} onClick={() => { setProblem(""); onChange(""); }}>Remove</DsButton>
          </div>
        </div>
      ) : (
        <>
          <DsDropzone title={emptyTitle || `Upload ${label.toLowerCase()}`} hint={hint} accept=".png,.jpg,.jpeg,.svg" multiple={false} disabled={disabled} onFiles={take} />
          {value && <div><DsButton size="sm" onClick={() => { setReplacing(false); setProblem(""); }}>Cancel</DsButton></div>}
        </>
      )}
      {message && (
        <p role="alert" className="m-0 text-[12px] leading-[17px] text-[color:var(--ds-text-danger)]">{message}</p>
      )}
    </div>
  );
}

ImageField.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
  disabled: PropTypes.bool,
  emptyTitle: PropTypes.string,
  hint: PropTypes.string,
};

export default ImageField;
