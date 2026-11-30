import React from "react";
import PropTypes from "prop-types";

// Figma switch in Profile/Setting row (Manage PG Services 204:9037): 32×18
// track, 14px knob. Native checkbox with role="switch" underneath, so Space
// toggles it and screen readers announce on / off. Always give it a `label`
// (the row text is not tied to the input).
function DsSwitch({ id, checked = false, onChange, disabled = false, label }) {
  return (
    <span className="relative inline-flex shrink-0">
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
        aria-label={label}
        className="peer absolute inset-0 m-0 h-full w-full cursor-pointer opacity-[0] disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className={[
          "flex h-[18px] w-[32px] items-center rounded-[var(--ds-radius-full)] p-[2px] transition-colors duration-150",
          checked ? "bg-[var(--ds-bg-primary)]" : "bg-[var(--ds-neutral-300)]",
          "peer-focus-visible:[box-shadow:var(--ds-focus-ring)] peer-disabled:opacity-50",
        ].join(" ")}
      >
        <span
          className={`size-[14px] rounded-[var(--ds-radius-full)] bg-[var(--ds-bg-surface)] [box-shadow:var(--ds-shadow-xs)] transition-transform duration-150 ${
            checked ? "translate-x-[14px]" : "translate-x-[0px]"
          }`}
        />
      </span>
    </span>
  );
}

DsSwitch.propTypes = {
  id: PropTypes.string,
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  label: PropTypes.string.isRequired,
};

export default DsSwitch;
