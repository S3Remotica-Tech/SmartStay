import React from "react";
import PropTypes from "prop-types";
import {
  BuildingOfficeIcon,
  CreditCardIcon,
  ExclamationTriangleIcon,
  LockClosedIcon,
  Squares2X2Icon,
} from "@heroicons/react/24/outline";
import { DsCard, DsIcon } from "../../../../DesignSystem";
import Checkbox from "../../../../Utils/Checkbox";
import { SETTINGS_GROUPS } from "./lib/rolePermissionCatalog";

const GROUP_ICONS = {
  account: LockClosedIcon,
  property: BuildingOfficeIcon,
  lists: Squares2X2Icon,
  subscription: CreditCardIcon,
};

/** Settings permissions (Figma 5170:130641): grouped tiles, all high risk. */
function SettingsPermissionsPanel({ selected, onChange, disabled = false }) {
  const toggle = (key) => onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
  const setGroup = (keys, on) =>
    onChange(on ? [...new Set([...selected, ...keys])] : selected.filter((key) => !keys.includes(key)));

  return (
    <div className="flex flex-col gap-[16px]">
      <div
        role="note"
        className="flex gap-[10px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-warning-50)] px-[16px] py-[12px]"
      >
        <span className="mt-[2px] text-[color:var(--ds-warning-800)]">
          <DsIcon src={ExclamationTriangleIcon} size={20} />
        </span>
        <div className="flex flex-col gap-[2px]">
          <span className="text-[14px] font-semibold leading-[20px] text-[color:var(--ds-text-default)]">High-risk permissions</span>
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
            These change how the whole property works. Give them only to roles you trust.
          </span>
        </div>
      </div>

      {SETTINGS_GROUPS.map((group) => {
        const keys = group.items.map(([key]) => key);
        const onCount = keys.filter((key) => selected.includes(key)).length;
        const allOn = onCount === keys.length;
        return (
          <DsCard key={group.key} as="fieldset" className="m-0 flex flex-col gap-[12px] p-[16px]">
            <legend className="sr-only">{group.label}</legend>
            <div className="flex items-center justify-between gap-[12px]">
              <span className="flex items-center gap-[10px]">
                <span className="flex size-[32px] items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]">
                  <DsIcon src={GROUP_ICONS[group.key] || LockClosedIcon} size={16} />
                </span>
                <span className="text-[14px] font-semibold leading-[20px] text-[color:var(--ds-text-default)]">{group.label}</span>
                <span className="text-[12px] text-[color:var(--ds-text-secondary)]">
                  {onCount}/{keys.length}
                </span>
              </span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => setGroup(keys, !allOn)}
                className="border-0 bg-transparent p-0 text-[13px] font-medium text-[color:var(--ds-text-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-[0.4]"
              >
                {allOn ? "Clear all" : "Select all"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-[8px] sm:grid-cols-2">
              {group.items.map(([key, label]) => {
                const on = selected.includes(key);
                return (
                  <div
                    key={key}
                    className={`rounded-[var(--ds-radius-sm)] border-[1px] border-solid px-[12px] py-[10px] transition-colors ${
                      on
                        ? "border-[color:var(--ds-border-focus)] bg-[var(--ds-bg-primary-subtle)]"
                        : "border-[color:var(--ds-border-default)] hover:bg-[var(--ds-bg-surface-subtle)]"
                    }`}
                  >
                    <Checkbox
                      id={`setting-${key}`}
                      checked={on}
                      disabled={disabled}
                      onChange={() => toggle(key)}
                      className="w-full"
                      label={<span className="text-[14px] text-[color:var(--ds-text-default)]">{label}</span>}
                    />
                  </div>
                );
              })}
            </div>
          </DsCard>
        );
      })}
    </div>
  );
}

SettingsPermissionsPanel.propTypes = {
  selected: PropTypes.arrayOf(PropTypes.string).isRequired,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};

export default SettingsPermissionsPanel;
