import React from "react";
import PropTypes from "prop-types";
import Select from "react-select";
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { DsButton, DsIcon, DsIconButton } from "../../../../DesignSystem";
import AmountInput from "../../../../Utils/AmountInput";
import { fieldClass, fieldSelectStyles } from "../../../../Utils/FieldStyles";
import { BILLING_UNITS, createEmptyPlan } from "../../../AmenitiesFile/amenityPlanUtils";
import { sanitizePlanAmount } from "./lib/amenityService";

// The drawer sits at z-index 1060; the portalled menu must be above it.
const selectStyles = (hasError) => ({ ...fieldSelectStyles(hasError), menuPortal: (base) => ({ ...base, zIndex: 1080 }) });
const UNIT_OPTIONS = BILLING_UNITS.map((unit) => ({ value: unit.value, label: unit.label }));
const COLUMNS = "sm:grid-cols-[minmax(0,1fr)_128px_136px_36px]";

/**
 * Pricing plan rows: name, price, billing unit, remove. Rows with nothing typed
 * are ignored on save (plans are optional); removing the last row clears it.
 */
function PlanRowsV2({ plans, errors, onChange }) {
  const update = (key, patch) => onChange(plans.map((plan) => (plan.key === key ? { ...plan, ...patch } : plan)));
  const remove = (key) =>
    onChange(plans.length === 1 ? [createEmptyPlan()] : plans.filter((plan) => plan.key !== key));

  return (
    <div className="flex flex-col gap-[12px]">
      <div
        aria-hidden="true"
        className={`hidden gap-[8px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-secondary)] sm:grid ${COLUMNS}`}
      >
        <span>Plan name</span>
        <span>Price</span>
        <span>Billed</span>
      </div>

      {plans.map((plan, index) => {
        const rowErrors = errors[plan.key] || {};
        const number = index + 1;
        return (
          <div key={plan.key} className="flex flex-col gap-[6px]">
            <div className={`grid grid-cols-[minmax(0,1fr)_36px] gap-[8px] ${COLUMNS}`}>
              <input
                type="text"
                value={plan.planName}
                onChange={(event) => update(plan.key, { planName: event.target.value.replace(/^\s+/, "") })}
                placeholder="e.g. Standard"
                maxLength={40}
                aria-label={`Plan ${number} name`}
                aria-invalid={rowErrors.planName ? "true" : undefined}
                className={fieldClass(Boolean(rowErrors.planName))}
              />
              <span className="col-start-2 row-start-1 sm:col-start-4">
                <DsIconButton
                  icon={TrashIcon}
                  iconSize={16}
                  variant="ghost"
                  className="mt-[4px] hover:text-[color:var(--ds-text-danger)]"
                  label={plans.length === 1 ? "Clear plan" : `Remove plan ${number}`}
                  title={plans.length === 1 ? "Clear" : "Remove"}
                  onClick={() => remove(plan.key)}
                />
              </span>
              <div className="col-span-2 grid grid-cols-2 gap-[8px] sm:col-span-2 sm:col-start-2 sm:row-start-1">
                <AmountInput
                  value={plan.amount}
                  onChange={(event) => update(plan.key, { amount: sanitizePlanAmount(event.target.value) })}
                  placeholder="0"
                  hasError={Boolean(rowErrors.amount)}
                  ariaLabel={`Plan ${number} price`}
                />
                <Select
                  inputId={`plan-unit-${plan.key}`}
                  aria-label={`Plan ${number} billing`}
                  options={UNIT_OPTIONS}
                  value={UNIT_OPTIONS.find((option) => option.value === plan.billingUnit) || UNIT_OPTIONS[0]}
                  onChange={(option) => update(plan.key, { billingUnit: option.value })}
                  isSearchable={false}
                  menuPortalTarget={document.body}
                  menuPlacement="auto"
                  styles={selectStyles(false)}
                />
              </div>
            </div>
            {(rowErrors.planName || rowErrors.amount) && (
              <p className="m-0 text-[12px] leading-[16px] text-[color:var(--ds-text-danger)]" aria-live="polite">
                Plan {number}: {[rowErrors.planName, rowErrors.amount].filter(Boolean).join(", ")}
              </p>
            )}
          </div>
        );
      })}

      <div>
        <DsButton size="sm" onClick={() => onChange([...plans, createEmptyPlan()])}>
          <DsIcon src={PlusIcon} size={16} />
          Add plan
        </DsButton>
      </div>
    </div>
  );
}

PlanRowsV2.propTypes = {
  plans: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      planName: PropTypes.string.isRequired,
      amount: PropTypes.string.isRequired,
      billingUnit: PropTypes.string.isRequired,
    }),
  ).isRequired,
  errors: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
};

export default PlanRowsV2;
