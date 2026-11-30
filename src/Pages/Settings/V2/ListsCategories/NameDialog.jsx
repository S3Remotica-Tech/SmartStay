import React, { useEffect, useId, useRef, useState } from "react";
import PropTypes from "prop-types";
import { CheckCircleIcon, FolderPlusIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { DsButton, DsDialog, DsFormField, DsIcon } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { fieldClass } from "../../../../Utils/FieldStyles";
import { isDuplicateName } from "./lib/listUtils";

/**
 * Add or rename one named item (expense category / sub-category, vendor
 * category, complaint type). Checks for a blank or duplicate name before
 * calling the server; a server error shows under the field and keeps the
 * typed name. `allowAnother` adds an "Add another" button that saves and
 * keeps the dialog open for the next name.
 *
 * `onSubmit(name)` resolves true when saved, or an error message.
 */
function NameDialog({
  title,
  description,
  label,
  placeholder,
  confirmLabel,
  renaming = false,
  allowAnother = false,
  helper,
  sanitize,
  initialName = "",
  siblings,
  exceptId,
  duplicateScope,
  suggestions = [],
  onSubmit,
  onClose,
}) {
  const fieldId = useId();
  const formId = useId();
  const inputRef = useRef(null);
  const [name, setName] = useState(initialName);
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(null); // "save" | "another" | null
  const [serverError, setServerError] = useState("");
  const [added, setAdded] = useState([]); // names added with "Add another"

  const trimmed = name.trim();
  const unchanged = renaming && trimmed === initialName.trim();

  let fieldError = "";
  if (!trimmed) fieldError = touched ? "Enter a name." : "";
  else if (isDuplicateName(trimmed, siblings, exceptId)) fieldError = `"${trimmed}" already exists ${duplicateScope}.`;
  const shownError = fieldError || serverError;

  useEffect(() => {
    inputRef.current?.focus();
    if (renaming) inputRef.current?.select();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (value) => {
    setName(sanitize ? sanitize(value) : value);
    setServerError("");
  };

  const submit = async (another) => {
    setTouched(true);
    if (!trimmed || fieldError || unchanged || busy) {
      inputRef.current?.focus();
      return;
    }
    setBusy(another ? "another" : "save");
    setServerError("");
    const result = await onSubmit(trimmed);
    setBusy(null);
    if (result !== true) {
      setServerError(result || "Couldn't save. Please try again.");
      inputRef.current?.focus();
      return;
    }
    if (!another) {
      onClose();
      return;
    }
    setAdded((list) => [...list, trimmed]);
    setName("");
    setTouched(false);
    inputRef.current?.focus();
  };

  const footer = (
    <>
      <span className="flex-1 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
        {unchanged && "No changes yet"}
      </span>
      <DsButton size="md" onClick={onClose} disabled={Boolean(busy)}>
        {added.length > 0 ? "Done" : "Cancel"}
      </DsButton>
      {allowAnother && (
        <DsButton size="md" onClick={() => submit(true)} disabled={Boolean(busy)}>
          {busy === "another" ? <ButtonSpinner tone="brand" label="Adding..." /> : "Add another"}
        </DsButton>
      )}
      <DsButton size="md" variant="primary" type="submit" form={formId} disabled={Boolean(busy) || unchanged}>
        {busy === "save" ? <ButtonSpinner label="Saving..." /> : confirmLabel}
      </DsButton>
    </>
  );

  return (
    <DsDialog
      title={title}
      description={description}
      icon={renaming ? PencilSquareIcon : FolderPlusIcon}
      tone="primary"
      footer={footer}
      onClose={busy ? () => {} : onClose}
    >
      <form
        id={formId}
        noValidate
        className="flex flex-col gap-[16px]"
        onSubmit={(event) => {
          event.preventDefault();
          submit(false);
        }}
      >
        <DsFormField id={fieldId} label={label} required helper={helper} error={shownError || undefined}>
          <input
            ref={inputRef}
            id={fieldId}
            type="text"
            value={name}
            maxLength={60}
            autoComplete="off"
            placeholder={placeholder}
            aria-invalid={Boolean(shownError)}
            aria-describedby={shownError || helper ? DsFormField.messageId(fieldId) : undefined}
            onChange={(event) => change(event.target.value)}
            onBlur={() => setTouched(true)}
            className={fieldClass(Boolean(shownError))}
          />
        </DsFormField>

        {suggestions.length > 0 && (
          <div className="flex flex-col gap-[8px]">
            <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
              Common for hostels
            </span>
            <div className="flex flex-wrap gap-[8px]">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    change(suggestion);
                    inputRef.current?.focus();
                  }}
                  aria-pressed={trimmed === suggestion}
                  className={`h-[30px] rounded-[var(--ds-radius-full)] border-[1px] border-solid px-[12px] text-[13px] font-medium leading-[18px] transition-colors ${
                    trimmed === suggestion
                      ? "border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]"
                      : "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-default)] hover:bg-[var(--ds-bg-surface-hover)]"
                  }`}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Live region stays mounted so the first "Added" is announced too. */}
        <div aria-live="polite" className="empty:-mt-[16px]">
          {added.length > 0 && (
            <p className="m-0 flex items-start gap-[6px] text-[13px] leading-[19px] text-[color:var(--ds-text-success)]">
              <DsIcon src={CheckCircleIcon} size={16} />
              <span>
                Added {added.map((item) => `"${item}"`).join(", ")}. Type the next one, or choose Done.
              </span>
            </p>
          )}
        </div>
      </form>
    </DsDialog>
  );
}

NameDialog.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.node,
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  confirmLabel: PropTypes.string.isRequired,
  renaming: PropTypes.bool,
  allowAnother: PropTypes.bool,
  helper: PropTypes.node,
  sanitize: PropTypes.func,
  initialName: PropTypes.string,
  siblings: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, name: PropTypes.string })).isRequired,
  exceptId: PropTypes.string,
  duplicateScope: PropTypes.string.isRequired,
  suggestions: PropTypes.arrayOf(PropTypes.string),
  onSubmit: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default NameDialog;
