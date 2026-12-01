/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { DsButton, DsIcon, DsIconButton } from "../../../../DesignSystem";
import Checkbox from "../../../../Utils/Checkbox";
import { extraEnabled } from "./lib/rolePermissionModel";
import { STANDARD } from "./lib/rolePermissionCatalog";

const PANEL_WIDTH = 296;
const needsLabel = (requires) => STANDARD.find((item) => item.key === requires)?.label || "View";

/**
 * "More permissions +" (Figma 7327:258798): a module's extra actions.
 * Changes are a draft until Apply; × or Escape drops them. The panel is
 * fixed-positioned so the matrix's scroll container can't clip it.
 */
function MorePermissionsPopover({ module, row, disabled, onApply }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState([]);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const chosen = row?.extras || [];
  const available = module.extras.filter((item) => extraEnabled(row, item));
  const inactive = disabled || !row?.view;

  const close = (focusTrigger = true) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  };

  const toggleOpen = () => {
    if (open) return close();
    setDraft(chosen);
    setOpen(true);
  };

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const left = Math.max(16, Math.min(rect.left, window.innerWidth - PANEL_WIDTH - 16));
    const below = window.innerHeight - rect.bottom > 380;
    setPosition(below ? { left, top: rect.bottom + 8 } : { left, bottom: window.innerHeight - rect.top + 8 });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    panelRef.current?.querySelector("input:not(:disabled)")?.focus();
    const outside = (event) => {
      if (panelRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return;
      close(false);
    };
    const onKey = (event) => event.key === "Escape" && close();
    const onScroll = (event) => !(event.target instanceof Node && panelRef.current?.contains(event.target)) && close(false);
    const onResize = () => close(false);
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, position]);

  if (module.extras.length === 0) {
    return <span className="text-[13px] text-[color:var(--ds-text-placeholder)]">—</span>;
  }

  const allOn = available.length > 0 && available.every((item) => draft.includes(item.key));
  const someOn = draft.length > 0 && !allOn;
  const toggle = (key) => setDraft((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]));
  const setAll = () => setDraft(allOn ? [] : available.map((item) => item.key));
  const apply = () => {
    onApply(module.extras.filter((item) => draft.includes(item.key)).map((item) => item.key));
    close();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={inactive}
        onClick={toggleOpen}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={!row?.view ? "Turn on View first" : undefined}
        className="inline-flex items-center gap-[4px] whitespace-nowrap rounded-[var(--ds-radius-sm)] border-0 bg-transparent px-[4px] py-[2px] text-[13px] font-medium leading-[19px] text-[color:var(--ds-text-primary)] hover:underline disabled:cursor-not-allowed disabled:opacity-[0.4] disabled:no-underline"
      >
        {chosen.length > 0 ? `${chosen.length} of ${module.extras.length} extra` : "More permissions"}
        <DsIcon src={PlusIcon} size={16} />
      </button>

      {open && position && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={`More permissions for ${module.label}`}
          style={{ ...position, width: PANEL_WIDTH }}
          className="fixed z-[1070] flex flex-col overflow-hidden rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] shadow-[var(--ds-shadow-overlay)]"
        >
          <div className="flex items-center justify-between gap-[8px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[10px]">
            <Checkbox
              id={`extra-all-${module.id}`}
              checked={allOn}
              indeterminate={someOn}
              disabled={available.length === 0}
              onChange={setAll}
              label={<span className="text-[14px] font-medium text-[color:var(--ds-text-default)]">Select all</span>}
            />
            <DsIconButton icon={XMarkIcon} iconSize={16} variant="ghost" label="Close without applying" title="Close" onClick={() => close()} />
          </div>
          <ul className="m-0 flex max-h-[240px] list-none flex-col gap-[2px] overflow-y-auto p-[8px]">
            {module.extras.map((item) => {
              const enabled = extraEnabled(row, item);
              return (
                <li key={item.key} className="rounded-[var(--ds-radius-sm)] px-[8px] py-[8px] hover:bg-[var(--ds-bg-surface-subtle)]">
                  <Checkbox
                    id={`extra-${module.id}-${item.key}`}
                    checked={enabled && draft.includes(item.key)}
                    disabled={!enabled}
                    onChange={() => toggle(item.key)}
                    label={<span className="text-[14px] text-[color:var(--ds-text-default)]">{item.label}</span>}
                    description={
                      !enabled && (
                        <span className="text-[12px] text-[color:var(--ds-text-secondary)]">Needs {needsLabel(item.requires)} first</span>
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-between gap-[8px] border-t-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[10px]">
            <DsButton size="sm" disabled={draft.length === 0} onClick={() => setDraft([])}>
              Reset
            </DsButton>
            <DsButton size="sm" variant="primary" onClick={apply}>
              Apply
            </DsButton>
          </div>
        </div>
      )}
    </>
  );
}

MorePermissionsPopover.propTypes = {
  module: PropTypes.shape({
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    extras: PropTypes.arrayOf(PropTypes.shape({ key: PropTypes.string, label: PropTypes.string, requires: PropTypes.string })).isRequired,
  }).isRequired,
  row: PropTypes.shape({ view: PropTypes.bool, extras: PropTypes.arrayOf(PropTypes.string) }),
  disabled: PropTypes.bool,
  onApply: PropTypes.func.isRequired,
};

export default MorePermissionsPopover;
