import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { SIGNATURES, bodyTree, variableLabel } from "./lib/agreements";

// One A4 sheet at 72 dpi, the size the PDF export captures.
const PAGE = { width: 595, height: 842, padX: 40, padTop: 36, padBottom: 24, footer: 34 };
const ROOM = PAGE.height - PAGE.padTop - PAGE.padBottom - PAGE.footer;
const SPLIT = /(\{\{\s*[a-z_]+\s*\}\})/;
// html2canvas draws Gilroy text too low; while capturing for the PDF, text is
// lifted by the same amount as Reports/InvoiceRegister/ConsolidatedExportSettings.jsx
// (PDF_TEXT_SHIFT). Re-check both if html2canvas or the font changes.
const liftFor = (capture, fontSize) => (capture ? { position: "relative", top: -Math.round(0.33 * fontSize + 3.3) } : undefined);
const CHUNK_FONT = { h2: 13, h3: 12 };
const KEY = /^\{\{\s*([a-z_]+)\s*\}\}$/;
const INLINE = new Set(["b", "i", "u", "s", "br"]);
const BLOCK_CLASS = {
  h2: "m-0 text-[13px] font-bold leading-[20px]",
  h3: "m-0 text-[12px] font-semibold leading-[18px]",
  p: "m-0",
  ul: "m-0 list-disc pl-[18px]",
  ol: "m-0 list-decimal pl-[18px]",
  li: "m-0",
};

/** Text with {{variables}}: sample values, or labelled chips in "variables" mode. */
function Text({ text, mode, values }) {
  return text.split(SPLIT).map((part, index) => {
    const match = part.match(KEY);
    if (!match) return part;
    const label = variableLabel(match[1]);
    const key = `${index}-${part}`;
    if (!label) return <span key={key} className="text-[color:var(--ds-text-danger)]">{part}</span>;
    if (mode === "variables") {
      return <span key={key} className="rounded-[4px] bg-[var(--ds-bg-primary-subtle)] px-[4px] font-medium text-[color:var(--ds-text-primary)]">{label}</span>;
    }
    return <span key={key} className="font-semibold">{values[match[1]]}</span>;
  });
}

function Node({ node, ctx }) {
  if (typeof node === "string") return <Text text={node} mode={ctx.mode} values={ctx.values} />;
  const Tag = node.tag;
  if (Tag === "br") return <br />;
  if (Tag === "hr") return null;
  // Children never reorder, so their position is a stable key.
  // eslint-disable-next-line react/no-array-index-key
  const children = node.children.map((child, index) => <Node key={index} node={child} ctx={ctx} />);
  return <Tag className={BLOCK_CLASS[Tag]}>{children}</Tag>;
}

Node.propTypes = { node: PropTypes.oneOfType([PropTypes.string, PropTypes.object]).isRequired, ctx: PropTypes.object.isRequired };

/**
 * The body cut into pieces that can move to the next page: each heading /
 * paragraph is one piece, each list item is one piece (numbering kept with
 * `start`), and a page break (hr) forces a new page.
 */
function toChunks(html) {
  const chunks = [];
  let inline = [];
  const flush = () => {
    if (inline.some((node) => typeof node !== "string" || node.trim())) chunks.push({ kind: "block", node: { tag: "p", children: inline } });
    inline = [];
  };
  bodyTree(html).forEach((node) => {
    if (typeof node === "string" || INLINE.has(node.tag)) {
      inline.push(node);
      return;
    }
    flush();
    if (node.tag === "hr") chunks.push({ kind: "break" });
    else if (node.tag === "ol" || node.tag === "ul") {
      node.children
        .filter((child) => typeof child !== "string")
        .forEach((child, index) => chunks.push({ kind: "item", list: node.tag, start: index + 1, node: child }));
    } else chunks.push({ kind: node.tag === "h2" || node.tag === "h3" ? "heading" : "block", node });
  });
  flush();
  return chunks;
}

function Chunk({ chunk, ctx }) {
  if (chunk.kind === "break") return null;
  if (chunk.kind === "item") {
    const List = chunk.list;
    return (
      <List start={List === "ol" ? chunk.start : undefined} className={`${BLOCK_CLASS[List]} pb-[3px]`} style={liftFor(ctx.capture, 11)}>
        <Node node={chunk.node} ctx={ctx} />
      </List>
    );
  }
  return (
    <div className={chunk.kind === "heading" ? "pb-[4px] pt-[10px]" : "pb-[6px]"}>
      <div style={liftFor(ctx.capture, CHUNK_FONT[chunk.node.tag] || 11)}><Node node={chunk.node} ctx={ctx} /></div>
    </div>
  );
}

