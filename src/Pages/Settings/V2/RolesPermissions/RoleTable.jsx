import React from "react";
import PropTypes from "prop-types";
import { DocumentDuplicateIcon, EyeIcon, PencilSquareIcon, TrashIcon, UsersIcon } from "@heroicons/react/24/outline";
import { DsActionMenu, DsCard, DsIcon } from "../../../../DesignSystem";
import { formatDate } from "../MyProfile/lib/myProfileUtils";
import { RoleKind, RoleMark } from "./RoleBadges";

const MENU = {
  view: { key: "view", label: "View permissions", icon: EyeIcon },
  edit: { key: "edit", label: "Edit role", icon: PencilSquareIcon },
  duplicate: { key: "duplicate", label: "Duplicate", icon: DocumentDuplicateIcon },
  delete: { key: "delete", label: "Delete role", icon: TrashIcon, danger: true },
};

const HEAD = "h-[44px] whitespace-nowrap px-[16px] text-left text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-secondary)]";
const CELL = "px-[16px] py-[12px] align-middle text-[14px] leading-[20px]";

/** Table layout of the role list (Figma 5137:198981). */
function RoleTable({ roles, stats, actionsFor, onAction }) {
  return (
    <DsCard className="relative w-full overflow-x-auto p-0">
      <table className="w-full min-w-[760px] border-collapse">
        <caption className="sr-only">Roles</caption>
        <thead>
          <tr className="bg-[var(--ds-bg-surface-subtle)]">
            <th scope="col" className={HEAD}>Role name</th>
            <th scope="col" className={HEAD}>Description</th>
            <th scope="col" className={HEAD}>Users</th>
            <th scope="col" className={HEAD}>Modules</th>
            <th scope="col" className={HEAD}>Created</th>
            <th scope="col" className={`${HEAD} w-[72px] text-center`}>Action</th>
          </tr>
        </thead>
        <tbody>
          {roles.map((role) => {
            const keys = actionsFor(role);
            const groups = [keys.filter((key) => key !== "delete").map((key) => MENU[key]), keys.includes("delete") ? [MENU.delete] : []].filter((group) => group.length);
            return (
              <tr key={role.id} className="border-t-[1px] border-solid border-[color:var(--ds-border-default)] hover:bg-[var(--ds-bg-surface-subtle)]">
                <th scope="row" className={`${CELL} text-left font-normal`}>
                  <button
                    type="button"
                    onClick={() => onAction("view", role)}
                    className="flex items-center gap-[12px] border-0 bg-transparent p-0 text-left"
                  >
                    <RoleMark role={role} size={34} />
                    <span className="flex min-w-0 flex-col items-start gap-[2px]">
                      <span className="max-w-[200px] truncate font-semibold text-[color:var(--ds-text-default)] hover:underline">{role.name}</span>
                      <RoleKind role={role} />
                    </span>
                  </button>
                </th>
                <td className={`${CELL} max-w-[320px] text-[color:var(--ds-text-secondary)]`}>
                  <span className="line-clamp-2">{role.description || "—"}</span>
                </td>
                <td className={CELL}>
                  <span className="inline-flex items-center gap-[6px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-stat-tile)] px-[10px] py-[4px] text-[color:var(--ds-text-secondary)]">
                    <DsIcon src={UsersIcon} size={16} />
                    {role.userCount}
                  </span>
                </td>
                <td className={`${CELL} text-[color:var(--ds-text-default)]`}>{stats[role.id]?.modules ?? 0}</td>
                <td className={`${CELL} whitespace-nowrap text-[color:var(--ds-text-default)]`}>{formatDate(role.createdAt) || "—"}</td>
                <td className={`${CELL} text-center`}>
                  <DsActionMenu label={`Actions for ${role.name}`} groups={groups} onSelect={(key) => onAction(key, role)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </DsCard>
  );
}

RoleTable.propTypes = {
  roles: PropTypes.arrayOf(PropTypes.object).isRequired,
  stats: PropTypes.object.isRequired,
  actionsFor: PropTypes.func.isRequired,
  onAction: PropTypes.func.isRequired,
};

export default RoleTable;
