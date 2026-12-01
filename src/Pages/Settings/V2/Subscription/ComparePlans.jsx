import React from "react";
import PropTypes from "prop-types";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { PLAN_COMPARISON, PLAN_TIERS, formatINR, priceFor } from "./lib/subscription";
import { THEME } from "./PlansPanel";

// "Compare all features" (Figma 5220:139553). Two sticky layers while the
// settings page scrolls: the plan header row (top: 0) and the title of the
// section on screen (top: header height) — each section title is sticky only
// inside its own group, so "Notifications" replaces "Billing & payments" as
// you scroll. No ancestor may clip overflow, or sticky stops working; below lg
// the table scrolls sideways instead (and the rows are not sticky there).
// The matrix is a placeholder: the backend / sales console sends the real one.

const GRID = "grid grid-cols-[minmax(170px,1.3fr)_repeat(3,minmax(150px,1fr))]";
const HEADER = "h-[124px]";
const SECTION_TOP = "top-[124px]";

function Cell({ current, children, className = "", role = "cell" }) {
  return (
    <div
      role={role}
      className={`flex items-center justify-center px-[12px] text-center ${current ? "bg-[var(--ds-bg-primary-subtle)]" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

Cell.propTypes = { current: PropTypes.bool, children: PropTypes.node, className: PropTypes.string, role: PropTypes.string };

function Value({ value, tick }) {
  if (value === true) {
    return (
      <>
        <CheckCircleIcon aria-hidden="true" width={18} height={18} className={tick} />
        <span className="sr-only">Included</span>
      </>
    );
  }
  if (value === false || value === null || value === undefined) {
    return (
      <>
        <span aria-hidden="true" className="text-[14px] text-[color:var(--ds-border-strong)]">
          —
        </span>
        <span className="sr-only">Not included</span>
      </>
    );
  }
  return <span className="text-[13px] font-medium leading-[18px] text-[color:var(--ds-text-default)]">{value}</span>;
}

Value.propTypes = { value: PropTypes.oneOfType([PropTypes.bool, PropTypes.string]), tick: PropTypes.string };

function ComparePlans({ cycle, currentId, ctaOf, onAction }) {
  return (
    // Arbitrary properties on purpose: Bootstrap's `.overflow-x-auto` is !important and would
    // beat `lg:overflow-visible`, which silently turns the sticky rows off.
    <div className="sub-rise w-full rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)] shadow-[var(--ds-shadow-xs)] [overflow-x:auto] lg:[overflow:visible]">
      <div role="table" aria-label="Compare plans" className="min-w-[700px]">
        {/* Sticky plan header */}
        <div
          role="row"
          className={`${GRID} ${HEADER} sticky top-0 z-[3] rounded-t-[var(--ds-radius-md)] border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)]`}
        >
          <div role="columnheader" className="flex flex-col justify-center gap-[2px] px-[16px]">
            <span className="text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">Feature</span>
            <span className="text-[12px] leading-[16px] text-[color:var(--sub-muted)]">Compare all plans</span>
          </div>
          {PLAN_TIERS.map((plan, index) => {
            const current = plan.id === currentId;
            const theme = THEME[plan.theme];
            const price = priceFor(plan, cycle);
            const cta = ctaOf(plan);
            return (
              <Cell
                key={plan.id}
                role="columnheader"
                current={current}
                className={`flex-col gap-[4px] ${index === PLAN_TIERS.length - 1 ? "lg:rounded-tr-[var(--ds-radius-md)]" : ""}`}
              >
                <span className={`text-[15px] font-semibold leading-[20px] ${current ? "text-[color:var(--ds-text-primary)]" : theme.name}`}>{plan.name}</span>
                <span className="text-[11px] leading-[15px] text-[color:var(--sub-muted)]">
                  {price ? `${formatINR(price.perMonth)}/month + GST` : "Custom · tailored price + GST"}
                </span>
                <button
                  type="button"
                  disabled={cta.action === null}
                  aria-disabled={cta.action === null || undefined}
                  onClick={() => onAction(cta.action, plan)}
                  className={`mt-[6px] inline-flex h-[30px] w-full max-w-[180px] items-center justify-center rounded-[var(--ds-radius-sm)] px-[10px] text-[12px] font-medium leading-[16px] transition-[filter,background-color] duration-150 ${
                    cta.action === null
                      ? "cursor-default border-[1px] border-solid border-[color:var(--ds-bg-primary)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-primary)]"
                      : cta.quiet
                        ? "border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] text-[color:var(--ds-text-default)] hover:bg-[var(--ds-bg-surface-hover)]"
                        : theme.cta
                  }`}
                >
                  {cta.action === null ? "✓ Current plan" : cta.label}
                </button>
              </Cell>
            );
          })}
        </div>

        {PLAN_COMPARISON.map((section) => (
          <div key={section.key} role="rowgroup">
            {/* Sticky section title: stays under the header while its rows are on screen */}
            <div
              role="row"
              className={`${GRID} sticky ${SECTION_TOP} z-[2] h-[40px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)]`}
            >
              <div role="rowheader" className="col-span-4 flex items-center px-[16px] text-[12px] font-semibold uppercase leading-[16px] tracking-[0.8px] text-[color:var(--ds-text-default)]">
                {section.title}
              </div>
            </div>
            {section.rows.map((item) => (
              <div
                key={item.label}
                role="row"
                className={`${GRID} min-h-[44px] border-b-[1px] border-solid border-[color:var(--ds-bg-surface-muted)] transition-colors duration-150 hover:bg-[var(--ds-bg-surface-subtle)]`}
              >
                <div role="rowheader" className="flex items-center px-[16px] py-[10px] text-[13px] leading-[18px] text-[color:var(--ds-text-secondary)]">
                  {item.label}
                </div>
                {PLAN_TIERS.map((plan) => (
                  <Cell key={plan.id} current={plan.id === currentId} className="py-[10px]">
                    <Value value={item.values[plan.id]} tick={plan.id === currentId ? "text-[color:var(--ds-bg-primary)]" : "text-[color:var(--sub-paid)]"} />
                  </Cell>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

ComparePlans.propTypes = {
  cycle: PropTypes.string.isRequired,
  currentId: PropTypes.string,
  ctaOf: PropTypes.func.isRequired,
  onAction: PropTypes.func.isRequired,
};

export default ComparePlans;
