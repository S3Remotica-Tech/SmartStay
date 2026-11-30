import React, { useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { ArrowLeftIcon, ExclamationTriangleIcon, LockClosedIcon } from "@heroicons/react/24/outline";
import {
  DsBadge,
  DsButton,
  DsCard,
  DsChoiceChips,
  DsDialog,
  DsIcon,
  DsIconButton,
  DsInfoNote,
  DsSectionHeader,
} from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { GlanceCard, NumberSelect, OptionCard } from "./BillingRuleParts";
import {
  DUE_DAYS_MAX,
  GRACE_DAYS_MAX,
  METHODS,
  METHOD_OPTIONS,
  MODELS,
  MODEL_OPTIONS,
  NOTICE_DAYS_MAX,
  SECTIONS,
  START_DAY_MAX,
  dueHelp,
  endDayLabel,
  formFromRule,
  graceHelp,
  isSectionChanged,
  noticeHelp,
  ordinal,
  plural,
  range,
  reminderHelp,
  startDayHelp,
  validateSection,
} from "./lib/billingRule";
import {
  billingRuleErrorMessage,
  refreshShared,
  saveBillingCycle,
  savePaymentSettings,
} from "./lib/billingRuleService";

const FORM_ID = "billing-rule-form";
const CARD = "flex w-full min-w-0 flex-col gap-[20px] px-[20px] py-[20px] lg:px-[24px]";
const days = (n) => plural(n, "day");
const FIELD_IDS = { startDay: "billing-start-day", dueDays: "billing-due-days", noticeDays: "billing-notice-days" };

const TITLES = {
  [SECTIONS.CYCLE]: {
    title: "Edit billing cycle",
    description: "Choose how bills are created: the billing method, start day and when the bill is made.",
  },
  [SECTIONS.GRACE]: {
    title: "Edit full-rent grace period",
    description: "Decide how long new tenants can join and still pay the full month's rent.",
  },
  [SECTIONS.PAYMENTS]: {
    title: "Edit payments & leaving",
    description: "When rent is due, when reminders go out and how much notice tenants give before leaving.",
  },
  [SECTIONS.SETUP]: {
    title: "Set up long stay billing",
    description: "Set how monthly bills are created, paid and closed for long stay tenants of this property.",
  },
};

/** Billing method, start / end day and prepaid / postpaid. */
function CycleFields({ values, set, errors, locked, isNew }) {
  const joining = values.method === METHODS.JOINING;
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="Billing cycle"
        description="Long stay recurring has two billing methods. Pick the one that matches how you collect rent."
        action={locked ? <DsBadge tone="neutral">Locked</DsBadge> : null}
        divider
      />
      {locked && (
        <DsInfoNote title="The billing cycle can't be changed for this property">
          The billing method, start day and schedule are locked. You can still change the grace period, payments and
          notice period.
        </DsInfoNote>
      )}

      <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0" disabled={locked}>
        <legend className="float-none mb-[10px] w-auto p-0 text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          Billing method
        </legend>
        <div className="grid grid-cols-1 gap-[12px] md:grid-cols-2">
          {METHOD_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              name="billing-method"
              value={option.value}
              title={option.title}
              description={option.description}
              detail={option.detail}
              checked={values.method === option.value}
              disabled={locked}
              onSelect={set("method")}
            />
          ))}
        </div>
      </fieldset>

      {joining ? (
        <DsInfoNote title="No common start day">
          Each tenant is billed on the day they joined, so there is no billing start day to pick. Bills are always
          prepaid and there is no full-rent grace period.
        </DsInfoNote>
      ) : (
        <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
          <NumberSelect
            id="billing-start-day"
            label="Billing start day (day of month)"
            required
            value={values.startDay}
            options={range(START_DAY_MAX)}
            format={(day) => `${ordinal(day)} of every month`}
            onChange={set("startDay")}
            placeholder="Select a day"
            disabled={locked}
            helper={startDayHelp(values)}
            error={errors.startDay}
          />
          <div className="flex min-w-0 flex-col">
            <span className="mb-[10px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
              Billing end day
            </span>
            <span className="flex h-[44px] items-center rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-muted)] px-[12px] text-[14px] text-[color:var(--ds-text-secondary)]">
              {values.startDay ? endDayLabel(values.startDay) : "—"}
            </span>
            <span className="mt-[10px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
              Worked out from the start day: the period ends the day before the next one starts.
            </span>
          </div>
        </div>
      )}

      <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0" disabled={locked || joining}>
        <legend className="float-none mb-[10px] w-auto p-0 text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          Bill schedule
        </legend>
        <div className="grid grid-cols-1 gap-[12px] md:grid-cols-2">
          {MODEL_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              name="billing-model"
              value={option.value}
              title={option.title}
              description={option.description}
              checked={(joining ? MODELS.PREPAID : values.model) === option.value}
              disabled={locked || (joining && option.value === MODELS.POSTPAID)}
              onSelect={set("model")}
            />
          ))}
        </div>
        {joining && (
          <span className="mt-[10px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            Tenant joining based is always prepaid.
          </span>
        )}
      </fieldset>

      {!isNew && !locked && (
        <DsInfoNote title="Bills already created don't change">
          The new cycle is used for bills created after you save.
        </DsInfoNote>
      )}
    </DsCard>
  );
}

