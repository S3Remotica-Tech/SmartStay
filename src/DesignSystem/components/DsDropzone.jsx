import React, { useId, useRef, useState } from "react";
import PropTypes from "prop-types";
import { CloudArrowUpIcon } from "@heroicons/react/24/outline";
import DsIcon from "./DsIcon";

// Figma Drop zone (Manage PG Documents 204:10064): dashed 12px box, cloud
// icon, title + hint. Click / Enter / Space opens the file picker; files can
// also be dropped. `onFiles` gets a plain array of File.
function DsDropzone({ title, hint, accept, multiple = true, disabled = false, onFiles }) {
  const inputRef = useRef(null);
  const hintId = useId();
  const [over, setOver] = useState(false);

  const take = (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length > 0 && !disabled) onFiles(files);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-describedby={hint ? hintId : undefined}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          take(event.dataTransfer?.files);
        }}
        className={[
          "flex w-full flex-col items-center gap-[6px] rounded-[var(--ds-radius-md)] border-[1px] border-dashed py-[28px] text-center transition-colors duration-150",
          over
            ? "border-[color:var(--ds-border-focus)] bg-[var(--ds-bg-primary-subtle)]"
            : "border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] hover:bg-[var(--ds-bg-surface-subtle)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
        ].join(" ")}
      >
        <span className="text-[color:var(--ds-text-secondary)]">
          <DsIcon src={CloudArrowUpIcon} size={24} />
        </span>
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">{title}</span>
        {hint && (
          <span id={hintId} className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
            {hint}
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => {
          take(event.target.files);
          event.target.value = "";
        }}
      />
    </>
  );
}

DsDropzone.propTypes = {
  title: PropTypes.node.isRequired,
  hint: PropTypes.node,
  accept: PropTypes.string,
  multiple: PropTypes.bool,
  disabled: PropTypes.bool,
  onFiles: PropTypes.func.isRequired,
};

export default DsDropzone;
