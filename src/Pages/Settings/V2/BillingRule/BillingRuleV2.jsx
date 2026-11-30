/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  BanknotesIcon,
  BuildingOfficeIcon,
  CalendarDaysIcon,
  ClockIcon,
  LockClosedIcon,
  MoonIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
import {
  DsBadge,
  DsButton,
  DsCard,
  DsIcon,
  DsPageHeader,
  DsRoot,
  DsSectionHeader,
  DsTabs,
} from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import FormComingSoon from "../../../../Utils/FormComingSoon";
import Skeleton from "../../../../Utils/Skeleton";
import BillingRuleEditor from "./BillingRuleEditor";
import { GlanceCard, RuleRow, StateCard } from "./BillingRuleParts";
import {
  METHODS,
  METHOD_OPTIONS,
  SECTIONS,
  dueHelp,
  endDayFor,
  endDayLabel,
  graceHelp,
  methodOption,
  modelOption,
  noticeHelp,
  ordinal,
  plural,
  reminderHelp,
} from "./lib/billingRule";
import { billingRuleErrorMessage, getBillingRule } from "./lib/billingRuleService";

const CARD = "flex w-full min-w-0 flex-col gap-[12px] px-[20px] py-[20px] lg:px-[24px]";
const TYPES = { LONG: "long-stay", SHORT: "short-stay" };
const TAB_ITEMS = [
  { key: TYPES.LONG, label: "Long stay recurring" },
  { key: TYPES.SHORT, label: "Short stay recurring" },
];
const EDIT_SECTIONS = Object.values(SECTIONS);

function LoadingState() {
  return (
    <div className="flex w-full flex-col gap-[12px]" aria-busy="true">
      <DsCard className={CARD}>
        <Skeleton className="h-[20px] w-[240px]" />
        <div className="grid grid-cols-2 gap-[12px] md:grid-cols-4">
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-[64px] w-full" />
          ))}
        </div>
      </DsCard>
      <div className="grid w-full grid-cols-1 gap-[12px] lg:grid-cols-[minmax(0,1fr)_384px]">
        <DsCard className={CARD}>
          {[0, 1, 2, 3].map((key) => (
            <Skeleton key={key} className="h-[16px] w-full" />
          ))}
        </DsCard>
        <DsCard className={CARD}>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-[24px] w-full" />
          ))}
        </DsCard>
      </div>
    </div>
  );
}

/** One figure in the summary banner. */
function StatTile({ icon, label, value }) {
  return (
    <div className="flex min-w-0 flex-col gap-[6px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-[14px] py-[12px]">
      <span className="flex items-center gap-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
        <DsIcon src={icon} size={16} />
        {label}
      </span>
      <span className="text-[15px] font-semibold leading-[22px] text-[color:var(--ds-text-default)]">{value}</span>
    </div>
  );
}

StatTile.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.node.isRequired,
  value: PropTypes.node.isRequired,
};

