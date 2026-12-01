import React from "react";
import PropTypes from "prop-types";
import DsIcon from "./DsIcon";

const TONES = {
  primary: "bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]",
  violet: "bg-[var(--ds-violet-50)] text-[color:var(--ds-violet-600)]",
};

// Icon tile that leads a summary card (Figma "New design System" Rule summary
// 238:307): 44px, radius 10, tinted surface, 20px icon. Decorative.
function DsIconTile({ icon, tone = "primary", size = 44, className = "" }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`flex shrink-0 items-center justify-center rounded-[var(--ds-radius-tile)] ${TONES[tone]} ${className}`}
    >
      <DsIcon src={icon} size={size >= 40 ? 20 : 16} />
    </span>
  );
}

DsIconTile.propTypes = {
  icon: PropTypes.elementType.isRequired,
  tone: PropTypes.oneOf(["primary", "violet"]),
  size: PropTypes.number,
  className: PropTypes.string,
};

export default DsIconTile;
