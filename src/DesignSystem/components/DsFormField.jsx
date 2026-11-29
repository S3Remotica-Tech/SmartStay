import React from "react";
import PropTypes from "prop-types";
import { fieldHelperClass, fieldLabelClass, fieldRequiredClass } from "../../Utils/FieldStyles";

/**
 * Label + control + helper / error for v2 forms, on the v1 field anatomy
 * (Utils/FieldStyles: label → field 10px, field → helper 10px, field →
 * error 6px). The control is passed as children; give it `id`, and
 * `aria-describedby={DsFormField.messageId(id)}` when there is a message.
 */
function DsFormField({ id, label, required = false, helper, error, className = "", children }) {
  const message = error || helper;
  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      <label htmlFor={id} className={fieldLabelClass}>
        {label}
        {required && (
          <span className={fieldRequiredClass} aria-hidden="true">
            *
          </span>
        )}
        {required && <span className="sr-only"> (required)</span>}
      </label>
      {children}
      {message && (
        <p
          id={DsFormField.messageId(id)}
          aria-live={error ? "polite" : undefined}
          className={
            error
              ? "mt-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-danger)]"
              : fieldHelperClass
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}

DsFormField.messageId = (id) => `${id}-message`;

DsFormField.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.node.isRequired,
  required: PropTypes.bool,
  helper: PropTypes.node,
  error: PropTypes.string,
  className: PropTypes.string,
  children: PropTypes.node,
};

export default DsFormField;
