import React from "react";
import PropTypes from "prop-types";
import DsIcon from "./DsIcon";

// Figma Profile/Setting row (Manage PG Services 204:9037): 40px icon tile,
// title + description, trailing control (switch, badge, button). Min 72px
// high with a bottom rule unless it is the last row.
function DsSettingRow({ icon, title, description, trailing, muted = false, last = false }) {
  return (
    <div
      className={[
        "flex min-h-[72px] w-full items-center gap-[12px] py-[12px]",
        last ? "" : "border-b-[1px] border-solid border-[color:var(--ds-border-default)]",
      ].join(" ")}
    >
      <span
        className={[
          "flex size-[40px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)]",
          muted
            ? "bg-[var(--ds-bg-surface-muted)] text-[color:var(--ds-text-placeholder)]"
            : "bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]",
        ].join(" ")}
      >
        <DsIcon src={icon} size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">{title}</span>
        {description && (
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{description}</span>
        )}
      </div>
      {trailing}
    </div>
  );
}

DsSettingRow.propTypes = {
  icon: PropTypes.elementType.isRequired,
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  trailing: PropTypes.node,
  muted: PropTypes.bool,
  last: PropTypes.bool,
};

export default DsSettingRow;
