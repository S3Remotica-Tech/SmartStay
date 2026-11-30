import React, { useState } from "react";
import PropTypes from "prop-types";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsChoiceChips,
  DsDialog,
  DsDrawer,
  DsFormField,
  DsIcon,
  DsInfoNote,
} from "../../../../DesignSystem";
import AmountInput from "../../../../Utils/AmountInput";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import SampleBill from "./SampleBill";
import {
  FLAT_CHARGE_DIGITS,
  FLAT_MODES,
  FLAT_MODE_OPTIONS,
  METHODS,
  METHOD_OPTIONS,
  UNIT_COST_DIGITS,
  formFromRule,
  isMeterMethod,
  isRuleChanged,
  sanitizeWholeAmount,
  validateRule,
} from "./lib/electricityRule";

const FORM_ID = "electricity-rule-form";

/** One method as a radio card: icon tile, title, description. */
function MethodCard({ option, checked, onSelect }) {
  const inputId = `eb-method-${option.value}`;
  return (
    <label
      htmlFor={inputId}
      className={[
        "relative m-0 flex cursor-pointer items-start gap-[12px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid px-[16px] py-[14px] transition-colors duration-150",
        "has-[:focus-visible]:shadow-[var(--ds-focus-ring)]",
        checked
          ? "border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary-subtle)]"
          : "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] hover:bg-[var(--ds-bg-surface-hover)]",
      ].join(" ")}
    >
      <input
        id={inputId}
        type="radio"
        name="eb-method"
        value={option.value}
        checked={checked}
        onChange={() => onSelect(option.value)}
        className="absolute inset-0 m-0 h-full w-full cursor-[inherit] opacity-[0]"
      />
      <span
        className={`flex size-[40px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] ${
          checked
            ? "bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-primary)]"
            : "bg-[var(--ds-bg-surface-muted)] text-[color:var(--ds-text-secondary)]"
        }`}
      >
        <DsIcon src={option.icon} size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">{option.title}</span>
        <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{option.description}</span>
      </span>
      {/* Radio dot */}
      <span
        aria-hidden="true"
        className={`mt-[2px] flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1px] border-solid ${
          checked
            ? "border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary)]"
            : "border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)]"
        }`}
      >
        {checked && <span className="size-[6px] rounded-full bg-[var(--ds-bg-surface)]" />}
      </span>
    </label>
  );
}

MethodCard.propTypes = {
  option: PropTypes.shape({
    value: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    icon: PropTypes.elementType.isRequired,
  }).isRequired,
  checked: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
};

/**
 * Set up / edit the electricity rule. Only the field the chosen method needs
 * is shown; a sample bill updates as you type. Closing with unsaved changes
 * asks first. `onSave(values)` resolves true when saved, or returns an error
 * message to show here.
 */
