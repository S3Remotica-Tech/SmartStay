import React from "react";
import PropTypes from "prop-types";
import Select from "react-select";
import { CalendarDaysIcon } from "@heroicons/react/24/outline";
import { DsBadge, DsCard, DsFormField, DsIcon } from "../../../../DesignSystem";
import { fieldSelectStyles } from "../../../../Utils/FieldStyles";
import { formatDay, glanceItems } from "./lib/billingRule";

const selectStyles = (hasError) => ({
  ...fieldSelectStyles(hasError),
  menuPortal: (base) => ({ ...base, zIndex: 1080 }),
});

/**
 * Number dropdown (no typing: not searchable). `options` are numbers;
 * `format(n)` is the label. `noneLabel` adds an empty choice (value null).
 */
export function NumberSelect({
  id,
  label,
  required = false,
  helper,
  error,
  value,
  options,
  format,
  onChange,
  noneLabel,
  placeholder,
  disabled = false,
}) {
  const items = [
    ...(noneLabel ? [{ value: null, label: noneLabel }] : []),
    ...options.map((number) => ({ value: number, label: format(number) })),
  ];
  const selected = items.find((item) => item.value === (value ?? null)) || null;
  return (
    <DsFormField id={id} label={label} required={required} helper={helper} error={error}>
      <Select
        inputId={id}
        aria-describedby={helper || error ? DsFormField.messageId(id) : undefined}
        aria-invalid={error ? "true" : undefined}
        options={items}
        value={noneLabel || value ? selected : null}
        onChange={(option) => onChange(option ? option.value : null)}
        isSearchable={false}
        isDisabled={disabled}
        placeholder={placeholder}
        styles={selectStyles(Boolean(error))}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        maxMenuHeight={260}
      />
    </DsFormField>
  );
}

NumberSelect.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.node.isRequired,
  required: PropTypes.bool,
  helper: PropTypes.node,
  error: PropTypes.string,
  value: PropTypes.number,
  options: PropTypes.arrayOf(PropTypes.number).isRequired,
  format: PropTypes.func.isRequired,
  onChange: PropTypes.func.isRequired,
  noneLabel: PropTypes.string,
  placeholder: PropTypes.string,
  disabled: PropTypes.bool,
};

/** Radio card: title, description, optional longer detail and badge. */
export function OptionCard({ name, value, title, description, detail, checked, disabled = false, badge, onSelect }) {
  const inputId = `${name}-${value}`;
  return (
    <label
      htmlFor={inputId}
      className={[
        "relative m-0 flex min-w-0 items-start gap-[12px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid px-[16px] py-[14px] transition-colors duration-150",
        "has-[:focus-visible]:[box-shadow:var(--ds-focus-ring)]",
        checked
          ? "border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary-subtle)]"
          : "border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface)]",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        !checked && !disabled ? "hover:bg-[var(--ds-bg-surface-hover)]" : "",
      ].join(" ")}
    >
      <input
        id={inputId}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onSelect(value)}
        className="absolute inset-0 m-0 h-full w-full cursor-[inherit] opacity-[0]"
      />
      <span
        aria-hidden="true"
        className={`mt-[2px] flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1px] border-solid ${
          checked
            ? "border-[color:var(--ds-text-primary)] bg-[var(--ds-bg-primary)]"
            : "border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)]"
        }`}
      >
        {checked && <span className="size-[6px] rounded-full bg-[var(--ds-bg-surface)]" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="flex flex-wrap items-center gap-[8px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
          {title}
          {badge}
        </span>
        <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{description}</span>
        {detail && (
          <span className="mt-[6px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">{detail}</span>
        )}
      </span>
    </label>
  );
}

OptionCard.propTypes = {
  name: PropTypes.string.isRequired,
  value: PropTypes.string.isRequired,
  title: PropTypes.node.isRequired,
  description: PropTypes.node.isRequired,
  detail: PropTypes.node,
  checked: PropTypes.bool.isRequired,
  disabled: PropTypes.bool,
  badge: PropTypes.node,
  onSelect: PropTypes.func.isRequired,
};

