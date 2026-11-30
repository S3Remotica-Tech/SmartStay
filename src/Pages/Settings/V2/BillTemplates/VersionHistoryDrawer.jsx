import React, { useState } from "react";
import PropTypes from "prop-types";
import { ArrowPathIcon, DocumentDuplicateIcon, TrashIcon } from "@heroicons/react/24/outline";
import { DsBadge, DsDialog, DsDrawer, DsIcon, DsInfoNote } from "../../../../DesignSystem";
import { formatSavedAt } from "./lib/billTemplates";

function Action({ icon, label, tone = "default", disabled, onClick }) {
  const colour = {
    default: "text-[color:var(--ds-text-secondary)]",
    primary: "text-[color:var(--ds-text-primary)]",
    danger: "text-[color:var(--ds-text-danger)]",
  }[tone];
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`inline-flex items-center gap-[4px] text-[12px] leading-[18px] disabled:cursor-not-allowed disabled:opacity-50 ${colour}`}>
      <DsIcon src={icon} size={16} />
      {label}
    </button>
  );
}

Action.propTypes = { icon: PropTypes.elementType.isRequired, label: PropTypes.string.isRequired, tone: PropTypes.string, disabled: PropTypes.bool, onClick: PropTypes.func.isRequired };

/**
 * Published versions, newest first. A restored version comes back as a
 * draft (nothing goes live until you publish). The live version can't be
 * deleted. `locked` = there are unsaved edits or no edit permission.
 */
function VersionHistoryDrawer({ template, locked, lockedReason, onRestore, onDuplicate, onDelete, onClose }) {
  const [removing, setRemoving] = useState(null);
  const versions = [...template.versions].sort((a, b) => b.version - a.version);
  return (
    <DsDrawer title="Version History" description={template.name} onClose={onClose}>
      <div className="flex flex-col gap-[12px]">
        {locked && <DsInfoNote title="Actions are paused">{lockedReason}</DsInfoNote>}
        {versions.length === 0 && (
          <p className="m-0 text-[14px] text-[color:var(--ds-text-secondary)]">Nothing has been published yet. Publish this template to start its history.</p>
        )}
        {versions.map((item) => {
          const current = item.version === template.version && template.status === "published";
          const live = item.version === template.version;
          return (
            <div key={item.version} className={`flex flex-col gap-[6px] rounded-[var(--ds-radius-md)] border-[1px] border-solid px-[16px] py-[14px] ${live ? "border-[color:var(--ds-border-focus)] bg-[var(--ds-bg-primary-subtle)]" : "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)]"}`}>
              <div className="flex items-center gap-[8px]">
                <span className="text-[14px] font-semibold">v{item.version}</span>
                {live && <DsBadge tone="primary" variant="solid" size="xs">Current</DsBadge>}
              </div>
              <span className="text-[12px] text-[color:var(--ds-text-secondary)]">{formatSavedAt(item.savedAt)} · by {item.by}</span>
              <div className="flex flex-wrap items-center gap-[14px] pt-[6px]">
                {!current && <Action icon={ArrowPathIcon} label="Restore" tone="primary" disabled={locked} onClick={() => onRestore(item.version)} />}
                {onDuplicate && <Action icon={DocumentDuplicateIcon} label="Duplicate" disabled={locked} onClick={() => onDuplicate(item)} />}
                {!live && onDelete && <Action icon={TrashIcon} label="Delete" tone="danger" disabled={locked} onClick={() => setRemoving(item.version)} />}
              </div>
            </div>
          );
        })}
      </div>
      {removing !== null && (
        <DsDialog
          title={`Delete v${removing}?`}
          description="This saved version is removed for good. It can't be restored afterwards."
          tone="danger"
          danger
          confirmLabel="Delete"
          onConfirm={() => { onDelete(removing); setRemoving(null); }}
          onClose={() => setRemoving(null)}
        />
      )}
    </DsDrawer>
  );
}

VersionHistoryDrawer.propTypes = {
  template: PropTypes.object.isRequired,
  locked: PropTypes.bool,
  lockedReason: PropTypes.string,
  onRestore: PropTypes.func.isRequired,
  /** Leave out to hide the action (e.g. when the viewer may not create or delete). */
  onDuplicate: PropTypes.func,
  onDelete: PropTypes.func,
  onClose: PropTypes.func.isRequired,
};

export default VersionHistoryDrawer;
