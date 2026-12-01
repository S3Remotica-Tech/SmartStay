import React from "react";
import PropTypes from "prop-types";
import { DocumentDuplicateIcon, EyeIcon, PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";
import { DsButton, DsCard, DsIcon, DsIconButton, DsStatTile } from "../../../../DesignSystem";
import { RoleKind, RoleMark } from "./RoleBadges";

/**
 * One role (Figma 5170:130793), laid out as the New design System summary card
 * (238:305): icon tile + name + kind, description, then stat tiles.
 * `actions`: keys allowed for this role and viewer.
 */
function RoleCard({ role, stats, actions, onAction }) {
  const has = (key) => actions.includes(key);
  return (
    <DsCard as="li" className="flex min-w-0 flex-col gap-[20px] px-[24px] py-[20px]">
      <div className="flex items-start gap-[14px]">
        <RoleMark role={role} />
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <div className="flex min-w-0 items-center gap-[8px]">
            <span className="truncate text-[18px] font-semibold leading-[26px] text-[color:var(--ds-text-default)]" title={role.name}>
              {role.name}
            </span>
            <RoleKind role={role} />
          </div>
          <p className="m-0 line-clamp-2 min-h-[32px] text-[12px] leading-[16px] text-[color:var(--ds-text-secondary)]">
            {role.description || "No description yet."}
          </p>
        </div>
      </div>
      <dl className="m-0 grid grid-cols-3 gap-[8px]">
        <DsStatTile className="px-[12px]" label="Staff" value={role.userCount} caption="assigned" />
        <DsStatTile className="px-[12px]" label="Modules" value={stats.modules} caption={`${stats.restricted ?? 0} restricted`} />
        <DsStatTile className="px-[12px]" label="Permissions" value={stats.permissions} caption="granted" />
      </dl>
      <div className="mt-auto flex items-center gap-[8px] border-t-[1px] border-solid border-[color:var(--ds-border-default)] pt-[16px]">
        <DsButton className="flex-1" onClick={() => onAction("view", role)} aria-label={`View ${role.name}`}>
          <DsIcon src={EyeIcon} size={16} />
          View
        </DsButton>
        {has("edit") && (
          <DsButton onClick={() => onAction("edit", role)} aria-label={`Edit ${role.name}`}>
            <DsIcon src={PencilSquareIcon} size={16} />
            Edit
          </DsButton>
        )}
        {has("duplicate") && (
          <DsIconButton icon={DocumentDuplicateIcon} iconSize={16} variant="ghost" label={`Duplicate ${role.name}`} title="Duplicate" onClick={() => onAction("duplicate", role)} />
        )}
        {has("delete") && (
          <DsIconButton
            icon={TrashIcon}
            iconSize={16}
            variant="ghost"
            className="hover:text-[color:var(--ds-text-danger)]"
            label={`Delete ${role.name}`}
            title="Delete"
            onClick={() => onAction("delete", role)}
          />
        )}
      </div>
    </DsCard>
  );
}

RoleCard.propTypes = {
  role: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    description: PropTypes.string,
    userCount: PropTypes.number,
    system: PropTypes.bool,
  }).isRequired,
  stats: PropTypes.shape({ modules: PropTypes.number, permissions: PropTypes.number, restricted: PropTypes.number }).isRequired,
  actions: PropTypes.arrayOf(PropTypes.string).isRequired,
  onAction: PropTypes.func.isRequired,
};

export default RoleCard;
