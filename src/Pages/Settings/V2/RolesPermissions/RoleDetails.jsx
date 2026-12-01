import React, { useMemo } from "react";
import PropTypes from "prop-types";
import {
  ArrowLeftIcon,
  DocumentDuplicateIcon,
  ExclamationTriangleIcon,
  MinusIcon,
  PencilSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { DsBadge, DsButton, DsCard, DsIcon, DsIconButton, DsInfoNote, DsPageHeader, DsStatTile } from "../../../../DesignSystem";
import { formatDate } from "../MyProfile/lib/myProfileUtils";
import { RoleKind, RoleMark } from "./RoleBadges";
import { EXTRAS_SAVED } from "./lib/rolesService";
import { SETTINGS_GROUPS, STANDARD } from "./lib/rolePermissionCatalog";
import { accessLevel, countGrants, groupModules, roleGrants } from "./lib/rolePermissionModel";

// Sticky header cells paint their own background and lines (collapsed borders scroll away with the body).
const HEAD =
  "h-[40px] whitespace-nowrap bg-[var(--ds-bg-surface-subtle)] px-[16px] text-left text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-secondary)] shadow-[inset_0_1px_0_var(--ds-border-default),inset_0_-1px_0_var(--ds-border-default)]";
const CELL = "h-[44px] px-[16px] align-middle text-[14px]";
const COLUMN_NAMES = { view: "View", add: "Create", edit: "Edit", delete: "Delete" };

/** Solid tick (filled success circle, white check) or a quiet dash. */
function Mark({ on, label }) {
  return on ? (
    <span
      className="flex size-[20px] items-center justify-center rounded-full bg-[var(--ds-success-600)]"
      title={`${label}: allowed`}
    >
      <svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden="true">
        <path d="M1 4L3.8 6.5L9 1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-[color:var(--ds-text-on-primary)]" />
      </svg>
      <span className="sr-only">{label}: allowed</span>
    </span>
  ) : (
    <span className="text-[color:var(--ds-text-placeholder)]" title={`${label}: not allowed`}>
      <DsIcon src={MinusIcon} size={16} />
      <span className="sr-only">{label}: not allowed</span>
    </span>
  );
}

Mark.propTypes = { on: PropTypes.bool, label: PropTypes.string.isRequired };

/** One role's permissions, read only (Figma 5569:134265, 5570:136283). */
function RoleDetails({ role, modules, actions, onBack, onAction }) {
  const grants = useMemo(() => roleGrants(role, modules), [role, modules]);
  const counts = countGrants(grants, modules);
  const has = (key) => actions.includes(key);
  const created = formatDate(role.createdAt);
  const updated = formatDate(role.updatedAt);
  const stats = [
    ["Modules accessible", counts.modules, `of ${modules.length} modules`],
    ["Permissions granted", counts.permissions, "across those modules"],
    ["Restricted modules", counts.restricted, "no access at all"],
    ["Staff assigned", role.userCount, role.userCount === 1 ? "person has this role" : "people have this role"],
  ];

  return (
    <div className="flex min-h-full flex-col">
      <DsPageHeader
        title={
          <span className="flex items-center gap-[8px]">
            <DsIconButton icon={ArrowLeftIcon} iconSize={20} variant="ghost" label="Back to roles" title="Back" onClick={onBack} />
            {role.name} permissions
          </span>
        }
      />
      <div className="flex w-full flex-col gap-[16px] p-[16px] lg:p-[20px]">
        <DsCard className="flex flex-col gap-[20px] px-[24px] py-[20px]">
          <div className="flex flex-col gap-[14px] md:flex-row md:items-start">
            <RoleMark role={role} />
            <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
              <span className="flex flex-wrap items-center gap-[8px]">
                <span className="text-[18px] font-semibold leading-[26px] text-[color:var(--ds-text-default)]">{role.name}</span>
                <RoleKind role={role} />
              </span>
              <p className="m-0 text-[12px] leading-[16px] text-[color:var(--ds-text-secondary)]">{role.description || "No description yet."}</p>
              {(created || updated) && (
                <p className="m-0 text-[12px] leading-[16px] text-[color:var(--ds-text-placeholder)]">
                  {[created && `Created ${created}`, updated && `Last updated ${updated}`].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-[8px]">
              {has("delete") && (
                <DsButton variant="danger" onClick={() => onAction("delete", role)}>
                  <DsIcon src={TrashIcon} size={16} />
                  Delete
                </DsButton>
              )}
              {has("duplicate") && (
                <DsButton onClick={() => onAction("duplicate", role)}>
                  <DsIcon src={DocumentDuplicateIcon} size={16} />
                  Duplicate
                </DsButton>
              )}
              {has("edit") && (
                <DsButton variant="primary" onClick={() => onAction("edit", role)}>
                  <DsIcon src={PencilSquareIcon} size={16} />
                  Edit role
                </DsButton>
              )}
            </div>
          </div>
          <dl className="m-0 grid grid-cols-2 gap-[12px] lg:grid-cols-4">
            {stats.map(([label, value, caption]) => (
              <DsStatTile key={label} label={label} value={value} caption={caption} />
            ))}
          </dl>
        </DsCard>

        {role.locked && (
          <DsInfoNote title="Full-access role">
            This role always has every permission, so it can&apos;t be edited or deleted. Duplicate it to make a role you can change.
          </DsInfoNote>
        )}

        <DsCard className="flex flex-col p-0">
          <div className="flex flex-wrap items-center justify-between gap-[8px] px-[20px] py-[14px]">
            <h2 className="m-0 text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">Module permissions</h2>
            <span className="text-[12px] text-[color:var(--ds-text-secondary)]">Ticked = allowed · dash = not allowed</span>
          </div>
          {/* Header row sticks while the page scrolls (xl+, where the table fits); narrower screens scroll
              the table in its own box so the header still sticks inside it. */}
          <div className="relative max-h-[70vh] w-full [overflow:auto] xl:max-h-none xl:[overflow:visible]">
            <table className="w-full min-w-[720px] border-collapse">
              <caption className="sr-only">Module permissions for {role.name}</caption>
              <thead className="sticky top-0 z-[5]">
                <tr>
                  <th scope="col" className={HEAD}>Module</th>
                  {STANDARD.map((item) => (
                    <th key={item.key} scope="col" className={`${HEAD} text-center`}>
                      {COLUMN_NAMES[item.key]}
                    </th>
                  ))}
                  <th scope="col" className={`${HEAD} text-center`}>Extra actions</th>
                  <th scope="col" className={HEAD}>Access level</th>
                </tr>
              </thead>
              {groupModules(modules).map((group) => (
                <tbody key={group.key}>
                  <tr className="border-t-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)]">
                    <th colSpan={7} scope="colgroup" className="px-[16px] py-[6px] text-left text-[12px] font-semibold leading-[16px] text-[color:var(--ds-text-secondary)]">
                      {group.label}
                    </th>
                  </tr>
                  {group.modules.map((module) => {
                    const row = grants.modules[module.id];
                    const level = accessLevel(row);
                    return (
                      <tr key={module.id} className="border-t-[1px] border-solid border-[color:var(--ds-border-default)]">
                        <th scope="row" className={`${CELL} text-left font-medium text-[color:var(--ds-text-default)]`}>
                          <span className="inline-flex items-center gap-[6px]">
                            {module.label}
                            {module.highRisk && (
                              <span className="text-[color:var(--ds-warning-800)]" title="High-risk module">
                                <DsIcon src={ExclamationTriangleIcon} size={16} />
                                <span className="sr-only">High-risk module</span>
                              </span>
                            )}
                          </span>
                        </th>
                        {STANDARD.map((item) => (
                          <td key={item.key} className={`${CELL} text-center`}>
                            <span className="inline-flex justify-center">
                              <Mark on={Boolean(row?.[item.key])} label={`${COLUMN_NAMES[item.key]} ${module.label}`} />
                            </span>
                          </td>
                        ))}
                        <td className={`${CELL} text-center text-[color:var(--ds-text-secondary)]`}>
                          {module.extras.length && row?.view ? `${row.extras.length} of ${module.extras.length}` : "—"}
                        </td>
                        <td className={CELL}>
                          <DsBadge size="xs" tone={level.tone}>
                            {level.label}
                          </DsBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              ))}
            </table>
          </div>
        </DsCard>

        <DsCard className="flex flex-col gap-[12px] p-[20px]">
          <h2 className="m-0 text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">Settings permissions</h2>
          {!EXTRAS_SAVED ? (
            <p className="m-0 text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
              The server doesn&apos;t store settings permissions yet. They will show here once it does.
            </p>
          ) : grants.settings.length === 0 ? (
            <p className="m-0 text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">No settings permissions.</p>
          ) : (
            SETTINGS_GROUPS.map((group) => {
              const on = group.items.filter(([key]) => grants.settings.includes(key));
              if (on.length === 0) return null;
              return (
                <div key={group.key} className="flex flex-col gap-[6px]">
                  <span className="text-[13px] font-semibold text-[color:var(--ds-text-default)]">{group.label}</span>
                  <div className="flex flex-wrap gap-[6px]">
                    {on.map(([key, label]) => (
                      <DsBadge key={key} size="xs" tone="warning">
                        {label}
                      </DsBadge>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </DsCard>
      </div>
    </div>
  );
}

RoleDetails.propTypes = {
  role: PropTypes.object.isRequired,
  modules: PropTypes.arrayOf(PropTypes.object).isRequired,
  actions: PropTypes.arrayOf(PropTypes.string).isRequired,
  onBack: PropTypes.func.isRequired,
  onAction: PropTypes.func.isRequired,
};

export default RoleDetails;
