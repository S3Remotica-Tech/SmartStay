import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import PropTypes from "prop-types";
import {
  ArrowUturnLeftIcon,
  ArrowUturnRightIcon,
  Bars3BottomLeftIcon,
  BoldIcon,
  H2Icon,
  H3Icon,
  ItalicIcon,
  ListBulletIcon,
  NumberedListIcon,
  ScissorsIcon,
  StrikethroughIcon,
  UnderlineIcon,
} from "@heroicons/react/24/outline";
import { DsIcon } from "../../../../DesignSystem";
import { plainText } from "../BillTemplates/lib/richText";
import { BODY_LIMIT, cleanBody } from "./lib/agreements";

// Toolbar groups; `block` tools switch the paragraph type, `state` tools show pressed.
const GROUPS = [
  [
    { key: "p", label: "Normal text", icon: Bars3BottomLeftIcon, run: () => document.execCommand("formatBlock", false, "<p>") },
    { key: "h2", label: "Heading", icon: H2Icon, run: () => document.execCommand("formatBlock", false, "<h2>") },
    { key: "h3", label: "Subheading", icon: H3Icon, run: () => document.execCommand("formatBlock", false, "<h3>") },
  ],
  [
    { key: "bold", label: "Bold", icon: BoldIcon, state: true },
    { key: "italic", label: "Italic", icon: ItalicIcon, state: true },
    { key: "underline", label: "Underline", icon: UnderlineIcon, state: true },
    { key: "strikeThrough", label: "Strikethrough", icon: StrikethroughIcon, state: true },
  ],
  [
    { key: "insertUnorderedList", label: "Bulleted list", icon: ListBulletIcon, state: true },
    { key: "insertOrderedList", label: "Numbered list", icon: NumberedListIcon, state: true },
  ],
  [
    { key: "insertHorizontalRule", label: "Page break (starts a new page in the PDF)", icon: ScissorsIcon },
    { key: "undo", label: "Undo", icon: ArrowUturnLeftIcon },
    { key: "redo", label: "Redo", icon: ArrowUturnRightIcon },
  ],
];
const STATE_KEYS = GROUPS.flat().filter((tool) => tool.state).map((tool) => tool.key);

/**
 * The agreement body as an editable A4-like sheet with a formatting
 * toolbar. The value is always sanitized HTML (lib/agreements AGREEMENT_TEXT);
 * paste and drop come in as plain text. The parent can call
 * `ref.insert(text)` to put a {{variable}} at the cursor.
 */
