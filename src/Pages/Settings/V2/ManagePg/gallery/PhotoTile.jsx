import React, { useRef, useState } from "react";
import PropTypes from "prop-types";
import { Modal } from "react-bootstrap";
import { ArrowPathIcon, EyeIcon, StarIcon, TrashIcon } from "@heroicons/react/24/outline";
import { DsActionMenu, DsBadge } from "../../../../../DesignSystem";
import { ACCEPTED_IMAGE_TYPES } from "../../../../OnboardingFile/onboardingConfig";
import { fileNameFromUrl } from "../lib/managePgUtils";

const ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");

/**
 * One gallery photo: Cover badge on the first; a "Photo options" menu (View,
 * Replace, Delete) that shows on hover or keyboard focus, stays while open, and
 * is always visible on touch screens. View opens the same preview modal as the
 * onboarding Media step. "Set as cover" (any photo but the first) moves it first.
 */
function PhotoTile({ photo, index, isCover, canEdit, busy, onReplace, onSetCover, onDelete }) {
  const inputRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [viewing, setViewing] = useState(false);
  const name = fileNameFromUrl(photo.url) || `Photo ${index + 1}`;

  const items = [
    { key: "view", label: "View", icon: EyeIcon },
    ...(canEdit && !isCover ? [{ key: "cover", label: "Set as cover", icon: StarIcon }] : []),
    ...(canEdit ? [{ key: "replace", label: "Replace", icon: ArrowPathIcon }] : []),
  ];
  const groups = [items, ...(canEdit ? [[{ key: "delete", label: "Delete", icon: TrashIcon, danger: true }]] : [])];

  const onSelect = (key) => {
    if (key === "view") setViewing(true);
    else if (key === "cover") onSetCover();
    else if (key === "replace") inputRef.current?.click();
    else if (key === "delete") onDelete();
  };

  return (
    <div className="flex min-w-0 flex-col gap-[8px]">
      <div className="group relative h-[198px] w-full overflow-hidden rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-muted)]">
        <img
          src={photo.url}
          alt={isCover ? "Cover photo" : `Photo ${index + 1}`}
          className="absolute inset-0 size-full object-cover"
        />
        {isCover && (
          <span className="pointer-events-none absolute left-[9px] top-[9px]">
            <DsBadge tone="primary" variant="solid">
              Cover
            </DsBadge>
          </span>
        )}
        <span
          className={`absolute right-[8px] top-[8px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface)] shadow-[var(--ds-shadow-xs)] transition-opacity duration-150 group-focus-within:opacity-[1] group-hover:opacity-[1] [@media(hover:none)]:opacity-[1] ${
            menuOpen ? "opacity-[1]" : "opacity-[0]"
          }`}
        >
          <DsActionMenu
            label="Photo options"
            groups={busy ? [] : groups}
            onSelect={onSelect}
            onOpenChange={setMenuOpen}
          />
        </span>
      </div>
      <p className="truncate text-[12px] leading-[16px] text-[color:var(--ds-text-secondary)]">{name}</p>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onReplace(file);
        }}
      />

      <Modal show={viewing} onHide={() => setViewing(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title className="font-gilroy text-[16px] font-semibold">{name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-[12px]">
          <img src={photo.url} alt={`${name} preview`} className="max-h-[70vh] w-full rounded-[8px] object-contain" />
        </Modal.Body>
      </Modal>
    </div>
  );
}

PhotoTile.propTypes = {
  photo: PropTypes.shape({ id: PropTypes.string, url: PropTypes.string }).isRequired,
  index: PropTypes.number.isRequired,
  isCover: PropTypes.bool,
  canEdit: PropTypes.bool,
  busy: PropTypes.bool,
  onReplace: PropTypes.func.isRequired,
  onSetCover: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

export default PhotoTile;
