import React from "react";
import PropTypes from "prop-types";
import {
  ArrowPathIcon,
  ArrowRightIcon,
  BoltIcon,
  CheckIcon,
  CreditCardIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { SparklesIcon as SparklesSolidIcon } from "@heroicons/react/24/solid";
import { DsButton, DsCard, DsIcon, DsTextLink } from "../../../../DesignSystem";
import expiredArt from "./assets/subscription-expired.svg";
import { LOCKED_FEATURES, formatDate, formatINR, planById, priceFor } from "./lib/subscription";

// Status card at the top of Subscription → Billing. One card per state from
// Figma "Billing cards" (5221:143609): trial (5221:143726), trial ending
// (5221:146461), active plan (7336:259338 / 7336:259421), expired (5221:146711)
// and trial expired (5221:146661).

/** Small rounded label used on the trial card (Free Trial / Ending Soon). */
export function Pill({ tone = "primary", icon, children }) {
  const tones = {
    primary:
      "border-[color:var(--sub-trial-border)] bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]",
    amber: "border-[color:var(--sub-amber-border)] bg-[var(--sub-amber-soft)] text-[color:var(--sub-amber-text)]",
  };
  return (
    <span
      className={`inline-flex h-[26px] items-center gap-[4px] rounded-[var(--ds-radius-full)] border-[1px] border-solid px-[11px] text-[12px] font-medium leading-[16px] ${tones[tone]}`}
    >
      {icon && <DsIcon src={icon} size={12} />}
      {children}
    </span>
  );
}

Pill.propTypes = { tone: PropTypes.oneOf(["primary", "amber"]), icon: PropTypes.elementType, children: PropTypes.node };

/** Primary CTA with the brand gradient + sparkles (Figma "Upgrade Now"). */
export function GradientButton({ onClick, children, className = "" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`sub-shine inline-flex h-[40px] items-center justify-center gap-[10px] rounded-[var(--ds-radius-sm)] bg-[image:var(--sub-gradient-primary)] px-[20px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-on-primary)] shadow-[var(--ds-shadow-xs)] transition-[filter] duration-150 hover:brightness-110 ${className}`}
    >
      <DsIcon src={SparklesIcon} size={16} />
      {children}
    </button>
  );
}

GradientButton.propTypes = { onClick: PropTypes.func, children: PropTypes.node, className: PropTypes.string };

function TrialCard({ sub, view, onUpgrade, onSeePlans }) {
  const ending = view.kind === "trial-ending";
  return (
    <DsCard className="sub-rise flex w-full flex-col rounded-[16px] px-[28px] py-[22px]">
      <div className="flex w-full flex-wrap items-start gap-[24px]">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-[8px]">
            <Pill>Free Trial</Pill>
            {ending && (
              <Pill tone="amber" icon={ExclamationTriangleIcon}>
                Ending Soon
              </Pill>
            )}
          </div>
          <h2 className="pt-[12px] text-[22px] font-medium leading-[32px] text-[color:var(--ds-text-default)]">
            {view.daysLeft === 0 ? "Your trial ends today" : `${view.daysLeft} ${view.daysLeft === 1 ? "day" : "days"} remaining in your trial`}
          </h2>
          <p className="pt-[4px] text-[14px] leading-[20px] text-[color:var(--ds-text-placeholder)]">
            Trial: {formatDate(sub.startDate)} → {formatDate(sub.endDate)} · All {view.plan?.name} features included
          </p>
        </div>
        <div className="flex w-full flex-col gap-[8px] sm:w-[160px]">
          <GradientButton onClick={onUpgrade}>Upgrade Now</GradientButton>
          <DsButton size="md" onClick={onSeePlans}>
            See plans
          </DsButton>
        </div>
      </div>
      <div className="flex w-full flex-col gap-[10px] pt-[20px]">
        <div className="flex items-center justify-between text-[14px] leading-[16px]">
          <span className="text-[color:var(--ds-text-placeholder)]">
            Day {view.day} of {view.totalDays}
          </span>
          <span className={`font-medium ${ending ? "text-[color:var(--sub-amber)]" : "text-[color:var(--ds-text-placeholder)]"}`}>
            {String(view.daysLeft).padStart(2, "0")} days left
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Trial used"
          aria-valuemin={0}
          aria-valuemax={view.totalDays}
          aria-valuenow={view.day}
          className="h-[7px] w-full overflow-hidden rounded-[30px] bg-[var(--ds-bg-surface-muted)]"
        >
          <div
            className={`sub-grow h-full rounded-[30px] ${ending ? "bg-[var(--sub-amber)]" : "bg-[image:var(--sub-gradient-primary)]"}`}
            style={{ width: `${view.percent}%` }}
          />
        </div>
      </div>
    </DsCard>
  );
}

