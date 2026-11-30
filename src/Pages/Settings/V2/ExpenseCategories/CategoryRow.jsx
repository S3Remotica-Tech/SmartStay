import React from "react";
import PropTypes from "prop-types";
import { PencilIcon, PencilSquareIcon, PlusIcon } from "@heroicons/react/24/outline";
import { DsIcon, DsIconButton } from "../../../../DesignSystem";
import { CHIP } from "../ListsCategories/StateCard";
import { subCount } from "./lib/expenseCategories";

/**
 * One category: monogram, name, count, rename; its sub-categories as chips
 * (tap a chip to rename it) and a dashed chip to add one more.
 */
function CategoryRow({ category, totalSubs, canWrite, canUpdate, onRename, onAddSub, onRenameSub }) {
  const initial = category.name.charAt(0).toUpperCase() || "?";
  let countText = subCount(category.subs.length);
  if (category.partial) countText = `${category.subs.length} of ${subCount(totalSubs)} match`;
  else if (category.subs.length === 0) countText = "No sub-categories yet";

  return (
    <li className="flex flex-col gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[16px] last:border-b-0">
      <div className="flex min-w-0 items-center gap-[12px]">
        <span
          aria-hidden="true"
          className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary-subtle)] text-[15px] font-semibold text-[color:var(--ds-text-primary)]"
        >
          {initial}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h3
            className="m-0 truncate text-[15px] font-semibold leading-[22px] text-[color:var(--ds-text-default)]"
            title={category.name}
          >
            {category.name}
          </h3>
          <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">{countText}</span>
        </div>
        {canUpdate && (
          <DsIconButton
            icon={PencilSquareIcon}
            iconSize={16}
            label={`Rename ${category.name}`}
            variant="ghost"
            title="Rename category"
            onClick={onRename}
          />
        )}
      </div>

      {/* Arbitrary padding: Bootstrap's .p-0 is !important and would cancel the sm indent. */}
      <ul
        className="m-0 flex list-none flex-wrap gap-[8px] py-[0px] pl-[0px] pr-[0px] sm:pl-[48px]"
        aria-label={`Sub-categories of ${category.name}`}
      >
        {category.subs.map((sub) => (
          <li key={sub.id} className="max-w-full">
            {canUpdate ? (
              <button
                type="button"
                onClick={() => onRenameSub(sub)}
                title={`Rename ${sub.name}`}
                aria-label={`${sub.name}, rename`}
                className={`${CHIP} group border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] text-[color:var(--ds-text-default)] transition-colors hover:border-[color:var(--ds-border-hover)] hover:bg-[var(--ds-bg-surface)]`}
              >
                <span className="truncate">{sub.name}</span>
                {/* Pencil shows on hover / keyboard focus; always on touch screens. */}
                <span className="text-[color:var(--ds-text-primary)] opacity-[0] transition-opacity group-hover:opacity-[1] group-focus-visible:opacity-[1] [@media(hover:none)]:opacity-[1]">
                  <DsIcon src={PencilIcon} size={16} />
                </span>
              </button>
            ) : (
              <span
                className={`${CHIP} border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] text-[color:var(--ds-text-default)]`}
              >
                <span className="truncate">{sub.name}</span>
              </span>
            )}
          </li>
        ))}
        {canWrite && !category.partial && (
          <li>
            <button
              type="button"
              onClick={onAddSub}
              aria-label={`Add sub-category to ${category.name}`}
              className={`${CHIP} border-[1px] border-dashed border-[color:var(--ds-text-primary)] bg-transparent text-[color:var(--ds-text-primary)] transition-colors hover:bg-[var(--ds-bg-primary-subtle)]`}
            >
              <DsIcon src={PlusIcon} size={16} />
              Add sub-category
            </button>
          </li>
        )}
      </ul>
    </li>
  );
}

CategoryRow.propTypes = {
  category: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    subs: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, name: PropTypes.string })).isRequired,
    partial: PropTypes.bool,
  }).isRequired,
  totalSubs: PropTypes.number.isRequired,
  canWrite: PropTypes.bool,
  canUpdate: PropTypes.bool,
  onRename: PropTypes.func.isRequired,
  onAddSub: PropTypes.func.isRequired,
  onRenameSub: PropTypes.func.isRequired,
};

export default CategoryRow;
