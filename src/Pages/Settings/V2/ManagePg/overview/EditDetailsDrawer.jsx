import React, { useState } from "react";
import PropTypes from "prop-types";
import Select from "react-select";
import { DsButton, DsChoiceChips, DsDrawer, DsFormField, DsInfoNote } from "../../../../../DesignSystem";
import ButtonSpinner from "../../../../../Utils/ButtonSpinner";
import {
  fieldClass,
  fieldGroupClass,
  fieldInnerInputClass,
  fieldSelectStyles,
} from "../../../../../Utils/FieldStyles";
import { indianStates } from "../../../../../Utils/indianStates";
import {
  AUDIENCE_BY_TYPE,
  FLAT_CUSTOM,
  PROPERTY_TYPES,
} from "../../../../OnboardingFile/onboardingConfig";
import { validateBasic } from "../../../../OnboardingFile/onboardingUtils";
import { splitMobile } from "../lib/managePgUtils";

const selectStyles = (hasError) => ({
  ...fieldSelectStyles(hasError),
  menuPortal: (base) => ({ ...base, zIndex: 1080 }),
});

const digitsOnly = (value, max) => value.replace(/\D/g, "").slice(0, max);
const describedBy = (id, message) => (message ? DsFormField.messageId(id) : undefined);

/**
 * Edit property details + address (same fields as onboarding Basic Details).
 * Name, contact and address save through PUT /v2/hostel/:id; type / audience
 * through the profile dummy. `section` focuses the first field of the card
 * that opened it.
 */