/** Read-only row on the overview: label, value, and what it means. */
export function RuleRow({ label, value, help, last = false }) {
  return (
    <div
      className={`flex flex-col gap-[4px] py-[12px] ${
        last ? "" : "border-b-[1px] border-solid border-[color:var(--ds-border-default)]"
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-[12px]">
        <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{label}</span>
        <span className="text-right text-[15px] font-medium leading-[22px] text-[color:var(--ds-text-default)]">
          {value || <span className="text-[color:var(--ds-text-placeholder)]">Not set</span>}
        </span>
      </div>
      {help && <p className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">{help}</p>}
    </div>
  );
}

RuleRow.propTypes = {
  label: PropTypes.node.isRequired,
  value: PropTypes.node,
  help: PropTypes.node,
  last: PropTypes.bool,
};

// Date tile colour per step: neutral steps stay quiet, money steps stand out.
const TILE_TONES = {
  primary: "bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]",
  info: "bg-[var(--ds-info-50)] text-[color:var(--ds-text-info)]",
  warning: "bg-[var(--ds-warning-50)] text-[color:var(--ds-warning-800)]",
  danger: "bg-[var(--ds-danger-50)] text-[color:var(--ds-text-danger)]",
  neutral: "bg-[var(--ds-bg-surface-muted)] text-[color:var(--ds-text-default)]",
};

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const monthShort = (date) => date.toLocaleDateString("en-IN", { month: "short" });

/**
 * "This month at a glance": the current period as a short agenda. Each
 * step has a date tile; steps already past are faded, today and the next
 * step are marked.
 */
export function GlanceCard({ values, example = false }) {
  const items = glanceItems(values);
  const today = startOfDay(new Date()).getTime();
  const nextKey = items.find((item) => startOfDay(item.date).getTime() > today)?.key;
  const first = items[0]?.date;
  const last = items[items.length - 1]?.date;

  return (
    <DsCard className="flex w-full min-w-0 flex-col gap-[4px] px-[20px] pb-[8px] pt-[18px]">
      <div className="flex items-start justify-between gap-[12px]">
        <div className="flex min-w-0 flex-col gap-[2px]">
          <h2 className="text-[16px] font-semibold leading-[24px] text-[color:var(--ds-text-default)]">
            This month at a glance
          </h2>
          <p className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            {example ? "Example: a tenant who joined on the 12th" : "Every tenant on this rule"}
          </p>
        </div>
        {first && (
          <span className="shrink-0 whitespace-nowrap rounded-[var(--ds-radius-full)] bg-[var(--ds-bg-surface-muted)] px-[10px] py-[2px] text-[12px] font-medium leading-[18px] text-[color:var(--ds-text-secondary)]">
            {formatDay(first)} – {formatDay(last)}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="my-[12px] flex flex-col items-center gap-[8px] rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-surface-subtle)] px-[16px] py-[24px] text-center text-[color:var(--ds-text-secondary)]">
          <DsIcon src={CalendarDaysIcon} size={24} />
          <span className="text-[13px] leading-[19px]">Choose a billing start day to see this month&apos;s dates.</span>
        </div>
      ) : (
        <ol className="m-0 mt-[8px] flex list-none flex-col p-0">
          {items.map((item) => {
            const day = startOfDay(item.date).getTime();
            const past = day < today;
            const isToday = day === today;
            return (
              <li
                key={item.key}
                className={`flex items-center gap-[12px] border-t-[1px] border-solid border-[color:var(--ds-border-default)] py-[10px] first:border-t-0 ${
                  past ? "opacity-[0.55]" : ""
                }`}
              >
                <span
                  className={`flex w-[44px] shrink-0 flex-col items-center rounded-[var(--ds-radius-sm)] py-[5px] ${TILE_TONES[item.tone]}`}
                >
                  <span className="text-[17px] font-semibold leading-[20px]">{item.date.getDate()}</span>
                  <span className="text-[11px] font-medium uppercase leading-[14px] tracking-[0.4px]">
                    {monthShort(item.date)}
                  </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[1px]">
                  <span className="flex flex-wrap items-center gap-[6px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
                    {item.title}
                    {isToday && (
                      <DsBadge size="xs" tone="primary" variant="solid">
                        Today
                      </DsBadge>
                    )}
                    {item.key === nextKey && !isToday && (
                      <DsBadge size="xs" tone="primary">
                        Next
                      </DsBadge>
                    )}
                  </span>
                  <span className="text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">{item.detail}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </DsCard>
  );
}

GlanceCard.propTypes = {
  values: PropTypes.object.isRequired,
  example: PropTypes.bool,
};

/** Centered message card for the empty / error / no-access / coming-soon states. */
export function StateCard({ icon, title, message, action, alert = false }) {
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
      <span className="max-w-[480px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{message}</span>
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
