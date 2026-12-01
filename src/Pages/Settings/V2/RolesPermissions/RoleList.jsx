import React, { useMemo } from "react";
import PropTypes from "prop-types";
import { ListBulletIcon, Squares2X2Icon } from "@heroicons/react/24/outline";
import { DsCard, DsIcon, DsSearchField } from "../../../../DesignSystem";
import NoMatches from "../ListsCategories/NoMatches";
import { countLabel, filterByName } from "../ListsCategories/lib/listUtils";
import RoleCard from "./RoleCard";
import RoleTable from "./RoleTable";

const LAYOUTS = [
  { key: "cards", label: "Card view", icon: Squares2X2Icon },
  { key: "table", label: "Table view", icon: ListBulletIcon },
];

/** Search, card / table switch and the roles (Figma 5170:130793, 5137:198981). */
function RoleList({ roles, stats, layout, onLayout, query, onQuery, actionsFor, onAction }) {
  const shown = useMemo(() => filterByName(roles, query), [roles, query]);

  return (
    <div className="flex flex-col gap-[12px]">
      <DsCard className="flex flex-col gap-[8px] px-[16px] py-[12px] sm:flex-row sm:items-center sm:justify-between">
        <DsSearchField value={query} onChange={onQuery} label="Search roles" placeholder="Search roles" className="w-full sm:max-w-[320px]" />
        <div className="flex items-center justify-between gap-[12px]">
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{countLabel(roles.length, "role", "roles")}</span>
          <div role="group" aria-label="Layout" className="flex rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface-muted)] p-[2px]">
            {LAYOUTS.map((item) => {
              const on = layout === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={on}
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => onLayout(item.key)}
                  className={`flex size-[32px] items-center justify-center rounded-[var(--ds-radius-sm)] border-0 ${
                    on
                      ? "bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-primary)] shadow-[var(--ds-shadow-xs)]"
                      : "bg-transparent text-[color:var(--ds-text-secondary)] hover:text-[color:var(--ds-text-default)]"
                  }`}
                >
                  <DsIcon src={item.icon} size={16} />
                </button>
              );
            })}
          </div>
        </div>
      </DsCard>

      {shown.length === 0 && (
        <DsCard>
          <NoMatches query={query} noun="role" onClear={() => onQuery("")} />
        </DsCard>
      )}

      {shown.length > 0 && layout === "table" && <RoleTable roles={shown} stats={stats} actionsFor={actionsFor} onAction={onAction} />}

      {shown.length > 0 && layout === "cards" && (
        <ul className="m-0 grid list-none grid-cols-1 gap-[12px] p-0 lg:grid-cols-2 2xl:grid-cols-3">
          {shown.map((role) => (
            <RoleCard key={role.id} role={role} stats={stats[role.id] || { modules: 0, permissions: 0, restricted: 0 }} actions={actionsFor(role)} onAction={onAction} />
          ))}
        </ul>
      )}
    </div>
  );
}

RoleList.propTypes = {
  roles: PropTypes.arrayOf(PropTypes.object).isRequired,
  stats: PropTypes.object.isRequired,
  layout: PropTypes.oneOf(["cards", "table"]).isRequired,
  onLayout: PropTypes.func.isRequired,
  query: PropTypes.string.isRequired,
  onQuery: PropTypes.func.isRequired,
  actionsFor: PropTypes.func.isRequired,
  onAction: PropTypes.func.isRequired,
};

export default RoleList;
