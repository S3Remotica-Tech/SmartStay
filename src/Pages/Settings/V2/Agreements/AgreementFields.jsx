import React from "react";
import PropTypes from "prop-types";
import { VariableIcon } from "@heroicons/react/24/outline";
import { DsChoiceChips, DsFormField, DsIcon, DsTextarea } from "../../../../DesignSystem";
import Checkbox from "../../../../Utils/Checkbox";
import { fieldClass } from "../../../../Utils/FieldStyles";
import { SectionCard, TextField } from "../BillTemplates/EditorFields";
import { APPLIES_TO, DESCRIPTION_LIMIT, SIGNATURES, TITLE_LIMIT, VARIABLES } from "./lib/agreements";

/** Title, code, description and who the agreement is for. */
export function InfoCard({ content, code, errors, disabled, onChange }) {
  const set = (patch) => onChange({ ...content, ...patch });
  return (
    <SectionCard title="Template information" description="The title is what your team picks at check-in.">
      <TextField id="agr-title" label="Template title" value={content.title} disabled={disabled} maxLength={TITLE_LIMIT} error={errors.title}
        placeholder="e.g. Standard Long Stay Agreement" onChange={(title) => set({ title })} />
      <DsFormField id="agr-code" label="Template code" helper="Set by SmartStay. Printed in the footer of every page.">
        <input id="agr-code" value={code} readOnly disabled aria-describedby={DsFormField.messageId("agr-code")} className={fieldClass(false)} />
      </DsFormField>
      <DsTextarea id="agr-description" label="Description" value={content.description} maxLength={DESCRIPTION_LIMIT} disabled={disabled}
        error={errors.description} helper="Optional. Only your team sees this, in the template list." placeholder="What is this agreement for?"
        onChange={(description) => set({ description })} />
      <DsChoiceChips name="agr-applies" legend="Applies to" options={APPLIES_TO} value={content.appliesTo} disabled={disabled}
        onChange={(appliesTo) => set({ appliesTo })} />
    </SectionCard>
  );
}

InfoCard.propTypes = {
  content: PropTypes.object.isRequired,
  code: PropTypes.string.isRequired,
  errors: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
};

/** Which signature lines the agreement prints. */
export function SignaturesCard({ value, error, disabled, onChange }) {
  return (
    <SectionCard title="Signatures" description="Signature lines printed at the end of the agreement.">
      <div className="flex flex-col gap-[14px]" role="group" aria-label="Signatures" aria-describedby={error ? "agr-signatures-error" : undefined}>
        {SIGNATURES.map((item) => (
          <Checkbox
            key={item.key}
            id={`agr-sign-${item.key}`}
            label={item.label}
            description={item.description}
            checked={value[item.key]}
            disabled={disabled}
            error={Boolean(error)}
            onChange={(event) => onChange({ ...value, [item.key]: event.target.checked })}
          />
        ))}
      </div>
      {error && <p id="agr-signatures-error" role="alert" className="m-0 text-[12px] leading-[17px] text-[color:var(--ds-text-danger)]">{error}</p>}
    </SectionCard>
  );
}

SignaturesCard.propTypes = { value: PropTypes.object.isRequired, error: PropTypes.string, disabled: PropTypes.bool, onChange: PropTypes.func.isRequired };

/** Click a variable to put it at the cursor in the agreement. */
export function VariablesCard({ disabled, onInsert }) {
  return (
    <SectionCard title="Variables" description="Click to insert at the cursor. Each one is filled in from the tenant's check-in.">
      <div className="flex flex-wrap gap-[8px]">
        {VARIABLES.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={disabled}
            title={`Inserts {{${item.key}}}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onInsert(item.key)}
            className="inline-flex h-[30px] items-center gap-[6px] rounded-[var(--ds-radius-full)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-primary-subtle)] px-[10px] text-[13px] font-medium text-[color:var(--ds-text-primary)] hover:border-[color:var(--ds-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <DsIcon src={VariableIcon} size={16} />
            {item.label}
          </button>
        ))}
      </div>
    </SectionCard>
  );
}

VariablesCard.propTypes = { disabled: PropTypes.bool, onInsert: PropTypes.func.isRequired };
