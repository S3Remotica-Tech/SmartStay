import React from "react";
import PropTypes from "prop-types";
import { PlusIcon } from "@heroicons/react/24/outline";
import { DsIcon } from "../../../../DesignSystem";
import { CHIP } from "./StateCard";

/** Common hostel names offered on an empty list; picking one opens the add dialog with it filled in. */
function StarterChips({ names, onPick }) {
  if (names.length === 0) return null;
  return (
    <div className="mt-[12px] flex max-w-[560px] flex-wrap justify-center gap-[8px]">
      {names.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => onPick(name)}
          className={`${CHIP} border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-default)] transition-colors hover:border-[color:var(--ds-text-primary)] hover:text-[color:var(--ds-text-primary)]`}
        >
          <DsIcon src={PlusIcon} size={16} />
          {name}
        </button>
      ))}
    </div>
  );
}

StarterChips.propTypes = {
  names: PropTypes.arrayOf(PropTypes.string).isRequired,
  onPick: PropTypes.func.isRequired,
};

export default StarterChips;