CycleFields.propTypes = {
  values: PropTypes.object.isRequired,
  set: PropTypes.func.isRequired,
  errors: PropTypes.object.isRequired,
  locked: PropTypes.bool.isRequired,
  isNew: PropTypes.bool.isRequired,
};

/** Full-rent grace period (Monthly recurring only). */
function GraceFields({ values, set }) {
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="Full-rent grace period"
        description="New tenants who join within this many days of the billing start day pay the full month's rent. After that, rent is prorated for the days they stay."
        divider
      />
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
        <NumberSelect
          id="billing-grace-days"
          label="Grace period (days)"
          value={values.graceDays}
          options={range(GRACE_DAYS_MAX)}
          format={days}
          noneLabel="No grace period"
          onChange={set("graceDays")}
          placeholder="Select days"
        />
      </div>
      <DsInfoNote title="What this means">{graceHelp(values)}</DsInfoNote>
    </DsCard>
  );
}

GraceFields.propTypes = {
  values: PropTypes.object.isRequired,
  set: PropTypes.func.isRequired,
};

/** Due days, reminders and notice period. */
function PaymentFields({ values, set, errors }) {
  const reminderOptions = range(values.dueDays || 0).map((day) => ({ value: String(day), label: days(day) }));
  const setDue = (dueDays) => {
    set("dueDays")(dueDays);
    // Reminders can't be further out than the due window.
    set("reminderDays")((values.reminderDays || []).filter((day) => dueDays && day <= dueDays));
  };
  return (
    <DsCard className={CARD}>
      <DsSectionHeader
        title="Payments & leaving"
        description="When rent must be paid, when tenants are reminded and how much notice they give before moving out."
        divider
      />
      <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
        <NumberSelect
          id="billing-due-days"
          label="Due within (days)"
          required
          value={values.dueDays}
          options={range(DUE_DAYS_MAX)}
          format={days}
          onChange={setDue}
          placeholder="Select days"
          helper={dueHelp(values)}
          error={errors.dueDays}
        />
        <NumberSelect
          id="billing-notice-days"
          label="Notice period (days)"
          required
          value={values.noticeDays}
          options={range(NOTICE_DAYS_MAX)}
          format={days}
          onChange={set("noticeDays")}
          placeholder="Select days"
          helper={noticeHelp(values)}
          error={errors.noticeDays}
        />
      </div>
      <div className="flex min-w-0 flex-col">
        {reminderOptions.length > 0 ? (
          <DsChoiceChips
            name="billing-reminders"
            legend="Send reminder (days before due)"
            multiple
            options={reminderOptions}
            value={(values.reminderDays || []).map(String)}
            onChange={(selected) => set("reminderDays")(selected.map(Number).sort((a, b) => a - b))}
          />
        ) : (
          <span className="mb-[10px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
            Send reminder (days before due)
          </span>
        )}
        <span className="mt-[10px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
          {reminderHelp(values)}
        </span>
      </div>
    </DsCard>
  );
}

PaymentFields.propTypes = {
  values: PropTypes.object.isRequired,
  set: PropTypes.func.isRequired,
  errors: PropTypes.object.isRequired,
};

/**
 * Full-page edit screen for one part of the long stay rule (or every part
 * for the first set up). Billing cycle = save 1; grace period and payments
 * & leaving = save 2 (the API takes them together, so the saved values of
 * the other fields are sent unchanged). Leaving with unsaved changes asks
 * first. `onSaved(message)` runs after a successful save.
 */
