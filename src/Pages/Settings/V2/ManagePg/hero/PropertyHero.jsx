import React from "react";
import PropTypes from "prop-types";
import {
  ArrowsRightLeftIcon,
  BuildingOfficeIcon,
  CheckCircleIcon,
  HomeIcon,
  MapPinIcon,
  PencilSquareIcon,
  PhoneIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { DsBadge, DsButton, DsCard, DsDot, DsIcon } from "../../../../../DesignSystem";
import { defaultCoverSrc } from "../lib/defaultCovers";
import { formatMobile, shortAddress } from "../lib/managePgUtils";
import CoverMenu from "./CoverMenu";

/** Figma ManagePG/Hero stat (211:7960): icon tile, value, label. */
function HeroStat({ icon, value, label }) {
  return (
    <div className="flex min-w-[150px] flex-1 items-center gap-[12px]">
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--ds-bg-stat-tile)] text-[color:var(--ds-text-primary)]">
        <DsIcon src={icon} size={20} />
      </span>
      <div className="flex min-w-0 flex-col gap-[2px]">
        <span className="whitespace-nowrap text-[18px] font-semibold leading-[22px] text-[color:var(--ds-text-default)]">
          {value}
        </span>
        <span className="whitespace-nowrap text-[13px] leading-[16px] text-[color:var(--ds-text-secondary)]">{label}</span>
      </div>
    </div>
  );
}

HeroStat.propTypes = {
  icon: PropTypes.elementType.isRequired,
  value: PropTypes.node.isRequired,
  label: PropTypes.string.isRequired,
};

const dash = "—";

/**
 * Manage PG hero, Figma "Option B · Full-bleed cover" (211:8061): the cover
 * photo (the first gallery photo) under a navy scrim, logo, name, status and
 * type badges, address + phone, an occupancy glass panel, then the stats bar
 * with Switch property / Edit details.
 */
