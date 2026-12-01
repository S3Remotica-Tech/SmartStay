import React, { useState } from "react";
import PropTypes from "prop-types";
import { toast } from "react-toastify";
import { ChatBubbleBottomCenterTextIcon, EnvelopeIcon, MapPinIcon } from "@heroicons/react/24/outline";
import { DsButton, DsCard, DsDialog, DsDrawer, DsFormField, DsSettingRow, DsSwitch, DsTextLink } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { fieldClass, fieldTextareaClass } from "../../../../Utils/FieldStyles";
import { BillingSection } from "./BillingSections";
import { formatAddress, validateAddress } from "./lib/subscription";

const EMPTY_ADDRESS = { legalName: "", gstin: "", line1: "", line2: "", city: "", state: "", pincode: "", email: "" };
const MEMO_MAX = 250;

const FIELDS = [
  { key: "legalName", label: "Business / legal name", required: true, full: true, autoComplete: "organization" },
  { key: "gstin", label: "GSTIN", helper: "Optional. Add it to claim GST input credit on your invoices.", full: true },
  { key: "line1", label: "Address line 1", required: true, full: true, autoComplete: "address-line1" },
  { key: "line2", label: "Address line 2", full: true, autoComplete: "address-line2" },
  { key: "city", label: "City", required: true, autoComplete: "address-level2" },
  { key: "state", label: "State", required: true, autoComplete: "address-level1" },
  { key: "pincode", label: "PIN code", required: true, inputMode: "numeric", maxLength: 6, autoComplete: "postal-code" },
  { key: "email", label: "Billing email", helper: "Invoices are sent here.", type: "email", autoComplete: "email" },
];