const AgreementBodyEditor = forwardRef(function AgreementBodyEditor({ value, onChange, error, disabled = false }, ref) {
  const editorRef = useRef(null);
  const [pressed, setPressed] = useState({});
  const length = plainText(value).length;

  // Outside changes (restore a version, discard) are copied into the editable area.
  useEffect(() => {
    const element = editorRef.current;
    const safe = cleanBody(value);
    if (element && cleanBody(element.innerHTML) !== safe) element.innerHTML = safe;
  }, [value]);

  // Bold / italic / list buttons show whether the cursor is inside one.
  useEffect(() => {
    const update = () => {
      const selection = window.getSelection();
      if (!selection?.anchorNode || !editorRef.current?.contains(selection.anchorNode)) return;
      setPressed(Object.fromEntries(STATE_KEYS.map((key) => [key, document.queryCommandState(key)])));
    };
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  const emit = () => onChange(cleanBody(editorRef.current.innerHTML));

  const apply = (tool) => {
    if (disabled) return;
    editorRef.current?.focus();
    if (tool.run) tool.run();
    else document.execCommand(tool.key, false);
    emit();
  };

  useImperativeHandle(ref, () => ({
    insert(text) {
      const element = editorRef.current;
      if (disabled || !element) return;
      const selection = window.getSelection();
      if (!selection.rangeCount || !element.contains(selection.anchorNode)) {
        element.focus();
        // Caret to the end. Don't use the Range method here: Tailwind scans its name as a utility
        // class (visibility) and that hides Bootstrap's navbar links on the landing page.
        selection.selectAllChildren(element);
        selection.collapseToEnd();
      }
      document.execCommand("insertText", false, text);
      emit();
    },
  }));

  const insertPlain = (text) => {
    document.execCommand("insertText", false, text);
  };

  return (
    <div
      className={`flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--ds-radius-md)] border-[1px] border-solid bg-[var(--ds-bg-surface)] ${
        error ? "border-[color:var(--ds-border-danger)]" : "border-[color:var(--ds-border-default)]"
      }`}
    >
      <div role="toolbar" aria-label="Agreement formatting" className="flex shrink-0 flex-wrap items-center gap-[4px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] px-[10px] py-[6px]">
        {GROUPS.map((group, groupIndex) => (
          <div key={group[0].key} className={`flex items-center gap-[2px] ${groupIndex > 0 ? "border-l-[1px] border-solid border-[color:var(--ds-border-default)] pl-[6px]" : ""}`}>
            {group.map((tool) => (
              <button
                key={tool.key}
                type="button"
                title={tool.label}
                aria-label={tool.label}
                aria-pressed={tool.state ? Boolean(pressed[tool.key]) : undefined}
                disabled={disabled}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => apply(tool)}
                className={`flex size-[32px] items-center justify-center rounded-[6px] disabled:cursor-not-allowed disabled:opacity-50 ${
                  pressed[tool.key] && tool.state
                    ? "bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]"
                    : "text-[color:var(--ds-text-secondary)] hover:bg-[var(--ds-bg-surface-hover)]"
                }`}
              >
                <DsIcon src={tool.icon} size={18} />
              </button>
            ))}
          </div>
        ))}
        <span className={`ml-auto text-[12px] ${length > BODY_LIMIT ? "text-[color:var(--ds-text-danger)]" : "text-[color:var(--ds-text-secondary)]"}`}>
          {length.toLocaleString("en-IN")}/{BODY_LIMIT.toLocaleString("en-IN")}
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--ds-bg-canvas)] p-[12px] lg:p-[20px]">
        <div
          ref={editorRef}
          id="agreement-body"
          role="textbox"
          aria-multiline="true"
          aria-label="Agreement text"
          aria-readonly={disabled ? "true" : undefined}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? "agreement-body-error" : undefined}
          contentEditable={!disabled}
          suppressContentEditableWarning
          data-placeholder="Write the agreement. Use the variables on the left for tenant details."
          onInput={emit}
          onPaste={(event) => {
            event.preventDefault();
            insertPlain(event.clipboardData.getData("text/plain"));
          }}
          onDrop={(event) => {
            event.preventDefault();
            insertPlain(event.dataTransfer.getData("text/plain"));
          }}
          className={[
            "mx-auto min-h-full max-w-[760px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface)] px-[20px] py-[24px] [box-shadow:var(--ds-shadow-xs)] lg:px-[48px] lg:py-[40px]",
            "text-[15px] leading-[26px] text-[color:var(--ds-text-default)] outline-none",
            "empty:before:text-[color:var(--ds-text-placeholder)] empty:before:content-[attr(data-placeholder)]",
            "[&_h2]:m-0 [&_h2]:pb-[4px] [&_h2]:pt-[14px] [&_h2]:text-[18px] [&_h2]:font-bold [&_h2]:leading-[28px]",
            "[&_h3]:m-0 [&_h3]:pb-[2px] [&_h3]:pt-[10px] [&_h3]:text-[16px] [&_h3]:font-semibold [&_h3]:leading-[24px]",
            "[&_p]:m-0 [&_p]:pb-[6px] [&_ol]:m-0 [&_ol]:list-decimal [&_ol]:pl-[24px] [&_ul]:m-0 [&_ul]:list-disc [&_ul]:pl-[24px]",
            "[&_hr]:my-[18px] [&_hr]:border-0 [&_hr]:border-t-[2px] [&_hr]:border-dashed [&_hr]:border-[color:var(--ds-border-strong)] [&_hr]:opacity-[1]",
          ].join(" ")}
        />
      </div>
      {error && (
        <p id="agreement-body-error" role="alert" className="m-0 shrink-0 border-t-[1px] border-solid border-[color:var(--ds-border-default)] px-[12px] py-[8px] text-[12px] leading-[17px] text-[color:var(--ds-text-danger)]">
          {error}
        </p>
      )}
    </div>
  );
});

AgreementBodyEditor.propTypes = {
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
  disabled: PropTypes.bool,
};

export default AgreementBodyEditor;
