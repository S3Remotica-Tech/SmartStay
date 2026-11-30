import React from "react";
import PropTypes from "prop-types";
import { CheckIcon } from "@heroicons/react/24/outline";
import DsIcon from "./DsIcon";

/**
 * Chip group (single = radios, multiple = checkboxes) for v2 forms: 32px
 * pill, selected = primary-subtle fill + primary stroke + check. A real
 * <fieldset>/<legend> so the group is announced with its label.
 */
function DsChoiceChips({ name, legend, options, value, multiple = false, onChange, disabled = false, error }) {
  const selected = multiple ? value || [] : [value];
  const toggle = (optionValue) => {
    if (!multiple) {
      onChange(optionValue);
      return;
    }
    onChange(
      selected.includes(optionValue)
        ? selected.filter((item) => item !== optionValue)
        : [...selected, optionValue],
    );
  };
  const errorId = `${name}-error`;

  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col border-0 p-0"
      disabled={disabled}
      aria-describedby={error ? errorId : undefined}
    >
      {legend && (
        <legend className="float-none mb-[10px] w-auto p-0 text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          {legend}
        </legend>
      )}
      <div className="flex flex-wrap gap-[8px]">
        {options.map((option) => {
          const on = selected.includes(option.value);
          const inputId = `${name}-${option.value}`;
          return (
            <label
              key={option.value}
              htmlFor={inputId}
              className={[
                "relative m-0 flex h-[32px] cursor-pointer items-center gap-[6px] rounded-[var(--ds-radius-full)] border-[1px] border-solid px-[12px] text-[13px] leading-[19px] transition-colors duration-150",
                "has-[:focus-visible]:[box-shadow:var(--ds-focus-ring)]",
                on
                  ? "border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary-subtle)] font-medium text-[color:var(--ds-text-primary)]"
                  : "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-secondary)] hover:bg-[var(--ds-bg-surface-hover)]",
                disabled ? "cursor-not-allowed opacity-50" : "",
              ].join(" ")}
            >
              <input
                id={inputId}
                type={multiple ? "checkbox" : "radio"}
                name={name}
                value={option.value}
                checked={on}
                onChange={() => toggle(option.value)}
                className="absolute inset-0 m-0 h-full w-full cursor-[inherit] opacity-[0]"
              />
              {on && <DsIcon src={CheckIcon} size={16} />}
              <span className="whitespace-nowrap">{option.label}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} aria-live="polite" className="mt-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-danger)]">
          {error}
        </p>
      )}
    </fieldset>
  );
}

DsChoiceChips.propTypes = {
  name: PropTypes.string.isRequired,
  legend: PropTypes.node,
  options: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.string.isRequired, label: PropTypes.node.isRequired }),
  ).isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  multiple: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  error: PropTypes.string,
};

export default DsChoiceChips;
