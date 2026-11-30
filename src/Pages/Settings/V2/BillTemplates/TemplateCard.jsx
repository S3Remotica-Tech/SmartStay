import React from "react";
import PropTypes from "prop-types";
import { PencilSquareIcon } from "@heroicons/react/24/outline";
import { DsBadge, DsIcon } from "../../../../DesignSystem";
import { Thumbnail } from "./PreviewFrame";
import { docType, formatUpdated, liveContentOf, resolveDocument, statusOf } from "./lib/billTemplates";

/**
 * One template in the list: a live thumbnail of its document, the name, its
 * status and when it changed. The whole card opens the editor; "Edit" shows
 * on hover and on keyboard focus.
 */
function TemplateCard({ template, global, hostel, canUpdate, onOpen }) {
  const doc = resolveDocument(global, liveContentOf(template), docType(template.typeKey), hostel);
  const status = statusOf(template);
  const verb = canUpdate ? "Edit" : "View";
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] transition-shadow duration-150 focus-within:border-[color:var(--ds-border-focus)] focus-within:shadow-[var(--ds-focus-ring)] hover:border-[color:var(--ds-border-focus)] hover:shadow-[var(--ds-shadow-overlay)]">
      <button type="button" onClick={() => onOpen(template.id)} aria-label={`${verb} ${template.name}`} className="relative block w-full cursor-pointer text-left outline-none">
        <Thumbnail doc={doc} height={300} />
        <span className="pointer-events-none absolute inset-0 flex items-start justify-end bg-[color-mix(in_srgb,var(--ds-bg-surface)_60%,transparent)] p-[12px] opacity-[0] backdrop-blur-[3px] transition-opacity duration-150 group-focus-within:opacity-[1] group-hover:opacity-[1]">
          <span className="inline-flex items-center gap-[6px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary)] px-[12px] py-[6px] text-[13px] font-medium text-[color:var(--ds-text-on-primary)]">
            <DsIcon src={PencilSquareIcon} size={16} />
            {verb}
          </span>
        </span>
      </button>
      <div className="flex flex-col gap-[6px] px-[16px] py-[14px]">
        <div className="flex flex-wrap items-center justify-between gap-[8px]">
          <h3 className="m-0 text-[16px] font-medium leading-[24px]">{template.name}</h3>
          <div className="flex gap-[6px]">
            <DsBadge size="xs" tone={status.publish === "Published" ? "success" : "primary"}>{status.publish}</DsBadge>
            <DsBadge size="xs" tone={status.usage === "Customised" ? "warning" : "neutral"}>{status.usage}</DsBadge>
          </div>
        </div>
        <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">{formatUpdated(template)}</span>
      </div>
    </article>
  );
}

TemplateCard.propTypes = {
  template: PropTypes.object.isRequired,
  global: PropTypes.object.isRequired,
  hostel: PropTypes.object.isRequired,
  canUpdate: PropTypes.bool.isRequired,
  onOpen: PropTypes.func.isRequired,
};

export default TemplateCard;
