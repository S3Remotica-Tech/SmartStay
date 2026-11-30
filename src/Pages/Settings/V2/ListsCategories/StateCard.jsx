import React from "react";
import PropTypes from "prop-types";
import { DsCard, DsIcon } from "../../../../DesignSystem";

/** Centered message card for the no property / no access / error / empty states of the list screens. */
function StateCard({ icon, title, message, action, alert = false, children }) {
  return (
    <DsCard
      role={alert ? "alert" : undefined}
      className="flex flex-col items-center gap-[8px] px-[24px] py-[48px] text-center"
    >
      <span className="flex size-[48px] items-center justify-center rounded-full bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]">
        <DsIcon src={icon} size={24} />
      </span>
      <span className="mt-[4px] text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
        {title}
      </span>
      <span className="max-w-[480px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{message}</span>
      {children}
      {action && <div className="mt-[8px]">{action}</div>}
    </DsCard>
  );
}

StateCard.propTypes = {
  icon: PropTypes.elementType.isRequired,
  title: PropTypes.node.isRequired,
  message: PropTypes.node.isRequired,
  action: PropTypes.node,
  alert: PropTypes.bool,
  children: PropTypes.node,
};

/** Pill used for starter suggestions and sub-category chips. */
export const CHIP =
  "inline-flex h-[32px] max-w-full items-center gap-[6px] rounded-[var(--ds-radius-full)] px-[12px] text-[13px] font-medium leading-[18px]";

export default StateCard;
