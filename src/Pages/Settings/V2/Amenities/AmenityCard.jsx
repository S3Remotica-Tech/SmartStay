import React from "react";
import PropTypes from "prop-types";
import { DocumentDuplicateIcon, PencilSquareIcon, TrashIcon, UsersIcon } from "@heroicons/react/24/outline";
import {
  DsActionMenu,
  DsBadge,
  DsButton,
  DsCard,
  DsIcon,
  DsSwitch,
} from "../../../../DesignSystem";
import { formatPlanPrice } from "../../../AmenitiesFile/amenityPlanUtils";

/**
 * One amenity: name, description, its pricing plans, who has it (Tenants),
 * the prorate switch and an actions menu (edit / duplicate / delete).
 */
function AmenityCard({
  amenity,
  canWrite,
  canUpdate,
  canDelete,
  allowDuplicate,
  proRate,
  proRateBusy,
  onProRateChange,
  onTenants,
  onEdit,
  onDuplicate,
  onDelete,
}) {
  const mainActions = [
    canUpdate && { key: "edit", label: "Edit", icon: PencilSquareIcon },
    canWrite && allowDuplicate && { key: "duplicate", label: "Duplicate", icon: DocumentDuplicateIcon },
  ].filter(Boolean);
  const groups = [mainActions, canDelete ? [{ key: "delete", label: "Delete", icon: TrashIcon, danger: true }] : []].filter(
    (group) => group.length > 0,
  );
  const handlers = { edit: onEdit, duplicate: onDuplicate, delete: onDelete };

  return (
    <li className="min-w-0">
      <DsCard className="flex h-full flex-col gap-[14px] p-[16px]">
        <div className="flex min-w-0 items-start gap-[12px]">
          <span
            aria-hidden="true"
            className="flex size-[40px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary-subtle)] text-[16px] font-semibold text-[color:var(--ds-text-primary)]"
          >
            {amenity.name.charAt(0).toUpperCase() || "?"}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
            <div className="flex min-w-0 items-center gap-[8px]">
              <h3
                className="m-0 truncate text-[15px] font-semibold leading-[22px] text-[color:var(--ds-text-default)]"
                title={amenity.name}
              >
                {amenity.name}
              </h3>
              {!amenity.active && (
                <DsBadge tone="neutral" size="xs">
                  Disabled
                </DsBadge>
              )}
            </div>
            {amenity.description && (
              <p className="m-0 line-clamp-2 text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                {amenity.description}
              </p>
            )}
          </div>
          <DsButton size="sm" onClick={onTenants} disabled={!canWrite} aria-label={`Tenants with ${amenity.name}`}>
            <DsIcon src={UsersIcon} size={16} />
            Tenants
          </DsButton>
          {groups.length > 0 && (
            <DsActionMenu
              label={`Actions for ${amenity.name}`}
              groups={groups}
              onSelect={(key) => handlers[key]?.()}
            />
          )}
        </div>

        {amenity.plans.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-[6px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface-subtle)] p-[8px]">
            {amenity.plans.map((plan, index) => (
              <li
                key={plan.planId ?? `${plan.planName}-${index}`}
                className="flex min-w-0 items-center justify-between gap-[12px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface)] px-[12px] py-[8px]"
              >
                <span className="truncate text-[13px] font-medium leading-[18px] text-[color:var(--ds-text-default)]">
                  {plan.planName}
                </span>
                <span className="shrink-0 text-[13px] leading-[18px] text-[color:var(--ds-text-secondary)]">
                  {formatPlanPrice(plan)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 rounded-[var(--ds-radius-sm)] bg-[var(--ds-warning-50)] px-[12px] py-[8px] text-[13px] leading-[19px] text-[color:var(--ds-warning-800)]">
            No pricing plans yet. Add one so this amenity can be picked at check-in.
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-[12px] border-t-[1px] border-solid border-[color:var(--ds-border-default)] pt-[12px]">
          <span className="flex min-w-0 flex-col">
            <span className="text-[13px] font-medium leading-[19px] text-[color:var(--ds-text-default)]">
              Prorate the first bill
            </span>
            <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
              {proRate
                ? "Given mid-cycle, a tenant pays only for the days left"
                : "The first bill is always the full plan price"}
            </span>
          </span>
          <DsSwitch
            id={`amenity-prorate-${amenity.id}`}
            checked={proRate}
            disabled={!canWrite || proRateBusy}
            onChange={onProRateChange}
            label={`Prorate the first bill for ${amenity.name}`}
          />
        </div>
      </DsCard>
    </li>
  );
}

AmenityCard.propTypes = {
  amenity: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string,
    active: PropTypes.bool,
    plans: PropTypes.arrayOf(PropTypes.object).isRequired,
  }).isRequired,
  canWrite: PropTypes.bool,
  canUpdate: PropTypes.bool,
  canDelete: PropTypes.bool,
  allowDuplicate: PropTypes.bool,
  proRate: PropTypes.bool.isRequired,
  proRateBusy: PropTypes.bool,
  onProRateChange: PropTypes.func.isRequired,
  onTenants: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDuplicate: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

export default AmenityCard;
