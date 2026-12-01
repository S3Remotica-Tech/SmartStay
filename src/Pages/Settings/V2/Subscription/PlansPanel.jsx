import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { CheckCircleIcon, SparklesIcon } from "@heroicons/react/24/solid";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { DsIcon, DsTextLink } from "../../../../DesignSystem";
import ComparePlans from "./ComparePlans";
import { BILLING_CYCLES, PLAN_TIERS, YEARLY_DISCOUNT, formatINR, priceFor } from "./lib/subscription";

// Subscription → Plans, from Figma "Upgrade" (5213:138607): current plan line
// + Monthly/Yearly switch (5213:138851), the three plan cards (5213:138865)
// and the "Compare all features" table (5220:139553, ComparePlans.jsx). Plan
// contents are placeholders: the backend / sales console sends the real ones.

export const THEME = {
  blue: {
    card: "bg-[image:var(--sub-gradient-card-blue)]",
    name: "text-[color:var(--ds-text-default)]",
    tick: "text-[color:var(--ds-bg-primary)]",
    cta: "bg-[image:var(--sub-gradient-primary)] text-[color:var(--ds-text-on-primary)] hover:brightness-110",
    ribbon: "bg-[image:var(--sub-gradient-primary)]",
    ring: "border-[color:var(--ds-bg-primary)]",
  },
  amber: {
    card: "bg-[image:var(--sub-gradient-card-amber)]",
    name: "text-[color:var(--sub-amber-cta)]",
    tick: "text-[color:var(--sub-amber)]",
    cta: "bg-[image:var(--sub-gradient-amber)] text-[color:var(--ds-text-on-primary)] hover:brightness-105",
    ribbon: "bg-[image:var(--sub-gradient-ribbon)]",
    ring: "border-[color:var(--sub-amber-cta)]",
  },
  violet: {
    card: "bg-[image:var(--sub-gradient-card-violet)]",
    name: "text-[color:var(--ds-text-default)]",
    tick: "text-[color:var(--sub-violet)]",
    cta: "bg-[var(--sub-violet)] text-[color:var(--ds-text-on-primary)] hover:bg-[var(--sub-violet-hover)]",
    ribbon: "bg-[var(--sub-violet)]",
    ring: "border-[color:var(--sub-violet)]",
  },
};

