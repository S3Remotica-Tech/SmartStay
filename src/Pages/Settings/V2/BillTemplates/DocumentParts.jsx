import React from "react";
import PropTypes from "prop-types";
import { plainText, toTree } from "./lib/richText";

/** Sanitized rich text → React elements (never innerHTML). */
export function RichView({ html, className = "" }) {
  if (!plainText(html)) return null;
  const render = (nodes, prefix) =>
    nodes.map((node, index) => {
      const key = `${prefix}-${index}`;
      if (typeof node === "string") return node;
      const children = render(node.children, key);
      if (node.tag === "br") return <br key={key} />;
      if (node.tag === "ul") return <ul key={key} className="m-0 list-disc pl-[16px]">{children}</ul>;
      if (node.tag === "ol") return <ol key={key} className="m-0 list-decimal pl-[16px]">{children}</ol>;
      if (node.tag === "li") return <li key={key}>{children}</li>;
      if (node.tag === "p") return <p key={key} className="m-0">{children}</p>;
      const Tag = node.tag;
      return <Tag key={key}>{children}</Tag>;
    });
  return <div className={className}>{render(toTree(html), "r")}</div>;
}

RichView.propTypes = { html: PropTypes.string, className: PropTypes.string };

/** A scannable-looking QR drawn from the UPI id (illustration only). */
export function QrMark({ value, size = 56 }) {
  const n = 21;
  let seed = 0;
  for (let i = 0; i < value.length; i += 1) seed = (seed * 31 + value.charCodeAt(i)) >>> 0;
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const inFinder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  // Finder pattern: outer ring and centre filled, one ring between empty.
  const finderOn = (x, y) => {
    const fx = x < 7 ? x : x - (n - 7);
    const fy = y < 7 ? y : y - (n - 7);
    const edge = Math.min(fx, fy, 6 - fx, 6 - fy);
    return edge === 0 || edge >= 2;
  };
  const cells = [];
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      const on = inFinder(x, y) ? finderOn(x, y) : next() > 0.52;
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
      {cells}
    </svg>
  );
}

QrMark.propTypes = { value: PropTypes.string.isRequired, size: PropTypes.number };

/** Logo from Global Branding, or the hostel's initial when none is uploaded. */
export function LogoMark({ logo, name }) {
  if (logo) return <img src={logo} alt="" className="h-[40px] max-w-[110px] object-contain" />;
  return (
    <span className="flex size-[40px] items-center justify-center rounded-[10px] bg-[var(--ds-bg-primary)] text-[20px] font-semibold text-[color:var(--ds-text-on-primary)]">
      {(name || "S").charAt(0).toUpperCase()}
    </span>
  );
}

LogoMark.propTypes = { logo: PropTypes.string, name: PropTypes.string };

/** Uploaded signature, or a drawn stand-in for the admin's profile signature. */
export function SignatureMark({ signature }) {
  if (signature.image) return <img src={signature.image} alt="" className="h-[34px] max-w-[110px] object-contain" />;
  return (
    <svg viewBox="0 0 90 34" width="90" height="34" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M6 24c6-12 10-18 14-18 3 0 1 9-3 17-2 4-1 5 3 0 5-6 8-11 11-10 3 1-2 9 2 8 5-1 10-9 18-8 5 1 2 6 8 5" />
    </svg>
  );
}

SignatureMark.propTypes = { signature: PropTypes.object.isRequired };

/** Label : value rows used by the invoice and receipt meta blocks. */
export function MetaRows({ rows }) {
  return (
    <dl className="m-0 flex flex-col gap-[4px] text-[8px] leading-[11px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-[8px]">
          <dt className="w-[52px] shrink-0 font-normal text-[color:var(--ds-text-secondary)]">{label}</dt>
          <dd className="m-0 text-[color:var(--ds-text-secondary)]">:</dd>
          <dd className="m-0 min-w-[60px] text-right text-[9px] font-medium text-[color:var(--ds-text-default)]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

MetaRows.propTypes = { rows: PropTypes.arrayOf(PropTypes.array).isRequired };
