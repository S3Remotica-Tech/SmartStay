/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  BuildingOfficeIcon,
  LockClosedIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import {
  DsButton,
  DsDialog,
  DsIcon,
  DsInfoNote,
  DsPageHeader,
  DsRoot,
  DsSearchField,
} from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import { buildAmenityPayload } from "../../../AmenitiesFile/amenityPlanUtils";
import LoadingRows from "../ListsCategories/LoadingRows";
import NoMatches from "../ListsCategories/NoMatches";
import StarterChips from "../ListsCategories/StarterChips";
import StateCard from "../ListsCategories/StateCard";
import useListLoader from "../ListsCategories/hooks/useListLoader";
import { countLabel, filterByName, unusedNames } from "../ListsCategories/lib/listUtils";
import { listErrorMessage } from "../ListsCategories/lib/listService";
import AmenityCard from "./AmenityCard";
import AmenityDrawer from "./AmenityDrawer";
import AmenityTenantsDrawer from "./AmenityTenantsDrawer";
import {
  addAmenity,
  deleteAmenity,
  duplicateAmenity,
  getAmenities,
  sanitizeAmenityName,
  setAmenityProRate,
  updateAmenity,
} from "./lib/amenityService";

// Letters and spaces only (the amenity name rule).
const STARTERS = ["Laundry", "Food", "Wifi", "Housekeeping", "Gym", "Parking", "Hot water", "Air conditioning"];
const STILL_ASSIGNED = "Some tenants still have this amenity, so it can't be deleted. Remove it from them first.";
// The old screen showed Duplicate only in development builds; kept the same.
const ALLOW_DUPLICATE = import.meta.env.MODE === "development";

/**
 * Settings → Lists & categories → Amenities on Design System v2, behind
 * VITE_AMENITIES_V2. Same actions as the old screen: list, add / edit with
 * pricing plans, prorate switch, duplicate, delete, and giving an amenity to
 * tenants (now a drawer with tabs, search and bulk assign / remove).
 */
