import React from "react";
import PropTypes from "prop-types";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { DsButton, DsIcon } from "../../../../DesignSystem";

/** Search found nothing: clear the search, or add the typed name (when `onAdd` is given). */
function NoMatches({ query, noun, onClear, onAdd }) {
  const typed = query.trim();
  return (
    <div className="flex flex-col items-center gap-[8px] px-[24px] py-[40px] text-center">
      <span className="text-[color:var(--ds-text-placeholder)]">
        <DsIcon src={MagnifyingGlassIcon} size={24} />
      </span>
      <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
        Nothing matches &ldquo;{typed}&rdquo;
      </span>
      <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
        Check the spelling, or add it as a new {noun}.
      </span>
      <div className="mt-[4px] flex flex-wrap justify-center gap-[8px]">
        <DsButton onClick={onClear}>Clear search</DsButton>
        {onAdd && (
          <DsButton variant="primary" onClick={() => onAdd(typed)}>
            Add &ldquo;{typed}&rdquo;
          </DsButton>
        )}
      </div>
    </div>
  );
}

NoMatches.propTypes = {
  query: PropTypes.string.isRequired,
  noun: PropTypes.string.isRequired,
  onClear: PropTypes.func.isRequired,
  onAdd: PropTypes.func,
};

export default NoMatches;
