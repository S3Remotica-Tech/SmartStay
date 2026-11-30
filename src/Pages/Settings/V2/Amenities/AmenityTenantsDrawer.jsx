/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { UsersIcon } from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsDrawer,
  DsIcon,
  DsInfoNote,
  DsSearchField,
  DsTabs,
} from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import Checkbox from "../../../../Utils/Checkbox";
import Skeleton from "../../../../Utils/Skeleton";
import { countLabel, filterByName } from "../ListsCategories/lib/listUtils";
import { listErrorMessage } from "../ListsCategories/lib/listService";
import TenantPickRow from "./TenantPickRow";
import { assignTenants, getAmenityTenants, unassignTenants } from "./lib/amenityService";

const tenantsLabel = (count) => countLabel(count, "tenant", "tenants");

/** Why a tenant can't be picked on this tab, or "" when they can. */
const blockedReason = (tab, tenant) => {
  if (tenant.ending) return "Leaving soon, so it can't be changed now";
  if (tab === "unassigned" && !tenant.canAssign) return "Can't be given to this tenant yet";
  return "";
};

/**
 * Who has this amenity: "Not assigned" and "Assigned" tabs, search, pick
 * several tenants and assign / remove them in one go. Same server calls as the
 * old Assign Amenities window.
 */
