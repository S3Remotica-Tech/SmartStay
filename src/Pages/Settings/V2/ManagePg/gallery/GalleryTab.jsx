import React, { useRef, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { ArrowPathIcon, ArrowUpTrayIcon, BuildingOfficeIcon, TrashIcon } from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsDialog,
  DsIcon,
  DsInfoNote,
  DsSectionHeader,
} from "../../../../../DesignSystem";
import ButtonSpinner from "../../../../../Utils/ButtonSpinner";
import { AddPhotoSlot, PhotoSlot } from "../../../../OnboardingFile/ImagePicker";
import PhotoTile from "./PhotoTile";
import {
  ACCEPTED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_MB,
  MAX_PROPERTY_IMAGES,
} from "../../../../OnboardingFile/onboardingConfig";
import { imageFileError } from "../../../../OnboardingFile/onboardingUtils";
import useDefaultCover from "../hooks/useDefaultCover";
import useServiceAction from "../hooks/useServiceAction";
import {
  DUMMY_ACTIONS,
  addPhotos,
  deletePhoto,
  makeCover,
  removeLogo,
  replaceLogo,
  replacePhoto,
} from "../lib/managePgService";
import { compressImage, fileExtension, fileNameFromUrl } from "../lib/managePgUtils";

const ACCEPT = ACCEPTED_IMAGE_TYPES.join(",");
const CARD = "flex w-full min-w-0 flex-col gap-[16px] px-[24px] py-[20px]";

/** Logo (Figma Gallery 204:9384 · Logo): thumbnail, file name + type / size, Replace / Remove. */
function LogoCard({ property, canEdit, busy, onReplace, onRemove }) {
  const inputRef = useRef(null);
  const [size, setSize] = useState(null);
  const name = property.logo ? fileNameFromUrl(property.logo) : "";
  const meta = [fileExtension(name), size && `${size.width} × ${size.height}`].filter(Boolean).join(" · ");

  return (
    <DsCard className={CARD}>
      <DsSectionHeader title="Logo" description="Shown on invoices, receipts and the tenant app." divider />
      <div className="flex flex-wrap items-center gap-[16px]">
        <span className="flex size-[96px] shrink-0 items-center justify-center overflow-hidden rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface-subtle)] text-[color:var(--ds-text-placeholder)]">
          {property.logo ? (
            <img
              src={property.logo}
              alt={`${property.name} logo`}
              className="size-full object-cover"
              onLoad={(event) =>
                setSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight })
              }
            />
          ) : (
            <DsIcon src={BuildingOfficeIcon} size={24} />
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-[4px]">
          <span className="truncate text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
            {property.logo ? name || "Logo" : "No logo yet"}
          </span>
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
            {property.logo ? meta || "Image" : `JPG or PNG, up to ${MAX_IMAGE_SIZE_MB} MB. A square image works best.`}
          </span>
          {canEdit && (
            <div className="mt-[4px] flex items-center gap-[8px]">
              <DsButton onClick={() => inputRef.current?.click()} disabled={busy}>
                {busy ? (
                  <ButtonSpinner label="Saving..." />
                ) : (
                  <>
                    <DsIcon src={property.logo ? ArrowPathIcon : ArrowUpTrayIcon} size={16} />
                    {property.logo ? "Replace" : "Upload logo"}
                  </>
                )}
              </DsButton>
              {/* Hidden until a remove-logo API exists: the dummy would report success while the logo stays. */}
              {property.logo && !DUMMY_ACTIONS.removeLogo && (
                <button
                  type="button"
                  onClick={onRemove}
                  disabled={busy}
                  className="h-[32px] rounded-[var(--ds-radius-sm)] px-[12px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-danger)] hover:bg-[var(--ds-danger-50)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Remove
                </button>
              )}
            </div>
          )}
        </div>
      </div>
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
    </DsCard>
  );
}

LogoCard.propTypes = {
  property: PropTypes.object.isRequired,
  canEdit: PropTypes.bool,
  busy: PropTypes.bool,
  onReplace: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};

const noop = () => {};
const UPLOADING = { name: "Uploading", status: "processing", progress: 0 };

/**
 * Gallery tab (Figma 204:9384): logo + up to 4 photos (what PUT /v2/hostel
 * takes). The first photo is the cover in the tenant app and on the hero.
 * Photo tiles, the add tile and the image preview are onboarding's Media step
 * components (OnboardingFile/ImagePicker).
 */
