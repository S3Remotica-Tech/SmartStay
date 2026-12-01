import React, { useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import {
  ArrowDownTrayIcon,
  BuildingLibraryIcon,
  CreditCardIcon,
  DevicePhoneMobileIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { DsBadge, DsButton, DsCard, DsDialog, DsIcon, DsTextLink } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { MANDATE_TYPES, PAYMENT_RAILS, formatDate, formatINR } from "./lib/subscription";

/** Section title + optional description and action, then its card (ClickUp-style billing layout). */
export function BillingSection({ title, description, action, delay = 0, children }) {
  return (
    <section className="sub-rise flex w-full flex-col gap-[12px]" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex w-full items-end justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[2px]">
          <h2 className="text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">{title}</h2>
          {description && <p className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

BillingSection.propTypes = {
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  action: PropTypes.node,
  delay: PropTypes.number,
  children: PropTypes.node,
};

const METHOD_ICON = { upi: DevicePhoneMobileIcon, card: CreditCardIcon, emandate: BuildingLibraryIcon };

// ---------- Payment methods ----------

function AddPaymentMethodDialog({ onClose, onAdd }) {
  const [type, setType] = useState("upi");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await onAdd(type);
      onClose();
    } catch {
      toast.error("Couldn't start the payment set-up. Try again.");
      setBusy(false);
    }
  };

  return (
    <DsDialog
      title="Add a payment method"
      description="Used to renew your plan automatically. You can cancel the auto-debit any time."
      icon={ShieldCheckIcon}
      tone="primary"
      size="lg"
      confirmLabel="Continue to secure page"
      onConfirm={submit}
      busy={busy}
      onClose={onClose}
    >
      <div role="radiogroup" aria-label="Payment method" className="flex flex-col gap-[8px]">
        {MANDATE_TYPES.map((option) => {
          const selected = option.key === type;
          return (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setType(option.key)}
              className={`flex w-full items-start gap-[12px] rounded-[var(--ds-radius-md)] border-[1px] border-solid p-[14px] text-left transition-colors duration-150 ${
                selected
                  ? "border-[color:var(--ds-bg-primary)] bg-[var(--ds-bg-primary-subtle)]"
                  : "border-[color:var(--ds-border-default)] hover:bg-[var(--ds-bg-surface-hover)]"
              }`}
            >
              <span
                className={`flex size-[36px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] ${
                  selected ? "bg-[var(--ds-bg-primary)] text-[color:var(--ds-text-on-primary)]" : "bg-[var(--ds-bg-surface-muted)] text-[color:var(--ds-text-secondary)]"
                }`}
              >
                <DsIcon src={METHOD_ICON[option.key]} size={20} />
              </span>
              <span className="flex min-w-0 flex-col gap-[2px]">
                <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">{option.title}</span>
                <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">{option.description}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-[12px] leading-[17px] text-[color:var(--ds-text-placeholder)]">
        You&apos;ll finish on our payment partner&apos;s secure page. SmartStay never sees your card number or UPI PIN.
      </p>
    </DsDialog>
  );
}

AddPaymentMethodDialog.propTypes = { onClose: PropTypes.func.isRequired, onAdd: PropTypes.func.isRequired };

export function PaymentMethodsSection({ methods, onAdd, onMakeDefault, onRemove, delay }) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const [defaulting, setDefaulting] = useState(null);

  const confirmRemove = async () => {
    setBusy(true);
    try {
      await onRemove(removing.id);
      setRemoving(null);
    } catch {
      toast.error("Couldn't remove the payment method. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const makeDefault = async (id) => {
    setDefaulting(id);
    try {
      await onMakeDefault(id);
    } catch {
      toast.error("Couldn't change the default method. Try again.");
    } finally {
      setDefaulting(null);
    }
  };

  return (
    <BillingSection
      title="Payment methods"
      delay={delay}
      action={
        <DsButton size="sm" onClick={() => setAdding(true)}>
          Add payment method
        </DsButton>
      }
    >
      <DsCard className="w-full overflow-hidden">
        {methods.length === 0 ? (
          <div className="flex min-h-[64px] flex-wrap items-center gap-[12px] px-[16px] py-[16px]">
            <span className="text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">No payment methods</span>
            <span className="flex flex-wrap items-center gap-[6px]">
              {PAYMENT_RAILS.map((rail) => (
                <span
                  key={rail}
                  className="inline-flex h-[20px] items-center rounded-[4px] border-[1px] border-solid border-[color:var(--ds-border-default)] bg-[var(--ds-bg-surface-subtle)] px-[6px] text-[10px] font-semibold leading-[13px] text-[color:var(--ds-text-secondary)]"
                >
                  {rail}
                </span>
              ))}
            </span>
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {methods.map((method, index) => (
              <li
                key={method.id}
                className={`flex min-h-[64px] flex-wrap items-center gap-[12px] px-[16px] py-[12px] ${
                  index === methods.length - 1 ? "" : "border-b-[1px] border-solid border-[color:var(--ds-border-default)]"
                }`}
              >
                <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]">
                  <DsIcon src={METHOD_ICON[method.type] || CreditCardIcon} size={20} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                  <span className="flex items-center gap-[8px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
                    {method.label}
                    {method.isDefault && (
                      <DsBadge tone="primary" size="xs">
                        Default
                      </DsBadge>
                    )}
                  </span>
                  <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                    {method.detail} · Auto-debit active
                  </span>
                </span>
                {!method.isDefault && (
                  <DsTextLink className="!text-[13px]" disabled={Boolean(defaulting)} onClick={() => makeDefault(method.id)}>
                    Make default
                  </DsTextLink>
                )}
                <button
                  type="button"
                  aria-label={`Remove ${method.label}`}
                  onClick={() => setRemoving(method)}
                  className="flex size-[32px] items-center justify-center rounded-[var(--ds-radius-sm)] text-[color:var(--ds-text-secondary)] hover:bg-[var(--ds-danger-50)] hover:text-[color:var(--ds-text-danger)]"
                >
                  <DsIcon src={TrashIcon} size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </DsCard>

      {adding && <AddPaymentMethodDialog onClose={() => setAdding(false)} onAdd={onAdd} />}
      {removing && (
        <DsDialog
          title={`Remove ${removing.label}?`}
          description={
            methods.length === 1
              ? "This is your only payment method. Your plan won't renew automatically until you add another one."
              : "The auto-debit mandate is cancelled with your bank. You can add it again later."
          }
          icon={TrashIcon}
          tone="danger"
          danger
          confirmLabel="Remove"
          busy={busy}
          onConfirm={confirmRemove}
          onClose={() => setRemoving(null)}
        />
      )}
    </BillingSection>
  );
}

PaymentMethodsSection.propTypes = {
  methods: PropTypes.arrayOf(PropTypes.object).isRequired,
  onAdd: PropTypes.func.isRequired,
  onMakeDefault: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  delay: PropTypes.number,
};

// ---------- Past invoices ----------

const STATUS_BADGE = {
  paid: { tone: "success", label: "Paid" },
  failed: { tone: "danger", label: "Failed" },
  pending: { tone: "warning", label: "Pending" },
};

export function PastInvoicesSection({ invoices, onDownload, delay }) {
  const [downloading, setDownloading] = useState(null);

  const download = async (invoice) => {
    setDownloading(invoice.id);
    try {
      await onDownload(invoice);
    } catch {
      toast.error(`Couldn't download ${invoice.number}. Try again.`);
    } finally {
      setDownloading(null);
    }
  };

  return (
    <BillingSection title="Past invoices" description="Download invoices for past payments." delay={delay}>
      <DsCard className="w-full overflow-hidden">
        {invoices.length === 0 ? (
          <div className="flex flex-col items-center gap-[8px] px-[24px] py-[40px] text-center">
            <span className="flex size-[44px] items-center justify-center rounded-[var(--ds-radius-md)] border-[1px] border-solid border-[color:var(--ds-border-default)] text-[color:var(--ds-text-placeholder)]">
              <DsIcon src={DocumentTextIcon} size={24} />
            </span>
            <p className="pt-[4px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">No invoices yet</p>
            <p className="max-w-[260px] text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
              We&apos;ll generate your invoices automatically after your first payment.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <caption className="sr-only">Past invoices</caption>
              <thead>
                <tr className="bg-[var(--ds-bg-surface-subtle)]">
                  {["Invoice", "Date", "Plan", "Amount", "Status", ""].map((head) => (
                    <th
                      key={head || "actions"}
                      scope="col"
                      className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[10px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-secondary)]"
                    >
                      {head || <span className="sr-only">Download</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => {
                  const badge = STATUS_BADGE[invoice.status] || STATUS_BADGE.pending;
                  return (
                    <tr key={invoice.id} className="transition-colors duration-150 hover:bg-[var(--ds-bg-surface-subtle)]">
                      <td className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[12px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
                        {invoice.number}
                      </td>
                      <td className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[12px] text-[14px] leading-[20px] text-[color:var(--ds-text-secondary)]">
                        {formatDate(invoice.date)}
                      </td>
                      <td className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[12px] text-[14px] leading-[20px] text-[color:var(--ds-text-secondary)]">
                        {invoice.description}
                      </td>
                      <td className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[12px] text-[14px] font-medium leading-[20px] text-[color:var(--ds-text-default)]">
                        {formatINR(invoice.amount)}
                      </td>
                      <td className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[12px]">
                        <DsBadge tone={badge.tone}>{badge.label}</DsBadge>
                      </td>
                      <td className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[12px] text-right">
                        <DsButton size="sm" onClick={() => download(invoice)} disabled={downloading === invoice.id} aria-label={`Download ${invoice.number}`}>
                          {downloading === invoice.id ? (
                            <ButtonSpinner tone="brand" label="PDF" />
                          ) : (
                            <>
                              <DsIcon src={ArrowDownTrayIcon} size={16} />
                              PDF
                            </>
                          )}
                        </DsButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DsCard>
    </BillingSection>
  );
}

PastInvoicesSection.propTypes = {
  invoices: PropTypes.arrayOf(PropTypes.object).isRequired,
  onDownload: PropTypes.func.isRequired,
  delay: PropTypes.number,
};
