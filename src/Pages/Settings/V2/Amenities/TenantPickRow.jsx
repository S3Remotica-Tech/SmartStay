import React from "react";
import PropTypes from "prop-types";
import { DsAvatar, DsBadge } from "../../../../DesignSystem";

/** Where the tenant stays, or their phone number when they don't have a bed yet. */
const placeOf = (tenant) => {
  const bed = [tenant.room, tenant.bed].filter(Boolean).join(" - ");
  const place = [tenant.floor, bed].filter(Boolean).join(", ");
  return place || tenant.mobile || "No bed yet";
};

/**
 * One tenant in the amenity's tenant picker. The whole row is the checkbox's
 * label. `disabledReason` (when set) explains why it can't be picked.
 */
function TenantPickRow({ tenant, checked, onToggle, disabledReason, locked = false }) {
  const inputId = `amenity-tenant-${tenant.id}`;
  const disabled = Boolean(disabledReason) || locked;

  return (
    <li className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] last:border-b-0">
      <label
        htmlFor={inputId}
        title={disabledReason || undefined}
        className={`m-0 flex min-w-0 items-center gap-[12px] px-[16px] py-[10px] ${
          disabled ? "cursor-not-allowed" : "cursor-pointer hover:bg-[var(--ds-bg-surface-subtle)]"
        } ${checked ? "bg-[var(--ds-bg-primary-subtle)]" : ""}`}
      >
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={() => onToggle(tenant)}
          aria-label={`Select ${tenant.name}`}
          className="m-0 size-[16px] shrink-0 cursor-[inherit] accent-[color:var(--ds-bg-primary)] disabled:opacity-50"
        />
        <DsAvatar size={36} src={tenant.photo} initials={tenant.initials} alt={tenant.name} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span
            className={`truncate text-[14px] font-medium leading-[20px] ${
              disabled ? "text-[color:var(--ds-text-secondary)]" : "text-[color:var(--ds-text-default)]"
            }`}
          >
            {tenant.name || "Unnamed tenant"}
          </span>
          <span className="truncate text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            {disabledReason || placeOf(tenant)}
          </span>
        </span>
        {tenant.ending && (
          <DsBadge tone="danger" size="xs">
            Ends {tenant.endDate}
          </DsBadge>
        )}
        {!tenant.ending && tenant.onNotice && (
          <DsBadge tone="warning" size="xs">
            On notice
          </DsBadge>
        )}
        {!tenant.ending && !tenant.onNotice && tenant.booked && (
          <DsBadge tone="primary" size="xs">
            Booked
          </DsBadge>
        )}
      </label>
    </li>
  );
}

TenantPickRow.propTypes = {
  tenant: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    initials: PropTypes.string,
    photo: PropTypes.string,
    floor: PropTypes.string,
    room: PropTypes.string,
    bed: PropTypes.string,
    mobile: PropTypes.string,
    booked: PropTypes.bool,
    onNotice: PropTypes.bool,
    ending: PropTypes.bool,
    endDate: PropTypes.string,
  }).isRequired,
  checked: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  disabledReason: PropTypes.string,
  // True while a change is saving: nothing can be picked.
  locked: PropTypes.bool,
};

export default TenantPickRow;
