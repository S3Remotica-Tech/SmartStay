import React, { useState } from "react";
import PropTypes from "prop-types";
import {
  ArrowTopRightOnSquareIcon,
  ArrowsUpDownIcon,
  BeakerIcon,
  BoltIcon,
  CakeIcon,
  FireIcon,
  MapPinIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  SparklesIcon,
  TruckIcon,
  WifiIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import {
  DsBadge,
  DsButton,
  DsCard,
  DsDescriptionItem,
  DsIcon,
  DsSectionHeader,
  DsSettingRow,
  DsSwitch,
  DsTextLink,
} from "../../../../../DesignSystem";
import Skeleton from "../../../../../Utils/Skeleton";
import { TOGGLE_SERVICES, TAX_TYPES } from "../../../../OnboardingFile/onboardingConfig";
import {
  addressLine,
  audienceLabel,
  cleaningDescription,
  foodDescription,
  formatMobile,
  guestPolicyLabel,
  noticePeriodLabel,
  propertyTypeDescription,
  propertyTypeLabel,
  ruleLabel,
  timeRange,
} from "../lib/managePgUtils";

// Overview cards, Figma Manage PG Overview (204:9037).
const CARD = "flex w-full min-w-0 flex-col gap-[16px] px-[24px] py-[20px]";

function EditAction({ onClick, disabled, label }) {
  return (
    <DsButton onClick={onClick} disabled={disabled} aria-label={label}>
      <DsIcon src={PencilSquareIcon} size={16} />
      Edit
    </DsButton>
  );
}

EditAction.propTypes = {
  onClick: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  label: PropTypes.string.isRequired,
};

/** Skeleton rows for a card whose data (no API yet) is still loading. */
function RowsSkeleton({ rows = 4 }) {
  return (
    <div className="flex flex-col gap-[16px] py-[4px]" aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-[16px] px-[8px]">
          <Skeleton className="h-[14px] w-[120px]" />
          <Skeleton className="h-[16px] w-[45%]" />
        </div>
      ))}
    </div>
  );
}

RowsSkeleton.propTypes = { rows: PropTypes.number };

function LoadError({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-[8px] px-[8px] py-[4px]">
      <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
        {message || "Couldn't load these details."}
      </span>
      <DsButton onClick={onRetry}>Retry</DsButton>
    </div>
  );
}

LoadError.propTypes = { message: PropTypes.string, onRetry: PropTypes.func.isRequired };

/** Property details (from property setup). */
export function PropertyDetailsCard({ property, profile, extrasStatus, showProfile = true, canEdit, onEdit }) {
  const type = propertyTypeLabel(profile?.propertyType);
  const typeText = type
    ? [type, propertyTypeDescription(profile.propertyType)].filter(Boolean).join(" · ")
    : "Not added";
  const forText = audienceLabel(profile) || "Not added";
  const mobile = formatMobile(property.mobile);
  const profileReady = extrasStatus === "ready";
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="Property details"
        description="From property setup. Shown to tenants and on invoices."
        divider
        action={<EditAction onClick={onEdit} disabled={!canEdit || (showProfile && !profileReady)} label="Edit property details" />}
      />
      <dl className="m-0 flex w-full flex-col">
        <DsDescriptionItem label="Property name" value={property.name} />
        {showProfile && (
          <>
            <DsDescriptionItem
              label="Property type"
              value={profileReady ? typeText : "Loading…"}
              muted={!profileReady || !type}
            />
            <DsDescriptionItem
              label={profile?.propertyType === "FLAT" ? "Flat size" : "For"}
              value={profileReady ? forText : "Loading…"}
              muted={!profileReady || forText === "Not added"}
            />
          </>
        )}
        <DsDescriptionItem
          label="Contact number"
          value={mobile}
          copyValue={mobile.replace(/\s/g, "")}
          copyLabel="Copy contact number"
        />
        <DsDescriptionItem
          label="Email"
          value={property.email || "Not added"}
          muted={!property.email}
          copyValue={property.email}
          copyLabel="Copy email"
        />
      </dl>
    </DsCard>
  );
}