function AmenityTenantsDrawer({ hostelId, amenity, onClose }) {
  const dispatch = useDispatch();
  const [tenants, setTenants] = useState({ assigned: [], unassigned: [] });
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const [tab, setTab] = useState("unassigned");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState([]); // tenant ids on the current tab
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const reload = useCallback(() => setLoadCount((count) => count + 1), []);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    getAmenityTenants(hostelId, amenity)
      .then((result) => {
        if (cancelled) return;
        setTenants(result);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(listErrorMessage(error, dispatch));
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [hostelId, amenity.id, loadCount]);

  const list = tenants[tab];
  const shown = useMemo(() => filterByName(list, query), [list, query]);
  const pickable = shown.filter((tenant) => !blockedReason(tab, tenant));
  const pickedTenants = list.filter((tenant) => picked.includes(tenant.id));
  const allPicked = pickable.length > 0 && pickable.every((tenant) => picked.includes(tenant.id));
  const somePicked = pickable.some((tenant) => picked.includes(tenant.id));

  const switchTab = (next) => {
    setTab(next);
    setPicked([]);
    setActionError("");
  };

  const toggle = (tenant) => {
    setActionError("");
    setPicked((prev) => (prev.includes(tenant.id) ? prev.filter((id) => id !== tenant.id) : [...prev, tenant.id]));
  };

  const toggleAll = () => {
    setActionError("");
    const ids = pickable.map((tenant) => tenant.id);
    setPicked((prev) => (allPicked ? prev.filter((id) => !ids.includes(id)) : [...new Set([...prev, ...ids])]));
  };

  const apply = async () => {
    const count = pickedTenants.length;
    setBusy(true);
    setActionError("");
    try {
      if (tab === "unassigned") await assignTenants(hostelId, amenity, pickedTenants);
      else await unassignTenants(hostelId, amenity, pickedTenants);
    } catch (error) {
      setActionError(listErrorMessage(error, dispatch));
      setBusy(false);
      return;
    }
    toast.success(
      tab === "unassigned"
        ? `${amenity.name} given to ${tenantsLabel(count)}`
        : `${amenity.name} removed from ${tenantsLabel(count)}`,
    );
    setPicked([]);
    setBusy(false);
    reload();
  };

  let body;
  if (status === "loading") {
    body = (
      <div className="flex flex-col gap-[12px]" aria-busy="true">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="flex items-center gap-[12px]">
            <Skeleton className="size-[36px]" rounded="rounded-full" />
            <Skeleton className="h-[16px] w-[180px]" />
          </div>
        ))}
      </div>
    );
  } else if (status === "error") {
    body = (
      <DsInfoNote tone="danger" title="Couldn't load tenants">
        <span className="flex flex-col items-start gap-[8px]">
          {loadError}
          <DsButton size="sm" onClick={reload}>
            Retry
          </DsButton>
        </span>
      </DsInfoNote>
    );
  } else {
    let emptyText = "";
    if (list.length === 0) {
      emptyText =
        tab === "unassigned"
          ? `Every tenant at this property already has ${amenity.name}.`
          : `No tenants have ${amenity.name} yet. Pick them on the Not assigned tab.`;
    } else if (shown.length === 0) {
      emptyText = `No tenants match "${query.trim()}".`;
    }

    body = (
      <>
        <DsSearchField
          value={query}
          onChange={setQuery}
          label="Search tenants"
          placeholder="Search by tenant name"
          className="w-full"
        />

        {actionError && (
          <DsInfoNote tone="danger" title={tab === "unassigned" ? "Couldn't assign" : "Couldn't remove"}>
            {actionError}
          </DsInfoNote>
        )}

        {emptyText ? (
          <div className="flex flex-col items-center gap-[8px] px-[16px] py-[32px] text-center">
            <span className="text-[color:var(--ds-text-placeholder)]">
              <DsIcon src={UsersIcon} size={24} />
            </span>
            <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{emptyText}</span>
          </div>
        ) : (
          <DsCard className="flex flex-col overflow-hidden p-0 shadow-none">
            <div className="flex items-center justify-between border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] px-[16px] py-[10px]">
              <Checkbox
                id="amenity-tenants-all"
                checked={allPicked}
                indeterminate={!allPicked && somePicked}
                disabled={pickable.length === 0 || busy}
                onChange={toggleAll}
                label={`Select all (${pickable.length})`}
              />
              {pickable.length < shown.length && (
                <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
                  {shown.length - pickable.length} can&apos;t be changed
                </span>
              )}
            </div>
            <ul className="m-0 list-none p-0">
              {shown.map((tenant) => (
                <TenantPickRow
                  key={tenant.id}
                  tenant={tenant}
                  checked={picked.includes(tenant.id)}
                  onToggle={toggle}
                  disabledReason={blockedReason(tab, tenant)}
                  locked={busy}
                />
              ))}
            </ul>
          </DsCard>
        )}
      </>
    );
  }

  const count = pickedTenants.length;
  return (
    <DsDrawer
      title={`Tenants with ${amenity.name}`}
      description="Pick tenants, then give them this amenity or take it away. Changes save straight away."
      onClose={() => !busy && onClose()}
      footer={
        <>
          <span className="flex-1 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]" aria-live="polite">
            {count > 0 ? `${tenantsLabel(count)} selected` : ""}
          </span>
          <DsButton size="md" onClick={onClose} disabled={busy}>
            Close
          </DsButton>
          {tab === "unassigned" ? (
            <DsButton size="md" variant="primary" onClick={apply} disabled={busy || count === 0}>
              {busy ? <ButtonSpinner label="Assigning..." /> : count > 0 ? `Assign to ${tenantsLabel(count)}` : "Assign"}
            </DsButton>
          ) : (
            <DsButton size="md" variant="danger" onClick={apply} disabled={busy || count === 0}>
              {busy ? <ButtonSpinner label="Removing..." /> : count > 0 ? `Remove from ${tenantsLabel(count)}` : "Remove"}
            </DsButton>
          )}
        </>
      }
    >
      <DsTabs
        items={[
          { key: "unassigned", label: "Not assigned", count: status === "ready" ? tenants.unassigned.length : undefined },
          { key: "assigned", label: "Assigned", count: status === "ready" ? tenants.assigned.length : undefined },
        ]}
        value={tab}
        onChange={switchTab}
      />
      {body}
    </DsDrawer>
  );
}

AmenityTenantsDrawer.propTypes = {
  hostelId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  amenity: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
  }).isRequired,
  onClose: PropTypes.func.isRequired,
};

export default AmenityTenantsDrawer;
