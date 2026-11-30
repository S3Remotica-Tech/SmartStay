import React from "react";
import PropTypes from "prop-types";
import { DsBadge } from "../../../../DesignSystem";
import { SAMPLE_UNITS, formatRupees, isMeterMethod, sampleBill } from "./lib/electricityRule";

/**
 * Sample monthly bill for a rule (page card and edit drawer): ₹5,000 rent
 * plus the electricity line the rule would add. Illustration only — real
 * bills come from the backend.
 */
function SampleBill({ values, compact = false }) {
  const bill = sampleBill(values);
  const row = "flex items-center justify-between gap-[12px]";

  return (
    <div className={`flex flex-col ${compact ? "gap-[10px]" : "gap-[12px]"}`}>
      <div className={row}>
        <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">Room rent</span>
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          {formatRupees(bill.rent)}
        </span>
      </div>
      <div className={row}>
        <span className="flex min-w-0 flex-wrap items-center gap-[8px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
          Electricity
          {bill.note && (
            <DsBadge size="xs" tone={bill.electricity ? "primary" : "neutral"}>
              {bill.note}
            </DsBadge>
          )}
        </span>
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          {formatRupees(bill.electricity)}
        </span>
      </div>
      <div className={`${row} border-t-[1px] border-solid border-[color:var(--ds-border-default)] pt-[12px]`}>
        <span className="text-[14px] font-semibold leading-[20px] text-[color:var(--ds-text-default)]">Total</span>
        <span className="text-[18px] font-semibold leading-[26px] text-[color:var(--ds-text-primary)]">
          {formatRupees(bill.total)}
        </span>
      </div>
      <p className="rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface-subtle)] px-[12px] py-[8px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
        {isMeterMethod(values.method)
          ? `Example for a ${formatRupees(bill.rent)} rent and ${SAMPLE_UNITS} units used in the month. Real bills use the meter readings you add.`
          : `Example for a ${formatRupees(bill.rent)} rent. Real bills are worked out when they are generated.`}
      </p>
    </div>
  );
}

SampleBill.propTypes = {
  values: PropTypes.shape({
    method: PropTypes.string,
    costPerUnit: PropTypes.string,
    flatCharge: PropTypes.string,
    flatMode: PropTypes.string,
  }).isRequired,
  compact: PropTypes.bool,
};

export default SampleBill;
