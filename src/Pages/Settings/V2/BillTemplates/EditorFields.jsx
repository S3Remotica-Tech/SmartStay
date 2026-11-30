import React from "react";
import PropTypes from "prop-types";
import Select from "react-select";
import { DsBadge, DsButton, DsCard, DsFormField, DsSectionHeader, DsSwitch } from "../../../../DesignSystem";
import { fieldClass, fieldSelectStyles } from "../../../../Utils/FieldStyles";
import { OptionCard } from "../BillingRule/BillingRuleParts";
import ImageField from "./ImageField";
import { BANKS, GROUPS, GST_OPTIONS, VISIBILITY_OPTIONS, bankById, digitsOnly } from "./lib/billTemplates";

const selectStyles = (hasError) => ({ ...fieldSelectStyles(hasError), menuPortal: (base) => ({ ...base, zIndex: 1080 }) });
const CARD = "flex w-full min-w-0 flex-col gap-[16px] px-[20px] py-[20px]";

/** White card with a title, for one group of fields. */
export function SectionCard({ title, description, children, action }) {
  return (
    <DsCard className={CARD}>
      <DsSectionHeader title={title} description={description} action={action} />
      {children}
    </DsCard>
  );
}

SectionCard.propTypes = { title: PropTypes.string.isRequired, description: PropTypes.string, children: PropTypes.node, action: PropTypes.node };

export function TextField({ id, label, value, onChange, error, helper, disabled = false, placeholder, inputMode, maxLength, optional = false }) {
  return (
    <DsFormField id={id} label={optional ? `${label} (optional)` : label} helper={helper} error={error}>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        inputMode={inputMode}
        maxLength={maxLength}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error || helper ? DsFormField.messageId(id) : undefined}
        className={fieldClass(Boolean(error))}
      />
    </DsFormField>
  );
}

TextField.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
  helper: PropTypes.node,
  disabled: PropTypes.bool,
  placeholder: PropTypes.string,
  inputMode: PropTypes.string,
  maxLength: PropTypes.number,
  optional: PropTypes.bool,
};

export function SelectField({ id, label, value, options, onChange, error, helper, disabled = false, placeholder = "Select" }) {
  return (
    <DsFormField id={id} label={label} helper={helper} error={error}>
      <Select
        inputId={id}
        options={options}
        value={options.find((option) => option.value === value) || null}
        onChange={(option) => onChange(option.value)}
        isSearchable={false}
        isDisabled={disabled}
        placeholder={placeholder}
        styles={selectStyles(Boolean(error))}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        aria-invalid={error ? "true" : undefined}
      />
    </DsFormField>
  );
}

SelectField.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  options: PropTypes.array.isRequired,
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
  helper: PropTypes.node,
  disabled: PropTypes.bool,
  placeholder: PropTypes.string,
};