PropertyDetailsCard.propTypes = {
  property: PropTypes.object.isRequired,
  profile: PropTypes.object,
  extrasStatus: PropTypes.string.isRequired,
  showProfile: PropTypes.bool,
  canEdit: PropTypes.bool,
  onEdit: PropTypes.func.isRequired,
};

// Maps Embed API key, restricted to this site's domains in Google Cloud. Never hardcode it.
const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
const MAP_FRAME =
  "relative h-[180px] w-full overflow-hidden rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)]";

/** Saved address as one search string; empty parts are skipped. */
const mapQuery = (property) =>
  [property.houseNo, property.street, property.landmark, property.city, property.state, property.pincode]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(", ");

/**
 * Live Google map of the saved address (Figma 206:7746, 180px high), with an
 * "Open in Google Maps" link below. No address -> "Location not set" with an
 * "Add address" button.
 */
function AddressMap({ property, canEdit, onAddAddress }) {
  // A Google map swallows the mouse wheel (zooms) and traps page scrolling, so
  // it only reacts after a click and goes back to inert when the pointer leaves.
  const [interactive, setInteractive] = useState(false);
  const query = encodeURIComponent(mapQuery(property));
  if (!query) {
    return (
      <div className={`${MAP_FRAME} flex flex-col items-center justify-center gap-[8px] bg-[var(--ds-bg-surface-subtle)]`}>
        <span className="text-[color:var(--ds-text-placeholder)]">
          <DsIcon src={MapPinIcon} size={24} />
        </span>
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">Location not set</span>
        {canEdit && <DsButton onClick={onAddAddress}>Add address</DsButton>}
      </div>
    );
  }
  // TODO: add VITE_GOOGLE_MAPS_API_KEY to the env files and drop the keyless embed.
  const src = MAPS_API_KEY
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(MAPS_API_KEY)}&q=${query}`
    : `https://maps.google.com/maps?q=${query}&output=embed`;
  return (
    <div className="flex flex-col gap-[8px]">
      <div className={MAP_FRAME} onMouseLeave={() => setInteractive(false)}>
        {/* key: a saved address or a switched property loads a fresh map. */}
        <iframe
          key={src}
          title="Property location"
          src={src}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="absolute inset-0 size-full border-0"
        />
        {!interactive && (
          <button
            type="button"
            aria-label="Click to use the map"
            title="Click to use the map"
            onClick={() => setInteractive(true)}
            className="absolute inset-0 cursor-pointer border-0 bg-transparent p-0"
          />
        )}
      </div>
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${query}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-fit items-center gap-[4px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-primary)] no-underline hover:underline"
      >
        Open in Google Maps
        <DsIcon src={ArrowTopRightOnSquareIcon} size={16} />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

AddressMap.propTypes = {
  property: PropTypes.object.isRequired,
  canEdit: PropTypes.bool,
  onAddAddress: PropTypes.func.isRequired,
};

export function AddressCard({ property, canEdit, onEdit }) {
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="Address"
        description="Used for the map pin, invoices and tenant directions."
        divider
        action={<EditAction onClick={onEdit} disabled={!canEdit} label="Edit address" />}
      />
      <dl className="m-0 flex w-full flex-col">
        <DsDescriptionItem label="Address line" value={addressLine(property)} />
        <DsDescriptionItem label="Landmark" value={property.landmark || "Not added"} muted={!property.landmark} />
        <DsDescriptionItem label="City" value={property.city} />
        <DsDescriptionItem label="State" value={property.state} />
        <DsDescriptionItem label="Pincode" value={property.pincode} />
      </dl>
      <AddressMap property={property} canEdit={canEdit} onAddAddress={onEdit} />
    </DsCard>
  );
}

AddressCard.propTypes = {
  property: PropTypes.object.isRequired,
  canEdit: PropTypes.bool,
  onEdit: PropTypes.func.isRequired,
};

