import React, { useRef, useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { CheckCircleIcon, ClockIcon, DocumentDuplicateIcon, EyeIcon, LockClosedIcon, NoSymbolIcon, PencilSquareIcon, PowerIcon, TrashIcon } from "@heroicons/react/24/outline";
import { DsActionMenu, DsBadge, DsButton, DsCard, DsIcon } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import EditorShell from "../BillTemplates/EditorShell";
import { LeaveDialog, useUnsavedGuard } from "../BillTemplates/EditorDialogs";
import VersionHistoryDrawer from "../BillTemplates/VersionHistoryDrawer";
import AgreementBodyEditor from "./AgreementBodyEditor";
import { ActivateDialog, DeleteDialog, DisableDialog } from "./AgreementDialogs";
import { InfoCard, SignaturesCard, VariablesCard } from "./AgreementFields";
import AgreementPreview from "./AgreementPreview";
import { contentOf, formatDate, hasPendingDraft, isDirty, statusOf, token, validateContent } from "./lib/agreements";
import {
  activateAgreement,
  createAgreement,
  deleteAgreement,
  deleteAgreementVersion,
  duplicateAgreement,
  restoreAgreementVersion,
  saveAgreementDraft,
  setAgreementEnabled,
} from "./lib/agreementsService";

const message = (error) => error?.message || "Something went wrong. Please try again.";

/**
 * Create or edit ONE agreement template. `template` is null for a new one
 * (nothing is stored until Save draft / Activate). Edits to an active
 * agreement are kept as a draft until "Activate"; tenants keep getting the
 * live version meanwhile. `onChanged(template)` / `onDeleted(id)` tell the
 * list; `onOpen(id)` opens another template (a copy, or the new one saved).
 */
function AgreementEditor({ template, templates, hostel, hostelId, permissions, onChanged, onDeleted, onOpen, onClose }) {
  const bodyRef = useRef(null);
  const [content, setContent] = useState(() => contentOf(template));
  const [initial, setInitial] = useState(() => contentOf(template));
  const [editing, setEditing] = useState(!template?.published);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState("");
  const [saveError, setSaveError] = useState("");
  const [dialog, setDialog] = useState("");
  const [panel, setPanel] = useState(""); // history | preview

  const isNew = !template;
  const dirty = isDirty(content, initial);
  useUnsavedGuard(dirty);
  const canEdit = isNew ? permissions.canWrite : permissions.canUpdate;
  const locked = !canEdit || !editing;
  const others = templates.filter((item) => item.id !== template?.id);
  const errors = validateContent(content, others);
  const shown = attempted ? errors : {};
  const status = template ? statusOf(template) : { label: "New", tone: "primary" };
  const title = content.title.trim() || (isNew ? "New agreement" : "Untitled agreement");

  const run = async (name, work) => {
    setBusy(name);
    setSaveError("");
    try {
      await work();
      return true;
    } catch (error) {
      // The drawer covers the editor's error line, so its failures go to a toast.
      if (panel === "history") toast.error(message(error));
      else setSaveError(message(error));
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
      const next = isNew ? await createAgreement(hostelId, content) : await saveAgreementDraft(hostelId, template.id, content);
      setInitial(content);
      onChanged(next);
      toast.success("Saved as draft");
      if (isNew) onOpen(next.id);
    });
  };

  const activate = async () => {
    const ok = await run("activate", async () => {
      const next = isNew ? await createAgreement(hostelId, content, { activate: true }) : await activateAgreement(hostelId, template.id, content);
      setInitial(content);
      setEditing(false);
      onChanged(next);
      toast.success(`${content.title.trim()} is active`);
      if (isNew) onOpen(next.id);
    });
    if (ok) setDialog("");
  };

  const toggleEnabled = async (enabled) => {
    const ok = await run("enable", async () => {
      onChanged(await setAgreementEnabled(hostelId, template.id, enabled));
      toast.success(enabled ? "Agreement enabled" : "Agreement disabled");
    });
    if (ok) setDialog("");
  };

  const remove = async () => {
    const ok = await run("delete", async () => {
      await deleteAgreement(hostelId, template.id);
      toast.success(`${title} deleted`);
    });
    if (ok) onDeleted(template.id);
    else setDialog("");
  };

  const copy = (source) =>
    run("copy", async () => {
      const next = await duplicateAgreement(hostelId, source);
      onChanged(next);
      toast.success(`${next.draft.title} created`);
      setPanel("");
      onOpen(next.id);
    });

  const restore = async (version) => {
    const ok = await run("restore", async () => {
      const next = await restoreAgreementVersion(hostelId, template.id, version);
      onChanged(next);
      setContent(contentOf(next));
      setInitial(contentOf(next));
      setEditing(true);
      toast.success(`v${version} restored as a draft`);
    });
    if (ok) setPanel("");
  };

  const removeVersion = (version) =>
    run("version", async () => {
      onChanged(await deleteAgreementVersion(hostelId, template.id, version));
      toast.success(`v${version} deleted`);
    });

  const requestClose = () => (dirty ? setDialog("leave") : onClose());
  const leaveAndSave = async () => {
    if (await saveDraft()) onClose();
    else setDialog("");
  };

  const menuGroups = isNew
    ? []
    : [
        [
          ...(permissions.canWrite ? [{ key: "duplicate", label: "Duplicate", icon: DocumentDuplicateIcon }] : []),
          { key: "history", label: "Version history", icon: ClockIcon },
          ...(permissions.canUpdate && template.published
            ? [template.enabled ? { key: "disable", label: "Disable", icon: NoSymbolIcon } : { key: "enable", label: "Enable", icon: PowerIcon }]
            : []),
        ],
        ...(permissions.canDelete ? [[{ key: "delete", label: "Delete", icon: TrashIcon, danger: true }]] : []),
      ];
  const onMenu = (key) => {
    if (key === "duplicate") {
      if (dirty) toast.info("Save or discard your changes first.");
      else copy(contentOf(template));
    } else if (key === "history") setPanel("history");
    else if (key === "enable") toggleEnabled(true);
    else setDialog(key);
  };

  const actions = (
    <>
      <DsButton size="md" onClick={() => setPanel("preview")}>
        <DsIcon src={EyeIcon} size={16} />
        Preview
      </DsButton>
      {menuGroups.length > 0 && <DsActionMenu label="More actions" groups={menuGroups} onSelect={onMenu} />}
    </>
  );

  const canActivate = dirty || isNew || !template.published || hasPendingDraft(template);
  const footer = locked ? (
    <>
      <span className="text-[13px] text-[color:var(--ds-text-secondary)]">{canEdit ? `${status.label} · v${template.version}` : "View only"}</span>
      <DsButton size="md" onClick={onClose}>Back to templates</DsButton>
    </>
  ) : (
    <>
      <span className={`text-[13px] ${dirty ? "font-medium text-[color:var(--ds-warning-800)]" : "text-[color:var(--ds-text-secondary)]"}`} aria-live="polite">
        {dirty ? "Unsaved changes" : hasPendingDraft(template || {}) ? "Draft saved · not live yet" : "No changes yet"}
      </span>
      <div className="flex flex-wrap items-center gap-[8px]">
        <DsButton size="md" disabled={!dirty || Boolean(busy)} onClick={() => { setContent(initial); setAttempted(false); setSaveError(""); }}>Discard</DsButton>
        <DsButton size="md" disabled={(!dirty && !isNew) || Boolean(busy)} onClick={saveDraft}>
          {busy === "draft" ? <ButtonSpinner label="Saving..." /> : "Save draft"}
        </DsButton>
        <DsButton size="md" variant="primary" disabled={!canActivate || Boolean(busy)} onClick={() => valid() && setDialog("activate")}>
          <DsIcon src={CheckCircleIcon} size={16} />
          {template?.published ? "Activate changes" : "Activate"}
        </DsButton>
      </div>
    </>
  );

  const body = <AgreementBodyEditor ref={bodyRef} value={content.body} disabled={locked} error={shown.body} onChange={(value) => setContent((prev) => ({ ...prev, body: value }))} />;

  return (
    <EditorShell title={isNew ? "New Agreement" : "Edit Agreement"} name={title} layout="document" actions={actions} onClose={requestClose} preview={body} footer={footer}>
      <DsCard className="flex w-full min-w-0 flex-col gap-[12px] px-[20px] py-[18px]">
        <div className="flex flex-wrap items-center gap-[6px]">
          <DsBadge tone={status.tone}>{status.label}</DsBadge>
          {template && hasPendingDraft(template) && <DsBadge tone="warning">Draft changes</DsBadge>}
          {template?.published && <span className="text-[12px] text-[color:var(--ds-text-secondary)]">v{template.version} live · updated {formatDate(template.updatedAt)}</span>}
        </div>
        {!isNew && !editing && (
          <div className="flex flex-col gap-[10px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] px-[14px] py-[12px]">
            <span className="flex items-start gap-[10px]">
              <span className="pt-[2px] text-[color:var(--ds-text-success)]"><DsIcon src={canEdit ? CheckCircleIcon : LockClosedIcon} size={20} /></span>
              <span className="flex flex-col">
                <span className="text-[14px] font-medium">{canEdit ? `This agreement is ${status.label.toLowerCase()}` : "View only"}</span>
                <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
                  {canEdit ? "Edits stay a draft until you activate them. Tenants keep getting the live version." : "You don't have permission to change agreements."}
                </span>
              </span>
            </span>
            {canEdit && (
              <DsButton variant="primary" size="sm" className="self-start" onClick={() => setEditing(true)}>
                <DsIcon src={PencilSquareIcon} size={16} />
                Edit agreement
              </DsButton>
            )}
          </div>
        )}
        {saveError && <p role="alert" className="m-0 text-[13px] text-[color:var(--ds-text-danger)]">{saveError}</p>}
      </DsCard>

      <InfoCard content={content} code={template?.code || "Assigned when you save"} errors={shown} disabled={locked} onChange={setContent} />
      <VariablesCard disabled={locked} onInsert={(key) => bodyRef.current?.insert(token(key))} />
      <SignaturesCard value={content.signatures} error={shown.signatures} disabled={locked} onChange={(signatures) => setContent((prev) => ({ ...prev, signatures }))} />

      {dialog === "activate" && (
        <ActivateDialog title={content.title.trim()} liveVersion={template?.published ? template.version : undefined} busy={busy === "activate"} onConfirm={activate} onClose={() => setDialog("")} />
      )}
      {dialog === "disable" && <DisableDialog title={title} busy={busy === "enable"} onConfirm={() => toggleEnabled(false)} onClose={() => setDialog("")} />}
      {dialog === "delete" && <DeleteDialog title={title} busy={busy === "delete"} onConfirm={remove} onClose={() => setDialog("")} />}
      {dialog === "leave" && <LeaveDialog saveLabel="Save draft" saving={busy === "draft"} onStay={() => setDialog("")} onDiscard={onClose} onSave={leaveAndSave} />}
      {panel === "history" && template && (
        <VersionHistoryDrawer
          template={{ ...template, name: title, status: template.draft ? "draft" : "published" }}
          locked={dirty || !permissions.canUpdate || Boolean(busy)}
          lockedReason={dirty ? "You have unsaved changes. Save or discard them first." : "You don't have permission to change agreements."}
          onClose={() => setPanel("")}
          onRestore={restore}
          onDuplicate={permissions.canWrite ? (version) => copy(version.content) : undefined}
          onDelete={permissions.canDelete ? removeVersion : undefined}
        />
      )}
      {panel === "preview" && <AgreementPreview content={content} code={template?.code || "AGR-NEW"} hostel={hostel} onClose={() => setPanel("")} />}
    </EditorShell>
  );
}

AgreementEditor.propTypes = {
  template: PropTypes.object,
  templates: PropTypes.array.isRequired,
  hostel: PropTypes.object.isRequired,
  hostelId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  permissions: PropTypes.shape({ canWrite: PropTypes.bool, canUpdate: PropTypes.bool, canDelete: PropTypes.bool }).isRequired,
  onChanged: PropTypes.func.isRequired,
  onDeleted: PropTypes.func.isRequired,
  onOpen: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default AgreementEditor;
