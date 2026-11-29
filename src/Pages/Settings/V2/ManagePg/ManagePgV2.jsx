import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { BuildingOfficeIcon, PlusIcon } from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsIcon,
  DsInfoNote,
  DsPageHeader,
  DsRoot,
  DsTabs,
} from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import Skeleton from "../../../../Utils/Skeleton";
import AddPropertyFlow from "./AddPropertyFlow";
import StaffTab from "../MyProfile/tabs/StaffTab";
import useMyProfileViewer from "../MyProfile/hooks/useMyProfileViewer";
import { canAddProperty } from "../MyProfile/lib/myProfilePermissions";
import OverviewTab from "./tabs/OverviewTab";
import OtherPropertiesTab from "./tabs/OtherPropertiesTab";
import GalleryTab from "./gallery/GalleryTab";
import DocumentsTab from "./documents/DocumentsTab";
import useManagedProperty from "./hooks/useManagedProperty";
import { SHOW_DUMMY_DATA } from "./lib/managePgService";

// StaffTab reports team changes for My profile's tab counts; nothing to update here.
const noop = () => {};

/**
 * Manage PG on Design System v2 (Figma "New design System" 204:9037 …
 * 204:10411), behind VITE_MANAGE_PG_V2. Shows the property the app is
 * switched to: Overview (hero + setup details), Gallery, Staff, Documents and
 * Other properties. Edit rights follow the old screen (Admin only); the
 * server must enforce them.
 */
function ManagePgV2() {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState("overview");
  const [showAddPg, setShowAddPg] = useState(false);
  const { viewer, properties, propertiesStatus, propertiesError, reloadProperties } = useMyProfileViewer();
  const { property, extras, extrasStatus, extrasError, reloadExtras, patchExtras, stats } =
    useManagedProperty(properties);
  const subscriptionActive = useSelector((state) => state.UsersList?.hotelDetailsinPg?.isSubscriptionActive);
  const isAdmin = canAddProperty(viewer);

  // The new-property form (onboarding module) created the property: refresh the list.
  const onPropertyCreated = () => {
    toast.success("Property added");
    dispatch({ type: "HOSTELLIST" });
    setShowAddPg(false);
  };

  const place = property ? [property.area, property.city].filter(Boolean).join(", ") : "";
  const otherCount = property ? properties.filter((item) => item.id !== property.id).length : properties.length;
  const ready = propertiesStatus === "ready" && Boolean(property);
  const showPropertyState = activeTab !== "properties";

  const tabs = [
    { key: "overview", label: "Overview" },
    {
      key: "gallery",
      label: "Gallery",
      count: property ? property.photos.length + (property.logo ? 1 : 0) : undefined,
    },
    { key: "staff", label: "Staff" },
    // No documents API yet: the tab (dummy files) is development-only.
    ...(SHOW_DUMMY_DATA ? [{ key: "documents", label: "Documents" }] : []),
    {
      key: "properties",
      label: "Other properties",
      count: propertiesStatus === "ready" ? otherCount : undefined,
    },
  ];

  return (
    // relative: keeps absolutely positioned helpers (sr-only text) inside the scrolling page, so
    // they can't stretch the document and add a second scrollbar behind it.
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader
        title="Manage PG"
        description={
          property
            ? `${[property.name, place].filter(Boolean).join(" · ")} · the property you are managing now.`
            : "Your property's details, photos, staff and documents."
        }
        actions={
          isAdmin && (
            <DsButton variant="primary" onClick={() => setShowAddPg(true)}>
              <DsIcon src={PlusIcon} size={16} />
              Add property
            </DsButton>
          )
        }
        tabs={<DsTabs items={tabs} value={activeTab} onChange={setActiveTab} />}
        stickyTabs
      />

      <div
        role="tabpanel"
        id={`ds-tabpanel-${activeTab}`}
        aria-labelledby={`ds-tab-${activeTab}`}
        className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]"
      >
        {showPropertyState && propertiesStatus === "loading" && (
          <DsCard className="flex w-full flex-col overflow-hidden" aria-busy="true">
            <Skeleton className="h-[248px] w-full" rounded="rounded-none" />
            <div className="flex flex-wrap gap-[24px] px-[24px] py-[16px]">
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-[40px] w-[160px]" />
              ))}
            </div>
          </DsCard>
        )}

        {showPropertyState && propertiesStatus === "error" && (
          <DsCard role="alert" className="flex flex-col items-center gap-[4px] px-[24px] py-[48px] text-center">
            <span className="text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
              Couldn&apos;t load this property
            </span>
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{propertiesError}</span>
            <DsButton className="mt-[8px]" onClick={reloadProperties}>
              Retry
            </DsButton>
          </DsCard>
        )}

        {showPropertyState && propertiesStatus === "ready" && !property && (
          <DsCard className="flex flex-col items-center gap-[8px] px-[24px] py-[48px] text-center">
            <span className="text-[color:var(--ds-text-placeholder)]">
              <DsIcon src={BuildingOfficeIcon} size={24} />
            </span>
            <span className="text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
              {properties.length ? "Pick a property to manage" : "No properties yet"}
            </span>
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
              {properties.length
                ? "Switch to one of your properties to see its details here."
                : "Add your first property to manage its details, photos and staff."}
            </span>
            {properties.length > 0 && (
              <DsButton className="mt-[4px]" onClick={() => setActiveTab("properties")}>
                See your properties
              </DsButton>
            )}
            {properties.length === 0 && isAdmin && (
              <DsButton className="mt-[4px]" variant="primary" onClick={() => setShowAddPg(true)}>
                Add property
              </DsButton>
            )}
          </DsCard>
        )}

        {activeTab === "overview" && ready && (
          <OverviewTab
            property={property}
            extras={extras}
            extrasStatus={extrasStatus}
            extrasError={extrasError}
            onRetryExtras={reloadExtras}
            onExtrasSaved={patchExtras}
            active={typeof subscriptionActive === "boolean" ? subscriptionActive : null}
            activeTenants={stats?.activeTenants ?? null}
            canEdit={isAdmin}
            onSwitch={() => setActiveTab("properties")}
          />
        )}

        {activeTab === "gallery" && ready && <GalleryTab key={property.id} property={property} canEdit={isAdmin} />}

        {activeTab === "staff" && ready && (
          <>
            <DsInfoNote title="Staff for this property only">
              Roles and access are shared with My profile → Managed users. Changes here apply only to{" "}
              {property.name}.
            </DsInfoNote>
            <StaffTab
              key={property.id}
              viewer={viewer}
              properties={properties}
              propertyId={property.id}
              hidePropertyColumn
              hidePropertyFilter
              onChanged={noop}
            />
          </>
        )}

        {SHOW_DUMMY_DATA && activeTab === "documents" && ready && (
          <DocumentsTab key={property.id} propertyId={property.id} canEdit={isAdmin} />
        )}

        {activeTab === "properties" && (
          <OtherPropertiesTab
            properties={properties}
            currentId={property?.id}
            currentName={property?.name}
            status={propertiesStatus}
            error={propertiesError}
            onRetry={reloadProperties}
            canAdd={isAdmin}
            onAdd={() => setShowAddPg(true)}
          />
        )}
      </div>

      {showAddPg && <AddPropertyFlow onClose={() => setShowAddPg(false)} onCreated={onPropertyCreated} />}
    </DsRoot>
  );
}

export default withErrorBoundary(ManagePgV2);