export function TaxCard({ tax, status, error, onRetry, canEdit, onEdit }) {
  const gst = tax?.taxType === TAX_TYPES.GST;
  let body;
  if (status === "loading") body = <RowsSkeleton rows={3} />;
  else if (status === "error") body = <LoadError message={error} onRetry={onRetry} />;
  else if (!tax?.taxType) {
    body = (
      <p className="px-[8px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
        No tax details yet. {canEdit && <DsTextLink onClick={onEdit}>Add tax details</DsTextLink>}
      </p>
    );
  } else {
    body = (
      <dl className="m-0 flex w-full flex-col">
        <DsDescriptionItem label="Tax registration" value={gst ? "GST registered" : "Not registered for GST"} />
        {gst && (
          <>
            <DsDescriptionItem label="GSTIN" value={tax.gstin} copyValue={tax.gstin} copyLabel="Copy GSTIN" />
            <DsDescriptionItem label="Legal business name" value={tax.legalBusinessName} />
            <DsDescriptionItem label="Trade name" value={tax.tradeName || "Not added"} muted={!tax.tradeName} />
            <DsDescriptionItem
              label="Tax rate"
              value={tax.taxPercent ? `${tax.taxPercent}% GST` : "Not added"}
              muted={!tax.taxPercent}
            />
            <DsDescriptionItem
              label="Principal place of business"
              value={tax.sameAsPropertyAddress ? "Same as property address" : tax.principalPlace}
            />
          </>
        )}
      </dl>
    );
  }
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="Tax information"
        description="GST details printed on rent receipts and invoices."
        divider
        action={
          <EditAction onClick={onEdit} disabled={!canEdit || status !== "ready"} label="Edit tax information" />
        }
      />
      {body}
    </DsCard>
  );
}

TaxCard.propTypes = {
  tax: PropTypes.object,
  status: PropTypes.string.isRequired,
  error: PropTypes.string,
  onRetry: PropTypes.func.isRequired,
  canEdit: PropTypes.bool,
  onEdit: PropTypes.func.isRequired,
};

// Heroicons has no food / laundry / water icons; these are the closest.
const SERVICE_ICONS = {
  roomCleaning: SparklesIcon,
  food: CakeIcon,
  wifi: WifiIcon,
  laundry: ShoppingBagIcon,
  lift: ArrowsUpDownIcon,
  maintenance: WrenchScrewdriverIcon,
  powerBackup: BoltIcon,
  hotWater: FireIcon,
  drinkingWater: BeakerIcon,
  security: ShieldCheckIcon,
  parking: TruckIcon,
};

/** One row per service, in the order of the setup form. */
function serviceRows(services) {
  return [
    {
      key: "roomCleaning",
      label: "Room cleaning",
      description: cleaningDescription(services.roomCleaning),
      on: Boolean(services.roomCleaning?.enabled),
    },
    {
      key: "food",
      label: "Food",
      description: foodDescription(services.food),
      on: Boolean(services.food?.enabled),
    },
    ...TOGGLE_SERVICES.map((service) => ({
      key: service.key,
      label: service.label,
      description: service.description,
      on: Boolean(services[service.key]),
    })),
  ];
}

/**
 * Services: a switch per service; off hides it in the tenant app. Room
 * cleaning and food need their details, so turning those on opens the Edit
 * drawer (the page decides, see onToggle).
 */