/** Monthly / Yearly segmented switch with a sliding pill. */
export function CycleSwitch({ value, onChange }) {
  const yearly = value === "yearly";
  return (
    <div role="radiogroup" aria-label="Billing cycle" className="relative flex items-center rounded-[44px] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] p-[5px]">
      <span
        aria-hidden="true"
        className={`absolute left-[5px] top-[5px] h-[30px] rounded-[20px] bg-[var(--ds-bg-primary-subtle)] transition-[transform,width] duration-300 ease-out ${
          yearly ? "w-[124px] translate-x-[100px]" : "w-[100px] translate-x-[0px]"
        }`}
      />
      {BILLING_CYCLES.map((cycle) => {
        const selected = cycle.key === value;
        return (
          <button
            key={cycle.key}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(cycle.key)}
            className={`relative flex h-[30px] items-center justify-center gap-[6px] text-[14px] font-medium leading-[16px] transition-colors duration-200 ${
              cycle.key === "yearly" ? "w-[124px]" : "w-[100px]"
            } ${selected ? "text-[color:var(--ds-text-primary)]" : "text-[color:var(--ds-text-default)]"}`}
          >
            {cycle.label}
            {cycle.key === "yearly" && (
              <span className="inline-flex h-[15px] items-center rounded-[4px] bg-[var(--sub-paid)] px-[5px] text-[9px] font-medium leading-[15px] text-[color:var(--ds-text-on-primary)]">
                Save {Math.round(YEARLY_DISCOUNT * 100)}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

CycleSwitch.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired };

/** What the plan card's button says and does for this subscription state. */
export function ctaFor(plan, current, view, cycle, sub) {
  if (plan.custom) return { label: "Contact Sales", action: "sales" };
  const lapsedOrTrial = view.kind !== "active" && view.kind !== "renewing";
  if (lapsedOrTrial) {
    if (plan.id === current?.id) return { label: view.kind === "expired" ? "Renew plan" : `Continue with ${plan.name}`, action: "checkout" };
    return { label: "Select plan", action: "checkout" };
  }
  if (plan.id === current?.id) {
    if (cycle !== sub.cycle) return { label: `Switch to ${cycle}`, action: "checkout" };
    return { label: "Current Plan", action: null };
  }
  return plan.rank > (current?.rank ?? 0) ? { label: `Upgrade to ${plan.name}`, action: "checkout" } : { label: "Downgrade", action: "checkout", quiet: true };
}

function PlanCard({ plan, cycle, isCurrent, onTrial, cta, onAction, index }) {
  const [open, setOpen] = useState(false);
  const theme = THEME[plan.theme];
  const price = priceFor(plan, cycle);
  const ctaClass = cta.action === null
    ? "cursor-default border-[1px] border-solid border-[color:var(--sub-amber-cta)] bg-[var(--sub-amber-cta-bg)] font-semibold text-[color:var(--sub-amber-cta)]"
    : cta.quiet
      ? "border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-default)] hover:bg-[var(--ds-bg-surface-hover)]"
      : `sub-shine ${theme.cta}`;

  return (
    <article
      className={`sub-rise sub-lift flex flex-col rounded-[10px] border-[1px] border-solid bg-[var(--ds-bg-surface)] p-[5px] ${isCurrent ? theme.ring : "border-[color:var(--ds-border-default)]"}`}
      style={{ animationDelay: `${120 + index * 70}ms` }}
      aria-label={`${plan.name} plan${isCurrent ? " (current)" : ""}`}
    >
      <div className={`flex h-full flex-col justify-between overflow-hidden rounded-[8px] ${theme.card}`}>
        <div className="flex flex-col gap-[12px] px-[24px] pb-[20px] pt-[20px]">
          <div className="flex items-start justify-between gap-[8px]">
            <div className="flex flex-col gap-[4px]">
              <span className="text-[12px] font-medium leading-[16px] text-[color:var(--sub-muted)]">{plan.tagline}</span>
              <h3 className={`text-[20px] font-medium leading-[28px] ${theme.name}`}>{plan.name}</h3>
            </div>
            {plan.badge && (
              <span className="inline-flex h-[20px] items-center gap-[4px] rounded-[21px] bg-[image:var(--sub-gradient-amber)] px-[9px] text-[11px] font-semibold leading-[16px] text-[color:var(--ds-text-on-primary)]">
                {plan.badge}
                <DsIcon src={SparklesIcon} size={12} />
              </span>
            )}
          </div>

          <div className="flex min-h-[60px] flex-col">
            {price ? (
              <>
                <div className="flex items-end gap-[6px]">
                  <span key={`${plan.id}-${cycle}`} className="sub-rise text-[30px] font-semibold leading-[36px] text-[color:var(--ds-text-default)]">
                    {formatINR(price.perMonth)}
                  </span>
                  <span className="pb-[6px] text-[12px] leading-[16px] text-[color:var(--sub-muted)]">/ month</span>
                </div>
                <span className="pt-[4px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-placeholder)]">
                  {cycle === "yearly" ? `${formatINR(price.total)} billed yearly + GST` : `Billed monthly + GST · ${formatINR(priceFor(plan, "yearly").perMonth)}/mo yearly`}
                </span>
              </>
            ) : (
              <>
                <span className="text-[24px] font-semibold leading-[36px] text-[color:var(--ds-text-default)]">Custom pricing</span>
                <span className="pt-[4px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-placeholder)]">{plan.priceNote}</span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={cta.action === null}
            onClick={() => onAction(cta.action, plan)}
            className={`inline-flex h-[40px] w-full items-center justify-center rounded-[var(--ds-radius-sm)] text-[14px] font-medium leading-[20px] shadow-[var(--ds-shadow-xs)] transition-[filter,background-color] duration-150 ${ctaClass}`}
          >
            {cta.label}
          </button>

          <span className="h-[1px] w-full bg-[var(--ds-bg-surface-muted)]" />

          <div className="flex flex-col">
            <p className="text-[12px] font-semibold uppercase leading-[16px] tracking-[0.6px] text-[color:var(--sub-muted)]">{plan.includesLabel}</p>
            <FeatureList items={plan.features} tick={theme.tick} />
            <div className="sub-collapse" data-open={open}>
              <div id={`more-${plan.id}`} aria-hidden={!open}>
                <FeatureList items={plan.moreFeatures} tick={theme.tick} first={false} />
              </div>
            </div>
            {plan.moreFeatures.length > 0 && (
              <button
                type="button"
                aria-expanded={open}
                aria-controls={`more-${plan.id}`}
                onClick={() => setOpen((value) => !value)}
                className="mt-[12px] self-start text-[12px] font-medium leading-[16px] text-[color:var(--sub-muted)] underline-offset-2 hover:text-[color:var(--ds-text-default)] hover:underline"
              >
                {open ? "Show less" : `...and ${plan.moreFeatures.length} more`}
              </button>
            )}
          </div>
        </div>

        {isCurrent && (
          <div className={`flex items-center justify-center gap-[6px] px-[20px] py-[10px] text-[14px] font-semibold leading-[16px] tracking-[0.3px] text-[color:var(--ds-text-on-primary)] ${theme.ribbon}`}>
            <DsIcon src={SparklesIcon} size={14} />
            {onTrial ? "Your Trial Plan" : "Your Current Plan"}
          </div>
        )}
      </div>
    </article>
  );
}

PlanCard.propTypes = {
  plan: PropTypes.object.isRequired,
  cycle: PropTypes.string.isRequired,
  isCurrent: PropTypes.bool,
  onTrial: PropTypes.bool,
  cta: PropTypes.object.isRequired,
  onAction: PropTypes.func.isRequired,
  index: PropTypes.number.isRequired,
};

function FeatureList({ items, tick, first = true }) {
  return (
    <ul className={`m-0 flex list-none flex-col gap-[8px] p-0 ${first ? "pt-[12px]" : "pt-[8px]"}`}>
      {items.map((item) => (
        <li key={item} className="flex items-start gap-[8px] text-[14px] leading-[20px] text-[color:var(--ds-neutral-700)]">
          <CheckCircleIcon aria-hidden="true" width={16} height={16} className={`mt-[2px] shrink-0 ${tick}`} />
          {item}
        </li>
      ))}
    </ul>
  );
}

FeatureList.propTypes = { items: PropTypes.arrayOf(PropTypes.string).isRequired, tick: PropTypes.string.isRequired, first: PropTypes.bool };

function PlansPanel({ sub, view, usage, cycle, onCycleChange, onCheckout, onContactSales, onViewUsage }) {
  const current = view.plan;
  const onTrial = view.kind === "trial" || view.kind === "trial-ending";
  const limit = current?.limits?.properties;
  const [comparing, setComparing] = useState(false);
  const compareRef = useRef(null);

  // Opening the table scrolls its top (sticky plan header) into view.
  useEffect(() => {
    if (comparing) compareRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [comparing]);

  const handle = (action, plan) => {
    if (action === "sales") onContactSales();
    else if (action === "checkout") onCheckout(plan.id, cycle);
  };
  const ctaOf = (plan) => ctaFor(plan, current, view, cycle, sub);
  const currentId = view.kind === "trial-expired" ? null : current?.id;

  return (
    <div className="flex w-full flex-col gap-[16px]">
      <div className="sub-rise flex w-full flex-wrap items-center justify-between gap-[16px]">
        <div className="flex flex-col gap-[8px]">
          <span className="text-[14px] leading-[20px] text-[color:var(--ds-text-placeholder)]">{onTrial ? "On trial" : "Current plan"}</span>
          <p className="flex flex-wrap items-center gap-[8px] text-[14px] leading-[20px] text-[color:var(--ds-text-placeholder)]">
            <span className="text-[16px] font-semibold text-[color:var(--ds-text-default)]">{current?.name} Plan</span>
            {limit ? `— ${usage.properties} of ${limit} properties used` : ""}
            <DsTextLink onClick={onViewUsage}>View usage →</DsTextLink>
          </p>
        </div>
        <CycleSwitch value={cycle} onChange={onCycleChange} />
      </div>

      <div className="grid w-full grid-cols-1 gap-[20px] md:grid-cols-2 xl:grid-cols-3">
        {PLAN_TIERS.map((plan, index) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            cycle={cycle}
            index={index}
            isCurrent={plan.id === currentId}
            onTrial={onTrial}
            cta={ctaOf(plan)}
            onAction={handle}
          />
        ))}
      </div>

      <div className="flex justify-center pt-[4px]">
        <button
          type="button"
          aria-expanded={comparing}
          aria-controls="compare-plans"
          onClick={() => setComparing((value) => !value)}
          className="inline-flex h-[40px] items-center gap-[8px] rounded-[var(--ds-radius-full)] border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] px-[18px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)] shadow-[var(--ds-shadow-xs)] transition-colors duration-150 hover:bg-[var(--ds-bg-surface-hover)]"
        >
          {comparing ? "Hide comparison" : "Compare all features"}
          <DsIcon src={ChevronDownIcon} size={16} className={`transition-transform duration-200 ${comparing ? "rotate-180" : ""}`} />
        </button>
      </div>

      {comparing && (
        <div ref={compareRef} id="compare-plans" className="scroll-mt-[8px]">
          <ComparePlans cycle={cycle} currentId={currentId} ctaOf={ctaOf} onAction={handle} />
        </div>
      )}

      <p className="sub-rise text-center text-[12px] leading-[17px] text-[color:var(--ds-text-placeholder)]" style={{ animationDelay: "360ms" }}>
        Prices exclude 18% GST. Upgrades apply at once and the unused part of your current plan is credited; downgrades start at your next renewal.
      </p>
    </div>
  );
}

PlansPanel.propTypes = {
  sub: PropTypes.object.isRequired,
  view: PropTypes.object.isRequired,
  usage: PropTypes.object.isRequired,
  cycle: PropTypes.string.isRequired,
  onCycleChange: PropTypes.func.isRequired,
  onCheckout: PropTypes.func.isRequired,
  onContactSales: PropTypes.func.isRequired,
  onViewUsage: PropTypes.func.isRequired,
};

export default PlansPanel;
