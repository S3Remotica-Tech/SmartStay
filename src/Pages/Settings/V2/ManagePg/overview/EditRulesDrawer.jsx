import React, { useState } from "react";
import PropTypes from "prop-types";
import Select from "react-select";
import { DsButton, DsChoiceChips, DsDrawer, DsInfoNote } from "../../../../../DesignSystem";
import ButtonSpinner from "../../../../../Utils/ButtonSpinner";
import { fieldLabelClass, fieldSelectStyles } from "../../../../../Utils/FieldStyles";
import {
  ESSENTIAL_RULES,
  GUEST_POLICIES,
  NOTICE_PERIODS,
  TIME_OPTIONS,
} from "../../../../OnboardingFile/onboardingConfig";
import { validateServices } from "../../../../OnboardingFile/onboardingUtils";
import CustomItemsField from "./CustomItemsField";

const selectStyles = (hasError) => ({
  ...fieldSelectStyles(hasError),
  menuPortal: (base) => ({ ...base, zIndex: 1080 }),
});

/** From / To time selects with one error line for the pair. */
function HoursField({ id, label, from, to, error, onChange }) {
  const errorId = `${id}-error`;
  const select = (part, value) => (
    <Select
      inputId={`${id}-${part}`}
      aria-label={`${label} ${part}`}
      aria-describedby={error ? errorId : undefined}
      options={TIME_OPTIONS}
      value={TIME_OPTIONS.find((option) => option.value === value) || null}
      onChange={(option) => onChange(part, option?.value || "")}
      isClearable
      placeholder={part === "from" ? "From" : "To"}
      styles={selectStyles(Boolean(error))}
      menuPortalTarget={document.body}
      menuPosition="fixed"
    />
  );
  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col">
      <span id={`${id}-label`} className={fieldLabelClass}>
        {label}
      </span>
      <div className="grid grid-cols-2 gap-[12px]">
        {select("from", from)}
        {select("to", to)}
      </div>
      {error && (
        <p id={errorId} aria-live="polite" className="mt-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

HoursField.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  from: PropTypes.string,
  to: PropTypes.string,
  error: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

/** Edit house rules (same options as onboarding Services & Rules). */
function EditRulesDrawer({ services, error, onSave, onClose }) {
  const [values, setValues] = useState(() => JSON.parse(JSON.stringify(services)));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setValues((prev) => ({ ...prev, [key]: value }));
  const errors = validateServices(values);
  const show = (key) => (submitted ? errors[key] || "" : "");
  const noGuests = values.guestPolicy === "NO_GUESTS";

  const save = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.visitingHours || errors.gateHours) {
      document.getElementById(errors.visitingHours ? "mpg-visiting-from" : "mpg-gate-from")?.focus();
      return;
    }
    setSaving(true);
    const ok = await onSave(
      noGuests ? { ...values, visitingFrom: "", visitingTo: "" } : values,
    );
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <DsDrawer
      title="Edit house rules"
      description="Shown to tenants in the app and on the agreement."
      onClose={() => !saving && onClose()}
      footer={
        <>
          <span className="flex-1" />
          <DsButton size="md" onClick={onClose} disabled={saving}>
            Cancel
          </DsButton>
          <DsButton size="md" variant="primary" type="submit" form="manage-pg-rules-form" disabled={saving}>
            {saving ? <ButtonSpinner label="Saving..." /> : "Save changes"}
          </DsButton>
        </>
      }
    >
      <form id="manage-pg-rules-form" noValidate onSubmit={save} className="flex flex-col gap-[20px]">
        {error && (
          <DsInfoNote tone="danger" title="Couldn't save">
            {error}
          </DsInfoNote>
        )}
        <DsChoiceChips
          name="mpg-rules"
          legend="Essential rules"
          options={ESSENTIAL_RULES}
          multiple
          value={values.essentialRules}
          onChange={set("essentialRules")}
        />
        <DsChoiceChips
          name="mpg-guests"
          legend="Guest policy"
          options={GUEST_POLICIES}
          value={values.guestPolicy}
          onChange={set("guestPolicy")}
        />
        {!noGuests && (
          <HoursField
            id="mpg-visiting"
            label="Visiting hours"
            from={values.visitingFrom}
            to={values.visitingTo}
            error={show("visitingHours")}
            onChange={(part, value) => set(part === "from" ? "visitingFrom" : "visitingTo")(value)}
          />
        )}
        <HoursField
          id="mpg-gate"
          label="Gate hours"
          from={values.gateFrom}
          to={values.gateTo}
          error={show("gateHours")}
          onChange={(part, value) => set(part === "from" ? "gateFrom" : "gateTo")(value)}
        />
        <DsChoiceChips
          name="mpg-notice"
          legend="Notice period"
          options={NOTICE_PERIODS}
          value={values.noticePeriod}
          onChange={set("noticePeriod")}
        />
        <CustomItemsField
          id="mpg-custom-rules"
          label="Custom rules"
          placeholder="e.g. Inform the warden before late entry"
          items={values.customRules || []}
          onChange={set("customRules")}
        />
      </form>
    </DsDrawer>
  );
}

EditRulesDrawer.propTypes = {
  services: PropTypes.object.isRequired,
  error: PropTypes.string,
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default EditRulesDrawer;
