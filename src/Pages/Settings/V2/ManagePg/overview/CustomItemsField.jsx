import React, { useState } from "react";
import PropTypes from "prop-types";
import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { DsButton, DsFormField, DsIcon, DsIconButton } from "../../../../../DesignSystem";
import { fieldClass } from "../../../../../Utils/FieldStyles";
import { MAX_CUSTOM_ITEMS, MAX_CUSTOM_ITEM_LENGTH } from "../../../../OnboardingFile/onboardingConfig";

/** Free-text list (custom rules / other services): type + Add, remove per item. */
function CustomItemsField({ id, label, placeholder, items, onChange }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const full = items.length >= MAX_CUSTOM_ITEMS;

  const add = () => {
    const value = draft.trim().replace(/\s+/g, " ");
    if (!value) return;
    if (items.some((item) => item.toLowerCase() === value.toLowerCase())) {
      setError("This is already in the list");
      return;
    }
    onChange([...items, value]);
    setDraft("");
    setError("");
  };

  return (
    <div className="flex flex-col gap-[10px]">
      <DsFormField
        id={id}
        label={label}
        helper={full ? `You can add up to ${MAX_CUSTOM_ITEMS}.` : undefined}
        error={error}
      >
        <div className="flex items-center gap-[8px]">
          <input
            id={id}
            value={draft}
            maxLength={MAX_CUSTOM_ITEM_LENGTH}
            disabled={full}
            onChange={(event) => {
              setDraft(event.target.value);
              setError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error || full ? DsFormField.messageId(id) : undefined}
            className={fieldClass(Boolean(error))}
            placeholder={placeholder}
          />
          <DsButton size="md" onClick={add} disabled={full || !draft.trim()}>
            <DsIcon src={PlusIcon} size={16} />
            Add
          </DsButton>
        </div>
      </DsFormField>
      {items.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-[6px] p-0">
          {items.map((item) => (
            <li
              key={item}
              className="flex items-center gap-[8px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] py-[4px] pl-[12px] pr-[4px] text-[14px] leading-[20px] text-[color:var(--ds-text-default)]"
            >
              <span className="min-w-0 flex-1 break-words">{item}</span>
              <DsIconButton
                variant="ghost"
                icon={XMarkIcon}
                iconSize={16}
                label={`Remove ${item}`}
                onClick={() => onChange(items.filter((other) => other !== item))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

CustomItemsField.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  placeholder: PropTypes.string,
  items: PropTypes.arrayOf(PropTypes.string).isRequired,
  onChange: PropTypes.func.isRequired,
};

export default CustomItemsField;
