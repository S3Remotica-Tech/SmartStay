import React, { useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { CheckCircleIcon, ClockIcon, DocumentDuplicateIcon, LockClosedIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { DsBadge, DsButton, DsCard, DsIcon, DsIconButton } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { BankField, InheritSection, NumberingCard, SectionCard, SignatureChoice, TextField, VisibilityCard } from "./EditorFields";
import { LeaveDialog, PublishDialog, useUnsavedGuard } from "./EditorDialogs";
import EditorShell from "./EditorShell";
import RichTextField from "./RichTextField";
import { PreviewPanel } from "./PreviewFrame";
import VersionHistoryDrawer from "./VersionHistoryDrawer";
import {
  INHERIT_SECTIONS,
  closingHelp,
  closingLabel,
  contentOf,
  docType,
  formatUpdated,
  isCustomised,
  isDirty,
  resolveDocument,
  validateContent,
} from "./lib/billTemplates";
import { deleteTemplateVersion, duplicateTemplate, publishTemplate, restoreTemplateVersion, saveTemplateDraft } from "./lib/billTemplatesService";

const message = (error) => error?.message || "Something went wrong. Please try again.";

/**
 * Edit ONE template. A published template is locked until "Edit template";
 * edits are kept as a draft (Save draft) or go live as a new version
 * (Publish). Sections follow Global Branding until switched to Custom.
 * `onChanged(template)` tells the list; `onOpen(id)` opens a copy.
 */
function TemplateEditor({ template, global, hostel, hostelId, canUpdate, onChanged, onOpen, onClose }) {
  const type = docType(template.typeKey);
  const group = template.group;
  const [content, setContent] = useState(() => contentOf(template));
  const [initial, setInitial] = useState(() => contentOf(template));
  const [editing, setEditing] = useState(template.status === "draft");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState("");
  const [saveError, setSaveError] = useState("");
  const [dialog, setDialog] = useState("");
  const [history, setHistory] = useState(false);

  const dirty = isDirty(content, initial);
  useUnsavedGuard(dirty);
  const locked = !canUpdate || (template.status === "published" && !editing);
  const errors = validateContent(content, group);
  const shown = attempted ? errors : {};
  const status = { publish: template.status === "published" ? "Published" : "Draft", usage: isCustomised(content) ? "Customised" : "Using global" };
  const doc = resolveDocument(global, content, type, hostel);
  const set = (patch) => setContent((prev) => ({ ...prev, ...patch }));
  const setUse = (key) => (inherited) => set({ useGlobal: { ...content.useGlobal, [key]: inherited } });

  const reset = (next) => {
    setContent(contentOf(next));
    setInitial(contentOf(next));
    setAttempted(false);
    setSaveError("");
  };

  const run = async (name, work) => {
    setBusy(name);
    setSaveError("");
    try {
      await work();
      return true;
    } catch (error) {
      setSaveError(message(error));
      return false;
    } finally {
      setBusy("");
    }
  };

  const valid = () => {
    setAttempted(true);
    if (Object.keys(errors).length === 0) return true;
    setSaveError("Fix the highlighted fields to continue.");
    setDialog("");
    return false;
  };

  const saveDraft = async () => {
    if (!valid()) return false;
    return run("draft", async () => {
      const next = await saveTemplateDraft(hostelId, template.id, content);
      onChanged(next);
      setInitial(content);
      toast.success("Saved as draft");
    });
  };

  const publish = async () => {
    if (!valid()) return;
    const ok = await run("publish", async () => {
      const next = await publishTemplate(hostelId, template.id, content);
      onChanged(next);
      reset(next);
      setEditing(false);
      toast.success(`${template.name} published`);
    });
    if (ok) setDialog("");
  };

  const requestClose = () => (dirty ? setDialog("leave") : onClose());
  const leaveAndSave = async () => {
    if (await saveDraft()) onClose();
    else setDialog("");
  };

  const copy = async (source) => {
    await run("copy", async () => {
      const next = await duplicateTemplate(hostelId, template.id, source);
      toast.success(`${next.name} created`);
      onChanged(next);
      onOpen(next.id);
    });
  };

  const restore = async (version) => {
    const ok = await run("restore", async () => {
      const next = await restoreTemplateVersion(hostelId, template.id, version);
      onChanged(next);
      reset(next);
      setEditing(true);
      toast.success(`v${version} restored as a draft`);
    });
    if (ok) setHistory(false);
  };

  const removeVersion = (version) =>
    run("version", async () => {
      onChanged(await deleteTemplateVersion(hostelId, template.id, version));
      toast.success(`v${version} deleted`);
    });

  const sectionBody = {
    header: (
      <div className="grid grid-cols-1 gap-[14px] md:grid-cols-2">
        <TextField id="tpl-phone" label="Contact number" value={content.header.phone} disabled={locked} inputMode="numeric" maxLength={10} error={shown.phone}
          onChange={(value) => set({ header: { ...content.header, phone: value.replace(/\D/g, "") } })} />
        <TextField id="tpl-email" label="Email" value={content.header.email} disabled={locked} error={shown.email}
          onChange={(value) => set({ header: { ...content.header, email: value } })} />
      </div>
    ),
    bank: <BankField id="tpl-bank" bankId={content.bank.bankId} disabled={locked} error={shown.bank} onChange={(bankId) => set({ bank: { bankId } })} />,
    signature: <SignatureChoice name="tpl-signature" value={content.signature} disabled={locked} error={shown.signature} onChange={(signature) => set({ signature })} />,
    footer: <TextField id="tpl-footer" label="Footer text" value={content.footer.text} disabled={locked} maxLength={120} helper="Replaces the email and contact line at the bottom."
      onChange={(text) => set({ footer: { text } })} />,
  };

  const publishedLocked = template.status === "published" && !editing;
  const footer = locked ? (
    <>
      <span className="text-[13px] text-[color:var(--ds-text-secondary)]">{canUpdate ? `Published · v${template.version}` : "View only"}</span>
      <DsButton size="md" onClick={onClose}>Back to templates</DsButton>
    </>
  ) : (
    <>
      <span className={`text-[13px] ${dirty ? "font-medium text-[color:var(--ds-warning-800)]" : "text-[color:var(--ds-text-secondary)]"}`} aria-live="polite">
        {dirty ? "Unsaved changes" : "No changes yet"}
      </span>
      <div className="flex flex-wrap items-center gap-[8px]">
        <DsButton size="md" disabled={!dirty || Boolean(busy)} onClick={() => { setContent(initial); setAttempted(false); setSaveError(""); }}>Discard</DsButton>
        <DsButton size="md" disabled={!dirty || Boolean(busy)} onClick={saveDraft}>
          {busy === "draft" ? <ButtonSpinner label="Saving..." /> : "Save draft"}
        </DsButton>
        <DsButton size="md" variant="primary" disabled={(!dirty && template.status === "published") || Boolean(busy)} onClick={() => valid() && setDialog("publish")}>
          Publish
        </DsButton>
      </div>
    </>
  );

  return (
    <EditorShell title="Edit Template" name={template.name} onClose={requestClose} preview={<PreviewPanel doc={doc} />} footer={footer}>
      <DsCard className="flex w-full min-w-0 flex-col gap-[14px] px-[20px] py-[20px]">
        <div className="flex flex-wrap items-center justify-between gap-[8px]">
          <h2 className="m-0 text-[20px] font-semibold leading-[28px]">{template.name}</h2>
          <div className="flex items-center gap-[6px]">
            <DsBadge tone={status.publish === "Published" ? "success" : "primary"}>{status.publish}</DsBadge>
            <DsBadge tone={status.usage === "Customised" ? "warning" : "neutral"}>{status.usage}</DsBadge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <DsButton size="sm" disabled={dirty || Boolean(busy) || !canUpdate || !template.published} title={dirty ? "Save your changes first" : undefined} onClick={() => copy(contentOf(template))}>
            <DsIcon src={DocumentDuplicateIcon} size={16} />
            Duplicate
          </DsButton>
          <DsIconButton icon={ClockIcon} iconSize={16} label="Version history" onClick={() => setHistory(true)} />
          <span className="text-[12px] text-[color:var(--ds-text-secondary)]">{formatUpdated(template)}</span>
        </div>
        {publishedLocked && (
          <div className="flex flex-wrap items-center justify-between gap-[12px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] px-[16px] py-[12px]">
            <span className="flex items-center gap-[10px]">
              <span className="text-[color:var(--ds-text-success)]"><DsIcon src={canUpdate ? CheckCircleIcon : LockClosedIcon} size={20} /></span>
              <span className="flex flex-col">
                <span className="text-[14px] font-medium">{canUpdate ? "Template Published" : "View only"}</span>
                <span className="text-[12px] text-[color:var(--ds-text-secondary)]">{canUpdate ? "This template is live. Edit to make changes." : "You don't have permission to change templates."}</span>
              </span>
            </span>
            {canUpdate && (
              <DsButton variant="primary" size="sm" onClick={() => setEditing(true)}>
                <DsIcon src={PencilSquareIcon} size={16} />
                Edit Template
              </DsButton>
            )}
          </div>
        )}
        {saveError && <p role="alert" className="m-0 text-[13px] text-[color:var(--ds-text-danger)]">{saveError}</p>}
      </DsCard>

      <SectionCard title="Customization" description="Each section follows Global Branding. Switch it to Custom to change it for this template only.">
        <div className="flex flex-col gap-[10px]">
          {INHERIT_SECTIONS[group].map((section) => (
            <InheritSection key={section.key} title={section.title} description={section.description} inherited={content.useGlobal[section.key]} disabled={locked} onToggle={setUse(section.key)}>
              {sectionBody[section.key]}
            </InheritSection>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Notes" description="Custom notes printed on the document.">
        <RichTextField id="tpl-notes" label="Notes" value={content.notes} disabled={locked} error={shown.notes} placeholder="Add notes for this template" onChange={(notes) => set({ notes })} />
      </SectionCard>
      <SectionCard title={closingLabel(group)} description={closingHelp(group)}>
        <RichTextField id="tpl-closing" label={closingLabel(group)} value={content.closing} disabled={locked} error={shown.closing} placeholder={`Add ${closingLabel(group).toLowerCase()}`} onChange={(closing) => set({ closing })} />
      </SectionCard>

      <NumberingCard group={group} value={content.numbering} errors={shown} disabled={locked} onChange={(numbering) => set({ numbering })} />
      <VisibilityCard group={group} value={content.visibility} disabled={locked} onChange={(visibility) => set({ visibility })} />

      {dialog === "publish" && <PublishDialog name={template.name} busy={busy === "publish"} onConfirm={publish} onClose={() => setDialog("")} />}
      {dialog === "leave" && (
        <LeaveDialog saveLabel="Save draft" saving={busy === "draft"} onStay={() => setDialog("")} onDiscard={onClose} onSave={leaveAndSave} />
      )}
      {history && (
        <VersionHistoryDrawer
          template={template}
          locked={dirty || !canUpdate || Boolean(busy)}
          lockedReason={dirty ? "You have unsaved changes. Save or discard them first." : "You don't have permission to change templates."}
          onClose={() => setHistory(false)}
          onRestore={restore}
          onDuplicate={(version) => copy(version.content)}
          onDelete={removeVersion}
        />
      )}
    </EditorShell>
  );
}

TemplateEditor.propTypes = {
  template: PropTypes.object.isRequired,
  global: PropTypes.object.isRequired,
  hostel: PropTypes.object.isRequired,
  hostelId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  canUpdate: PropTypes.bool.isRequired,
  onChanged: PropTypes.func.isRequired,
  onOpen: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default TemplateEditor;
