import React from "react";
import PropTypes from "prop-types";
import { LockClosedIcon } from "@heroicons/react/24/outline";
import DsIcon from "./DsIcon";
import DsSwitch from "./DsSwitch";

// Figma Notifications matrix (160:6054): one row per event, one switch per
// channel. Switches save instantly (Figma Toggle: "no Save needed"), so the
// caller handles each change. A `locked` row is always on (e.g. security
// alerts); a channel listed in a row's `unavailable` shows a dash.
// lg and up: a table (40px header cells, 130px channel columns). Below lg
// each event becomes a block with labelled switches, so nothing scrolls sideways.

const NO_PENDING = new Set();
const cellKey = (rowKey, columnKey) => `${rowKey}:${columnKey}`;

function Cell({ row, column, value, disabled, pending, onToggle }) {
  if (row.unavailable?.includes(column.key)) {
    return (
      <span className="text-[14px] leading-[20px] text-[color:var(--ds-text-placeholder)]" title={`Not sent by ${column.label}`}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">{`${row.title}: not sent by ${column.label}`}</span>
      </span>
    );
  }
  return (
    <DsSwitch
      checked={row.locked ? true : Boolean(value?.[row.key]?.[column.key])}
      disabled={row.locked || disabled || pending.has(cellKey(row.key, column.key))}
      label={`${row.title} by ${column.label}${row.locked ? " (always on)" : ""}`}
      onChange={(next) => onToggle(row.key, column.key, next)}
    />
  );
}

Cell.propTypes = {
  row: PropTypes.object.isRequired,
  column: PropTypes.object.isRequired,
  value: PropTypes.object,
  disabled: PropTypes.bool,
  pending: PropTypes.instanceOf(Set).isRequired,
  onToggle: PropTypes.func.isRequired,
};

function EventText({ row }) {
  return (
    <span className="flex min-w-0 flex-col gap-[2px]">
      <span className="flex items-center gap-[6px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
        {row.title}
        {row.locked && (
          <span className="text-[color:var(--ds-text-placeholder)]" title={row.lockedReason || "Always on"}>
            <DsIcon src={LockClosedIcon} size={16} />
          </span>
        )}
      </span>
      {row.description && <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">{row.description}</span>}
    </span>
  );
}

EventText.propTypes = { row: PropTypes.object.isRequired };

function DsToggleMatrix({ caption, rowHeader = "Update", columns, rows, value, onToggle, disabled = false, pending = NO_PENDING }) {
  const shared = { value, disabled, pending, onToggle };
  return (
    <div className="w-full overflow-hidden rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)]">
      <table className="hidden w-full border-collapse lg:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="bg-[var(--ds-bg-surface-subtle)]">
            <th scope="col" className="h-[40px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] text-left text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-secondary)]">
              {rowHeader}
            </th>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={`${column.icon ? "h-[76px] py-[10px] text-center" : "h-[40px] text-left"} w-[130px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-secondary)]`}>
                {column.icon ? (
                  <span className="flex flex-col items-center gap-[8px] whitespace-nowrap text-[color:var(--ds-text-default)]">
                    {column.icon}
                    {column.label}
                  </span>
                ) : (
                  column.label
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.key} className={index === 0 ? "" : "border-t-[1px] border-solid border-[color:var(--ds-border-default)]"}>
              <th scope="row" className="px-[16px] py-[12px] text-left font-normal">
                <EventText row={row} />
              </th>
              {columns.map((column) => (
                <td key={column.key} className={`h-[44px] w-[130px] px-[16px] py-[12px] align-middle ${column.icon ? "text-center" : ""}`}>
                  <Cell row={row} column={column} {...shared} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="m-0 flex list-none flex-col p-0 lg:hidden" aria-label={caption}>
        {rows.map((row, index) => (
          <li key={row.key} className={`flex flex-col gap-[10px] px-[14px] py-[12px] ${index === 0 ? "" : "border-t-[1px] border-solid border-[color:var(--ds-border-default)]"}`}>
            <EventText row={row} />
            <div className="grid grid-cols-2 gap-x-[16px] gap-y-[8px]">
              {columns.map((column) => (
                <div key={column.key} className="flex items-center justify-between gap-[8px]">
                  <span className="flex items-center gap-[8px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-default)]" aria-hidden="true">
                    {column.smallIcon || column.icon}
                    {column.label}
                  </span>
                  <Cell row={row} column={column} {...shared} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

DsToggleMatrix.propTypes = {
  /** What the matrix is, for screen readers (e.g. "Messages to tenants"). */
  caption: PropTypes.string.isRequired,
  rowHeader: PropTypes.string,
  /**
   * `icon`: optional logo shown above the label (the header grows to fit and
   * the column is centred); `smallIcon`: the same beside the label on small screens.
   */
  columns: PropTypes.arrayOf(
    PropTypes.shape({ key: PropTypes.string.isRequired, label: PropTypes.string.isRequired, icon: PropTypes.node, smallIcon: PropTypes.node }),
  ).isRequired,
  rows: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      description: PropTypes.string,
      /** Always on and can't be changed. */
      locked: PropTypes.bool,
      lockedReason: PropTypes.string,
      /** Column keys this event is never sent on. */
      unavailable: PropTypes.arrayOf(PropTypes.string),
    }),
  ).isRequired,
  /** { [rowKey]: { [columnKey]: boolean } } */
  value: PropTypes.object,
  onToggle: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  /** "row:column" keys being saved; their switches wait. */
  pending: PropTypes.instanceOf(Set),
};

export default DsToggleMatrix;
