import React from "react";
import PropTypes from "prop-types";
import { DocumentDuplicateIcon, DocumentTextIcon, EyeIcon, NoSymbolIcon, PencilSquareIcon, PowerIcon, TrashIcon } from "@heroicons/react/24/outline";
import { DsActionMenu, DsBadge, DsCard, DsIcon, DsIconButton } from "../../../../DesignSystem";
import { SIGNATURES, appliesToLabel, formatDate, hasPendingDraft, liveContentOf, statusOf } from "./lib/agreements";

/**
 * One agreement in the list: title, status, what it applies to, who signs,
 * and the quick actions (preview, edit, duplicate, disable/enable, delete).
 */
function AgreementCard({ template, permissions, busy, onAction }) {
  const content = liveContentOf(template);
  const status = statusOf(template);
  const signers = SIGNATURES.filter((item) => content.signatures[item.key]).map((item) => item.short).join(", ");
  const menu = [
    ...(permissions.canUpdate && template.published
      ? [[template.enabled ? { key: "disable", label: "Disable", icon: NoSymbolIcon } : { key: "enable", label: "Enable", icon: PowerIcon }]]
      : []),
    ...(permissions.canDelete ? [[{ key: "delete", label: "Delete", icon: TrashIcon, danger: true }]] : []),
  ];

  return (
    <DsCard className={`group flex items-start gap-[14px] px-[16px] py-[16px] ${status.key === "disabled" ? "bg-[var(--ds-bg-surface-subtle)]" : ""}`}>
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]">
        <DsIcon src={DocumentTextIcon} size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <div className="flex flex-wrap items-center gap-[8px]">
          <button
            type="button"
            onClick={() => onAction("open", template)}
            className="min-w-0 truncate text-left text-[15px] font-semibold leading-[22px] text-[color:var(--ds-text-default)] hover:text-[color:var(--ds-text-primary)] hover:underline"
          >
            {content.title}
          </button>
          <DsBadge size="xs" tone={status.tone}>{status.label}</DsBadge>
          {hasPendingDraft(template) && <DsBadge size="xs" tone="warning">Draft changes</DsBadge>}
        </div>
        <p className="m-0 line-clamp-2 text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{content.description || "No description"}</p>
        <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[2px] pt-[2px] text-[12px] leading-[18px] text-[color:var(--ds-text-placeholder)]">
          <span>{template.code}</span>
          <span>{appliesToLabel(content.appliesTo)}</span>
          {template.published && <span>v{template.version}</span>}
          <span>Signed by {signers}</span>
          <span>Updated {formatDate(template.updatedAt)}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-[4px]">
        <div className="flex items-center gap-[4px] opacity-[0] transition-opacity duration-150 group-hover:opacity-[1] group-focus-within:opacity-[1] [@media(hover:none)]:opacity-[1]">
          <DsIconButton icon={EyeIcon} iconSize={16} variant="ghost" label={`Preview ${content.title}`} onClick={() => onAction("preview", template)} />
          <DsIconButton icon={PencilSquareIcon} iconSize={16} variant="ghost" label={`${permissions.canUpdate ? "Edit" : "View"} ${content.title}`} onClick={() => onAction("open", template)} />
          {permissions.canWrite && (
            <DsIconButton icon={DocumentDuplicateIcon} iconSize={16} variant="ghost" label={`Duplicate ${content.title}`} disabled={busy} onClick={() => onAction("duplicate", template)} />
          )}
        </div>
        {menu.length > 0 && <DsActionMenu label={`More actions for ${content.title}`} groups={menu} onSelect={(key) => onAction(key, template)} />}
      </div>
    </DsCard>
  );
}

AgreementCard.propTypes = {
  template: PropTypes.object.isRequired,
  permissions: PropTypes.shape({ canWrite: PropTypes.bool, canUpdate: PropTypes.bool, canDelete: PropTypes.bool }).isRequired,
  busy: PropTypes.bool,
  onAction: PropTypes.func.isRequired,
};

export default AgreementCard;
