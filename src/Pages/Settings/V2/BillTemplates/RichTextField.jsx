import React, { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import {
  BoldIcon,
  ItalicIcon,
  ListBulletIcon,
  NumberedListIcon,
  UnderlineIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { DsIcon } from "../../../../DesignSystem";
import { RICH_TEXT_LIMIT } from "./lib/billTemplates";
import { plainText, sanitize } from "./lib/richText";

const TOOLS = [
  { command: "bold", icon: BoldIcon, label: "Bold" },
  { command: "italic", icon: ItalicIcon, label: "Italic" },
  { command: "underline", icon: UnderlineIcon, label: "Underline" },
  { command: "insertUnorderedList", icon: ListBulletIcon, label: "Bulleted list" },
  { command: "insertOrderedList", icon: NumberedListIcon, label: "Numbered list" },
  { command: "removeFormat", icon: XMarkIcon, label: "Clear formatting" },
];

/**
 * Small rich text editor (bold, italic, underline, lists). The value is
 * always sanitized HTML (see lib/richText.js); pasted text goes in as plain
 * text so no foreign markup gets in.
 */
function RichTextField({ id, label, description, value, onChange, error, disabled = false, placeholder }) {
  const ref = useRef(null);
  const length = plainText(value).length;

  // Outside changes (restore a version, discard) are copied into the editable area.
  useEffect(() => {
    const element = ref.current;
    const safe = sanitize(value);
    if (element && sanitize(element.innerHTML) !== safe) element.innerHTML = safe;
  }, [value]);

  const run = (command) => {
    if (disabled) return;
    ref.current?.focus();
    document.execCommand(command, false);
    onChange(sanitize(ref.current.innerHTML));
  };

  return (
    <div className="flex min-w-0 flex-col gap-[6px]">
      <div className="flex flex-col">
        <span id={`${id}-label`} className="text-[16px] font-semibold leading-[24px] text-[color:var(--ds-text-default)]">
          {label}
        </span>
        {description && <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{description}</span>}
      </div>
      <div
        className={`overflow-hidden rounded-[var(--ds-radius-sm)] border-[1px] border-solid bg-[var(--ds-bg-surface)] focus-within:shadow-[var(--ds-focus-ring)] ${
          error ? "border-[color:var(--ds-border-danger)]" : "border-[color:var(--ds-border-default)]"
        } ${disabled ? "opacity-[0.6]" : ""}`}
      >
        <div role="toolbar" aria-label={`${label} formatting`} className="flex items-center gap-[2px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] px-[8px] py-[6px]">
          {TOOLS.map((tool) => (
            <button
              key={tool.command}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(tool.command)}
              className="flex size-[28px] items-center justify-center rounded-[6px] text-[color:var(--ds-text-secondary)] hover:bg-[var(--ds-bg-surface-hover)] disabled:cursor-not-allowed"
            >
              <DsIcon src={tool.icon} size={16} />
            </button>
          ))}
        </div>
        <div
          ref={ref}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={`${id}-label`}
          aria-invalid={error ? "true" : undefined}
          contentEditable={!disabled}
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={(event) => onChange(sanitize(event.currentTarget.innerHTML))}
          onDrop={(event) => {
            event.preventDefault();
            document.execCommand("insertText", false, event.dataTransfer.getData("text/plain"));
          }}
          onPaste={(event) => {
            event.preventDefault();
            document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
          }}
          className="min-h-[96px] px-[12px] py-[10px] text-[14px] leading-[22px] text-[color:var(--ds-text-default)] outline-none empty:before:text-[color:var(--ds-text-placeholder)] empty:before:content-[attr(data-placeholder)] [&_ol]:m-0 [&_ol]:list-decimal [&_ol]:pl-[20px] [&_p]:m-0 [&_ul]:m-0 [&_ul]:list-disc [&_ul]:pl-[20px]"
        />
      </div>
      <div className="flex justify-between gap-[8px] text-[12px] leading-[17px]">
        <span className="text-[color:var(--ds-text-danger)]" aria-live="polite">{error || ""}</span>
        <span className={length > RICH_TEXT_LIMIT ? "text-[color:var(--ds-text-danger)]" : "text-[color:var(--ds-text-secondary)]"}>
          {length}/{RICH_TEXT_LIMIT}
        </span>
      </div>
    </div>
  );
}

RichTextField.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  description: PropTypes.string,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
  disabled: PropTypes.bool,
  placeholder: PropTypes.string,
};

export default RichTextField;