export function ServicesCard({ services, status, error, onRetry, canEdit, busy, onToggle, onEdit }) {
  let body;
  if (status === "loading") body = <RowsSkeleton rows={5} />;
  else if (status === "error") body = <LoadError message={error} onRetry={onRetry} />;
  else {
    const rows = serviceRows(services);
    const custom = services.customServices || [];
    body = (
      <div className="flex w-full flex-col">
        {rows.map((row, index) => (
          <DsSettingRow
            key={row.key}
            icon={SERVICE_ICONS[row.key]}
            title={row.label}
            description={row.on ? row.description : "Off · hidden in the tenant app"}
            muted={!row.on}
            last={index === rows.length - 1 && custom.length === 0}
            trailing={
              <DsSwitch
                id={`service-${row.key}`}
                checked={row.on}
                disabled={!canEdit || busy}
                label={row.label}
                onChange={(next) => onToggle(row.key, next)}
              />
            }
          />
        ))}
        {custom.length > 0 && (
          <div className="flex flex-col gap-[8px] pt-[12px]">
            <span className="text-[13px] font-medium leading-[19px] text-[color:var(--ds-text-secondary)]">
              Other services
            </span>
            <ul className="m-0 flex list-none flex-wrap gap-[8px] p-0">
              {custom.map((item) => (
                <li key={item}>
                  <DsBadge tone="primary" variant="outline">
                    {item}
                  </DsBadge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="Services"
        description="What is included for tenants. Turn a service off to hide it in the tenant app."
        divider
        action={<EditAction onClick={onEdit} disabled={!canEdit || status !== "ready"} label="Edit services" />}
      />
      {body}
    </DsCard>
  );
}

ServicesCard.propTypes = {
  services: PropTypes.object,
  status: PropTypes.string.isRequired,
  error: PropTypes.string,
  onRetry: PropTypes.func.isRequired,
  canEdit: PropTypes.bool,
  busy: PropTypes.bool,
  onToggle: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
};

export function HouseRulesCard({ services, status, error, onRetry, canEdit, onEdit }) {
  let body;
  if (status === "loading") body = <RowsSkeleton rows={4} />;
  else if (status === "error") body = <LoadError message={error} onRetry={onRetry} />;
  else {
    const rules = (services.essentialRules || []).map(ruleLabel).filter(Boolean);
    const noGuests = services.guestPolicy === "NO_GUESTS";
    const custom = services.customRules || [];
    body = (
      <>
        <div className="flex flex-col gap-[8px]">
          <span className="text-[13px] font-medium leading-[19px] text-[color:var(--ds-text-secondary)]">
            Essential rules
          </span>
          {rules.length > 0 ? (
            <ul className="m-0 flex list-none flex-wrap gap-[8px] p-0">
              {rules.map((rule) => (
                <li key={rule}>
                  <DsBadge tone="primary" variant="outline">
                    {rule}
                  </DsBadge>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-placeholder)]">None selected</span>
          )}
        </div>
        <dl className="m-0 flex w-full flex-col">
          <DsDescriptionItem
            label="Guest policy"
            value={guestPolicyLabel(services.guestPolicy) || "Not added"}
            muted={!services.guestPolicy}
          />
          {!noGuests && (
            <DsDescriptionItem
              label="Visiting hours"
              value={timeRange(services.visitingFrom, services.visitingTo) || "Not added"}
              muted={!services.visitingFrom}
            />
          )}
          <DsDescriptionItem
            label="Gate hours"
            value={timeRange(services.gateFrom, services.gateTo) || "Not added"}
            muted={!services.gateFrom}
          />
          <DsDescriptionItem
            label="Notice period"
            value={noticePeriodLabel(services.noticePeriod) || "Not added"}
            muted={!services.noticePeriod}
          />
        </dl>
        {custom.length > 0 && (
          <div className="flex flex-col gap-[8px]">
            <span className="text-[13px] font-medium leading-[19px] text-[color:var(--ds-text-secondary)]">
              Custom rules
            </span>
            <ul className="m-0 flex list-disc flex-col gap-[6px] pl-[20px] text-[14px] leading-[20px] text-[color:var(--ds-text-default)]">
              {custom.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        )}
      </>
    );
  }
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="House rules"
        description="Shown to tenants in the app and on the agreement."
        divider
        action={<EditAction onClick={onEdit} disabled={!canEdit || status !== "ready"} label="Edit house rules" />}
      />
      {body}
    </DsCard>
  );
}

HouseRulesCard.propTypes = {
  services: PropTypes.object,
  status: PropTypes.string.isRequired,
  error: PropTypes.string,
  onRetry: PropTypes.func.isRequired,
  canEdit: PropTypes.bool,
  onEdit: PropTypes.func.isRequired,
};
