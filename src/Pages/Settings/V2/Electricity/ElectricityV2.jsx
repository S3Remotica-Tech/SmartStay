/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowRightIcon,
  BoltIcon,
  BuildingOfficeIcon,
  LockClosedIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import {
  DsBadge,
  DsButton,
  DsCard,
  DsDescriptionItem,
  DsIcon,
  DsInfoNote,
  DsPageHeader,
  DsRoot,
  DsSectionHeader,
  DsSettingRow,
  DsTextLink,
} from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import Skeleton from "../../../../Utils/Skeleton";
import EditElectricityDrawer from "./EditElectricityDrawer";
import SampleBill from "./SampleBill";
import { FLAT_MODES, METHODS, METHOD_OPTIONS, formatRupees, isMeterMethod, methodOption } from "./lib/electricityRule";
import { electricityErrorMessage, getElectricityRule, saveElectricityRule } from "./lib/electricityService";

const CARD = "flex w-full min-w-0 flex-col gap-[16px] px-[24px] py-[20px]";

/** Centered message card for the empty / error / no-access states. */
function StateCard({ icon, title, message, action, alert = false }) {
  return (
    <DsCard
      role={alert ? "alert" : undefined}
      className="flex flex-col items-center gap-[8px] px-[24px] py-[48px] text-center"
    >
      <span className="flex size-[48px] items-center justify-center rounded-full bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]">
        <DsIcon src={icon} size={24} />
      </span>
      <span className="mt-[4px] text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
        {title}
      </span>
      <span className="max-w-[440px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{message}</span>
      {action && <div className="mt-[8px]">{action}</div>}
    </DsCard>
  );
}

StateCard.propTypes = {
  icon: PropTypes.elementType.isRequired,
  title: PropTypes.node.isRequired,
  message: PropTypes.node.isRequired,
  action: PropTypes.node,
  alert: PropTypes.bool,
};

function LoadingState() {
  return (
    <div className="grid w-full grid-cols-1 gap-[12px] lg:grid-cols-[minmax(0,1fr)_360px]" aria-busy="true">
      <DsCard className={CARD}>
        <Skeleton className="h-[20px] w-[180px]" />
        <Skeleton className="h-[14px] w-[60%]" />
        <Skeleton className="h-[72px] w-full" />
        {[0, 1].map((key) => (
          <div key={key} className="flex items-center gap-[16px] px-[8px]">
            <Skeleton className="h-[14px] w-[120px]" />
            <Skeleton className="h-[16px] w-[40%]" />
          </div>
        ))}
      </DsCard>
      <DsCard className={CARD}>
        <Skeleton className="h-[20px] w-[120px]" />
        <Skeleton className="h-[16px] w-full" />
        <Skeleton className="h-[16px] w-full" />
        <Skeleton className="h-[24px] w-full" />
      </DsCard>
    </div>
  );
}

/** Read-only rows describing the saved rule. */
function RuleDetails({ rule }) {
  const option = methodOption(rule.method);
  const fixed = rule.method === METHODS.FLAT && rule.flatMode === FLAT_MODES.FIXED;
  return (
    <>
      <div className="flex items-start gap-[12px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary-subtle)] px-[16px] py-[14px]">
        <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-primary)]">
          <DsIcon src={option.icon} size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <span className="flex flex-wrap items-center gap-[8px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
            {option.title}
            <DsBadge tone="success">In use</DsBadge>
          </span>
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{option.description}</span>
        </div>
      </div>
      <dl className="m-0 flex flex-col">
        <DsDescriptionItem
          label="Billed from"
          value={isMeterMethod(rule.method) ? `${rule.method === METHODS.ROOM ? "Room" : "Property"} meter readings` : "Rent"}
        />
        {isMeterMethod(rule.method) && (
          <DsDescriptionItem
            label="Cost per unit"
            value={rule.costPerUnit ? `${formatRupees(rule.costPerUnit)} / unit` : ""}
          />
        )}
        {rule.method === METHODS.FLAT && (
          <DsDescriptionItem label="Flat rate type" value={fixed ? "Fixed monthly charge" : "Included in rent"} />
        )}
        {fixed && (
          <DsDescriptionItem
            label="Monthly charge"
            value={rule.flatCharge ? `${formatRupees(rule.flatCharge)} / month` : ""}
          />
        )}
      </dl>
    </>
  );
}

RuleDetails.propTypes = { rule: PropTypes.object.isRequired };

/**
 * Settings → PG configuration → Electricity on Design System v2, behind
 * VITE_ELECTRICITY_V2 (the old screen had a view page + a separate edit
 * page; here editing is a drawer). States: no property, no access, loading,
 * load error, not set up, set up (read-only without update permission).
 * `startEditing`: opened from the old /electricity-rule route.
 */
