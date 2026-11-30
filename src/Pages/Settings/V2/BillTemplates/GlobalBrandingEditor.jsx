import React, { useState } from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { DsBadge, DsButton, DsInfoNote, DsTextLink } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { BankField, SectionCard, SignatureChoice, TextField } from "./EditorFields";
import { LeaveDialog, useUnsavedGuard } from "./EditorDialogs";
import EditorShell from "./EditorShell";
import ImageField from "./ImageField";
import { PreviewPanel } from "./PreviewFrame";
import { DOC_TYPES, defaultContent, digitsOnly, docType, isDirty, overriddenSections, overridingTemplates, liveContentOf, resolveDocument, validateGlobal } from "./lib/billTemplates";
import { saveGlobalBranding } from "./lib/billTemplatesService";

const SAMPLES = { invoice: docType("rent-invoice"), receipt: docType("payment-receipt") };

/**
 * Global Branding: set once, every template follows it. The right side shows
 * a sample invoice or receipt, and the "Used by" card shows which templates
 * override something so nobody is surprised.
 */
function GlobalBrandingEditor({ global, templates, hostel, hostelId, canUpdate, onSaved, onClose }) {
  const navigate = useNavigate();
  const [values, setValues] = useState(() => JSON.parse(JSON.stringify(global)));
  const [initial, setInitial] = useState(() => JSON.parse(JSON.stringify(global)));
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [after, setAfter] = useState(null);
  const [sample, setSample] = useState("invoice");

  const dirty = isDirty(values, initial);
  useUnsavedGuard(dirty);
  const locked = !canUpdate;
  const errors = validateGlobal(values);
  const shown = attempted ? errors : {};
  const set = (patch) => setValues((prev) => ({ ...prev, ...patch }));
  const sampleType = SAMPLES[sample];
  const doc = resolveDocument(values, defaultContent(sampleType), sampleType, hostel);
  const overriding = overridingTemplates(templates);

  const leave = (action) => (dirty ? setAfter(() => action) : action());

  const save = async () => {
    setAttempted(true);
    if (Object.keys(errors).length > 0) {
      setSaveError("Fix the highlighted fields to continue.");
      return false;
    }
    setSaving(true);
    setSaveError("");
    try {
      const next = await saveGlobalBranding(hostelId, values);
      onSaved(next.global);
      setInitial(JSON.parse(JSON.stringify(values)));
      toast.success("Branding saved. Every template using it is updated.");
      return true;
    } catch (error) {
      setSaveError(error?.message || "Couldn't save the branding. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const footer = locked ? (
    <>
      <span className="text-[13px] text-[color:var(--ds-text-secondary)]">View only</span>
      <DsButton size="md" onClick={onClose}>Back to templates</DsButton>
    </>
  ) : (
    <>
      <span className={`text-[13px] ${dirty ? "font-medium text-[color:var(--ds-warning-800)]" : "text-[color:var(--ds-text-secondary)]"}`} aria-live="polite">
        {dirty ? "Unsaved changes" : "No changes yet"}
      </span>
      <div className="flex gap-[8px]">
        <DsButton size="md" disabled={!dirty || saving} onClick={() => { setValues(initial); setAttempted(false); setSaveError(""); }}>Discard</DsButton>
        <DsButton size="md" variant="primary" disabled={!dirty || saving} onClick={save}>
          {saving ? <ButtonSpinner label="Saving..." /> : "Save branding"}
        </DsButton>
      </div>
    </>
  );

  const toggle = (
    <div role="group" aria-label="Sample document" className="flex gap-[2px] rounded-[8px] bg-[var(--ds-bg-surface-muted)] p-[2px]">
      {Object.keys(SAMPLES).map((key) => (
        <button key={key} type="button" aria-pressed={sample === key} onClick={() => setSample(key)}
          className={`h-[26px] rounded-[6px] px-[10px] text-[12px] font-medium capitalize ${sample === key ? "bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-primary)] shadow-[var(--ds-shadow-xs)]" : "text-[color:var(--ds-text-secondary)]"}`}>
          {key}
        </button>
      ))}
    </div>
  );

  return (
    <EditorShell title="Edit Template" name="Global Branding" onClose={() => leave(onClose)} footer={footer}
      preview={<PreviewPanel doc={doc} title="Live Preview" note="Sample document" extra={toggle} />}>
      <SectionCard title="Global Branding" description={`Set once. All ${DOC_TYPES.length} templates follow this unless they switch a section to Custom.`}>
        {saveError && <DsInfoNote tone="danger" title="Couldn't save">{saveError}</DsInfoNote>}
        <ImageField label="Hostel logo" value={values.logo} disabled={locked} onChange={(logo) => set({ logo })} emptyTitle="Upload logo" />
        <div className="flex flex-col gap-[4px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface-subtle)] px-[16px] py-[12px]">
          <span className="text-[14px] font-medium">{hostel.name}</span>
          <span className="text-[13px] text-[color:var(--ds-text-secondary)]">{hostel.address}</span>
          <span className="pt-[4px] text-[12px] text-[color:var(--ds-text-secondary)]">
            Name and address come from Manage PG.{" "}
            <DsTextLink onClick={() => leave(() => navigate(`/settings/${hostelId}/manage-pg`))}>Edit in Manage PG</DsTextLink>
          </span>
        </div>
        <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
          <TextField id="gb-phone" label="Contact number" value={values.phone} disabled={locked} inputMode="numeric" maxLength={10} error={shown.phone} onChange={(value) => set({ phone: digitsOnly(value, 10) })} />
          <TextField id="gb-email" label="Email" value={values.email} disabled={locked} error={shown.email} onChange={(email) => set({ email })} />
          <TextField id="gb-website" label="Website" optional value={values.website} disabled={locked} error={shown.website} placeholder="www.yourhostel.in" onChange={(website) => set({ website })} />
          <TextField id="gb-gst" label="GST number" optional value={values.gst} disabled={locked} maxLength={15} error={shown.gst} onChange={(value) => set({ gst: value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
        </div>
      </SectionCard>

      <SectionCard title="Default Signature" description="Signature used across all templates.">
        <SignatureChoice name="gb-signature" value={values.signature} disabled={locked} error={shown.signature} onChange={(signature) => set({ signature })} />
      </SectionCard>

      <SectionCard title="Default Bank Details" description="Bank account shown on all documents by default.">
        <BankField id="gb-bank" bankId={values.bankId} disabled={locked} onChange={(bankId) => set({ bankId })} />
      </SectionCard>

      <SectionCard title="Used by" description="Templates that follow these settings, and the ones that customise something.">
        <p className="m-0 text-[14px]">{DOC_TYPES.length - overriding.length} of {DOC_TYPES.length} templates use Global Branding as is.</p>
        {overriding.length === 0 ? (
          <span className="text-[13px] text-[color:var(--ds-text-secondary)]">No template customises a section.</span>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-[8px] p-0">
            {overriding.map((template) => (
              <li key={template.id} className="flex flex-wrap items-center gap-[8px] text-[13px]">
                <span className="font-medium">{template.name}</span>
                <DsBadge tone="warning" size="xs">Customised</DsBadge>
                <span className="text-[color:var(--ds-text-secondary)]">{overriddenSections(liveContentOf(template), template.group).join(", ")}</span>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {after && (
        <LeaveDialog saveLabel="Save branding" saving={saving} onStay={() => setAfter(null)} onDiscard={() => after()}
          onSave={async () => { const run = after; setAfter(null); if (await save()) run(); }} />
      )}
    </EditorShell>
  );
}

GlobalBrandingEditor.propTypes = {
  global: PropTypes.object.isRequired,
  templates: PropTypes.array.isRequired,
  hostel: PropTypes.object.isRequired,
  hostelId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  canUpdate: PropTypes.bool.isRequired,
  onSaved: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default GlobalBrandingEditor;
