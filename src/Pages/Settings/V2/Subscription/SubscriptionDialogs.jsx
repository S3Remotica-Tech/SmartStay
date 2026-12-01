import React, { useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { ArrowPathIcon, ChartBarIcon, LockClosedIcon, PhoneIcon, SparklesIcon } from "@heroicons/react/24/outline";
import { DsButton, DsDialog, DsIcon, DsProgress, DsTextarea } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { CycleSwitch } from "./PlansPanel";
import { GST_RATE, checkoutSummary, formatDate, formatINR, planById, usageRows } from "./lib/subscription";

function Row({ label, value, strong = false }) {
  return (
    <div className={`flex items-center justify-between gap-[12px] text-[14px] leading-[20px] ${strong ? "font-semibold text-[color:var(--ds-text-default)]" : "text-[color:var(--ds-text-secondary)]"}`}>
      <span>{label}</span>
      <span className={strong ? "text-[16px]" : "font-medium text-[color:var(--ds-text-default)]"}>{value}</span>
    </div>
  );
}

Row.propTypes = { label: PropTypes.node.isRequired, value: PropTypes.node.isRequired, strong: PropTypes.bool };

/** Order summary before handing over to the payment gateway. */
export function CheckoutDialog({ planId, initialCycle, currentPlanId, onClose, onConfirm }) {
  const [cycle, setCycle] = useState(initialCycle);
  const [busy, setBusy] = useState(false);
  const plan = planById(planId);
  const current = planById(currentPlanId);
  const summary = checkoutSummary(plan, cycle);
  const downgrade = current && plan.rank < current.rank;

  const pay = async () => {
    setBusy(true);
    try {
      await onConfirm(plan.id, cycle);
      onClose();
    } catch {
      toast.error("Payment didn't go through. You haven't been charged.");
      setBusy(false);
    }
  };

  return (
    <DsDialog
      title={downgrade ? `Move to ${plan.name}` : `Get ${plan.name}`}
      description={downgrade ? "Your current plan stays until the end of this billing period." : "Review your order. You'll pay on our payment partner's secure page."}
      icon={SparklesIcon}
      tone="primary"
      size="lg"
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto inline-flex items-center gap-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-placeholder)]">
            <DsIcon src={LockClosedIcon} size={14} />
            Secured by Razorpay
          </span>
          <DsButton size="lg" onClick={onClose} disabled={busy}>
            Cancel
          </DsButton>
          <DsButton size="lg" variant="primary" onClick={pay} disabled={busy}>
            {busy ? <ButtonSpinner label="Processing..." /> : `Pay ${formatINR(summary.total)}`}
          </DsButton>
        </>
      }
    >
      <div className="flex items-center justify-between gap-[12px]">
        <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">Billing cycle</span>
        <CycleSwitch value={cycle} onChange={setCycle} />
      </div>
      <div className="flex flex-col gap-[10px] rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] p-[16px]">
        <Row label={`${plan.name} · ${cycle === "yearly" ? "12 months" : "1 month"}`} value={formatINR(summary.subtotal)} />
        <Row label={`GST (${Math.round(GST_RATE * 100)}%)`} value={formatINR(summary.gst)} />
        {current && !downgrade && current.id !== plan.id && <Row label={`Credit for unused ${current.name} days`} value="At checkout" />}
        <span className="h-[1px] w-full bg-[var(--ds-border-default)]" />
        <Row label="Total today" value={formatINR(summary.total)} strong />
      </div>
      <p className="text-[12px] leading-[17px] text-[color:var(--ds-text-placeholder)]">
        Renews automatically every {cycle === "yearly" ? "year" : "month"} until you turn it off. A GST invoice is emailed after each payment.
      </p>
    </DsDialog>
  );
}

CheckoutDialog.propTypes = {
  planId: PropTypes.string.isRequired,
  initialCycle: PropTypes.string.isRequired,
  currentPlanId: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};

export function ContactSalesDialog({ onClose, onSubmit }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await onSubmit(note);
      toast.success("Thanks! Our team will call you within one working day.");
      onClose();
    } catch {
      toast.error("Couldn't send your request. Try again.");
      setBusy(false);
    }
  };

  return (
    <DsDialog
      title="Talk to our sales team"
      description="For Enterprise, many properties or a custom plan. We'll call the account owner's number."
      icon={PhoneIcon}
      tone="primary"
      confirmLabel="Request a call"
      onConfirm={submit}
      busy={busy}
      confirmDisabled={note.length > 500}
      onClose={onClose}
    >
      <DsTextarea id="sales-note" label="What do you need? (optional)" value={note} onChange={setNote} maxLength={500} placeholder="e.g. 14 properties, 1,800 beds, need API access" />
    </DsDialog>
  );
}

ContactSalesDialog.propTypes = { onClose: PropTypes.func.isRequired, onSubmit: PropTypes.func.isRequired };

export function UsageDialog({ usage, plan, onClose, onUpgrade }) {
  const rows = usageRows(usage, plan);
  return (
    <DsDialog
      title="Plan usage"
      description={`What you're using on the ${plan?.name} plan.`}
      icon={ChartBarIcon}
      tone="primary"
      onClose={onClose}
      footer={
        <>
          <DsButton size="md" onClick={onClose}>
            Close
          </DsButton>
          <DsButton size="md" variant="primary" onClick={onUpgrade}>
            See plans
          </DsButton>
        </>
      }
    >
      <div className="flex flex-col gap-[16px]">
        {rows.map((row) => {
          const pct = row.limit ? Math.round((row.used / row.limit) * 100) : 0;
          return (
            <div key={row.key} className="flex flex-col gap-[6px]">
              <div className="flex items-center justify-between text-[14px] leading-[20px]">
                <span className="font-medium text-[color:var(--ds-text-default)]">{row.label}</span>
                <span className={pct >= 90 ? "font-medium text-[color:var(--ds-text-danger)]" : "text-[color:var(--ds-text-secondary)]"}>
                  {row.used.toLocaleString("en-IN")} of {row.limit ? row.limit.toLocaleString("en-IN") : "Unlimited"}
                </span>
              </div>
              <DsProgress value={row.limit ? pct : 0} label={`${row.label} used`} />
            </div>
          );
        })}
      </div>
    </DsDialog>
  );
}

UsageDialog.propTypes = {
  usage: PropTypes.object.isRequired,
  plan: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onUpgrade: PropTypes.func.isRequired,
};

export function AutoRenewDialog({ enabled, endDate, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const turningOff = enabled;

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm(!enabled);
      toast.success(turningOff ? "Auto renewal turned off" : "Auto renewal turned on");
      onClose();
    } catch {
      toast.error("Couldn't change auto renewal. Try again.");
      setBusy(false);
    }
  };

  return (
    <DsDialog
      title={turningOff ? "Turn off auto renewal?" : "Turn on auto renewal?"}
      description={
        turningOff
          ? `Your plan stays active until ${formatDate(endDate)}. After that your account becomes read-only until you renew.`
          : `We'll charge your default payment method on ${formatDate(endDate)} and every period after.`
      }
      icon={ArrowPathIcon}
      tone={turningOff ? "warning" : "primary"}
      confirmLabel={turningOff ? "Turn off" : "Turn on"}
      danger={turningOff}
      busy={busy}
      onConfirm={confirm}
      onClose={onClose}
    />
  );
}

AutoRenewDialog.propTypes = {
  enabled: PropTypes.bool.isRequired,
  endDate: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
};
