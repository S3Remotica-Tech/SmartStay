import React, { useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { ArrowsRightLeftIcon, BuildingOfficeIcon, PlusIcon } from "@heroicons/react/24/outline";
import { DsButton, DsCard, DsDialog, DsIcon } from "../../../../../DesignSystem";
import Skeleton from "../../../../../Utils/Skeleton";
import PropertyCard from "../../MyProfile/properties/PropertyCard";
import { PROPERTY_ACTION } from "../../MyProfile/lib/myProfilePermissions";
import { switchProperty } from "../lib/managePgService";

const GRID = "grid grid-cols-1 gap-[16px] md:grid-cols-2 xl:grid-cols-3";
const SWITCH_ONLY = [PROPERTY_ACTION.SWITCH];

/**
 * Other properties (Figma 204:10411): the viewer's other properties as My
 * profile property cards; "Switch to property" asks first, then switches the
 * whole app (Manage PG then shows that property).
 */
function OtherPropertiesTab({ properties, currentId, currentName, status, error, onRetry, canAdd, onAdd }) {
  const dispatch = useDispatch();
  const [switching, setSwitching] = useState(null);
  const others = properties.filter((property) => property.id !== currentId);

  const confirmSwitch = () => {
    switchProperty(dispatch, switching);
    toast.success(`Switched to ${switching.name}`);
    setSwitching(null);
  };

  if (status === "loading") {
    return (
      <div className={GRID} aria-busy="true">
        {[0, 1, 2].map((key) => (
          <DsCard key={key} className="flex flex-col gap-[16px] p-[20px]">
            <Skeleton className="h-[20px] w-[60%]" />
            <Skeleton className="h-[14px] w-[80%]" />
            <Skeleton className="h-[6px] w-full" />
          </DsCard>
        ))}
      </div>
    );
  }

  if (status === "error") {
    return (
      <DsCard role="alert" className="flex flex-col items-center gap-[4px] px-[24px] py-[48px] text-center">
        <span className="text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
          Couldn&apos;t load properties
        </span>
        <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{error}</span>
        <DsButton className="mt-[8px]" onClick={onRetry}>
          Retry
        </DsButton>
      </DsCard>
    );
  }

  return (
    <>
      <section className="flex flex-col gap-[12px]">
        <div className="flex flex-col gap-[2px]">
          <h3 className="text-[18px] font-semibold leading-[26px] text-[color:var(--ds-text-default)]">
            Your other properties
          </h3>
          <p className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
            Switch to manage a different property.
            {currentName ? ` You are managing ${currentName} now.` : ""}
          </p>
        </div>
        {others.length > 0 ? (
          <div className={GRID}>
            {others.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                actions={SWITCH_ONLY}
                onAction={() => setSwitching(property)}
              />
            ))}
            {canAdd && (
              <button
                type="button"
                onClick={onAdd}
                className="flex min-h-[120px] w-full flex-col items-center justify-center gap-[6px] rounded-[var(--ds-radius-md)] border-[1px] border-dashed border-[color:var(--ds-border-strong)] bg-transparent text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-secondary)] hover:bg-[var(--ds-bg-surface-subtle)]"
              >
                <DsIcon src={PlusIcon} size={20} />
                Add a property
              </button>
            )}
          </div>
        ) : (
          <DsCard className="flex flex-col items-center gap-[8px] px-[24px] py-[40px] text-center">
            <span className="text-[color:var(--ds-text-placeholder)]">
              <DsIcon src={BuildingOfficeIcon} size={24} />
            </span>
            <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
              This is your only property
            </span>
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
              Properties you add show up here so you can switch between them.
            </span>
            {canAdd && (
              <DsButton className="mt-[4px]" variant="primary" onClick={onAdd}>
                Add property
              </DsButton>
            )}
          </DsCard>
        )}
      </section>

      {switching && (
        <DsDialog
          title={`Switch to ${switching.name}?`}
          description={`Tenants, bills, rooms and reports across the app will show ${switching.name}${
            currentName ? ` instead of ${currentName}` : ""
          }. You can switch back any time.`}
          icon={ArrowsRightLeftIcon}
          tone="primary"
          confirmLabel="Switch property"
          onClose={() => setSwitching(null)}
          onConfirm={confirmSwitch}
        />
      )}
    </>
  );
}

OtherPropertiesTab.propTypes = {
  properties: PropTypes.array.isRequired,
  currentId: PropTypes.string,
  currentName: PropTypes.string,
  status: PropTypes.oneOf(["loading", "error", "ready"]).isRequired,
  error: PropTypes.string,
  onRetry: PropTypes.func.isRequired,
  canAdd: PropTypes.bool,
  onAdd: PropTypes.func.isRequired,
};

export default OtherPropertiesTab;