function BillingAddressDrawer({ initial, onClose, onSave }) {
  const [form, setForm] = useState({ ...EMPTY_ADDRESS, ...(initial || {}) });
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const errors = validateAddress(form);

  const save = async () => {
    setSubmitted(true);
    if (Object.keys(errors).length) return;
    setBusy(true);
    try {
      await onSave(form);
      onClose();
    } catch {
      toast.error("Couldn't save the billing address. Try again.");
      setBusy(false);
    }
  };

  return (
    <DsDrawer
      title="Billing address"
      description="Printed on every SmartStay invoice. Changes apply to the next invoice."
      onClose={onClose}
      footer={
        <>
          <span className="flex-1" />
          <DsButton size="md" onClick={onClose} disabled={busy}>
            Cancel
          </DsButton>
          <DsButton size="md" variant="primary" onClick={save} disabled={busy}>
            {busy ? <ButtonSpinner label="Saving..." /> : "Save address"}
          </DsButton>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="grid grid-cols-1 gap-x-[16px] gap-y-[16px] sm:grid-cols-2"
      >
        {FIELDS.map((field) => {
          const id = `billing-${field.key}`;
          const error = submitted ? errors[field.key] : undefined;
          return (
            <DsFormField
              key={field.key}
              id={id}
              label={field.label}
              required={field.required}
              helper={field.helper}
              error={error}
              className={field.full ? "sm:col-span-2" : ""}
            >
              <input
                id={id}
                type={field.type || "text"}
                value={form[field.key]}
                inputMode={field.inputMode}
                maxLength={field.maxLength}
                autoComplete={field.autoComplete}
                aria-invalid={Boolean(error)}
                aria-describedby={error || field.helper ? DsFormField.messageId(id) : undefined}
                onChange={(event) => {
                  const value = field.key === "pincode" ? event.target.value.replace(/\D/g, "") : event.target.value;
                  setForm((prev) => ({ ...prev, [field.key]: field.key === "gstin" ? value.toUpperCase() : value }));
                }}
                className={fieldClass(Boolean(error))}
              />
            </DsFormField>
          );
        })}
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </DsDrawer>
  );
}

BillingAddressDrawer.propTypes = { initial: PropTypes.object, onClose: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired };

function MemoDialog({ initial, onClose, onSave }) {
  const [memo, setMemo] = useState(initial || "");
  const [busy, setBusy] = useState(false);
  const tooLong = memo.length > MEMO_MAX;

  const save = async () => {
    setBusy(true);
    try {
      await onSave(memo);
      onClose();
    } catch {
      toast.error("Couldn't save the memo. Try again.");
      setBusy(false);
    }
  };

  const unchanged = memo.trim() === (initial || "").trim();
  const nearLimit = memo.length > MEMO_MAX - 50;

  // Plain memo modal (ClickUp-style): title + close, one textarea, text Cancel and a
  // Save that stays disabled until something changes. Clearing it removes the memo.
  return (
    <DsDialog
      title="Invoice memo"
      onClose={onClose}
      footer={
        <>
          <DsTextLink tone="neutral" onClick={onClose} disabled={busy} className="px-[8px]">
            Cancel
          </DsTextLink>
          <DsButton size="md" variant="primary" onClick={save} disabled={busy || tooLong || unchanged}>
            {busy ? <ButtonSpinner label="Saving..." /> : "Save"}
          </DsButton>
        </>
      }
    >
      <div className="flex flex-col gap-[6px]">
        <textarea
          id="invoice-memo"
          aria-label="Invoice memo"
          aria-describedby={nearLimit ? "invoice-memo-count" : undefined}
          rows={5}
          data-autofocus
          value={memo}
          maxLength={MEMO_MAX}
          onChange={(event) => setMemo(event.target.value)}
          placeholder="Add any additional details to display on your invoice..."
          className={`${fieldTextareaClass(tooLong)} min-h-[120px]`}
        />
        {nearLimit && (
          <span id="invoice-memo-count" aria-live="polite" className="self-end text-[12px] leading-[16px] text-[color:var(--ds-text-placeholder)]">
            {memo.length}/{MEMO_MAX}
          </span>
        )}
      </div>
    </DsDialog>
  );
}

MemoDialog.propTypes = { initial: PropTypes.string, onClose: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired };

function InvoiceInfoSection({ invoiceEmails, billingAddress, memo, onToggleEmails, onSaveAddress, onSaveMemo, delay }) {
  const [editing, setEditing] = useState(null);
  const [savingEmails, setSavingEmails] = useState(false);

  const toggleEmails = async (enabled) => {
    setSavingEmails(true);
    try {
      await onToggleEmails(enabled);
    } finally {
      setSavingEmails(false);
    }
  };

  return (
    <BillingSection title="Invoice information" delay={delay}>
      <DsCard className="w-full px-[16px]">
        <DsSettingRow
          icon={EnvelopeIcon}
          title="Email me new invoices"
          description={billingAddress?.email ? `Sent to ${billingAddress.email}` : "Sent to the account owner's email."}
          trailing={<DsSwitch checked={invoiceEmails} onChange={toggleEmails} disabled={savingEmails} label="Email me new invoices" />}
        />
        <DsSettingRow
          icon={MapPinIcon}
          title="Billing address"
          muted={!billingAddress}
          description={
            billingAddress ? (
              <>
                {billingAddress.legalName}
                {billingAddress.gstin ? ` · GSTIN ${billingAddress.gstin}` : ""}
                <br />
                {formatAddress(billingAddress)}
              </>
            ) : (
              "Not set up"
            )
          }
          trailing={
            <DsButton size="sm" onClick={() => setEditing("address")}>
              {billingAddress ? "Edit" : "Add"}
            </DsButton>
          }
        />
        <DsSettingRow
          icon={ChatBubbleBottomCenterTextIcon}
          title="Invoice memo"
          muted={!memo}
          description={memo || "No memo added."}
          last
          trailing={
            <DsButton size="sm" onClick={() => setEditing("memo")}>
              {memo ? "Edit" : "Add"}
            </DsButton>
          }
        />
      </DsCard>

      {editing === "address" && <BillingAddressDrawer initial={billingAddress} onClose={() => setEditing(null)} onSave={onSaveAddress} />}
      {editing === "memo" && <MemoDialog initial={memo} onClose={() => setEditing(null)} onSave={onSaveMemo} />}
    </BillingSection>
  );
}

InvoiceInfoSection.propTypes = {
  invoiceEmails: PropTypes.bool.isRequired,
  billingAddress: PropTypes.object,
  memo: PropTypes.string,
  onToggleEmails: PropTypes.func.isRequired,
  onSaveAddress: PropTypes.func.isRequired,
  onSaveMemo: PropTypes.func.isRequired,
  delay: PropTypes.number,
};

export default InvoiceInfoSection;
