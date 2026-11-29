import React, { useState } from "react";
import PropTypes from "prop-types";
import { DsButton, DsChoiceChips, DsDrawer, DsInfoNote, DsSwitch } from "../../../../../DesignSystem";
import ButtonSpinner from "../../../../../Utils/ButtonSpinner";
import {
  CLEANING_FREQUENCIES,
  FOOD_ADDITIONAL,
  MEALS,
  TOGGLE_SERVICES,
} from "../../../../OnboardingFile/onboardingConfig";
import { validateServices } from "../../../../OnboardingFile/onboardingUtils";
import CustomItemsField from "./CustomItemsField";

/** One switch line: label + description, switch on the right. */
function SwitchLine({ id, label, description, checked, onChange, children }) {
  return (
    <div className="flex flex-col gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] pb-[16px]">
      <div className="flex items-center gap-[12px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <label htmlFor={id} className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
            {label}
          </label>
          {description && (
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{description}</span>
          )}
        </div>
        <DsSwitch id={id} checked={checked} onChange={onChange} label={label} />
      </div>
      {checked && children}
    </div>
  );
}

SwitchLine.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  description: PropTypes.string,
  checked: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  children: PropTypes.node,
};

/**
 * Edit services (same options as onboarding Services & Rules). `focusKey`
 * opens the drawer to turn on room cleaning or food, whose details are needed.
 */
function EditServicesDrawer({ services, focusKey, error, onSave, onClose }) {
  const [values, setValues] = useState(() => {
    const next = JSON.parse(JSON.stringify(services));
    if (focusKey === "roomCleaning") next.roomCleaning.enabled = true;
    if (focusKey === "food") next.food.enabled = true;
    return next;
  });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));
  const setNested = (key, field, value) =>
    setValues((prev) => ({ ...prev, [key]: { ...prev[key], [field]: value } }));
  const errors = validateServices(values);
  const cleaningError = submitted ? errors.roomCleaning || "" : "";

  const save = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.roomCleaning) {
      document.getElementById(`mpg-cleaning-${CLEANING_FREQUENCIES[0].value}`)?.focus();
      return;
    }
    setSaving(true);
    const ok = await onSave(values);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <DsDrawer
      title="Edit services"
      description="What is included for tenants. Services that are off are hidden in the tenant app."
      onClose={() => !saving && onClose()}
      footer={
        <>
          <span className="flex-1" />
          <DsButton size="md" onClick={onClose} disabled={saving}>
            Cancel
          </DsButton>
          <DsButton size="md" variant="primary" type="submit" form="manage-pg-services-form" disabled={saving}>
            {saving ? <ButtonSpinner label="Saving..." /> : "Save changes"}
          </DsButton>
        </>
      }
    >
      <form id="manage-pg-services-form" noValidate onSubmit={save} className="flex flex-col gap-[16px]">
        {error && (
          <DsInfoNote tone="danger" title="Couldn't save">
            {error}
          </DsInfoNote>
        )}
        <SwitchLine
          id="mpg-svc-cleaning"
          label="Room cleaning"
          description="Housekeeping for tenant rooms"
          checked={values.roomCleaning.enabled}
          onChange={(on) => setNested("roomCleaning", "enabled", on)}
        >
          <DsChoiceChips
            name="mpg-cleaning"
            legend="How often"
            options={CLEANING_FREQUENCIES}
            value={values.roomCleaning.frequency}
            onChange={(frequency) => setNested("roomCleaning", "frequency", frequency)}
            error={cleaningError}
          />
        </SwitchLine>

        <SwitchLine
          id="mpg-svc-food"
          label="Food"
          description="Meals served at the property"
          checked={values.food.enabled}
          onChange={(on) => setNested("food", "enabled", on)}
        >
          <DsChoiceChips
            name="mpg-meals"
            legend="Included in rent"
            options={MEALS}
            multiple
            value={values.food.includedMeals}
            onChange={(meals) => setNested("food", "includedMeals", meals)}
          />
          <DsChoiceChips
            name="mpg-food-extra"
            legend="Additional"
            options={FOOD_ADDITIONAL}
            multiple
            value={values.food.additional}
            onChange={(extra) => setNested("food", "additional", extra)}
          />
        </SwitchLine>

        {TOGGLE_SERVICES.map((service) => (
          <SwitchLine
            key={service.key}
            id={`mpg-svc-${service.key}`}
            label={service.label}
            description={service.description}
            checked={Boolean(values[service.key])}
            onChange={(on) => set(service.key, on)}
          />
        ))}

        <CustomItemsField
          id="mpg-custom-services"
          label="Other services"
          placeholder="e.g. Gym access"
          items={values.customServices || []}
          onChange={(items) => set("customServices", items)}
        />
      </form>
    </DsDrawer>
  );
}

EditServicesDrawer.propTypes = {
  services: PropTypes.shape({
    roomCleaning: PropTypes.object.isRequired,
    food: PropTypes.object.isRequired,
  }).isRequired,
  focusKey: PropTypes.string,
  error: PropTypes.string,
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default EditServicesDrawer;
