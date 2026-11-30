import React, { useLayoutEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { GROUPS } from "./lib/billTemplates";
import DocumentPreview from "./DocumentPreview";

const PAGE_WIDTH = 595;
const ZOOMS = [75, 90, 100, "fit"];

/** Width of an element, kept up to date while it resizes. */
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = () => setWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** The document drawn at `scale`, taking exactly the space it needs. */
function ScaledDocument({ doc, scale, paid }) {
  const innerRef = useRef(null);
  const [height, setHeight] = useState(842);
  useLayoutEffect(() => {
    const element = innerRef.current;
    if (!element) return undefined;
    const update = () => setHeight(element.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div style={{ width: PAGE_WIDTH * scale, height: height * scale }} className="relative shrink-0">
      <div ref={innerRef} style={{ transform: `scale(${scale})`, transformOrigin: "top left" }} className="absolute left-0 top-0 w-[595px]">
        <DocumentPreview doc={doc} paid={paid} />
      </div>
    </div>
  );
}

ScaledDocument.propTypes = { doc: PropTypes.object.isRequired, scale: PropTypes.number.isRequired, paid: PropTypes.bool };

/** Top of the document, scaled to the card width, for the list. */
export function Thumbnail({ doc, height = 300 }) {
  const [ref, width] = useWidth();
  const scale = width ? Math.min(1, (width - 40) / PAGE_WIDTH) : 0.4;
  return (
    <div
      ref={ref}
      style={{ height }}
      className="flex justify-center overflow-hidden bg-[var(--ds-bg-surface-muted)] px-[20px] pt-[14px]"
      aria-hidden="true"
    >
      <div className="overflow-hidden rounded-t-[4px] shadow-[var(--ds-shadow-xs)]">
        <ScaledDocument doc={doc} scale={scale} />
      </div>
    </div>
  );
}

Thumbnail.propTypes = { doc: PropTypes.object.isRequired, height: PropTypes.number };

/**
 * Live preview: header with zoom (75 / 90 / 100 / Fit) and, for invoices, a
 * Pending / Paid sample toggle. `title` lets the branding editor name the
 * sample it shows.
 */
export function PreviewPanel({ doc, title = "Live Preview", note = "Updates as you edit", extra }) {
  const [zoom, setZoom] = useState("fit");
  const [paid, setPaid] = useState(false);
  const [ref, width] = useWidth();
  const scale = zoom === "fit" ? Math.max(0.3, Math.min(1, (width - 40) / PAGE_WIDTH)) : zoom / 100;
  const segment = (active) =>
    `h-[26px] rounded-[6px] px-[10px] text-[12px] font-medium transition-colors ${
      active
        ? "bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-primary)] shadow-[var(--ds-shadow-xs)]"
        : "text-[color:var(--ds-text-secondary)] hover:text-[color:var(--ds-text-default)]"
    }`;
  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)]" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-[8px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[10px]">
        <div className="flex items-baseline gap-[8px]">
          <h2 className="m-0 text-[16px] font-semibold leading-[24px]">{title}</h2>
          <span className="text-[12px] text-[color:var(--ds-text-secondary)]">{note}</span>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          {extra}
          {doc.type.group === GROUPS.INVOICE && (
            <div role="group" aria-label="Sample status" className="flex gap-[2px] rounded-[8px] bg-[var(--ds-bg-surface-muted)] p-[2px]">
              {[false, true].map((value) => (
                <button key={String(value)} type="button" aria-pressed={paid === value} onClick={() => setPaid(value)} className={segment(paid === value)}>
                  {value ? "Paid" : "Pending"}
                </button>
              ))}
            </div>
          )}
          <div role="group" aria-label="Zoom" className="flex gap-[2px] rounded-[8px] bg-[var(--ds-bg-surface-muted)] p-[2px]">
            {ZOOMS.map((value) => (
              <button key={value} type="button" aria-pressed={zoom === value} onClick={() => setZoom(value)} className={segment(zoom === value)}>
                {value === "fit" ? "Fit" : `${value}%`}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div ref={ref} className="flex min-h-0 flex-1 overflow-auto bg-[var(--ds-bg-surface-muted)] p-[20px]">
        <div className="m-auto shadow-[var(--ds-shadow-xs)]">
          <ScaledDocument doc={doc} scale={scale} paid={paid} />
        </div>
      </div>
    </section>
  );
}

PreviewPanel.propTypes = { doc: PropTypes.object.isRequired, title: PropTypes.string, note: PropTypes.string, extra: PropTypes.node };
