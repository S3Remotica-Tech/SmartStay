import React from "react";
import PropTypes from "prop-types";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { DsIcon, DsInfoNote } from "../../../../DesignSystem";
import Checkbox from "../../../../Utils/Checkbox";
import MorePermissionsPopover from "./MorePermissionsPopover";
import { STANDARD } from "./lib/rolePermissionCatalog";
import {
  allModulesState,
  groupModules,
  rowState,
  setAllModules,
  setRowAll,
  setStandard,
} from "./lib/rolePermissionModel";

// Sticky header cells paint their own background and bottom line (collapsed borders scroll away with the body).
const HEAD =
  "h-[44px] whitespace-nowrap bg-[var(--ds-bg-surface-subtle)] px-[12px] text-left text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-secondary)] shadow-[inset_0_-1px_0_var(--ds-border-default)]";
const CELL = "h-[52px] px-[12px] align-middle";
const srOnly = (text) => <span className="sr-only">{text}</span>;

/**
 * Module permissions (Figma 5170:128771): All · View · Add · Edit · Delete ·
 * Extra actions per module, grouped. View is the gate (plan §3).
 */
function ModulePermissionsMatrix({ modules, grants, onChange, disabled = false }) {
  const putRow = (module, row) => {
    const next = { ...grants.modules };
    if (row.view) next[module.id] = row;
    else delete next[module.id];
    onChange({ ...grants, modules: next });
  };
  const all = allModulesState(grants, modules);

  return (
    <div className="flex flex-col gap-[16px]">
      <DsInfoNote title="How module permissions work">
        Each module has View, Add, Edit and Delete, plus extra actions under More permissions. Turning off View turns off
        everything else for that module.
      </DsInfoNote>

      {/* The View / Add / Edit / Delete row sticks while the page scrolls (xl+, where the table fits);
          narrower screens scroll the table in its own box so the header still sticks inside it. */}
      <div className="relative max-h-[70vh] w-full [overflow:auto] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] xl:max-h-none xl:[overflow:visible]">
        <table className="w-full min-w-[720px] border-collapse">
          <caption className="sr-only">Module permissions</caption>
          <thead className="sticky top-0 z-[5]">
            <tr>
              <th scope="col" className={`${HEAD} w-[34%]`}>
                Module
              </th>
              <th scope="col" className={HEAD}>
                <Checkbox
                  id="perm-all-modules"
                  checked={all === "all"}
                  indeterminate={all === "some"}
                  disabled={disabled}
                  onChange={() => onChange(setAllModules(grants, modules, all !== "all"))}
                  label={<span className="text-[12px] font-medium text-[color:var(--ds-text-secondary)]">All</span>}
                />
              </th>
              {STANDARD.map((item) => (
                <th key={item.key} scope="col" className={HEAD}>
                  {item.label}
                </th>
              ))}
              <th scope="col" className={HEAD}>
                Extra actions
              </th>
            </tr>
          </thead>
          {groupModules(modules).map((group) => (
            <tbody key={group.key}>
              <tr className="border-t-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)]">
                <th colSpan={7} scope="colgroup" className="px-[12px] py-[6px] text-left text-[12px] font-semibold leading-[16px] text-[color:var(--ds-text-secondary)]">
                  {group.label}
                </th>
              </tr>
              {group.modules.map((module) => {
                const row = grants.modules[module.id];
                const state = rowState(row, module);
                return (
                  <tr key={module.id} className="border-t-[1px] border-solid border-[color:var(--ds-border-default)]">
                    <th scope="row" className={`${CELL} text-left text-[14px] font-medium text-[color:var(--ds-text-default)]`}>
                      <span className="inline-flex items-center gap-[6px]">
                        {module.label}
                        {module.highRisk && (
                          <span className="text-[color:var(--ds-warning-800)]" title="High-risk module">
                            <DsIcon src={ExclamationTriangleIcon} size={16} />
                            {srOnly("High-risk module")}
                          </span>
                        )}
                      </span>
                    </th>
                    <td className={CELL}>
                      <Checkbox
                        id={`perm-${module.id}-all`}
                        checked={state === "all"}
                        indeterminate={state === "some"}
                        disabled={disabled}
                        onChange={() => putRow(module, setRowAll(module, state !== "all"))}
                        label={srOnly(`All permissions for ${module.label}`)}
                      />
                    </td>
                    {STANDARD.map((item) => (
                      <td key={item.key} className={CELL}>
                        <Checkbox
                          id={`perm-${module.id}-${item.key}`}
                          checked={Boolean(row?.[item.key])}
                          disabled={disabled || (item.key !== "view" && !row?.view)}
                          onChange={(event) => putRow(module, setStandard(row, item.key, event.target.checked, module))}
                          label={srOnly(`${item.label} ${module.label}`)}
                        />
                      </td>
                    ))}
                    <td className={CELL}>
                      <MorePermissionsPopover
                        module={module}
                        row={row}
                        disabled={disabled}
                        onApply={(extras) => putRow(module, { ...row, extras })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
}

ModulePermissionsMatrix.propTypes = {
  modules: PropTypes.arrayOf(PropTypes.object).isRequired,
  grants: PropTypes.shape({ modules: PropTypes.object, settings: PropTypes.arrayOf(PropTypes.string) }).isRequired,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};

export default ModulePermissionsMatrix;
