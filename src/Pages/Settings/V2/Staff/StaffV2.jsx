import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { BuildingOfficeIcon, LockClosedIcon, ShieldCheckIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import {
  DsBadge,
  DsButton,
  DsCard,
  DsDot,
  DsIcon,
  DsIconTile,
  DsPageHeader,
  DsRoot,
  DsStatTile,
} from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import Skeleton from "../../../../Utils/Skeleton";
import StateCard from "../ListsCategories/StateCard";
import StaffTab from "../MyProfile/tabs/StaffTab";
import useMyProfileViewer from "../MyProfile/hooks/useMyProfileViewer";
import { listStaff } from "../MyProfile/lib/myProfileService";
import { STATUS, isVisibleToViewer, scopedProperties } from "../MyProfile/lib/myProfilePermissions";

/** Head counts for one property's staff (same cached request as the table below). */
function useStaffSummary(viewer, properties, propertyId, version) {
  const [summary, setSummary] = useState(null);
  useEffect(() => {
    if (!viewer || !propertyId) return undefined;
    let cancelled = false;
    setSummary(null);
    listStaff(scopedProperties(viewer, properties))
      .then((people) => {
        if (cancelled) return;
        const here = people.filter((person) => isVisibleToViewer(viewer, person) && person.propertyIds.includes(propertyId));
        const active = here.filter((person) => person.status === STATUS.ACTIVE);
        const roles = new Set(
          active
            .map((person) => person.roleNameByProperty?.[propertyId] || person.roleName)
            .filter((name) => name && name !== "—"),
        );
        setSummary({
          total: here.length,
          active: active.length,
          invited: here.filter((person) => person.status === STATUS.INVITED).length,
          roles: roles.size,
        });
      })
      .catch(() => {
        // The table below shows the error and Retry; the tiles just stay empty.
        if (!cancelled) setSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [viewer, properties, propertyId, version]);
  return summary;
}

/**
 * Staff on Design System v2, laid out like Manage PG V2: page header for the
 * property you are managing, a summary card (New design System 238:305) with
 * head counts, then the shared Staff table (invite, filters, person drawer).
 * Behind VITE_STAFF_V2: replaces the old Staff screen on the same route (`user`).
 */
function StaffV2() {
  const navigate = useNavigate();
  const selectedId = useSelector((state) => state.login?.selectedHostel_Id);
  const { viewer, properties, propertiesStatus, propertiesError, reloadProperties } = useMyProfileViewer();
  // Same gate as the old Staff screen (SettingUserNew): no "User" read access, no staff list.
  const { canReadModule: canRead } = useHasPermission("User");
  const [version, setVersion] = useState(0);
  const onChanged = useCallback(() => setVersion((count) => count + 1), []);

  const property = useMemo(
    () => properties.find((item) => item.id === String(selectedId ?? "")) || (selectedId ? null : properties[0]) || null,
    [properties, selectedId],
  );
  const summary = useStaffSummary(viewer, properties, canRead ? property?.id : undefined, version);
  const place = property ? [property.area, property.city].filter(Boolean).join(", ") : "";
  const show = (value) => (summary ? value : "—");
  const goToRoles = () => navigate("../role");

  const stats = [
    ["Total staff", show(summary?.total), "at this property"],
    ["Active", show(summary?.active), "can sign in now"],
    ["Invites pending", show(summary?.invited), "waiting to accept"],
    ["Roles in use", show(summary?.roles), "across active staff"],
  ];

  return (
    // relative: keeps absolutely positioned helpers (sr-only text) inside the scrolling page.
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader
        title="Staff"
        description={
          property
            ? `${[property.name, place].filter(Boolean).join(" · ")} · people who work at the property you are managing now.`
            : "People who work at your property, their roles and what they can access."
        }
        actions={
          <DsButton onClick={goToRoles}>
            <DsIcon src={ShieldCheckIcon} size={16} />
            Roles &amp; permissions
          </DsButton>
        }
      />

      <div className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]">
        {!canRead && (
          <StateCard icon={LockClosedIcon} title="You don't have access to staff" message="Ask an admin to give your role Staff access." />
        )}

        {canRead && propertiesStatus === "loading" && (
          <DsCard className="flex w-full flex-col gap-[20px] px-[24px] py-[20px]" aria-busy="true">
            <Skeleton className="h-[44px] w-[320px] max-w-full" />
            <div className="grid grid-cols-2 gap-[12px] lg:grid-cols-4">
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-[76px] w-full" />
              ))}
            </div>
          </DsCard>
        )}

        {canRead && propertiesStatus === "error" && (
          <DsCard role="alert" className="flex flex-col items-center gap-[4px] px-[24px] py-[48px] text-center">
            <span className="text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
              Couldn&apos;t load your staff
            </span>
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{propertiesError}</span>
            <DsButton className="mt-[8px]" onClick={reloadProperties}>
              Retry
            </DsButton>
          </DsCard>
        )}

        {canRead && propertiesStatus === "ready" && !property && (
          <DsCard className="flex flex-col items-center gap-[8px] px-[24px] py-[48px] text-center">
            <span className="text-[color:var(--ds-text-placeholder)]">
              <DsIcon src={BuildingOfficeIcon} size={24} />
            </span>
            <span className="text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
              {properties.length ? "Pick a property first" : "No properties yet"}
            </span>
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
              {properties.length
                ? "Switch to one of your properties to see the people who work there."
                : "Add a property in Manage PG, then invite staff to it."}
            </span>
          </DsCard>
        )}

        {canRead && propertiesStatus === "ready" && property && viewer && (
          <>
            <DsCard className="flex w-full flex-col gap-[20px] px-[24px] py-[20px]">
              <div className="flex items-center gap-[14px]">
                <DsIconTile icon={UserGroupIcon} />
                <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                  <div className="flex min-w-0 flex-wrap items-center gap-[8px]">
                    <span className="truncate text-[18px] font-semibold leading-[26px] text-[color:var(--ds-text-default)]">
                      {property.name} team
                    </span>
                    {summary && (
                      <DsBadge size="xs" tone={summary.active ? "success" : "neutral"} dot={DsDot}>
                        {summary.active} active
                      </DsBadge>
                    )}
                  </div>
                  <p className="m-0 text-[12px] leading-[16px] text-[color:var(--ds-text-secondary)]">
                    Everyone who works here, the role they have at this property and what that role can open.
                  </p>
                </div>
              </div>
              <dl className="m-0 grid grid-cols-2 gap-[12px] lg:grid-cols-4">
                {stats.map(([label, value, caption]) => (
                  <DsStatTile key={label} label={label} value={value} caption={caption} />
                ))}
              </dl>
            </DsCard>

            <StaffTab
              key={property.id}
              viewer={viewer}
              properties={properties}
              propertyId={property.id}
              hidePropertyColumn
              hidePropertyFilter
              onChanged={onChanged}
            />
          </>
        )}
      </div>
    </DsRoot>
  );
}

export default withErrorBoundary(StaffV2);