function EditDetailsDrawer({ property, profile, showProfile = true, section = "details", error, onSave, onClose }) {
  const [values, setValues] = useState({
    name: property.name,
    propertyType: profile?.propertyType || "",
    audience: profile?.audience || "",
    flatBhk: profile?.flatBhk || "",
    mobile: splitMobile(property.mobile).local,
    email: property.email,
    houseNo: property.houseNo,
    street: property.street,
    landmark: property.landmark,
    city: property.city,
    state: property.state,
    pincode: property.pincode,
  });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => setValues((prev) => ({ ...prev, [key]: value }));
  const onText = (key) => (event) => set(key)(event.target.value);

  const errors = validateBasic({
    propertyName: values.name,
    propertyType: values.propertyType,
    audience: values.audience,
    flatBhk: values.flatBhk,
    contactNumber: values.mobile,
    email: values.email,
    addressLine: values.street,
    landmark: values.landmark,
    city: values.city,
    state: values.state,
    pincode: values.pincode,
  });
  if (!showProfile) {
    // Type / audience have no backend yet and are hidden, so they can't block saving.
    delete errors.propertyType;
    delete errors.audience;
    delete errors.flatBhk;
  }
  const show = (key) => (submitted ? errors[key] || "" : "");
  const audience = AUDIENCE_BY_TYPE[values.propertyType];

  const save = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) {
      const first = document.querySelector("[data-details-form] [aria-invalid='true']");
      first?.focus();
      return;
    }
    setSaving(true);
    const ok = await onSave({
      details: {
        name: values.name.trim(),
        mobile: values.mobile.trim(),
        email: values.email.trim(),
        houseNo: values.houseNo.trim(),
        street: values.street.trim(),
        landmark: values.landmark.trim(),
        city: values.city.trim(),
        state: values.state,
        pincode: values.pincode.trim(),
      },
      profile: showProfile
        ? { propertyType: values.propertyType, audience: values.audience, flatBhk: values.flatBhk }
        : null,
    });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <DsDrawer
      title="Edit property details"
      description="Shown to tenants, on invoices and in the tenant app."
      onClose={() => !saving && onClose()}
      footer={
        <>
          <span className="flex-1" />
          <DsButton size="md" onClick={onClose} disabled={saving}>
            Cancel
          </DsButton>
          <DsButton size="md" variant="primary" type="submit" form="manage-pg-details-form" disabled={saving}>
            {saving ? <ButtonSpinner label="Saving..." /> : "Save changes"}
          </DsButton>
        </>
      }
    >
      <form id="manage-pg-details-form" data-details-form noValidate onSubmit={save} className="flex flex-col gap-[20px]">
        {error && (
          <DsInfoNote tone="danger" title="Couldn't save">
            {error}
          </DsInfoNote>
        )}
        <h3 className="text-[14px] font-semibold leading-[20px] text-[color:var(--ds-text-default)]">Property details</h3>
        <DsFormField id="mpg-name" label="Property name" required error={show("propertyName")}>
          <input
            id="mpg-name"
            data-autofocus={section === "details" ? true : undefined}
            value={values.name}
            onChange={onText("name")}
            maxLength={80}
            aria-invalid={Boolean(show("propertyName"))}
            aria-describedby={describedBy("mpg-name", show("propertyName"))}
            className={fieldClass(Boolean(show("propertyName")))}
            placeholder="Enter property name"
          />
        </DsFormField>

        {showProfile && (
          <DsChoiceChips
            name="mpg-type"
            legend="Property type"
            options={PROPERTY_TYPES.map((type) => ({ value: type.value, label: type.label }))}
            value={values.propertyType}
            onChange={(next) => setValues((prev) => ({ ...prev, propertyType: next, audience: "", flatBhk: "" }))}
            error={show("propertyType")}
          />
        )}

        {showProfile && audience && (
          <DsChoiceChips
            name="mpg-audience"
            legend={audience.label}
            options={audience.options}
            value={values.audience}
            onChange={set("audience")}
          />
        )}

        {showProfile && values.propertyType === "FLAT" && values.audience === FLAT_CUSTOM && (
          <DsFormField id="mpg-flat-bhk" label="Number of bedrooms" required error={show("flatBhk")}>
            <input
              id="mpg-flat-bhk"
              inputMode="numeric"
              value={values.flatBhk}
              onChange={(event) => set("flatBhk")(digitsOnly(event.target.value, 2))}
              aria-invalid={Boolean(show("flatBhk"))}
              aria-describedby={describedBy("mpg-flat-bhk", show("flatBhk"))}
              className={fieldClass(Boolean(show("flatBhk")))}
              placeholder="e.g. 5"
            />
          </DsFormField>
        )}

        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
          <DsFormField id="mpg-mobile" label="Contact number" required error={show("contactNumber")}>
            <div className={fieldGroupClass(Boolean(show("contactNumber")))}>
              <span className="text-[14px] font-medium text-[color:var(--ds-text-secondary)]">+91</span>
              <input
                id="mpg-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                value={values.mobile}
                onChange={(event) => set("mobile")(digitsOnly(event.target.value, 10))}
                aria-invalid={Boolean(show("contactNumber"))}
                aria-describedby={describedBy("mpg-mobile", show("contactNumber"))}
                className={fieldInnerInputClass}
                placeholder="10-digit mobile"
              />
            </div>
          </DsFormField>
          <DsFormField id="mpg-email" label="Email" error={show("email")}>
            <input
              id="mpg-email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={onText("email")}
              aria-invalid={Boolean(show("email"))}
              aria-describedby={describedBy("mpg-email", show("email"))}
              className={fieldClass(Boolean(show("email")))}
              placeholder="name@example.com"
            />
          </DsFormField>
        </div>

        <h3 className="border-t-[1px] border-solid border-[color:var(--ds-border-default)] pt-[20px] text-[14px] font-semibold leading-[20px] text-[color:var(--ds-text-default)]">
          Address
        </h3>
        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
          <DsFormField id="mpg-house" label="House / building no.">
            <input
              id="mpg-house"
              data-autofocus={section === "address" ? true : undefined}
              value={values.houseNo}
              onChange={onText("houseNo")}
              className={fieldClass(false)}
              placeholder="e.g. 12B"
            />
          </DsFormField>
          <DsFormField id="mpg-street" label="Street / area" required error={show("addressLine")}>
            <input
              id="mpg-street"
              value={values.street}
              onChange={onText("street")}
              aria-invalid={Boolean(show("addressLine"))}
              aria-describedby={describedBy("mpg-street", show("addressLine"))}
              className={fieldClass(Boolean(show("addressLine")))}
              placeholder="Street, area"
            />
          </DsFormField>
        </div>
        <DsFormField id="mpg-landmark" label="Landmark">
          <input
            id="mpg-landmark"
            value={values.landmark}
            onChange={onText("landmark")}
            className={fieldClass(false)}
            placeholder="Near…"
          />
        </DsFormField>
        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
          <DsFormField id="mpg-city" label="City" required error={show("city")}>
            <input
              id="mpg-city"
              value={values.city}
              onChange={onText("city")}
              aria-invalid={Boolean(show("city"))}
              aria-describedby={describedBy("mpg-city", show("city"))}
              className={fieldClass(Boolean(show("city")))}
              placeholder="City"
            />
          </DsFormField>
          <DsFormField id="mpg-state" label="State" required error={show("state")}>
            <Select
              inputId="mpg-state"
              options={indianStates}
              value={indianStates.find((option) => option.value === values.state) || null}
              onChange={(option) => set("state")(option?.value || "")}
              placeholder="Select state"
              styles={selectStyles(Boolean(show("state")))}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              aria-invalid={Boolean(show("state"))}
              aria-describedby={describedBy("mpg-state", show("state"))}
            />
          </DsFormField>
          <DsFormField id="mpg-pincode" label="Pincode" required error={show("pincode")}>
            <input
              id="mpg-pincode"
              inputMode="numeric"
              autoComplete="postal-code"
              value={values.pincode}
              onChange={(event) => set("pincode")(digitsOnly(event.target.value, 6))}
              aria-invalid={Boolean(show("pincode"))}
              aria-describedby={describedBy("mpg-pincode", show("pincode"))}
              className={fieldClass(Boolean(show("pincode")))}
              placeholder="6-digit pincode"
            />
          </DsFormField>
        </div>
      </form>
    </DsDrawer>
  );
}

EditDetailsDrawer.propTypes = {
  property: PropTypes.shape({
    name: PropTypes.string,
    mobile: PropTypes.string,
    email: PropTypes.string,
    houseNo: PropTypes.string,
    street: PropTypes.string,
    landmark: PropTypes.string,
    city: PropTypes.string,
    state: PropTypes.string,
    pincode: PropTypes.string,
  }).isRequired,
  profile: PropTypes.object,
  showProfile: PropTypes.bool,
  section: PropTypes.oneOf(["details", "address"]),
  error: PropTypes.string,
  onSave: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default EditDetailsDrawer;