function ElectricityV2({ startEditing = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const { canReadModule: canRead, canUpdateModule: canUpdate } = useHasPermission("Electricity");

  const [rule, setRule] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const [editing, setEditing] = useState(false);
  const reload = useCallback(() => setLoadCount((count) => count + 1), []);

  useEffect(() => {
    if (!hostelId || !canRead) return undefined;
    let cancelled = false;
    setStatus("loading");
    getElectricityRule(dispatch, hostelId)
      .then((data) => {
        if (cancelled) return;
        setRule(data);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(electricityErrorMessage(error, dispatch));
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [hostelId, canRead, loadCount]);

  // A switched property closes an open drawer: its values belong to the old one.
  useEffect(() => {
    setEditing(false);
  }, [hostelId]);

  // /electricity-rule opens the editor once the rule has loaded.
  useEffect(() => {
    if (startEditing && status === "ready" && canUpdate) setEditing(true);
  }, [startEditing, status, canUpdate]);

  const settingsPath = (tab) => (hostelId ? `/settings/${hostelId}/${tab}` : `/settings/${tab}`);

  const closeEditor = () => {
    setEditing(false);
    if (startEditing) navigate(settingsPath("electricity"), { replace: true });
  };

  const save = async (values) => {
    try {
      await saveElectricityRule(dispatch, hostelId, values);
      setRule({ ...values });
      toast.success(rule?.method ? "Electricity rule updated" : "Electricity rule set up");
      return true;
    } catch (error) {
      return electricityErrorMessage(error, dispatch);
    }
  };

  const configured = status === "ready" && Boolean(rule?.method);
  const openEditor = () => setEditing(true);

  const editButton = (
    <DsButton
      onClick={openEditor}
      disabled={!canUpdate}
      title={canUpdate ? undefined : "You don't have permission to change this"}
      aria-label="Edit electricity rule"
    >
      <DsIcon src={PencilSquareIcon} size={16} />
      Edit
    </DsButton>
  );

  let body;
  if (!hostelId) {
    body = (
      <StateCard
        icon={BuildingOfficeIcon}
        title="Pick a property"
        message="Switch to a property to see and change how its electricity is charged."
      />
    );
  } else if (!canRead) {
    body = (
      <StateCard
        icon={LockClosedIcon}
        title="You don't have access to electricity settings"
        message="Ask an admin to give your role Electricity access."
      />
    );
  } else if (status === "loading") {
    body = <LoadingState />;
  } else if (status === "error") {
    body = (
      <StateCard
        alert
        icon={BoltIcon}
        title="Couldn't load the electricity rule"
        message={loadError}
        action={<DsButton onClick={reload}>Retry</DsButton>}
      />
    );
  } else if (!configured) {
    body = (
      <StateCard
        icon={BoltIcon}
        title="Electricity rule not set up"
        message={
          canUpdate
            ? "Choose how tenants pay for electricity: by room meter, by property meter, or a flat rate."
            : "No rule has been set for this property yet. Ask an admin to set one up."
        }
        action={
          canUpdate && (
            <DsButton variant="primary" size="md" onClick={openEditor}>
              Set up rule
            </DsButton>
          )
        }
      />
    );
  } else {
    body = (
      <div className="grid w-full grid-cols-1 items-start gap-[12px] lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-[12px]">
          <DsCard className={CARD}>
            <DsSectionHeader
              title="Calculation method"
              description="How electricity charges are worked out on tenants' bills."
              action={editButton}
              divider
            />
            <RuleDetails rule={rule} />
            {!canUpdate && (
              <p className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
                You can view this rule. Only roles with Electricity edit access can change it.
              </p>
            )}
          </DsCard>

          <DsCard className={CARD}>
            <DsSectionHeader
              title="Available methods"
              description="Every property uses one of these. Change it with Edit."
              divider
            />
            <div className="flex flex-col">
              {METHOD_OPTIONS.map((option, index) => {
                const current = option.value === rule.method;
                return (
                  <DsSettingRow
                    key={option.value}
                    icon={option.icon}
                    title={option.title}
                    description={option.description}
                    muted={!current}
                    last={index === METHOD_OPTIONS.length - 1}
                    trailing={current ? <DsBadge tone="primary">Current</DsBadge> : null}
                  />
                );
              })}
            </div>
          </DsCard>
        </div>

        <div className="flex min-w-0 flex-col gap-[12px]">
          <DsCard className={CARD}>
            <DsSectionHeader title="Sample bill" description="What a month's bill looks like with this rule." />
            <SampleBill values={rule} />
          </DsCard>
          {isMeterMethod(rule.method) && (
            <DsInfoNote title="Meter readings are needed">
              Tenants are billed from the readings you add in Electricity.{" "}
              <DsTextLink onClick={() => navigate(hostelId ? `/electricity/${hostelId}` : "/electricity")}>
                Go to Electricity
                <DsIcon src={ArrowRightIcon} size={16} />
              </DsTextLink>
            </DsInfoNote>
          )}
        </div>
      </div>
    );
  }

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader title="Electricity" description="How electricity is charged to tenants of this property." />
      <div className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]">{body}</div>

      {editing && (
        <EditElectricityDrawer key={hostelId} rule={rule} onSave={save} onClose={closeEditor} />
      )}
    </DsRoot>
  );
}

ElectricityV2.propTypes = {
  startEditing: PropTypes.bool,
};

export default withErrorBoundary(ElectricityV2);
