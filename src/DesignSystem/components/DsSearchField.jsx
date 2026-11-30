import React, { useRef } from "react";
import PropTypes from "prop-types";
import { XMarkIcon } from "@heroicons/react/24/outline";
import DsIcon from "./DsIcon";
import { DsIcons } from "../icons";
import { fieldGroupClass, fieldInnerInputClass } from "../../Utils/FieldStyles";

// Search box for v2 toolbars. Deliberately reuses SmartStay's existing input
// anatomy (Utils/FieldStyles) — user decision: keep the current field look —
// only sized down to the 36px toolbar height. With a value it shows a clear ×
// (Figma Combobox 253:17461); Escape clears too.
function DsSearchField({ value, onChange, placeholder, label = "Search", className = "" }) {
  const inputRef = useRef(null);
  const clear = () => {
    onChange("");
    inputRef.current?.focus();
  };
  return (
    <form role="search" autoComplete="off" onSubmit={(e) => e.preventDefault()} className={className}>
      <label className={`${fieldGroupClass(false)} !h-[36px]`}>
        <DsIcon src={DsIcons.magnifyingGlass} />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Escape" || !value) return;
            // Clear the search only; an enclosing dialog stays open.
            e.preventDefault();
            e.stopPropagation();
            onChange("");
          }}
          placeholder={placeholder}
          aria-label={label}
          autoComplete="off"
          spellCheck={false}
          className={`${fieldInnerInputClass} [&::-webkit-search-cancel-button]:appearance-none`}
        />
        {value && (
          <button
            type="button"
            aria-label={`Clear ${label.toLowerCase()}`}
            onClick={clear}
            className="flex size-[24px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] text-[color:var(--ds-text-placeholder)] hover:bg-[var(--ds-bg-surface-hover)] hover:text-[color:var(--ds-text-default)]"
          >
            <DsIcon src={XMarkIcon} size={16} />
          </button>
        )}
      </label>
    </form>
  );
}

DsSearchField.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  label: PropTypes.string,
  className: PropTypes.string,
};

export default DsSearchField;
