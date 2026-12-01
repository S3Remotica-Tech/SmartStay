import React from "react";
import PropTypes from "prop-types";

// KPI stat tile (Figma "New design System" Rule summary 238:305 → Stat):
// subtle surface, radius 10, label (12 secondary) → value (20 semibold) →
// optional caption (12 secondary). The label is a <dt> and the value a <dd>,
// so render tiles inside a <dl> (a grid or flex row of equal tiles).
function DsStatTile({ label, value, caption, className = "" }) {
  return (
    <div
      className={`flex min-w-0 flex-col gap-[2px] rounded-[var(--ds-radius-tile)] bg-[var(--ds-bg-surface-subtle)] px-[16px] py-[12px] ${className}`}
    >
      <dt className="truncate text-[12px] font-normal leading-[16px] text-[color:var(--ds-text-secondary)]">{label}</dt>
      <dd className="m-0 truncate text-[20px] font-semibold leading-[28px] tracking-[-0.1px] text-[color:var(--ds-text-default)]">
        {value}
      </dd>
      {caption && (
        <dd className="m-0 truncate text-[12px] leading-[16px] text-[color:var(--ds-text-secondary)]">{caption}</dd>
      )}
    </div>
  );
}

DsStatTile.propTypes = {
  label: PropTypes.node.isRequired,
  value: PropTypes.node.isRequired,
  caption: PropTypes.node,
  className: PropTypes.string,
};

export default DsStatTile;
