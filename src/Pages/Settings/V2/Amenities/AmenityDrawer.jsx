import React, { useState } from "react";
import PropTypes from "prop-types";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import {
  DsButton,
  DsDialog,
  DsDrawer,
  DsFormField,
  DsInfoNote,
  DsSwitch,
  DsTextarea,
} from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { fieldClass } from "../../../../Utils/FieldStyles";
import { createEmptyPlan, getFormSnapshot, toFormPlans, validatePlans } from "../../../AmenitiesFile/amenityPlanUtils";
import PlanRowsV2 from "./PlanRowsV2";
import { sanitizeAmenityName } from "./lib/amenityService";

const FORM_ID = "amenity-form";

const formFrom = (amenity, initialName) => ({
  amenity: amenity ? amenity.name : initialName,
  description: amenity?.description || "",
  plans: amenity ? toFormPlans(amenity.raw) : [createEmptyPlan()],
  isChecked: Boolean(amenity?.proRate),
});

/**
 * Add / edit an amenity: name, description, pricing plans and whether the
 * first bill is prorated. `onSave(values)` resolves true when saved, or an
 * error message to show here. Closing with unsaved changes asks first.
 */
function AmenityDrawer({ amenity, initialName = "", takenNames, onSave, onClose }) {
  const isNew = !amenity;
  const [initial] = useState(() => getFormSnapshot(formFrom(amenity, "")));
  const [values, setValues] = useState(() => formFrom(amenity, initialName));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const name = values.amenity.trim();
  let nameError = "";
  if (!name) nameError = "Enter a name.";
  else if (takenNames.some((taken) => taken.toLowerCase() === name.toLowerCase())) {
    nameError = `"${name}" already exists for this property.`;
  }
  const planCheck = validatePlans(values.plans);
  const changed = getFormSnapshot(values) !== initial;

  const set = (key) => (value) => {
    setSaveError("");
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const requestClose = () => {
    if (saving) return;
    if (changed) setConfirmDiscard(true);
    else onClose();
  };

  const save = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (nameError || !planCheck.isValid) {
      document.querySelector(`#${FORM_ID} [aria-invalid='true']`)?.focus();
      return;
    }
    setSaving(true);
    setSaveError("");
    const result = await onSave({
      name,
      description: values.description,
      plans: values.plans,
      proRate: values.isChecked,
    });
    setSaving(false);
    if (result === true) onClose();
    else setSaveError(result || "Couldn't save the amenity. Please try again.");
  };

  return (
    <>
      <DsDrawer
        title={isNew ? "Add amenity" : `Edit ${amenity.name}`}
        description="Extras a tenant can take on top of rent, like laundry or food. Tenants are billed by the plan they get."
        onClose={requestClose}
        footer={
          <>
            <span className="flex-1 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
              {!isNew && !changed && "No changes yet"}
            </span>
            <DsButton size="md" onClick={requestClose} disabled={saving}>
              Cancel
            </DsButton>
            <DsButton size="md" variant="primary" type="submit" form={FORM_ID} disabled={saving || (!isNew && !changed)}>
              {saving ? <ButtonSpinner label="Saving..." /> : isNew ? "Add amenity" : "Save changes"}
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

          <DsFormField
            id="amenity-name"
            label="Name"
            required
            helper="Letters and spaces only"
            error={submitted ? nameError : ""}
          >
            <input
              id="amenity-name"
              type="text"
              value={values.amenity}
              onChange={(event) => set("amenity")(sanitizeAmenityName(event.target.value))}
              placeholder="e.g. Laundry"
              maxLength={50}
              autoComplete="off"
              aria-invalid={submitted && nameError ? "true" : undefined}
              aria-describedby={DsFormField.messageId("amenity-name")}
              className={fieldClass(Boolean(submitted && nameError))}
            />
          </DsFormField>

          <DsTextarea
            id="amenity-description"
            label="Description"
            value={values.description}
            onChange={(value) => set("description")(value.replace(/^\s+/, ""))}
            placeholder="What's included, e.g. Washing and ironing, twice a week"
            helper="Optional"
          />

          <section className="flex flex-col gap-[12px]" aria-labelledby="amenity-plans-title">
            <div className="flex flex-col gap-[4px]">
              <h3
                id="amenity-plans-title"
                className="m-0 text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]"
              >
                Pricing plans
              </h3>
              <p className="m-0 text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                Each plan has its own price and billing cycle. A tenant gets one plan at check-in, so add at
                least one if you want to offer this amenity there.
              </p>
            </div>
            <PlanRowsV2
              plans={values.plans}
              errors={submitted ? planCheck.errors : {}}
              onChange={set("plans")}
            />
          </section>

          <div className="flex items-start justify-between gap-[16px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[14px]">
            <div className="flex min-w-0 flex-col gap-[2px]">
              <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
                Prorate the first bill
              </span>
              <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                When this amenity is given part-way through a billing cycle, at check-in or later to an
                existing tenant, the first bill covers only the days left. When this is off, the first bill is the
                full plan price. One-time plans are never prorated.
              </span>
            </div>
            <DsSwitch
              id="amenity-prorate"
              checked={values.isChecked}
              onChange={set("isChecked")}
              label="Prorate the first bill"
            />
          </div>
        </form>
      </DsDrawer>

      {confirmDiscard && (
        <DsDialog
          title="Discard changes?"
          description={isNew ? "This amenity hasn't been added yet." : "Your changes to this amenity haven't been saved."}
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

AmenityDrawer.propTypes = {
  amenity: PropTypes.shape({
    name: PropTypes.string.isRequired,
    description: PropTypes.string,
    proRate: PropTypes.bool,
    raw: PropTypes.object.isRequired,
  }),
  initialName: PropTypes.string,
  // Names of the property's other amenities, for the duplicate check.
  takenNames: PropTypes.arrayOf(PropTypes.string).isRequired,
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default AmenityDrawer;