Chunk.propTypes = { chunk: PropTypes.object.isRequired, ctx: PropTypes.object.isRequired };

/** Property name and address top-left, the agreement date top-right, then the title. */
function DocHeader({ title, hostel, date, capture }) {
  return (
    <div className="flex flex-col gap-[2px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] pb-[12px]">
      <div className="flex items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[2px]">
          <span className="text-[13px] font-semibold leading-[18px]" style={liftFor(capture, 13)}>{hostel.name}</span>
          <span className="text-[9px] leading-[13px] text-[color:var(--ds-text-secondary)]" style={liftFor(capture, 9)}>{hostel.address}</span>
        </div>
        <span className="shrink-0 whitespace-nowrap text-[9px] leading-[13px] text-[color:var(--ds-text-secondary)]" style={liftFor(capture, 9)}>
          Date: <span className="text-[color:var(--ds-text-default)]">{date}</span>
        </span>
      </div>
      <span className="pt-[10px] text-center text-[15px] font-bold uppercase leading-[22px] tracking-[0.4px]" style={liftFor(capture, 15)}>{title || "Untitled agreement"}</span>
    </div>
  );
}

DocHeader.propTypes = { title: PropTypes.string, hostel: PropTypes.object.isRequired, date: PropTypes.node, capture: PropTypes.bool };

function Signatures({ signatures, ctx }) {
  const list = SIGNATURES.filter((item) => signatures[item.key]);
  const names = { tenant: ctx.values.tenant_name, owner: ctx.values.owner_name };
  return (
    <div className="grid gap-[24px] pt-[28px]" style={{ gridTemplateColumns: `repeat(${Math.max(list.length, 1)}, minmax(0, 1fr))` }}>
      {list.map((item) => (
        <div key={item.key} className="flex flex-col gap-[3px] text-[9px] leading-[13px]">
          <span className="h-[34px] border-b-[1px] border-dashed border-[color:var(--ds-border-strong)]" />
          <span className="font-semibold" style={liftFor(ctx.capture, 9)}>{item.label}</span>
          <span style={liftFor(ctx.capture, 9)}>Name: {ctx.mode === "variables" || !names[item.key] ? "" : names[item.key]}</span>
          <span style={liftFor(ctx.capture, 9)}>Date:</span>
        </div>
      ))}
    </div>
  );
}

Signatures.propTypes = { signatures: PropTypes.object.isRequired, ctx: PropTypes.object.isRequired };

/**
 * Splits chunk heights into pages; a heading stays with the piece after it
 * and the signatures go on the last page if they fit. `tall` lists the pages
 * holding a piece taller than a whole page (the page grows to fit it).
 */
function paginate(chunks, heights, headHeight, signHeight) {
  const pages = [[]];
  const tall = new Set();
  let used = headHeight;
  chunks.forEach((chunk, index) => {
    const page = pages[pages.length - 1];
    if (chunk.kind === "break") {
      if (page.length) {
        pages.push([]);
        used = 0;
      }
      return;
    }
    const next = chunk.kind === "heading" && chunks[index + 1] && chunks[index + 1].kind !== "break" ? heights[index + 1] : 0;
    // On page 1 a piece that fits a fresh page moves there rather than overflow under the header.
    const fitsFresh = pages.length === 1 && used > 0 && heights[index] + next <= ROOM;
    if (used + heights[index] + next > ROOM && (page.length || fitsFresh)) {
      pages.push([]);
      used = 0;
    }
    pages[pages.length - 1].push(index);
    used += heights[index];
    if (used > ROOM) tall.add(pages.length - 1);
  });
  if (used + signHeight > ROOM) pages.push([]);
  return { pages, tall: [...tall] };
}

/**
 * The agreement as A4 pages: property header on page 1, the body split
 * across pages, signatures at the end and a footer on every page. Pieces are
 * measured off-screen first so pages break between items, never inside one.
 * `pagesRef` gets the page elements (for the PDF export).
 */