function EditElectricityDrawer({ rule, onSave, onClose }) {
  const isNew = !rule?.method;
  const [values, setValues] = useState(() => formFromRule(rule));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const errors = validateRule(values);
  const show = (key) => (submitted ? errors[key] || "" : "");
  const changed = isRuleChanged(values, rule);
  const meter = isMeterMethod(values.method);
  const fixed = values.method === METHODS.FLAT && values.flatMode === FLAT_MODES.FIXED;

  const set = (key) => (value) => {
    setSaveError("");
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  // A new rule counts as edited once an amount is typed (the method alone has a default).
  const dirty = isNew ? Boolean(values.costPerUnit || values.flatCharge) : changed;

  const requestClose = () => {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else onClose();
  };

  const save = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      document.querySelector(`#${FORM_ID} [aria-invalid='true']`)?.focus();
      return;
    }
    setSaving(true);
    setSaveError("");
    const result = await onSave(values);
    setSaving(false);
    if (result === true) onClose();
    else setSaveError(result || "Couldn't save the rule. Please try again.");
  };

  return (
    <>
      <DsDrawer
        title={isNew ? "Set up electricity rule" : "Edit electricity rule"}
        description="Choose how electricity is charged to tenants of this property."
        onClose={requestClose}
        footer={
          <>
            <span className="flex-1 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
              {!isNew && !changed && "No changes yet"}
            </span>
            <DsButton size="md" onClick={requestClose} disabled={saving}>
              Cancel
            </DsButton>
            <DsButton size="md" variant="primary" type="submit" form={FORM_ID} disabled={saving || !changed}>
              {saving ? <ButtonSpinner label="Saving..." /> : isNew ? "Save rule" : "Save changes"}
            </DsButton>
          </>
        }
      >
        <form id={FORM_ID} noValidate onSubmit={save} className="flex flex-col gap-[20px]">
          {saveError && (
            <DsInfoNote tone="danger" title="Couldn't save">
              {saveError}
            </DsInfoNote>
          )}

          <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0">
            <legend className="float-none mb-[10px] w-auto p-0 text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
              Calculation method
            </legend>
            <div className="flex flex-col gap-[8px]">
              {METHOD_OPTIONS.map((option) => (
                <MethodCard
                  key={option.value}
                  option={option}
                  checked={values.method === option.value}
                  onSelect={set("method")}
                />
              ))}
            </div>
          </fieldset>

          {meter && (
            <DsFormField
              id="eb-cost-per-unit"
              label="Cost per unit"
              required
              helper={`Charged for every unit (kWh) on the ${
                values.method === METHODS.ROOM ? "room" : "property"
              } meter.`}
              error={show("costPerUnit")}
            >
              <AmountInput
                value={values.costPerUnit}
                onChange={(event) => set("costPerUnit")(sanitizeWholeAmount(event.target.value, UNIT_COST_DIGITS))}
                placeholder="e.g. 10"
                hasError={Boolean(show("costPerUnit"))}
                ariaLabel="Cost per unit"
              >
                <span className="shrink-0 text-[14px] font-medium text-[color:var(--ds-text-secondary)]">/ unit</span>
              </AmountInput>
            </DsFormField>
          )}

          {values.method === METHODS.FLAT && (
            <div className="flex flex-col gap-[16px]">
              <DsChoiceChips
                name="eb-flat-mode"
                legend="Flat rate type"
                options={FLAT_MODE_OPTIONS}
                value={values.flatMode}
                onChange={set("flatMode")}
              />
              {fixed ? (
                <DsFormField
                  id="eb-flat-charge"
                  label="Monthly electricity charge"
                  required
                  helper="Added to every tenant's bill each month, whatever they use."
                  error={show("flatCharge")}
                >
                  <AmountInput
                    value={values.flatCharge}
                    onChange={(event) =>
                      set("flatCharge")(sanitizeWholeAmount(event.target.value, FLAT_CHARGE_DIGITS))
                    }
                    placeholder="e.g. 500"
                    hasError={Boolean(show("flatCharge"))}
                    ariaLabel="Monthly electricity charge"
                  >
                    <span className="shrink-0 text-[14px] font-medium text-[color:var(--ds-text-secondary)]">
                      / month
                    </span>
                  </AmountInput>
                </DsFormField>
              ) : (
                <DsInfoNote title="No separate electricity charge">
                  Electricity is covered by the rent. Tenants won&apos;t see an electricity line on their bills.
                </DsInfoNote>
              )}
            </div>
          )}

          <DsCard as="div" className="flex flex-col gap-[12px] px-[16px] py-[16px] shadow-none">
            <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
              Sample bill
            </span>
            <SampleBill values={values} compact />
          </DsCard>
        </form>
      </DsDrawer>

      {confirmDiscard && (
        <DsDialog
          title="Discard changes?"
          description="Your changes to the electricity rule haven't been saved."
          icon={ExclamationTriangleIcon}
          tone="warning"
          onClose={() => setConfirmDiscard(false)}
          footer={
            <>
              <DsButton size="md" onClick={() => setConfirmDiscard(false)}>
                Keep editing
              </DsButton>
              <DsButton size="md" variant="destructive" onClick={onClose}>
                Discard
              </DsButton>
            </>
          }
        />
      )}
    </>
  );
}

EditElectricityDrawer.propTypes = {
  rule: PropTypes.shape({
    method: PropTypes.string,
    costPerUnit: PropTypes.string,
    flatCharge: PropTypes.string,
    flatMode: PropTypes.string,
  }),
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default EditElectricityDrawer;