function MetaItem({ icon, tone = "muted", children }) {
  const color = tone === "amber" ? "font-semibold text-[color:var(--sub-amber-text)]" : "font-medium text-[color:var(--ds-text-placeholder)]";
  return (
    <span className={`inline-flex items-center gap-[6px] whitespace-nowrap text-[14px] leading-[20px] ${color}`}>
      {icon}
      {children}
    </span>
  );
}

MetaItem.propTypes = { icon: PropTypes.node, tone: PropTypes.string, children: PropTypes.node };

const PaidDot = () => (
  <span className="flex size-[18px] items-center justify-center rounded-full bg-[var(--sub-paid)] text-[color:var(--ds-text-on-primary)]">
    <DsIcon src={CheckIcon} size={12} />
  </span>
);

function Detail({ label, children }) {
  return (
    <div className="flex min-w-[140px] flex-1 flex-col gap-[2px]">
      <span className="text-[12px] leading-[16px] text-[color:var(--sub-muted)]">{label}</span>
      <span className="flex items-center gap-[6px] pt-[2px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
        {children}
      </span>
    </div>
  );
}

Detail.propTypes = { label: PropTypes.string.isRequired, children: PropTypes.node };

function ActivePlanCard({ sub, view, onViewInvoice, canViewInvoice, onUpgrade, onToggleAutoRenew }) {
  const plan = view.plan;
  const amber = plan?.theme === "amber";
  const price = priceFor(plan, sub.cycle);
  const renewing = view.kind === "renewing";
  const failed = sub.paymentStatus === "failed";
  return (
    <DsCard className="sub-rise sub-shine sub-shine-once flex w-full flex-col overflow-hidden">
      {/* soft wash in the plan colour behind the header */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[110px] ${
          amber ? "bg-[image:var(--sub-gradient-card-amber)]" : "bg-[image:var(--sub-gradient-card-blue)]"
        }`}
      />
      <div className="relative flex w-full flex-wrap items-start justify-between gap-[16px] px-[28px] py-[24px]">
        <div className="flex min-w-0 items-start gap-[20px]">
          <span
            className={`flex size-[56px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] text-[color:var(--ds-text-on-primary)] ${
              amber ? "sub-glow-amber bg-[image:var(--sub-gradient-amber)]" : "sub-glow bg-[image:var(--sub-gradient-primary)]"
            }`}
          >
            <DsIcon src={amber ? SparklesSolidIcon : BoltIcon} size={28} />
          </span>
          <div className="flex min-w-0 flex-col gap-[8px]">
            <div className="flex flex-wrap items-center gap-[8px]">
              <h2 className="text-[22px] font-medium leading-[28px] text-[color:var(--ds-text-default)]">{plan?.name} Plan</h2>
              {plan?.badge && (
                <span className="inline-flex h-[20px] items-center gap-[4px] rounded-[21px] bg-[image:var(--sub-gradient-amber)] px-[9px] text-[11px] font-semibold leading-[16px] text-[color:var(--ds-text-on-primary)]">
                  {plan.badge}
                  <DsIcon src={SparklesSolidIcon} size={12} />
                </span>
              )}
              <span className="inline-flex h-[21px] items-center gap-[4px] rounded-[8px] bg-[var(--sub-paid)] px-[9px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-on-primary)]">
                <DsIcon src={CheckIcon} size={12} />
                Active
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[6px]">
              <MetaItem icon={<DsIcon src={CreditCardIcon} size={16} />}>
                {sub.cycle === "yearly" ? "Yearly" : "Monthly"} · {formatINR(price?.perMonth ?? 0, true)}/month
              </MetaItem>
              <MetaItem icon={<DsIcon src={ArrowPathIcon} size={14} />} tone={renewing ? "amber" : "muted"}>
                {sub.autoRenew ? "Renews" : "Ends"}
                {renewing ? ` in ${view.daysLeft} ${view.daysLeft === 1 ? "day" : "days"} · ` : " on "}
                {formatDate(sub.endDate)}
              </MetaItem>
              {sub.mandate && <MetaItem icon={<PaidDot />}>{sub.mandate.label}</MetaItem>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-[8px]">
          <DsButton size="md" onClick={onViewInvoice} disabled={!canViewInvoice}>
            View Invoice
          </DsButton>
          <DsButton size="md" variant="primary" onClick={onUpgrade}>
            {plan?.rank >= 2 ? "Change Plan" : "Upgrade Plan"}
          </DsButton>
        </div>
      </div>
      <div className="relative flex w-full flex-wrap gap-[16px] border-t-[1px] border-solid border-[color:var(--ds-bg-surface-muted)] px-[28px] pb-[16px] pt-[17px]">
        <Detail label="Start Date">{formatDate(sub.startDate)}</Detail>
        <Detail label={sub.autoRenew ? "Next Renewal" : "Ends On"}>{formatDate(sub.endDate)}</Detail>
        <Detail label="Payment Status">
          {failed ? (
            <span className="text-[color:var(--ds-text-danger)]">Failed</span>
          ) : (
            <>
              <DsIcon src={CheckIcon} size={14} className="text-[color:var(--sub-paid)]" />
              Paid
            </>
          )}
        </Detail>
        <Detail label="Auto Renewal">
          {sub.autoRenew ? "On" : "Off"}
          <DsTextLink className="!text-[12px]" onClick={onToggleAutoRenew}>
            {sub.autoRenew ? "Turn off" : "Turn on"}
          </DsTextLink>
        </Detail>
      </div>
    </DsCard>
  );
}

function ExpiredCard({ sub, view, onRenew, onContactSales, onChoosePlan }) {
  const trial = view.kind === "trial-expired";
  const previous = planById(sub.previousPlanId || sub.planId);
  const previousPrice = priceFor(previous, "monthly");
  return (
    <section className="sub-rise w-full rounded-[10px] border-[1px] border-solid border-[color:var(--sub-danger-border)] p-[5px]">
      <div className="flex w-full flex-col gap-[24px] rounded-[6px] bg-[image:var(--sub-gradient-expired)] p-[20px] md:p-[32px]">
        <div className="flex w-full flex-wrap items-center gap-[16px]">
          <img src={expiredArt} alt="" width="211.763" height="151.429" className="hidden shrink-0 sm:block" />
          <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-[16px]">
            <div className="flex max-w-[485px] flex-col gap-[8px]">
              <h2 className="text-[22px] font-medium leading-[27px] text-[color:var(--ds-text-default)]">
                {trial ? "Your Trial Expired" : "Subscription Expired"}
              </h2>
              <p className="text-[14px] leading-[24px] text-[color:var(--ds-text-secondary)]">
                {trial
                  ? "Subscribe to continue managing your hostel without interruption."
                  : `Your account is in read-only mode since ${formatDate(sub.endDate)}. Renew to continue accessing all features.`}
              </p>
            </div>
            <div className="flex flex-col items-end gap-[12px]">
              <div className="flex items-center gap-[8px]">
                <DsButton size="md" onClick={onContactSales}>
                  Contact Sales
                </DsButton>
                {trial ? (
                  <DsButton size="md" variant="primary" onClick={onChoosePlan}>
                    Choose Plan
                    <DsIcon src={ArrowRightIcon} size={16} />
                  </DsButton>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRenew(previous?.id)}
                    className="sub-shine inline-flex h-[40px] items-center rounded-[var(--ds-radius-sm)] bg-[var(--sub-paid)] px-[16px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-on-primary)] shadow-[var(--ds-shadow-xs)] hover:brightness-110"
                  >
                    Renew Subscription
                  </button>
                )}
              </div>
              {!trial && previousPrice && (
                <p className="flex items-center gap-[10px] text-[14px] leading-[20px] text-[color:var(--ds-text-secondary)]">
                  Continue with previous plan
                  <DsTextLink onClick={() => onRenew(previous.id)} className="!font-semibold underline">
                    {formatINR(previousPrice.perMonth, true)} →
                  </DsTextLink>
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="flex w-full flex-col gap-[12px] rounded-[10px] border-[1px] border-solid border-[color:var(--sub-danger-line)] bg-[var(--ds-bg-surface)] p-[16px]">
          <p className="text-[14px] font-bold leading-[21px] text-[color:var(--ds-text-default)]">Limited Access Mode</p>
          <ul className="m-0 grid list-none grid-cols-1 gap-x-[150px] gap-y-[8px] p-0 md:grid-cols-2 md:grid-flow-col md:grid-rows-4">
            {LOCKED_FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-[8px] opacity-[0.5]">
                <DsIcon src={XMarkIcon} size={16} />
                <span className="text-[14px] font-medium leading-[21px] text-[color:var(--ds-text-default)] line-through">{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const shape = { sub: PropTypes.object.isRequired, view: PropTypes.object.isRequired };
TrialCard.propTypes = { ...shape, onUpgrade: PropTypes.func.isRequired, onSeePlans: PropTypes.func.isRequired };
ActivePlanCard.propTypes = {
  ...shape,
  onViewInvoice: PropTypes.func.isRequired,
  canViewInvoice: PropTypes.bool,
  onUpgrade: PropTypes.func.isRequired,
  onToggleAutoRenew: PropTypes.func.isRequired,
};
ExpiredCard.propTypes = {
  ...shape,
  onRenew: PropTypes.func.isRequired,
  onContactSales: PropTypes.func.isRequired,
  onChoosePlan: PropTypes.func.isRequired,
};

/** Picks the card for the current state. */
function StatusCard(props) {
  const { view } = props;
  if (view.kind === "trial" || view.kind === "trial-ending") return <TrialCard {...props} />;
  if (view.kind === "expired" || view.kind === "trial-expired") return <ExpiredCard {...props} />;
  return <ActivePlanCard {...props} />;
}

StatusCard.propTypes = { view: PropTypes.object.isRequired };

export default StatusCard;