function GalleryTab({ property, canEdit }) {
  const dispatch = useDispatch();
  const logoAction = useServiceAction();
  const photoAction = useServiceAction();
  const [uploadingCount, setUploadingCount] = useState(0);
  const [confirm, setConfirm] = useState(null); // { kind: "photo", photo } | { kind: "logo" }

  const photos = property.photos;
  const coverChoice = useDefaultCover(property.id);
  // The cover is the photo chosen as cover, else the first one.
  const coverId = (photos.find((photo) => photo.id === coverChoice.photoId) || photos[0])?.id;
  const remaining = Math.max(0, MAX_PROPERTY_IMAGES - photos.length);
  const used = photos.length + (property.logo ? 1 : 0);
  const busy = logoAction.busy || photoAction.busy || uploadingCount > 0;

  const validFiles = (files) => {
    const firstError = files.map(imageFileError).find(Boolean);
    if (firstError) toast.error(firstError);
    return files.filter((file) => !imageFileError(file));
  };

  const onReplaceLogo = async (file) => {
    const [valid] = validFiles([file]);
    if (!valid) return;
    const compressed = await compressImage(valid);
    logoAction.run(() => replaceLogo(dispatch, property, compressed), "Logo updated");
  };

  const onPhotos = async (picked) => {
    if (picked.length === 0) return;
    if (picked.length > remaining) {
      toast.info(
        remaining === 0
          ? `You can keep up to ${MAX_PROPERTY_IMAGES} photos. Remove one to upload a new one.`
          : `Only ${remaining} more photo${remaining === 1 ? "" : "s"} can be added; the rest were skipped.`,
      );
    }
    const valid = validFiles(picked.slice(0, remaining));
    if (valid.length === 0) return;
    setUploadingCount(valid.length);
    const compressed = await Promise.all(valid.map(compressImage));
    await photoAction.run(
      () => addPhotos(dispatch, property, compressed),
      `${compressed.length} photo${compressed.length === 1 ? "" : "s"} uploaded`,
    );
    setUploadingCount(0);
  };

  // Reorders on the server (when it keeps the order) and remembers the choice so the hero follows it.
  const onSetCover = async (photo) => {
    const ok = await photoAction.run(() => makeCover(dispatch, property, photo), "Cover updated");
    if (ok) coverChoice.choosePhoto(photo.id);
  };

  const onReplacePhoto = async (index, file) => {
    const [valid] = validFiles([file]);
    if (!valid) return;
    const compressed = await compressImage(valid);
    await photoAction.run(() => replacePhoto(dispatch, property, index, compressed), "Photo replaced");
  };

  const confirmDelete = async () => {
    const target = confirm;
    const ok =
      target.kind === "logo"
        ? await logoAction.run(() => removeLogo(dispatch, property), "Logo removed")
        : await photoAction.run(() => deletePhoto(dispatch, property, target.photo), "Photo deleted");
    if (ok) setConfirm(null);
  };

  return (
    <>
      <DsInfoNote title={`${used} of ${MAX_PROPERTY_IMAGES + 1} images used`}>
        A logo and up to {MAX_PROPERTY_IMAGES} photos. Remove a photo to upload a new one. JPG or PNG, up to{" "}
        {MAX_IMAGE_SIZE_MB} MB each.
      </DsInfoNote>

      <LogoCard
        property={property}
        canEdit={canEdit}
        busy={logoAction.busy}
        onReplace={onReplaceLogo}
        onRemove={() => setConfirm({ kind: "logo" })}
      />

      <DsCard className={CARD}>
        <DsSectionHeader
          title="Photos"
          description="Rooms, common areas and the building. The first photo is the cover in the tenant app."
          divider
        />
        <div
          role="group"
          aria-label="Property photos"
          className="grid grid-cols-1 gap-[12px] min-[480px]:grid-cols-2 xl:grid-cols-3"
        >
          {photos.map((photo, index) => (
            <PhotoTile
              key={photo.id}
              photo={photo}
              index={index}
              isCover={photo.id === coverId}
              canEdit={canEdit}
              busy={busy}
              onReplace={(file) => onReplacePhoto(index, file)}
              onSetCover={() => onSetCover(photo)}
              onDelete={() => setConfirm({ kind: "photo", photo })}
            />
          ))}
          {Array.from({ length: uploadingCount }, (_, index) => (
            <PhotoSlot key={`uploading-${index}`} index={photos.length + index} value={UPLOADING} onReplace={noop} onRemove={noop} />
          ))}
          {canEdit && (
            <AddPhotoSlot
              id="mpg-add-photo"
              onFiles={onPhotos}
              disabled={busy || remaining <= 0}
              remaining={Math.max(0, remaining - uploadingCount)}
            />
          )}
        </div>
      </DsCard>

      {confirm && (
        <DsDialog
          title={confirm.kind === "logo" ? "Remove the logo?" : "Delete this photo?"}
          description={
            confirm.kind === "logo"
              ? "Invoices, receipts and the tenant app show the property name instead until you upload a new logo."
              : "Tenants stop seeing it in the app. You can upload a new photo afterwards."
          }
          icon={TrashIcon}
          tone="danger"
          confirmLabel={confirm.kind === "logo" ? "Remove logo" : "Delete photo"}
          danger
          busy={logoAction.busy || photoAction.busy}
          onClose={() => !(logoAction.busy || photoAction.busy) && setConfirm(null)}
          onConfirm={confirmDelete}
        />
      )}
    </>
  );
}

GalleryTab.propTypes = {
  property: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    logo: PropTypes.string,
    photos: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, url: PropTypes.string })).isRequired,
  }).isRequired,
  canEdit: PropTypes.bool,
};

export default GalleryTab;
