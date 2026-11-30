import React, { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import { ArrowLeftIcon, DocumentTextIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { DsButton, DsIcon, DsIconButton } from "../../../../DesignSystem";

/**
 * Full-screen editor for ONE template (or Global Branding): top bar, the
 * form on the left (it scrolls), the live preview on the right (it stays),
 * and a bar at the bottom for the actions. There is no list of other
 * templates in here on purpose: leaving goes back to the list.
 * `actions` sit next to Close; `layout="document"` gives the right side
 * most of the width (for editors where the right side is the document).
 */
const GRID = {
  split: "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]",
  document: "lg:grid-cols-[340px_minmax(0,1fr)]",
};

function EditorShell({ title, name, onClose, preview, footer, children, actions, layout = "split" }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Focus moves in on open and back to the opener on close; Escape leaves
  // (through the unsaved-changes guard) unless a dialog or drawer is open.
  useEffect(() => {
    const opener = document.activeElement;
    ref.current?.focus();
    const onKey = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelectorAll("[role=dialog]").length > 1) return;
      closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, []);

  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${title}: ${name}`} className="fixed inset-0 z-[1050] flex flex-col bg-[var(--ds-bg-canvas)] font-gilroy outline-none">
      <header className="flex shrink-0 items-center justify-between gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-[16px] py-[12px] lg:px-[24px]">
        <div className="flex min-w-0 items-center gap-[12px]">
          <DsIconButton icon={ArrowLeftIcon} iconSize={20} size="md" variant="ghost" label="Back to templates" onClick={onClose} />
          <span className="hidden text-[color:var(--ds-text-secondary)] sm:flex"><DsIcon src={DocumentTextIcon} size={24} /></span>
          <div className="flex min-w-0 items-baseline gap-[10px]">
            <h1 className="m-0 text-[20px] font-semibold leading-[28px]">{title}</h1>
            <span className="truncate text-[14px] text-[color:var(--ds-text-secondary)]">{name}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-[8px]">
          {actions}
          <DsButton size="md" onClick={onClose}>
            <DsIcon src={XMarkIcon} size={16} />
            Close
          </DsButton>
        </div>
      </header>

      <div className={`flex min-h-0 flex-1 flex-col overflow-y-auto lg:grid ${GRID[layout]} lg:overflow-hidden`}>
        <div className="flex min-w-0 flex-col gap-[12px] p-[16px] lg:min-h-0 lg:overflow-y-auto lg:py-[20px] lg:pl-[20px] lg:pr-[8px]">{children}</div>
        <div className="min-w-0 p-[16px] pt-0 lg:min-h-0 lg:py-[20px] lg:pl-[8px] lg:pr-[20px] lg:pt-[20px]">
          <div className="h-[640px] lg:h-full">{preview}</div>
        </div>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-[8px] border-t-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-[16px] py-[12px] lg:px-[24px]">
        {footer}
      </footer>
    </div>
  );
}

EditorShell.propTypes = {
  title: PropTypes.string.isRequired,
  name: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
  preview: PropTypes.node.isRequired,
  footer: PropTypes.node.isRequired,
  children: PropTypes.node,
  actions: PropTypes.node,
  layout: PropTypes.oneOf(["split", "document"]),
};

export default EditorShell;