function AmenitiesV2() {
  const dispatch = useDispatch();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const {
    canReadModule: canRead,
    canWriteModule: canWrite,
    canUpdateModule: canUpdate,
    canDeleteModule: canDelete,
  } = useHasPermission("Amenities");

  const { items: amenities, status, loadError, reload, refresh } = useListLoader(getAmenities, hostelId, canRead);
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(null); // { amenity?, initialName? }
  const [tenantsFor, setTenantsFor] = useState(null); // amenity
  const [deleting, setDeleting] = useState(null); // { amenity, busy, error, assigned }
  const [proRatePending, setProRatePending] = useState({}); // { [id]: value } while saving

  // A switched property closes everything that belongs to the old one.
  useEffect(() => {
    setEditor(null);
    setTenantsFor(null);
    setDeleting(null);
    setQuery("");
    setProRatePending({});
  }, [hostelId]);

  const shown = useMemo(() => filterByName(amenities, query), [amenities, query]);
  const starters = useMemo(() => unusedNames(STARTERS, amenities), [amenities]);

  const saveAmenity = async (values) => {
    const savedFor = hostelId;
    const editing = editor?.amenity;
    const payload = buildAmenityPayload({
      amenityName: values.name,
      description: values.description,
      plans: values.plans,
      proRate: values.proRate,
      legacyAmount: Number(editing?.raw.amenityAmount) || 0,
    });
    try {
      if (editing) await updateAmenity(savedFor, editing, payload);
      else await addAmenity(savedFor, payload);
    } catch (error) {
      return listErrorMessage(error, dispatch);
    }
    toast.success(editing ? `Saved "${values.name}"` : `Added "${values.name}"`);
    await refresh(savedFor);
    return true;
  };

  const changeProRate = async (amenity, value) => {
    const savedFor = hostelId;
    setProRatePending((prev) => ({ ...prev, [amenity.id]: value }));
    try {
      await setAmenityProRate(savedFor, amenity, value);
      toast.success(`Prorating turned ${value ? "on" : "off"} for "${amenity.name}"`);
      await refresh(savedFor);
    } catch (error) {
      toast.error(listErrorMessage(error, dispatch));
    }
    setProRatePending((prev) => {
      const next = { ...prev };
      delete next[amenity.id];
      return next;
    });
  };

  const duplicate = async (amenity) => {
    const savedFor = hostelId;
    try {
      await duplicateAmenity(savedFor, amenity);
    } catch (error) {
      toast.error(listErrorMessage(error, dispatch));
      return;
    }
    toast.success(`Added "${amenity.name} Copy"`);
    await refresh(savedFor);
  };

  const confirmDelete = async () => {
    const { amenity } = deleting;
    const savedFor = hostelId;
    setDeleting({ amenity, busy: true, error: "", assigned: false });
    try {
      await deleteAmenity(savedFor, amenity);
    } catch (error) {
      const data = error?.response?.data;
      // 400 = still given to tenants (the old screen's "assigned" message).
      const assigned = error?.response?.status === 400;
      let message = listErrorMessage(error, dispatch);
      if (assigned && !(typeof data === "string" && data.trim())) message = STILL_ASSIGNED;
      setDeleting({ amenity, busy: false, error: message, assigned });
      return;
    }
    setDeleting(null);
    toast.success(`Deleted "${amenity.name}"`);
    await refresh(savedFor);
  };

  const openAdd = (initialName = "") => setEditor({ initialName });

  const addButton = canWrite && hostelId && canRead && status === "ready" && amenities.length > 0 && (
    <DsButton variant="primary" size="md" onClick={() => openAdd()}>
      <DsIcon src={PlusIcon} size={16} />
      Add amenity
    </DsButton>
  );

  let body;
  if (!hostelId) {
    body = (
      <StateCard
        icon={BuildingOfficeIcon}
        title="Pick a property"
        message="Switch to a property to see and manage its amenities."
      />
    );
  } else if (!canRead) {
    body = (
      <StateCard
        icon={LockClosedIcon}
        title="You don't have access to amenities"
        message="Ask an admin to give your role Amenities access."
      />
    );
  } else if (status === "loading") {
    body = <LoadingRows />;
  } else if (status === "error") {
    body = (
      <StateCard
        alert
        icon={SparklesIcon}
        title="Couldn't load amenities"
        message={loadError}
        action={<DsButton onClick={reload}>Retry</DsButton>}
      />
    );
  } else if (amenities.length === 0) {
    body = (
      <StateCard
        icon={SparklesIcon}
        title="No amenities yet"
        message={
          canWrite
            ? "Amenities are extras tenants pay for on top of rent, like laundry or food. Give each one a price, then pick it at check-in. Start with a common one or add your own."
            : "No amenities have been added for this property yet. Ask an admin to add them."
        }
        action={
          canWrite && (
            <DsButton variant="primary" size="md" onClick={() => openAdd()}>
              <DsIcon src={PlusIcon} size={16} />
              Add your own
            </DsButton>
          )
        }
      >
        {canWrite && <StarterChips names={starters} onPick={openAdd} />}
      </StateCard>
    );
  } else {
    body = (
      <>
        <div className="flex flex-col gap-[8px] sm:flex-row sm:items-center sm:justify-between">
          <DsSearchField
            value={query}
            onChange={setQuery}
            label="Search amenities"
            placeholder="Search amenities"
            className="w-full sm:max-w-[360px]"
          />
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
            {countLabel(amenities.length, "amenity", "amenities")}
          </span>
        </div>

        {shown.length > 0 ? (
          <ul className="m-0 grid list-none grid-cols-1 gap-[12px] p-0 xl:grid-cols-2">
            {shown.map((amenity) => (
              <AmenityCard
                key={amenity.id}
                amenity={amenity}
                canWrite={canWrite}
                canUpdate={canUpdate}
                canDelete={canDelete}
                allowDuplicate={ALLOW_DUPLICATE}
                proRate={proRatePending[amenity.id] ?? amenity.proRate}
                proRateBusy={amenity.id in proRatePending}
                onProRateChange={(value) => changeProRate(amenity, value)}
                onTenants={() => setTenantsFor(amenity)}
                onEdit={() => setEditor({ amenity })}
                onDuplicate={() => duplicate(amenity)}
                onDelete={() => setDeleting({ amenity, busy: false, error: "", assigned: false })}
              />
            ))}
          </ul>
        ) : (
          <NoMatches
            query={query}
            noun="amenity"
            onClear={() => setQuery("")}
            onAdd={canWrite ? (typed) => openAdd(sanitizeAmenityName(typed)) : undefined}
          />
        )}

        {!canWrite && !canUpdate && !canDelete && (
          <p className="m-0 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            You can view these amenities. Only roles with Amenities add, edit or delete access can change them.
          </p>
        )}
      </>
    );
  }

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader
        title="Amenities"
        description="Extras tenants pay for on top of rent. Set the price plans here, then give them to tenants."
        actions={addButton || null}
      />
      <div className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]">{body}</div>

      {editor && (
        <AmenityDrawer
          key={editor.amenity?.id || "new"}
          amenity={editor.amenity}
          initialName={editor.initialName}
          takenNames={amenities.filter((amenity) => amenity.id !== editor.amenity?.id).map((amenity) => amenity.name)}
          onSave={saveAmenity}
          onClose={() => setEditor(null)}
        />
      )}

      {tenantsFor && (
        <AmenityTenantsDrawer hostelId={hostelId} amenity={tenantsFor} onClose={() => setTenantsFor(null)} />
      )}

      {deleting && (
        <DsDialog
          title={`Delete "${deleting.amenity.name}"?`}
          description="It's removed from this property's amenities and can't be picked for tenants any more. This can't be undone."
          icon={TrashIcon}
          tone="danger"
          danger
          confirmLabel="Delete amenity"
          busy={deleting.busy}
          onConfirm={confirmDelete}
          onClose={() => !deleting.busy && setDeleting(null)}
        >
          {deleting.error && (
            <DsInfoNote tone="danger" title="Couldn't delete">
              <span className="flex flex-col items-start gap-[8px]">
                {deleting.error}
                {deleting.assigned && canWrite && (
                  <DsButton
                    size="sm"
                    onClick={() => {
                      setTenantsFor(deleting.amenity);
                      setDeleting(null);
                    }}
                  >
                    See tenants with it
                  </DsButton>
                )}
              </span>
            </DsInfoNote>
          )}
        </DsDialog>
      )}
    </DsRoot>
  );
}

export default withErrorBoundary(AmenitiesV2);
