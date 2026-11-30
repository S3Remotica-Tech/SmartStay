import React, { useLayoutEffect, useRef } from "react";
import PropTypes from "prop-types";
import { ExclamationCircleIcon } from "@heroicons/react/24/outline";
import DsIcon from "./DsIcon";

// Figma "Textarea" 14:86 (New design System). States: placeholder · hover ·
// focused (brand border + 3px soft ring) · filled · error (red border, icon
// + message, red counter) · disabled. Starts at 112px (about 4 lines), grows
// with the text up to 240px, then scrolls; the corner handle can still
// resize it. Counter sits right-aligned under the field when maxLength is set.
const MIN_HEIGHT = 112;
const MAX_HEIGHT = 240;

function fieldTone(error, disabled) {
  if (disabled) {
    return "cursor-not-allowed border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-muted)] text-[color:var(--ds-text-disabled)] placeholder:text-[color:var(--ds-text-disabled)]";
  }
  if (error) return "border-[color:var(--ds-border-danger)] hover:bg-field-hover focus:bg-[var(--ds-bg-surface)] focus:![box-shadow:var(--ds-focus-ring-primary)]";
  // Default stroke and hover follow the existing field anatomy (Utils/FieldStyles: #DEDEE0 stroke, soft grey hover fill).
  return "border-field-border hover:bg-field-hover focus:border-[color:var(--ds-bg-primary)] focus:bg-[var(--ds-bg-surface)] focus:![box-shadow:var(--ds-focus-ring-primary)]";
}

function DsTextarea({ id, label, value, onChange, placeholder, helper, error, maxLength, required = false, disabled = false, className = "" }) {
  const ref = useRef(null);
  const messageId = `${id}-message`;
  const over = maxLength ? value.length > maxLength : false;
  const showRow = Boolean(error || helper || maxLength);

  // Grow with the text between MIN_HEIGHT and MAX_HEIGHT.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(Math.max(element.scrollHeight + 2, MIN_HEIGHT), MAX_HEIGHT)}px`;
  }, [value]);

  return (
    <div className={`flex min-w-0 flex-col gap-[6px] ${className}`}>
      <label htmlFor={id} className={`flex gap-[2px] text-[14px] font-medium leading-[20px] ${disabled ? "text-[color:var(--ds-text-disabled)]" : "text-[color:var(--ds-text-default)]"}`}>
        {label}
        {required && <span aria-hidden="true" className={disabled ? "" : "text-[color:var(--ds-text-danger)]"}>*</span>}
        {required && <span className="sr-only"> (required)</span>}
      </label>
      <textarea
        ref={ref}
        id={id}
        value={value}
        disabled={disabled}
        maxLength={maxLength}
        placeholder={placeholder}
        required={required}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={showRow ? messageId : undefined}
        onChange={(event) => onChange(event.target.value)}
        style={{ minHeight: MIN_HEIGHT, maxHeight: MAX_HEIGHT }}
        className={`w-full resize-y rounded-[var(--ds-radius-sm)] border-[1px] border-solid bg-[var(--ds-bg-surface)] px-[12px] py-[8px] text-[14px] leading-[20px] text-[color:var(--ds-text-default)] [box-shadow:var(--ds-shadow-xs)] outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-[color:var(--ds-text-placeholder)] ${fieldTone(error, disabled)}`}
      />
      {showRow && (
        <div id={messageId} className={`flex items-center gap-[8px] text-[12px] leading-[16px] ${disabled ? "text-[color:var(--ds-text-disabled)]" : ""}`}>
          {error && (
            <span className="shrink-0 text-[color:var(--ds-text-danger)]">
              <DsIcon src={ExclamationCircleIcon} size={16} />
            </span>
          )}
          <p aria-live={error ? "polite" : undefined} className={`min-w-0 flex-1 ${error ? "text-[color:var(--ds-text-danger)]" : disabled ? "" : "text-[color:var(--ds-text-secondary)]"}`}>
            {error || helper}
          </p>
          {maxLength && (
            <span className={`shrink-0 whitespace-nowrap ${error || over ? "text-[color:var(--ds-text-danger)]" : disabled ? "" : "text-[color:var(--ds-text-placeholder)]"}`}>
              {value.length}/{maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

DsTextarea.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.node.isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  /** Grey note under the field (replaced by `error` while there is one). */
  helper: PropTypes.node,
  error: PropTypes.string,
  /** Shows the "n/max" counter and stops typing past it. */
  maxLength: PropTypes.number,
  required: PropTypes.bool,
  disabled: PropTypes.bool,
  className: PropTypes.string,
};

export default DsTextarea;
