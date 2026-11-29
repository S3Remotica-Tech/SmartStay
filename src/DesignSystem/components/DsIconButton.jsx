import React from "react";
import PropTypes from "prop-types";
import DsIcon from "./DsIcon";

// Figma Icon button/Secondary (27:151): square sm 32 / md 40, radius 8.
// "danger" = Icon button/Danger secondary (red icon on white); "ghost" = no
// fill or stroke until hover (File attachment actions 213:22342).
// Always give it an aria-label (it doubles as the tooltip text).
const SIZES = { sm: "size-[32px]", md: "size-[40px]" };

const VARIANTS = {
  secondary:
    "border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] hover:bg-[var(--ds-bg-surface-hover)] shadow-[var(--ds-shadow-xs)]",
  danger:
    "border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] hover:bg-[var(--ds-danger-50)] text-[color:var(--ds-text-danger)] shadow-[var(--ds-shadow-xs)]",
  ghost:
    "border-0 bg-transparent hover:bg-[var(--ds-bg-surface-hover)] text-[color:var(--ds-text-secondary)] hover:text-[color:var(--ds-text-default)]",
};

/**
 * `icon`: a DsIcons entry, or any heroicon when `iconSize` (16 / 20) is given.
 */
function DsIconButton({
  icon,
  label,
  size = "sm",
  variant = "secondary",
  iconSize,
  disabled = false,
  className = "",
  ...rest
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-label={label}
      title={label}
      className={[
        "inline-flex shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)]",
        "transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        VARIANTS[variant],
        SIZES[size],
        className,
      ].join(" ")}
      {...rest}
    >
      <DsIcon src={icon} size={iconSize} />
    </button>
  );
}

DsIconButton.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  size: PropTypes.oneOf(["sm", "md"]),
  variant: PropTypes.oneOf(["secondary", "danger", "ghost"]),
  iconSize: PropTypes.number,
  disabled: PropTypes.bool,
  className: PropTypes.string,
};

export default DsIconButton;