function AgreementPages({ content, hostel, code, values, mode, capture, pagesRef, onLayout }) {
  const measureRef = useRef(null);
  const chunks = useMemo(() => toChunks(content.body), [content.body]);
  const ctx = { mode, values, capture };
  const measureCtx = { mode, values, capture: false };
  const date = <Text text="{{agreement_date}}" mode={mode} values={values} />;
  const [layout, setLayout] = useState(null);
  const pages = layout?.pages;

  useLayoutEffect(() => {
    let alive = true;
    const measure = () => {
      const root = measureRef.current;
      if (!alive || !root) return;
      const height = (name) => root.querySelector(`[data-measure="${name}"]`).offsetHeight;
      const heights = [...root.querySelectorAll('[data-measure="chunk"]')].map((element) => element.offsetHeight);
      setLayout(paginate(chunks, heights, height("head"), height("sign")));
    };
    measure();
    document.fonts?.ready.then(measure);
    return () => {
      alive = false;
    };
  }, [chunks, mode, content.title, content.signatures, hostel.name, hostel.address]);

  const shown = pages || [[]];
  // Ref callbacks fill pagesRef; drop entries left over from a longer layout.
  useLayoutEffect(() => {
    if (pagesRef) pagesRef.current.length = shown.length;
  });
  const onLayoutRef = useRef(onLayout);
  onLayoutRef.current = onLayout;
  useEffect(() => {
    if (layout) onLayoutRef.current?.({ pages: layout.pages.length, tall: layout.tall });
  }, [layout]);
  return (
    <div className="flex flex-col items-center gap-[16px] font-gilroy text-[11px] leading-[18px] text-[color:var(--ds-text-default)]">
      <div ref={measureRef} aria-hidden="true" className="invisible fixed left-[-10000px] top-0" style={{ width: PAGE.width - PAGE.padX * 2 }}>
        <div data-measure="head"><DocHeader title={content.title} hostel={hostel} date={date} /></div>
        {chunks.map((chunk, index) => (
          // eslint-disable-next-line react/no-array-index-key
          <div key={index} data-measure="chunk"><Chunk chunk={chunk} ctx={measureCtx} /></div>
        ))}
        <div data-measure="sign"><Signatures signatures={content.signatures} ctx={measureCtx} /></div>
      </div>
      {shown.map((indexes, pageIndex) => (
        <div
          // Pages are rebuilt from the content each time; position is the identity.
          // eslint-disable-next-line react/no-array-index-key
          key={pageIndex}
          ref={(element) => {
            if (pagesRef && element) pagesRef.current[pageIndex] = element;
          }}
          className="relative shrink-0 bg-[var(--ds-bg-surface)] [box-shadow:var(--ds-shadow-overlay)]"
          // A4, growing only when one piece is taller than a page (the preview warns about it).
          style={{ width: PAGE.width, minHeight: PAGE.height, padding: `${PAGE.padTop}px ${PAGE.padX}px ${PAGE.padBottom + PAGE.footer}px` }}
        >
          {pageIndex === 0 && <DocHeader title={content.title} hostel={hostel} date={date} capture={capture} />}
          {indexes.map((index) => (
            <Chunk key={index} chunk={chunks[index]} ctx={ctx} />
          ))}
          {pages && pageIndex === pages.length - 1 && <Signatures signatures={content.signatures} ctx={ctx} />}
          <div
            className="absolute flex justify-between gap-[12px] border-t-[1px] border-solid border-[color:var(--ds-border-default)] pt-[6px] text-[8px] leading-[12px] text-[color:var(--ds-text-secondary)]"
            style={{ left: PAGE.padX, right: PAGE.padX, bottom: PAGE.padBottom }}
          >
            <span style={liftFor(capture, 8)}>System-generated by SmartStay PG/Hostel Management · {code}</span>
            <span style={liftFor(capture, 8)}>Page {pageIndex + 1} of {shown.length}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

AgreementPages.propTypes = {
  content: PropTypes.object.isRequired,
  hostel: PropTypes.object.isRequired,
  code: PropTypes.string.isRequired,
  values: PropTypes.object.isRequired,
  mode: PropTypes.oneOf(["sample", "variables"]).isRequired,
  /** Lifts text for html2canvas while the PDF is being captured. */
  capture: PropTypes.bool,
  pagesRef: PropTypes.object,
  /** Called with { pages, tall } after each layout; `tall` = page indexes with a piece taller than A4. */
  onLayout: PropTypes.func,
};

export default AgreementPages;