function BillingRuleEditor({ section, rule, hostelId, canModifyBilling, onSaved, onCancel }) {
  const dispatch = useDispatch();
  const isNew = !rule;
  const [initial] = useState(() => formFromRule(rule));
  const [values, setValues] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const locked = !canModifyBilling;
  const showCycle = section === SECTIONS.CYCLE || section === SECTIONS.SETUP;
  const showGrace =
    (section === SECTIONS.GRACE || section === SECTIONS.SETUP) && values.method === METHODS.FIXED;
  const showPayments = section === SECTIONS.PAYMENTS || section === SECTIONS.SETUP;

  // A locked cycle is never validated or saved.
  const allErrors = validateSection(section, values);
  const errors = locked ? { ...allErrors, startDay: undefined } : allErrors;
  const hasErrors = Object.values(errors).some(Boolean);
  const shown = submitted ? errors : {};
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  const changed = isNew ? true : isSectionChanged(section, values, rule);
  const { title, description } = TITLES[section];

  const set = (key) => (value) => {
    setSaveError("");
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const requestClose = () => {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else onCancel();
  };

  const save = async (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (hasErrors) {
      const first = ["startDay", "dueDays", "noticeDays"].find((key) => errors[key]);
      document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }
    // The grace period is saved with the payment settings, which must exist.
    if (section === SECTIONS.GRACE && (!values.dueDays || !values.noticeDays)) {
      setSaveError("Set up Payments & leaving first. The grace period is saved together with them.");
      return;
    }
    setSaving(true);
    setSaveError("");
    let saved = false;
    try {
      if (showCycle && !locked) {
        await saveBillingCycle(hostelId, values);
        saved = true;
      }
      if (section !== SECTIONS.CYCLE) {
        await savePaymentSettings(hostelId, values);
        saved = true;
      }
      refreshShared(dispatch, hostelId);
      setSaving(false);
      onSaved(
        {
          [SECTIONS.CYCLE]: "Billing cycle saved",
          [SECTIONS.GRACE]: "Grace period saved",
          [SECTIONS.PAYMENTS]: "Payments & leaving saved",
          [SECTIONS.SETUP]: "Billing rule set up",
        }[section],
      );
    } catch (error) {
      if (saved) refreshShared(dispatch, hostelId);
      setSaving(false);
      setSaveError(billingRuleErrorMessage(error, dispatch));
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="flex w-full shrink-0 items-start gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-[16px] py-[16px] lg:px-[24px]">
        <DsIconButton icon={ArrowLeftIcon} iconSize={20} size="md" variant="ghost" label="Back to billing rule" onClick={requestClose} />
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            Billing rule / Long stay recurring
          </span>
          <h1 className="text-[24px] font-semibold leading-[32px] tracking-[-0.24px] text-[color:var(--ds-text-default)]">
            {title}
          </h1>
          <p className="text-[14px] leading-[20px] text-[color:var(--ds-text-secondary)]">{description}</p>
        </div>
      </div>

      <form
        id={FORM_ID}
        noValidate
        onSubmit={save}
        className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1fr)_384px] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden"
      >
        {/* Left: the fields scroll. Right: the preview stays put (lg and up). */}
        <div className="flex min-w-0 flex-col gap-[12px] p-[16px] lg:min-h-0 lg:overflow-y-auto lg:py-[20px] lg:pl-[20px] lg:pr-[6px]">
          {saveError && (
            <DsInfoNote tone="danger" title="Couldn't save">
              {saveError}
            </DsInfoNote>
          )}
          {showCycle && <CycleFields values={values} set={set} errors={shown} locked={locked} isNew={isNew} />}
          {showGrace && <GraceFields values={values} set={set} />}
          {showPayments && <PaymentFields values={values} set={set} errors={shown} />}
        </div>
        <div className="flex min-w-0 flex-col gap-[12px] px-[16px] pb-[16px] lg:min-h-0 lg:overflow-y-auto lg:py-[20px] lg:pl-[6px] lg:pr-[20px]">
          <GlanceCard values={values} example={values.method === METHODS.JOINING} />
          {locked && showCycle && (
            <div className="flex items-start gap-[8px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
              <DsIcon src={LockClosedIcon} size={16} />
              The billing cycle is locked for this property.
            </div>
          )}
        </div>
      </form>

      <div className="z-[10] flex w-full shrink-0 flex-wrap items-center gap-[8px] border-t-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] px-[16px] py-[12px] lg:px-[24px]">
        <span className="flex-1 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
          {!changed ? "No changes yet" : ""}
        </span>
        <DsButton size="md" onClick={requestClose} disabled={saving}>
          Cancel
        </DsButton>
        <DsButton size="md" variant="primary" type="submit" form={FORM_ID} disabled={saving || !changed}>
          {saving ? (
            <ButtonSpinner label="Saving..." />
          ) : (
            {
              [SECTIONS.CYCLE]: "Save billing cycle",
              [SECTIONS.GRACE]: "Save grace period",
              [SECTIONS.PAYMENTS]: "Save changes",
              [SECTIONS.SETUP]: "Save billing rule",
            }[section]
          )}
        </DsButton>
      </div>

      {confirmDiscard && (
        <DsDialog
          title="Discard changes?"
          description="Your changes to the billing rule haven't been saved."
          icon={ExclamationTriangleIcon}
          tone="warning"
          onClose={() => setConfirmDiscard(false)}
          footer={
            <>
              <DsButton size="md" onClick={() => setConfirmDiscard(false)}>
                Keep editing
              </DsButton>
              <DsButton size="md" variant="destructive" onClick={onCancel}>
                Discard
              </DsButton>
            </>
          }
        />
      )}
    </div>
  );
}

BillingRuleEditor.propTypes = {
  section: PropTypes.oneOf(Object.values(SECTIONS)).isRequired,
  rule: PropTypes.object,
  hostelId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  canModifyBilling: PropTypes.bool.isRequired,
  onSaved: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default BillingRuleEditor;