function PropertyHero({
  property,
  typeLabel,
  active,
  activeTenants,
  canEdit,
  editReady,
  defaultCover,
  onDefaultCover,
  coverPhotoId,
  onCoverUploaded,
  onEditDetails,
  onSwitch,
}) {
  // The cover is the gallery photo chosen as cover, else the first photo; a property with
  // none shows its chosen default.
  const coverPhoto = property.photos.find((photo) => photo.id === coverPhotoId) || property.photos[0];
  const cover = coverPhoto?.url || defaultCoverSrc(defaultCover);
  const beds = property.beds;
  const mobile = formatMobile(property.mobile);
  const place = shortAddress(property);

  return (
    // No overflow-hidden on the card or the cover: the Change cover menu opens below the cover
    // and must not be clipped. The photo layer rounds its own top corners instead.
    <DsCard className="flex w-full flex-col !rounded-[16px]">
      <div className="relative flex min-h-[248px] flex-col justify-between gap-[24px] rounded-t-[16px] bg-[var(--ds-bg-primary)] p-[16px] sm:p-[24px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-[16px]">
          {cover && <img src={cover} alt="" className="absolute inset-0 size-full max-w-none object-cover" />}
          <div className="absolute inset-0 bg-[image:var(--ds-cover-scrim)]" />
        </div>

        <div className="relative flex justify-end">
          {canEdit && (
            <CoverMenu
              property={property}
              defaultCover={defaultCover}
              onDefaultCover={onDefaultCover}
              onUploaded={onCoverUploaded}
            />
          )}
        </div>

        <div className="relative flex flex-wrap items-end gap-[16px]">
          <span className="flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-primary)]">
            {property.logo ? (
              <img src={property.logo} alt={`${property.name} logo`} className="size-full object-cover" />
            ) : (
              <DsIcon src={BuildingOfficeIcon} size={24} />
            )}
          </span>

          <div className="flex min-w-[220px] flex-1 flex-col gap-[6px]">
            <div className="flex flex-wrap items-center gap-[8px]">
              <h2 className="text-[22px] font-semibold leading-[30px] text-[color:var(--ds-cover-text)] sm:text-[26px] sm:leading-[32px]">
                {property.name || dash}
              </h2>
              {active !== null && active !== undefined && (
                <DsBadge tone={active ? "success" : "neutral"} variant="solid" dot={DsDot}>
                  {active ? "Active" : "Inactive"}
                </DsBadge>
              )}
              {typeLabel && <DsBadge tone="neutral">{typeLabel}</DsBadge>}
            </div>
            <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[4px] text-[14px] leading-[20px] text-[color:var(--ds-cover-text-muted)]">
              {place && (
                <span className="flex min-w-0 items-center gap-[6px]">
                  <DsIcon src={MapPinIcon} size={16} />
                  <span className="truncate">{place}</span>
                </span>
              )}
              {mobile && (
                <span className="flex items-center gap-[6px]">
                  <DsIcon src={PhoneIcon} size={16} />
                  {mobile}
                </span>
              )}
            </div>
          </div>

          {beds && (
            <div className="flex w-full flex-col gap-[8px] rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-cover-glass-border)] bg-[var(--ds-cover-glass)] px-[16px] py-[12px] text-[color:var(--ds-cover-text)] backdrop-blur-[20px] sm:w-[240px]">
              <div className="flex items-center justify-between text-[13px] leading-[16px]">
                <span className="font-medium">Occupancy</span>
                <span className="font-semibold">{beds.percent}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Occupancy"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={beds.percent}
                className="relative h-[6px] w-full overflow-hidden rounded-[3px] bg-[var(--ds-cover-track)]"
              >
                <span
                  className="absolute inset-y-0 left-0 rounded-[3px] bg-[var(--ds-bg-surface)]"
                  style={{ width: `${beds.percent}%` }}
                />
              </div>
              <span className="text-[12px] leading-[15px] text-[color:var(--ds-cover-text-muted)]">
                {beds.filled} of {beds.total} beds filled
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-[16px] px-[16px] py-[12px] sm:px-[24px]">
        <div className="flex min-w-0 flex-[1_1_560px] flex-wrap gap-[16px] py-[4px]">
          <HeroStat
            icon={BuildingOfficeIcon}
            value={beds ? `${beds.filled} / ${beds.total}` : dash}
            label="Occupied beds"
          />
          {activeTenants !== null && activeTenants !== undefined && (
            <HeroStat icon={UsersIcon} value={activeTenants} label="Active tenants" />
          )}
          <HeroStat icon={HomeIcon} value={property.rooms ?? dash} label="Rooms" />
          <HeroStat icon={CheckCircleIcon} value={beds ? beds.available : dash} label="Beds available" />
        </div>
        <div className="flex shrink-0 items-center gap-[8px]">
          <DsButton onClick={onSwitch}>
            <DsIcon src={ArrowsRightLeftIcon} size={16} />
            Switch property
          </DsButton>
          {canEdit && (
            <DsButton variant="primary" onClick={onEditDetails} disabled={!editReady}>
              <DsIcon src={PencilSquareIcon} size={16} />
              Edit details
            </DsButton>
          )}
        </div>
      </div>
    </DsCard>
  );
}

PropertyHero.propTypes = {
  property: PropTypes.shape({
    name: PropTypes.string,
    mobile: PropTypes.string,
    logo: PropTypes.string,
    photos: PropTypes.arrayOf(PropTypes.shape({ url: PropTypes.string })).isRequired,
    rooms: PropTypes.number,
    beds: PropTypes.shape({
      total: PropTypes.number,
      filled: PropTypes.number,
      available: PropTypes.number,
      percent: PropTypes.number,
    }),
  }).isRequired,
  typeLabel: PropTypes.string,
  active: PropTypes.bool,
  activeTenants: PropTypes.number,
  canEdit: PropTypes.bool,
  // Edit details waits for the property setup extras so a save never blanks them.
  editReady: PropTypes.bool,
  defaultCover: PropTypes.string.isRequired,
  onDefaultCover: PropTypes.func.isRequired,
  coverPhotoId: PropTypes.string,
  onCoverUploaded: PropTypes.func.isRequired,
  onEditDetails: PropTypes.func.isRequired,
  onSwitch: PropTypes.func.isRequired,
};

export default PropertyHero;
