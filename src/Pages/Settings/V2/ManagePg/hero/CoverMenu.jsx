import React, { useRef, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { ArrowLeftIcon, ArrowUpTrayIcon, CameraIcon, PhotoIcon } from "@heroicons/react/24/outline";
import { DsButton, DsDialog, DsIcon, DsPopover } from "../../../../../DesignSystem";
import ButtonSpinner from "../../../../../Utils/ButtonSpinner";
import { ACCEPTED_IMAGE_TYPES, MAX_PROPERTY_IMAGES } from "../../../../OnboardingFile/onboardingConfig";
import { imageFileError } from "../../../../OnboardingFile/onboardingUtils";
import useServiceAction from "../hooks/useServiceAction";
import { DEFAULT_COVERS } from "../lib/defaultCovers";
import { setCoverPhoto } from "../lib/managePgService";
import { compressImage } from "../lib/managePgUtils";

const ROW =
  "flex min-h-[40px] w-full items-center gap-[10px] rounded-[var(--ds-radius-sm)] bg-transparent px-[10px] text-left text-[14px] leading-[20px] text-[color:var(--ds-text-default)] hover:bg-[var(--ds-bg-surface-hover)]";

/**
 * "Change cover" on the hero. The cover is the FIRST gallery photo: Upload photo
 * puts a new file in as photo 1 (asking before it replaces photo 1 when the
 * gallery is full); Choose a default picks the cover shown while the property
 * has no photo.
 */
function CoverMenu({ property, defaultCover, onDefaultCover, onUploaded }) {
  const dispatch = useDispatch();
  const inputRef = useRef(null);
  const action = useServiceAction();
  const [view, setView] = useState("menu"); // "menu" | "defaults"
  const [pendingFile, setPendingFile] = useState(null); // waits for "Replace current cover?"

  const upload = async (file, replaceFirst) => {
    const compressed = await compressImage(file);
    const ok = await action.run(
      () => setCoverPhoto(dispatch, property, compressed, { replaceFirst }),
      "Cover updated",
    );
    if (ok) {
      setPendingFile(null);
      onUploaded(); // the new photo is the first one: drop an older "cover photo" choice
    }
  };

  const onPick = (file) => {
    const problem = imageFileError(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (property.photos.length >= MAX_PROPERTY_IMAGES) setPendingFile(file);
    else upload(file, false);
  };

  return (
    <>
      <DsPopover
        label="Change cover"
        width={300}
        trigger={({ open, toggle }) => (
          <DsButton
            onClick={() => {
              setView("menu");
              toggle();
            }}
            disabled={action.busy}
            title="The cover is your first photo"
            aria-haspopup="menu"
            aria-expanded={open}
          >
            {action.busy ? (
              <ButtonSpinner label="Updating..." />
            ) : (
              <>
                <DsIcon src={CameraIcon} size={16} />
                Change cover
              </>
            )}
          </DsButton>
        )}
      >
        {({ close }) =>
          view === "menu" ? (
            <div role="menu" aria-label="Change cover" className="flex flex-col gap-[2px]">
              <button
                type="button"
                role="menuitem"
                className={ROW}
                onClick={() => {
                  close();
                  inputRef.current?.click();
                }}
              >
                <DsIcon src={ArrowUpTrayIcon} size={16} />
                Upload photo
              </button>
              <button type="button" role="menuitem" className={ROW} onClick={() => setView("defaults")}>
                <DsIcon src={PhotoIcon} size={16} />
                Choose a default
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-[12px]">
              <button type="button" className={`${ROW} !min-h-[32px] w-fit`} onClick={() => setView("menu")}>
                <DsIcon src={ArrowLeftIcon} size={16} />
                Back
              </button>
              <p className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                Shown while this property has no photo. Upload a photo to replace it.
              </p>
              <div role="group" aria-label="Default covers" className="grid grid-cols-2 gap-[10px]">
                {DEFAULT_COVERS.map((cover) => {
                  const selected = cover.key === defaultCover;
                  return (
                    <button
                      key={cover.key}
                      type="button"
                      aria-pressed={selected}
                      aria-label={cover.label}
                      onClick={() => {
                        onDefaultCover(cover.key);
                        close();
                      }}
                      className={`h-[72px] overflow-hidden rounded-[var(--ds-radius-sm)] border-[2px] border-solid bg-[var(--ds-bg-surface-muted)] p-0 ${
                        selected
                          ? "border-[color:var(--ds-border-focus)]"
                          : "border-transparent hover:border-[color:var(--ds-border-hover)]"
                      }`}
                    >
                      <img src={cover.src} alt="" loading="lazy" className="size-full object-cover" />
                    </button>
                  );
                })}
              </div>
            </div>
          )
        }
      </DsPopover>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onPick(file);
        }}
      />

      {pendingFile && (
        <DsDialog
          title="Replace current cover?"
          description={`The gallery already has ${MAX_PROPERTY_IMAGES} photos. The new photo takes the place of the current cover (photo 1), which is removed.`}
          icon={CameraIcon}
          tone="primary"
          confirmLabel="Replace cover"
          busy={action.busy}
          onClose={() => !action.busy && setPendingFile(null)}
          onConfirm={() => upload(pendingFile, true)}
        />
      )}
    </>
  );
}

CoverMenu.propTypes = {
  property: PropTypes.shape({
    id: PropTypes.string.isRequired,
    photos: PropTypes.arrayOf(PropTypes.object).isRequired,
  }).isRequired,
  defaultCover: PropTypes.string.isRequired,
  onDefaultCover: PropTypes.func.isRequired,
  onUploaded: PropTypes.func.isRequired,
};

export default CoverMenu;