/** Read-only long stay rule: summary, one card per edit screen, and the month timeline. */
function LongStayOverview({ rule, canUpdate, canModifyBilling, onEdit }) {
  const fixed = rule.method === METHODS.FIXED;
  const method = methodOption(rule.method);
  const model = modelOption(rule.model);
  const period = fixed
    ? rule.startDay
      ? `${ordinal(rule.startDay)} to ${ordinal(endDayFor(rule.startDay))}`
      : "Not set"
    : "From each tenant's join date";
  let billCreated = "On each tenant's join date";
  if (fixed) {
    if (!rule.startDay) billCreated = "Not set";
    else billCreated = `On the ${ordinal(rule.model === "postpaid" ? endDayFor(rule.startDay) : rule.startDay)}`;
  }

  const editButton = (section, label, disabled = false, hint) =>
    canUpdate && (
      <DsButton
        onClick={() => onEdit(section)}
        disabled={disabled}
        title={disabled ? hint : undefined}
        aria-label={label}
      >
        <DsIcon src={disabled ? LockClosedIcon : PencilSquareIcon} size={16} />
        Edit
      </DsButton>
    );

  return (
    <div className="flex w-full flex-col gap-[12px]">
      <DsCard className="flex w-full min-w-0 flex-col gap-[16px] bg-[var(--ds-bg-primary-subtle)] px-[20px] py-[20px] lg:px-[24px]">
        <div className="flex flex-wrap items-center gap-[8px]">
          <span className="text-[18px] font-semibold leading-[26px] text-[color:var(--ds-text-default)]">
            {method.title}, {fixed ? model.title.toLowerCase() : "prepaid"}
          </span>
          <DsBadge tone="success">Active</DsBadge>
          {!canUpdate && <DsBadge tone="neutral">View only</DsBadge>}
        </div>
        <p className="-mt-[8px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{method.detail}</p>
        <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-4">
          <StatTile icon={CalendarDaysIcon} label="Billing period" value={period} />
          <StatTile icon={BanknotesIcon} label="Bill created" value={billCreated} />
          <StatTile
            icon={ClockIcon}
            label="Payment due"
            value={rule.dueDays ? `Within ${plural(rule.dueDays, "day")}` : "Not set"}
          />
          <StatTile
            icon={MoonIcon}
            label="Notice period"
            value={rule.noticeDays ? plural(rule.noticeDays, "day") : "Not set"}
          />
        </div>
      </DsCard>

      <div className="grid w-full grid-cols-1 items-start gap-[12px] lg:grid-cols-[minmax(0,1fr)_384px]">
        <div className="flex min-w-0 flex-col gap-[12px]">
          <DsCard className={CARD}>
            <DsSectionHeader
              title="Billing cycle"
              description="The billing method, the days a billing period covers and when the bill is created."
              action={editButton(
                SECTIONS.CYCLE,
                "Edit billing cycle",
                !canModifyBilling,
                "The billing cycle is locked for this property",
              )}
              divider
            />
            <div className="grid grid-cols-1 gap-[8px] md:grid-cols-2">
              {METHOD_OPTIONS.map((option) => {
                const current = option.value === rule.method;
                return (
                  <div
                    key={option.value}
                    className={`flex flex-col gap-[4px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid px-[14px] py-[12px] ${
                      current
                        ? "border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary-subtle)]"
                        : "border-[color:var(--ds-border-default)] opacity-[0.7]"
                    }`}
                  >
                    <span className="flex flex-wrap items-center gap-[8px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
                      {option.title}
                      {current && <DsBadge size="xs" tone="primary">In use</DsBadge>}
                    </span>
                    <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
                      {option.description}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-col">
              {fixed && (
                <>
                  <RuleRow
                    label="Billing start day"
                    value={rule.startDay ? `${ordinal(rule.startDay)} of every month` : ""}
                    help="Every tenant's billing period starts on this day."
                  />
                  <RuleRow
                    label="Billing end day"
                    value={endDayLabel(rule.startDay)}
                    help="Worked out from the start day."
                  />
                </>
              )}
              <RuleRow label="Bill schedule" value={fixed ? model.title : "Prepaid"} help={model.description} last />
            </div>
            {!canModifyBilling && canUpdate && (
              <span className="flex items-center gap-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
                <DsIcon src={LockClosedIcon} size={16} />
                The billing cycle is locked for this property. The other settings can still be changed.
              </span>
            )}
          </DsCard>

          {fixed && (
            <DsCard className={CARD}>
              <DsSectionHeader
                title="Full-rent grace period"
                description="How long new tenants can join and still pay the full month's rent."
                action={editButton(SECTIONS.GRACE, "Edit full-rent grace period")}
                divider
              />
              <RuleRow
                label="Grace period"
                value={rule.graceDays ? plural(rule.graceDays, "day") : "No grace period"}
                help={graceHelp(rule)}
                last
              />
            </DsCard>
          )}

          <DsCard className={CARD}>
            <DsSectionHeader
              title="Payments & leaving"
              description="When rent is due, when reminders go out and how much notice tenants give."
              action={editButton(SECTIONS.PAYMENTS, "Edit payments and leaving")}
              divider
            />
            <div className="flex flex-col">
              <RuleRow
                label="Due within"
                value={rule.dueDays ? plural(rule.dueDays, "day") : ""}
                help={dueHelp(rule)}
              />
              <RuleRow
                label="Payment reminders"
                value={
                  rule.reminderDays.length
                    ? rule.reminderDays.map((day) => plural(day, "day")).join(", ") + " before due"
                    : "Off"
                }
                help={reminderHelp(rule)}
              />
              <RuleRow
                label="Notice period"
                value={rule.noticeDays ? plural(rule.noticeDays, "day") : ""}
                help={noticeHelp(rule)}
                last
              />
            </div>
          </DsCard>
        </div>

        <div className="flex min-w-0 flex-col gap-[12px] lg:sticky lg:top-[16px]">
          <GlanceCard values={rule} example={!fixed} />
          <DsCard className={CARD}>
            <DsSectionHeader
              title="Late fee"
              description="Charge tenants who pay after the due date."
              action={<DsBadge tone="neutral">Coming soon</DsBadge>}
            />
            <div className="flex flex-col gap-[8px] opacity-[0.6]" aria-hidden="true">
              {[
                ["Flat fee", "One-time charge when a payment becomes overdue"],
                ["Daily fee", "Fixed amount for each day after the due date"],
                ["Tiered daily fee", "Daily charge that changes with how late the payment is"],
              ].map(([name, text]) => (
                <div
                  key={name}
                  className="flex flex-col gap-[2px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] px-[12px] py-[10px]"
                >
                  <span className="text-[13px] font-medium leading-[19px] text-[color:var(--ds-text-default)]">{name}</span>
                  <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">{text}</span>
                </div>
              ))}
            </div>
          </DsCard>
        </div>
      </div>
    </div>
  );
}

LongStayOverview.propTypes = {
  rule: PropTypes.object.isRequired,
  canUpdate: PropTypes.bool.isRequired,
  canModifyBilling: PropTypes.bool.isRequired,
  onEdit: PropTypes.func.isRequired,
};

/**
 * Settings → PG configuration → Billing rule on Design System v2, behind
 * VITE_BILLING_RULE_V2. Two tabs: Long stay recurring (the rule the API
 * stores) and Short stay recurring (not available yet). Each part of the
 * long stay rule has its own full-page edit screen (?edit=cycle | grace |
 * payments; ?edit=setup the first time) — no drawer, no stepper. States:
 * no property, no access, loading, load error, not set up, set up
 * (read-only without update permission, billing cycle locked when the
 * property can't change it).
 */
function BillingRuleV2() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const canModifyBilling = useSelector((state) => Boolean(state.UsersList?.hotelDetailsinPg?.canModifyBilling));
  const { canReadModule: canRead, canUpdateModule: canUpdate } = useHasPermission("Paying Guests");

  const [rule, setRule] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const reload = useCallback(() => setLoadCount((count) => count + 1), []);

  const type = params.get("type") === TYPES.SHORT ? TYPES.SHORT : TYPES.LONG;
  const editParam = params.get("edit");
  const edit = EDIT_SECTIONS.includes(editParam) ? editParam : null;

  const setView = (next) => {
    const nextParams = {};
    if (next.type && next.type !== TYPES.LONG) nextParams.type = next.type;
    if (next.edit) nextParams.edit = next.edit;
    setParams(nextParams);
  };

  useEffect(() => {
    if (!hostelId || !canRead) return undefined;
    let cancelled = false;
    setStatus("loading");
    getBillingRule(dispatch, hostelId)
      .then((data) => {
        if (cancelled) return;
        setRule(data);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(billingRuleErrorMessage(error, dispatch));
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [hostelId, canRead, loadCount]);

  // A switched property leaves an open edit screen: its values belong to the old one.
  // The id arriving after the first render (empty → set) is not a switch.
  const lastHostel = useRef(hostelId);
  useEffect(() => {
    const previous = lastHostel.current;
    lastHostel.current = hostelId;
    if (previous && hostelId && previous !== hostelId && edit) setView({ type });
  }, [hostelId]);

  const onSaved = (message) => {
    toast.success(message);
    setView({ type: TYPES.LONG });
    reload();
  };

  // Edit screens: only with update permission, once loaded, for a matching state.
  const editAllowed =
    edit &&
    canUpdate &&
    status === "ready" &&
    type === TYPES.LONG &&
    (edit === SECTIONS.SETUP ? !rule : Boolean(rule)) &&
    !(edit === SECTIONS.CYCLE && !canModifyBilling) &&
    !(edit === SECTIONS.GRACE && rule?.method !== METHODS.FIXED);

  if (hostelId && canRead && editAllowed) {
    return (
      <DsRoot className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[var(--ds-bg-canvas)]">
        <BillingRuleEditor
          key={`${hostelId}-${edit}`}
          section={edit}
          rule={rule}
          hostelId={hostelId}
          canModifyBilling={canModifyBilling}
          onSaved={onSaved}
          onCancel={() => setView({ type: TYPES.LONG })}
        />
      </DsRoot>
    );
  }

  let body;
  if (!hostelId) {
    body = (
      <StateCard
        icon={BuildingOfficeIcon}
        title="Pick a property"
        message="Switch to a property to see and change how its tenants are billed."
      />
    );
  } else if (!canRead) {
    body = (
      <StateCard
        icon={LockClosedIcon}
        title="You don't have access to billing rules"
        message="Ask an admin to give your role Paying Guests access."
      />
    );
  } else if (type === TYPES.SHORT) {
    body = (
      <DsCard className="relative overflow-hidden px-[24px] py-[32px]">
        <FormComingSoon />
      </DsCard>
    );
  } else if (status === "loading") {
    body = <LoadingState />;
  } else if (status === "error") {
    body = (
      <StateCard
        alert
        icon={CalendarDaysIcon}
        title="Couldn't load the billing rule"
        message={loadError}
        action={<DsButton onClick={reload}>Retry</DsButton>}
      />
    );
  } else if (!rule) {
    body = (
      <StateCard
        icon={CalendarDaysIcon}
        title="Set up your billing rule"
        message={
          canUpdate
            ? "Choose how monthly bills are created for long stay tenants, when rent is due and how much notice tenants give before leaving."
            : "No billing rule has been set for this property yet. Ask an admin to set one up."
        }
        action={
          canUpdate && (
            <DsButton variant="primary" size="md" onClick={() => setView({ edit: SECTIONS.SETUP })}>
              Set up billing rule
            </DsButton>
          )
        }
      />
    );
  } else {
    body = (
      <LongStayOverview
        rule={rule}
        canUpdate={canUpdate}
        canModifyBilling={canModifyBilling}
        onEdit={(section) => setView({ edit: section })}
      />
    );
  }

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader
        title="Billing rule"
        stickyTabs
        description="How rent bills are created, paid and closed for tenants of this property."
        tabs={<DsTabs items={TAB_ITEMS} value={type} onChange={(key) => setView({ type: key })} />}
      />
      <div
        role="tabpanel"
        id={`ds-tabpanel-${type}`}
        aria-labelledby={`ds-tab-${type}`}
        className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]"
      >
        {body}
      </div>
    </DsRoot>
  );
}

export default withErrorBoundary(BillingRuleV2);