/** Bank account select with the chosen account's details underneath. */
export function BankField({ id, bankId, onChange, error, disabled }) {
  const bank = bankById(bankId);
  const rows = bank
    ? [["Account Name", bank.holder], ["Bank", bank.bank], ["Account No.", bank.account], ["IFSC", bank.ifsc], ["UPI ID", bank.upi], ["Branch", bank.branch]]
    : [];
  return (
    <div className="flex flex-col gap-[12px]">
      <SelectField id={id} label="Select bank account" value={bankId} disabled={disabled} error={error} placeholder="Choose an account"
        options={BANKS.map((item) => ({ value: item.id, label: item.label }))} onChange={onChange} />
      {bank && (
        <dl className="m-0 flex flex-col gap-[8px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-info-subtle)] px-[16px] py-[14px]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-[12px] text-[13px] leading-[19px]">
              <dt className="text-[color:var(--ds-text-secondary)]">{label}</dt>
              <dd className="m-0 text-right font-medium text-[color:var(--ds-text-default)]">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

BankField.propTypes = { id: PropTypes.string.isRequired, bankId: PropTypes.string, onChange: PropTypes.func.isRequired, error: PropTypes.string, disabled: PropTypes.bool };

/** Admin profile signature or an uploaded one. */
export function SignatureChoice({ name, value, onChange, error, disabled }) {
  return (
    <div className="flex flex-col gap-[10px]">
      <OptionCard name={name} value="profile" title="Admin Profile Signature" description="Synced from My Profile"
        checked={value.mode === "profile"} disabled={disabled} onSelect={() => onChange({ ...value, mode: "profile" })} />
      <OptionCard name={name} value="custom" title="Upload Custom Signature" description="Upload a PNG, JPG or SVG file"
        checked={value.mode === "custom"} disabled={disabled} onSelect={() => onChange({ ...value, mode: "custom" })} />
      {value.mode === "custom" && (
        <ImageField label="Signature" value={value.image} error={error} disabled={disabled} emptyTitle="Upload signature"
          onChange={(image) => onChange({ ...value, image })} />
      )}
    </div>
  );
}

SignatureChoice.propTypes = { name: PropTypes.string.isRequired, value: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired, error: PropTypes.string, disabled: PropTypes.bool };

/**
 * One section a template can take from Global Branding. On = "Global";
 * off reveals the template's own settings (with a Reset to global link).
 */
export function InheritSection({ title, description, inherited, onToggle, disabled, children }) {
  const id = `inherit-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div
      className={`flex flex-col rounded-[var(--ds-radius-sm)] border-[1px] border-solid ${
        inherited ? "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)]" : "border-[color:var(--ds-border-focus)] bg-[var(--ds-bg-surface)]"
      }`}
    >
      <div className="flex items-center justify-between gap-[12px] px-[16px] py-[14px]">
        <div className="flex min-w-0 flex-col">
          <label htmlFor={id} className="m-0 text-[14px] font-medium leading-[20px]">{title}</label>
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{description}</span>
        </div>
        <div className="flex shrink-0 items-center gap-[10px]">
          <DsBadge tone={inherited ? "neutral" : "primary"} size="xs">{inherited ? "Global" : "Custom"}</DsBadge>
          <DsSwitch id={id} checked={inherited} disabled={disabled} onChange={onToggle} label={`Use global ${title.toLowerCase()}`} />
        </div>
      </div>
      {!inherited && (
        <div className="flex flex-col gap-[14px] border-t-[1px] border-solid border-t-[color:var(--ds-border-default)] px-[16px] py-[16px]">
          {children}
          {!disabled && (
            <div>
              <DsButton size="sm" onClick={() => onToggle(true)}>Reset to global</DsButton>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

InheritSection.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  inherited: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  children: PropTypes.node,
};

/** Toggles for which parts of the document are printed. */
export function VisibilityCard({ group, value, onChange, disabled }) {
  return (
    <SectionCard title="Document Visibility" description="Control which sections appear.">
      <div className="flex flex-col gap-[8px]">
        {VISIBILITY_OPTIONS[group].map((option) => {
          const id = `visibility-${option.key}`;
          return (
            <div key={option.key} className={`flex items-center justify-between gap-[12px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid px-[16px] py-[10px] ${value[option.key] ? "border-[color:var(--ds-border-focus)] bg-[var(--ds-bg-primary-subtle)]" : "border-[color:var(--ds-border-default)]"}`}>
              <label htmlFor={id} className="m-0 text-[14px] leading-[20px]">{option.label}</label>
              <DsSwitch id={id} checked={Boolean(value[option.key])} disabled={disabled} label={`Show ${option.label}`}
                onChange={(checked) => onChange({ ...value, [option.key]: checked })} />
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

VisibilityCard.propTypes = { group: PropTypes.string.isRequired, value: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired, disabled: PropTypes.bool };

/** Number series (prefix + number) and, for invoices, the GST rate. */
export function NumberingCard({ group, value, onChange, errors, disabled }) {
  const set = (key) => (next) => onChange({ ...value, [key]: next });
  return (
    <SectionCard title="Numbering & tax" description={group === GROUPS.INVOICE ? "How invoice numbers look and the tax added to them." : "How receipt numbers look."}>
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
        <TextField id="numbering-prefix" label="Prefix" value={value.prefix} disabled={disabled} maxLength={6} error={errors.prefix}
          onChange={(next) => set("prefix")(next.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} />
        <TextField id="numbering-suffix" label="Starting number" value={value.suffix} disabled={disabled} inputMode="numeric" error={errors.suffix}
          onChange={(next) => set("suffix")(digitsOnly(next, 6))} />
        {group === GROUPS.INVOICE && (
          <SelectField id="numbering-gst" label="GST rate" value={value.gst} disabled={disabled} error={errors.gst}
            options={GST_OPTIONS.map((rate) => ({ value: rate, label: rate === 0 ? "No GST (0%)" : `${rate}%` }))} onChange={set("gst")} />
        )}
      </div>
      <p className="m-0 text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
        Next number: <strong className="text-[color:var(--ds-text-default)]">{`${value.prefix || "—"} ${value.suffix || "—"}`}</strong>
      </p>
    </SectionCard>
  );
}

NumberingCard.propTypes = { group: PropTypes.string.isRequired, value: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired, errors: PropTypes.object.isRequired, disabled: PropTypes.bool };
