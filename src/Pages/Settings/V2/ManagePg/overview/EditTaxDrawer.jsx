import React, { useState } from "react";
import PropTypes from "prop-types";
import { DsButton, DsChoiceChips, DsDrawer, DsFormField, DsInfoNote } from "../../../../../DesignSystem";
import ButtonSpinner from "../../../../../Utils/ButtonSpinner";
import Checkbox from "../../../../../Utils/Checkbox";
import { fieldClass, fieldGroupClass, fieldInnerInputClass } from "../../../../../Utils/FieldStyles";
import { TAX_TYPES } from "../../../../OnboardingFile/onboardingConfig";
import { validateTax } from "../../../../OnboardingFile/onboardingUtils";
import { fullAddress } from "../lib/managePgUtils";

const TAX_OPTIONS = [
  { value: TAX_TYPES.GST, label: "GST registered" },
  { value: TAX_TYPES.NONE, label: "Not registered" },
];

// Saved when the property is not GST registered.
const TAX_FIELDS_EMPTY = {
  gstin: "",
  legalBusinessName: "",
  tradeName: "",
  taxPercent: "",
  principalPlace: "",
  sameAsPropertyAddress: false,
};

const describedBy = (id, message) => (message ? DsFormField.messageId(id) : undefined);

/** Edit tax information (same fields and rules as onboarding Tax Information). */
function EditTaxDrawer({ property, tax, error, onSave, onClose }) {
  const [values, setValues] = useState({
    taxType: tax?.taxType || "",
    gstin: tax?.gstin || "",
    legalBusinessName: tax?.legalBusinessName || "",
    tradeName: tax?.tradeName || "",
    taxPercent: tax?.taxPercent || "",
    principalPlace: tax?.principalPlace || "",
    sameAsPropertyAddress: Boolean(tax?.sameAsPropertyAddress),
  });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setValues((prev) => ({ ...prev, [key]: value }));
  const address = fullAddress(property);
  const principalPlace = values.sameAsPropertyAddress ? address : values.principalPlace;
  const errors = validateTax({ ...values, principalPlace });
  const show = (key) => (submitted ? errors[key] || "" : "");
  const gst = values.taxType === TAX_TYPES.GST;

  const save = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      document.querySelector("[data-tax-form] [aria-invalid='true']")?.focus();
      return;
    }
    setSaving(true);
    const ok = await onSave(
      gst
        ? { ...values, gstin: values.gstin.trim().toUpperCase(), principalPlace }
        : { ...TAX_FIELDS_EMPTY, taxType: TAX_TYPES.NONE },
    );
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <DsDrawer
      title="Edit tax information"
      description="GST details printed on rent receipts and invoices."
      onClose={() => !saving && onClose()}
      footer={
        <>
          <span className="flex-1" />
          <DsButton size="md" onClick={onClose} disabled={saving}>
            Cancel
          </DsButton>
          <DsButton size="md" variant="primary" type="submit" form="manage-pg-tax-form" disabled={saving}>
            {saving ? <ButtonSpinner label="Saving..." /> : "Save changes"}
          </DsButton>
        </>
      }
    >
      <form id="manage-pg-tax-form" data-tax-form noValidate onSubmit={save} className="flex flex-col gap-[20px]">
        {error && (
          <DsInfoNote tone="danger" title="Couldn't save">
            {error}
          </DsInfoNote>
        )}
        <DsChoiceChips
          name="mpg-tax-type"
          legend="Tax registration"
          options={TAX_OPTIONS}
          value={values.taxType}
          onChange={set("taxType")}
          error={show("taxType")}
        />
        {gst && (
          <>
            <DsFormField
              id="mpg-gstin"
              label="GSTIN"
              required
              helper="15 characters, e.g. 33ABCDE1234F1Z5"
              error={show("gstin")}
            >
              <input
                id="mpg-gstin"
                value={values.gstin}
                onChange={(event) => set("gstin")(event.target.value.toUpperCase().replace(/\s/g, "").slice(0, 15))}
                autoComplete="off"
                aria-invalid={Boolean(show("gstin"))}
                aria-describedby={DsFormField.messageId("mpg-gstin")}
                className={fieldClass(Boolean(show("gstin")))}
                placeholder="Enter GSTIN"
              />
            </DsFormField>
            <DsFormField id="mpg-legal-name" label="Legal business name" required error={show("legalBusinessName")}>
              <input
                id="mpg-legal-name"
                value={values.legalBusinessName}
                onChange={(event) => set("legalBusinessName")(event.target.value)}
                aria-invalid={Boolean(show("legalBusinessName"))}
                aria-describedby={describedBy("mpg-legal-name", show("legalBusinessName"))}
                className={fieldClass(Boolean(show("legalBusinessName")))}
                placeholder="As on the GST certificate"
              />
            </DsFormField>
            <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
              <DsFormField id="mpg-trade-name" label="Trade name">
                <input
                  id="mpg-trade-name"
                  value={values.tradeName}
                  onChange={(event) => set("tradeName")(event.target.value)}
                  className={fieldClass(false)}
                  placeholder="Optional"
                />
              </DsFormField>
              <DsFormField id="mpg-tax-rate" label="Tax rate" error={show("taxPercent")}>
                <div className={fieldGroupClass(Boolean(show("taxPercent")))}>
                  <input
                    id="mpg-tax-rate"
                    inputMode="decimal"
                    value={values.taxPercent}
                    onChange={(event) => set("taxPercent")(event.target.value.replace(/[^\d.]/g, "").slice(0, 5))}
                    aria-invalid={Boolean(show("taxPercent"))}
                    aria-describedby={describedBy("mpg-tax-rate", show("taxPercent"))}
                    className={fieldInnerInputClass}
                    placeholder="e.g. 12"
                  />
                  <span className="text-[14px] font-medium text-[color:var(--ds-text-secondary)]">%</span>
                </div>
              </DsFormField>
            </div>
            <div className="flex flex-col gap-[10px]">
              <Checkbox
                id="mpg-same-address"
                checked={values.sameAsPropertyAddress}
                onChange={(event) => set("sameAsPropertyAddress")(event.target.checked)}
                label="Principal place of business is the property address"
              />
              {values.sameAsPropertyAddress ? (
                <p className="rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface-subtle)] px-[12px] py-[10px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                  {address || "Add the property address first."}
                </p>
              ) : (
                <DsFormField id="mpg-principal" label="Principal place of business" required error={show("principalPlace")}>
                  <textarea
                    id="mpg-principal"
                    rows={3}
                    value={values.principalPlace}
                    onChange={(event) => set("principalPlace")(event.target.value)}
                    aria-invalid={Boolean(show("principalPlace"))}
                    aria-describedby={describedBy("mpg-principal", show("principalPlace"))}
                    className={`${fieldClass(Boolean(show("principalPlace")))} !h-auto min-h-[88px] resize-none py-[12px]`}
                    placeholder="Address as on the GST certificate"
                  />
                </DsFormField>
              )}
              {values.sameAsPropertyAddress && show("principalPlace") && (
                <p role="alert" className="text-[12px] leading-[17px] text-[color:var(--ds-text-danger)]">
                  {show("principalPlace")}
                </p>
              )}
            </div>
          </>
        )}
      </form>
    </DsDrawer>
  );
}

EditTaxDrawer.propTypes = {
  property: PropTypes.object.isRequired,
  tax: PropTypes.object,
  error: PropTypes.string,
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default EditTaxDrawer;
