import React from "react";
import PropTypes from "prop-types";
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  EyeIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import DsIconButton from "./DsIconButton";
import DsButton from "./DsButton";
import DsIcon from "./DsIcon";
import FoldPdf from "../assets/file-fold-pdf.svg";
import FoldImage from "../assets/file-fold-image.svg";
import FoldDoc from "../assets/file-fold-doc.svg";

// Figma File attachment (213:22342): PDF / Image / Doc × Default / Hover /
// Uploading / Error. Default shows Download; hover (or keyboard focus, or a
// touch screen) adds Preview and Delete.
const KINDS = {
  pdf: { label: "PDF", fold: FoldPdf, tile: "bg-[var(--ds-danger-50)] text-[color:var(--ds-danger-600)]" },
  image: { label: "JPG", fold: FoldImage, tile: "bg-[var(--ds-violet-50)] text-[color:var(--ds-violet-600)]" },
  doc: { label: "DOC", fold: FoldDoc, tile: "bg-[var(--ds-info-50)] text-[color:var(--ds-info-600)]" },
};

/** "Lease.PDF" → "pdf"; png / jpg / jpeg / webp → "image"; anything else → "doc". */
function fileKindOf(name = "") {
  const ext = String(name).split(".").pop().toLowerCase();
  if (ext === "pdf") return "pdf";
  if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) return "image";
  return "doc";
}

const extLabel = (name, kind) => {
  const ext = String(name).split(".").pop().toUpperCase();
  return ext && ext.length <= 4 && ext !== String(name).toUpperCase() ? ext : KINDS[kind].label;
};

const REVEAL = "hidden group-hover:flex group-focus-within:flex [@media(hover:none)]:flex";

function DsFileAttachment({
  name,
  meta,
  kind: kindProp,
  status = "default",
  progress = 0,
  error,
  onPreview,
  onDownload,
  onDelete,
  onRetry,
  onCancel,
}) {
  const kind = kindProp || fileKindOf(name);
  const look = KINDS[kind];
  const isError = status === "error";
  const isUploading = status === "uploading";
  const percent = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      className={[
        "group flex min-w-0 items-center gap-[12px] rounded-[10px] border-[1px] border-solid py-[10px] pl-[12px] pr-[8px] transition-colors duration-150",
        isError
          ? "border-[color:var(--ds-border-danger)] bg-[var(--ds-danger-50)]"
          : "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] hover:border-[color:var(--ds-border-hover)] hover:bg-[var(--ds-bg-surface-subtle)]",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={`relative flex h-[40px] w-[36px] shrink-0 flex-col items-center justify-end overflow-hidden rounded-[6px] pb-[5px] text-[12px] font-medium leading-[16px] ${look.tile}`}
      >
        <img src={look.fold} alt="" width="10" height="10" className="absolute left-[25px] top-[-1px] block" />
        {extLabel(name, kind)}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <span className="truncate text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          {name}
        </span>
        {isUploading ? (
          <div className="flex items-center gap-[8px]">
            <span
              role="progressbar"
              aria-label={`Uploading ${name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="relative h-[4px] flex-1 overflow-hidden rounded-[var(--ds-radius-full)] bg-[var(--ds-bg-surface-muted)]"
            >
              <span
                className="absolute inset-y-0 left-0 rounded-[var(--ds-radius-full)] bg-[var(--ds-bg-primary)] transition-[width] duration-200"
                style={{ width: `${percent}%` }}
              />
            </span>
            <span className="text-[12px] leading-[16px] text-[color:var(--ds-text-secondary)]">{percent}%</span>
          </div>
        ) : (
          <span
            role={isError ? "alert" : undefined}
            className={`truncate text-[12px] leading-[16px] ${
              isError ? "text-[color:var(--ds-text-danger)]" : "text-[color:var(--ds-text-secondary)]"
            }`}
          >
            {isError ? error || "Upload failed" : meta}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-[2px]">
        {isUploading && onCancel && (
          <DsIconButton variant="ghost" icon={XMarkIcon} iconSize={16} label={`Cancel upload of ${name}`} onClick={onCancel} />
        )}
        {isError && (
          <>
            {onRetry && (
              <DsButton size="sm" onClick={onRetry}>
                <DsIcon src={ArrowPathIcon} size={16} />
                Retry
              </DsButton>
            )}
            {onCancel && (
              <DsIconButton variant="ghost" icon={XMarkIcon} iconSize={16} label={`Dismiss ${name}`} onClick={onCancel} />
            )}
          </>
        )}
        {status === "default" && (
          <>
            {onPreview && (
              <span className={REVEAL}>
                <DsIconButton variant="ghost" icon={EyeIcon} iconSize={16} label={`Preview ${name}`} onClick={onPreview} />
              </span>
            )}
            {onDownload && (
              <DsIconButton
                variant="ghost"
                icon={ArrowDownTrayIcon}
                iconSize={16}
                label={`Download ${name}`}
                onClick={onDownload}
              />
            )}
            {onDelete && (
              <span className={REVEAL}>
                <DsIconButton
                  variant="ghost"
                  icon={TrashIcon}
                  iconSize={16}
                  label={`Delete ${name}`}
                  onClick={onDelete}
                  className="hover:!text-[color:var(--ds-text-danger)]"
                />
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}

DsFileAttachment.propTypes = {
  name: PropTypes.string.isRequired,
  meta: PropTypes.node,
  kind: PropTypes.oneOf(["pdf", "image", "doc"]),
  status: PropTypes.oneOf(["default", "uploading", "error"]),
  progress: PropTypes.number,
  error: PropTypes.string,
  onPreview: PropTypes.func,
  onDownload: PropTypes.func,
  onDelete: PropTypes.func,
  onRetry: PropTypes.func,
  onCancel: PropTypes.func,
};

export default DsFileAttachment;
