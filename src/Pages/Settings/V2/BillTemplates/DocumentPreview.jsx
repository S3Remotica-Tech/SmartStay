import React from "react";
import PropTypes from "prop-types";
import { CheckIcon } from "@heroicons/react/24/outline";
import { GROUPS, SAMPLE, amountInWords, money } from "./lib/billTemplates";
import { LogoMark, MetaRows, QrMark, RichView, SignatureMark } from "./DocumentParts";

const MUTED = "text-[color:var(--ds-text-secondary)]";
const RULE = "border-[color:var(--ds-border-default)]";

const INVOICE_ITEMS = {
  rent: SAMPLE.rent,
  manual: [
    { label: "Maintenance Charges", amount: 1200 },
    { label: "Laundry", amount: 300 },
  ],
  advance: [{ label: "Security Deposit (Advance)", amount: 12530 }],
  retainer: [
    { label: "Rent", amount: 12600 },
    { label: "Electricity Bill", amount: 600 },
  ],
  booking: [{ label: "Booking", amount: 1000 }],
};

const SETTLEMENT_ITEMS = [
  { title: "Unpaid Invoices", amount: "₹ 2,600.00", lines: ["INV141 – ₹ 500", "INV075 – ₹ 2,100"] },
  { title: "Deductions – Non Refundable", amount: "₹ 3,200.00", lines: ["Maintenance – ₹ 2,000", "Miscellaneous – ₹ 1,200"] },
  { title: "Refundable Advance", amount: "₹ 3,300.00", lines: ["Total Paid ₹ 6,000"], good: true },
  { title: "Refundable Rent", amount: "₹ 2,000.00", lines: ["Last Rent Paid ₹ 6,000"], good: true },
];

const RECEIPT = {
  payment: { label: "TOTAL AMOUNT PAID", amount: 9270, stamp: "PAYMENT RECEIVED", stay: true },
  booking: { label: "TOTAL AMOUNT", amount: 1000, stamp: "BOOKING CONFIRMED" },
  advance: { label: "TOTAL AMOUNT", amount: 12530, stamp: "PAYMENT RECEIVED" },
  refund: { label: "TOTAL REFUNDED AMOUNT", amount: 5900, stamp: "REFUND PROCESSED", flow: true },
  settlement: { label: "TOTAL SETTLED AMOUNT", amount: 7298, stamp: "SETTLED", flow: true },
};

function Header({ doc }) {
  const { hostel, visibility, gst } = doc;
  return (
    <div className="flex items-start justify-between gap-[12px] px-[28px] pt-[26px]">
      <div className="flex items-center gap-[12px]">
        {visibility.logo && <LogoMark logo={doc.logo} name={hostel.name} />}
        <div className={`flex flex-col gap-[3px] text-[9px] leading-[13px] ${MUTED}`}>
          <span className="text-[color:var(--ds-text-default)]">{doc.email}</span>
          <span className="text-[color:var(--ds-text-default)]">{doc.phone}</span>
        </div>
      </div>
      <div className="flex max-w-[210px] flex-col items-end gap-[2px] text-right text-[9px] leading-[13px]">
        <span className="text-[10px] font-semibold">{hostel.name}</span>
        <span className={MUTED}>{hostel.address}</span>
        {visibility.gst && gst && (
          <span className={`mt-[4px] ${MUTED}`}>
            GST IN : <span className="text-[color:var(--ds-text-default)]">{gst}</span>
          </span>
        )}
      </div>
    </div>
  );
}

Header.propTypes = { doc: PropTypes.object.isRequired };

function Billed({ doc, stayLabel }) {
  const showAddress = doc.visibility.tenantAddress;
  return (
    <div className="flex flex-col gap-[2px] text-[9px] leading-[13px]">
      <span className={`text-[8px] ${MUTED}`}>Billed to</span>
      <span className="text-[10px] font-semibold">{SAMPLE.tenant.name}</span>
      {showAddress && SAMPLE.tenant.address.map((line) => <span key={line} className={MUTED}>{line}</span>)}
      <span className={MUTED}>{SAMPLE.tenant.phone}</span>
      {stayLabel && (
        <>
          <span className={`mt-[6px] text-[8px] ${MUTED}`}>{stayLabel}</span>
          <span className="text-[10px] font-medium">{SAMPLE.stay}</span>
        </>
      )}
    </div>
  );
}

Billed.propTypes = { doc: PropTypes.object.isRequired, stayLabel: PropTypes.string };

function Account({ doc }) {
  const { bank, visibility } = doc;
  if (!bank || (!visibility.bank && !visibility.qr)) return null;
  const rows = [["Account No", bank.account], ["IFSC Code", bank.ifsc], ["Bank Name", bank.bank], ["UPI ID", bank.upi]];
  return (
    <div className="flex items-start justify-between gap-[12px]">
      {visibility.bank ? (
        <div className="flex flex-col gap-[5px]">
          <span className="text-[8px] font-medium uppercase text-[color:var(--ds-text-primary)]">Account details</span>
          {rows.map(([label, value]) => (
            <span key={label} className="flex gap-[8px] text-[9px] leading-[12px]">
              <span className={`w-[48px] ${MUTED}`}>{label}</span>
              <span>: {value}</span>
            </span>
          ))}
        </div>
      ) : <span />}
      {visibility.qr && (
        <div className="flex flex-col items-center gap-[4px]">
          <span className={`rounded-[4px] border-[1px] border-solid p-[4px] ${RULE}`}><QrMark value={bank.upi} size={52} /></span>
          <span className={`text-[7px] ${MUTED}`}>Scan QR for Payment</span>
        </div>
      )}
    </div>
  );
}

Account.propTypes = { doc: PropTypes.object.isRequired };

function SignOff({ doc, paid }) {
  const { visibility } = doc;
  return (
    <div className="flex items-end justify-between gap-[12px]">
      {visibility.signature ? (
        <div className="flex flex-col gap-[3px]">
          <SignatureMark signature={doc.signature} />
          <span className="text-[8px]">Authorized Signature</span>
        </div>
      ) : <span />}
      <div className="flex flex-col items-end gap-[3px] text-[9px] leading-[13px]">
        <span className="font-semibold">
          Status :{" "}
          {paid ? (
            <span className="inline-flex items-center gap-[2px] text-[color:var(--ds-text-success)]"><CheckIcon className="size-[9px]" strokeWidth={2.5} />Paid</span>
          ) : (
            <span className="text-[color:var(--ds-warning-800)]">Pending</span>
          )}
        </span>
        <RichView html={doc.notes} className="text-right font-semibold" />
        <span className={`text-[8px] ${MUTED}`}>{SAMPLE.generated}</span>
        {visibility.generatedBy && <span className={`text-[8px] ${MUTED}`}>Generated by Admin</span>}
      </div>
    </div>
  );
}

SignOff.propTypes = { doc: PropTypes.object.isRequired, paid: PropTypes.bool };

function Totals({ doc, items, kind }) {
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const tax = (subtotal * doc.numbering.gst) / 100;
  const discount = doc.visibility.adjustments ? 200 : 0;
  const total = subtotal + tax - discount;
  const row = (label, value, strong = false) => (
    <span key={label} className={`flex justify-between gap-[16px] ${strong ? "text-[10px] font-semibold" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </span>
  );
  return (
    <div className="flex justify-end">
      <div className="flex w-[190px] flex-col gap-[6px] text-[9px] leading-[13px]">
        {kind !== "booking" && row("Subtotal", money(subtotal))}
        {kind !== "booking" && row(`Tax-GST (${doc.numbering.gst}%)`, money(tax))}
        {discount > 0 && row("Discount applied", `− ${money(discount)}`)}
        <span className={`border-t-[1px] border-solid pt-[6px] ${RULE}`} />
        {row("Total", money(total), true)}
        <span className={`text-right text-[7px] ${MUTED}`}>{amountInWords(total)}</span>
      </div>
    </div>
  );
}

Totals.propTypes = { doc: PropTypes.object.isRequired, items: PropTypes.array.isRequired, kind: PropTypes.string.isRequired };

function SettlementTable({ doc }) {
  return (
    <div className="flex flex-col">
      <div className={`flex justify-between bg-[var(--ds-bg-surface-subtle)] px-[10px] py-[5px] text-[8px] uppercase ${MUTED}`}>
        <span>Item detail</span><span>Amount</span>
      </div>
      {SETTLEMENT_ITEMS.map((item) => (
        <div key={item.title} className={`flex flex-col gap-[2px] border-b-[1px] border-solid px-[10px] py-[5px] ${RULE}`}>
          <span className="flex justify-between text-[10px] font-semibold">
            <span>{item.title}</span>
            <span className={item.good ? "text-[color:var(--ds-text-success)]" : ""}>{item.amount}</span>
          </span>
          {item.lines.map((line) => <span key={line} className={`text-[8px] ${MUTED}`}>{line}</span>)}
        </div>
      ))}
      <div className="flex justify-end px-[10px] pt-[10px]">
        <div className="flex w-[200px] flex-col gap-[5px] text-[9px]">
          <span className="flex justify-between"><span>Total Refundable</span><span>₹ 5,900.00</span></span>
          <span className="flex justify-between"><span>Total Recoverable</span><span>− ₹ 12,998.12</span></span>
          <span className="flex justify-between"><span>Tax GST</span><span>₹ 400.00</span></span>
          {doc.visibility.adjustments && <span className="flex justify-between"><span>Discount Applied</span><span>₹ 200.00</span></span>}
          <span className={`flex justify-between border-t-[1px] border-solid pt-[5px] text-[10px] font-semibold ${RULE}`}><span>Total Outstanding Payable</span><span>− ₹ 7,298.00</span></span>
        </div>
      </div>
    </div>
  );
}

SettlementTable.propTypes = { doc: PropTypes.object.isRequired };

function InvoiceBody({ doc, paid }) {
  const { type, visibility } = doc;
  const no = `${doc.numbering.prefix} ${doc.numbering.suffix}`;
  const metaByKind = {
    booking: [["Invoice", no], ["Date", SAMPLE.date], ["Joining Date", SAMPLE.time]],
    advance: [["Invoice", no], ["Date", SAMPLE.date], ["Due Date", SAMPLE.dueDate], ["Time", SAMPLE.time], ["Stay Period", SAMPLE.period]],
    settlement: [["Invoice", `#${no}`], ["Date", SAMPLE.date], ["Due Date", SAMPLE.dueDate], ["Time", SAMPLE.time], ["Rental Period", SAMPLE.period]],
  };
  const meta = metaByKind[type.kind] || [["Invoice", no], ["Date", SAMPLE.date], ["Due Date", SAMPLE.dueDate], ["Stay Period", SAMPLE.period]];
  const items = INVOICE_ITEMS[type.kind];
  return (
    <>
      <div className={`mx-[16px] flex flex-col gap-[14px] rounded-[12px] border-[1px] border-solid px-[14px] py-[14px] ${RULE}`}>
        <div className="flex items-start justify-between gap-[12px]">
          <Billed doc={doc} stayLabel={type.kind === "booking" ? "Booked Stay Details" : "Stay Details"} />
          <MetaRows rows={meta} />
        </div>
        {type.kind === "settlement" ? <SettlementTable doc={doc} /> : (
          <>
            <div className="flex flex-col">
              <div className={`flex justify-between bg-[var(--ds-bg-surface-subtle)] px-[10px] py-[5px] text-[8px] uppercase ${MUTED}`}>
                <span>Description</span><span>Amount (INR)</span>
              </div>
              {items.map((item) => (
                <span key={item.label} className="flex justify-between px-[10px] py-[8px] text-[10px] font-medium">
                  <span>{item.label}</span><span>{money(item.amount)}</span>
                </span>
              ))}
            </div>
            <Totals doc={doc} items={items} kind={type.kind} />
          </>
        )}
        {visibility.payments && (
          <div className={`flex justify-between rounded-[6px] border-[1px] border-solid px-[10px] py-[6px] text-[8px] ${RULE}`}>
            <span className={MUTED}>Payment history</span><span>05 Apr 2025 · UPI · {money(3000)}</span>
          </div>
        )}
        <Account doc={doc} />
        <SignOff doc={doc} paid={paid} />
      </div>
      <div className="px-[16px] pt-[10px] text-[9px] leading-[13px]">
        <span className={MUTED}>{type.kind === "settlement" ? "Terms & Conditions" : "T&C :"}</span>
        <RichView html={doc.closing} />
      </div>
    </>
  );
}

InvoiceBody.propTypes = { doc: PropTypes.object.isRequired, paid: PropTypes.bool };

function ReceiptBody({ doc }) {
  const { type, visibility } = doc;
  const config = RECEIPT[type.kind];
  const no = `${doc.numbering.prefix}-${doc.numbering.suffix}`;
  const meta = [["Receipt No", no], ["Date", SAMPLE.date], ["Time", SAMPLE.time], ["Payment Mode", "UPI / Net Banking"], ["Transaction ID", "87665545209"]];
  return (
    <div className="flex flex-col gap-[16px] px-[28px]">
      <div className="flex items-start justify-between gap-[12px]">
        <Billed doc={doc} stayLabel={config.stay ? "Stay Details" : ""} />
        <MetaRows rows={meta} />
      </div>
      <div className={`flex overflow-hidden rounded-[10px] border-[1px] border-solid ${RULE}`}>
        <div className="flex flex-1 flex-col justify-center gap-[4px] px-[16px] py-[14px] text-[10px]">
          {config.label}
          {config.flow && <span className="text-[9px] text-[color:var(--ds-text-primary)]">Owner → Tenant</span>}
        </div>
        <div className="flex flex-1 flex-col justify-center gap-[4px] border-l-[1px] border-solid border-l-[color:var(--ds-border-default)] bg-[var(--ds-success-50)] px-[12px] py-[10px]">
          <span className="border-l-[3px] border-solid border-l-[color:var(--ds-text-success)] pl-[8px] text-[16px] font-semibold">{money(config.amount)}</span>
          <span className={`text-[7px] ${MUTED}`}>{amountInWords(config.amount)}</span>
        </div>
      </div>
      <div className="flex items-start justify-between gap-[16px]">
        <div className="flex max-w-[300px] flex-col gap-[4px] text-[9px] leading-[13px]">
          <span className="font-semibold">Acknowledgement</span>
          <RichView html={doc.closing} />
        </div>
        {visibility.signature && (
          <div className="flex flex-col items-center gap-[3px]">
            <SignatureMark signature={doc.signature} />
            <span className="text-[8px]">Authorized Signature</span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-[16px]">
        <RichView html={doc.notes} className={`max-w-[260px] text-[10px] leading-[15px] ${MUTED}`} />
        <span className="-rotate-[4deg] rounded-[4px] border-[2px] border-solid border-[color:var(--ds-text-success)] px-[8px] py-[2px] text-[13px] font-bold tracking-[0.5px] text-[color:var(--ds-text-success)]">
          {config.stamp}
        </span>
      </div>
      <div className="flex flex-col gap-[6px] text-[9px]">
        <span className={MUTED}>Payment for</span>
        <div className={`grid grid-cols-4 rounded-[8px] border-[1px] border-solid px-[10px] py-[8px] ${RULE}`}>
          <span className="text-[8px] font-medium uppercase">Invoice No</span>
          <span className="text-[8px] font-medium uppercase">Inv Date</span>
          <span className="text-[8px] font-medium uppercase">Invoice Amount</span>
          <span className="text-right text-[8px] font-medium uppercase">Payment Amount</span>
          <span className="pt-[6px] text-[color:var(--ds-text-link)] underline">INV 505</span>
          <span className="pt-[6px]">12 Dec 2025</span>
          <span className="pt-[6px]">{money(9270)}</span>
          <span className="pt-[6px] text-right">{money(9270)}</span>
        </div>
        {visibility.payments && <span className={`text-[8px] ${MUTED}`}>Earlier payment · 05 Mar 2025 · UPI · {money(3000)}</span>}
        {visibility.adjustments && <span className={`text-[8px] ${MUTED}`}>Adjustment · Discount applied − {money(200)}</span>}
        {visibility.generatedBy && <span className={`text-[8px] ${MUTED}`}>Generated by Admin · {SAMPLE.generated}</span>}
      </div>
    </div>
  );
}

ReceiptBody.propTypes = { doc: PropTypes.object.isRequired };

/**
 * One printed document (A4 width, 595px) for an invoice or receipt, drawn
 * from a resolved document (Global Branding + the template's own content).
 * Scaled and cropped by PreviewFrame; used by the live preview and the
 * list thumbnails alike. Sample tenant and amounts only.
 */
function DocumentPreview({ doc, paid = false }) {
  const invoice = doc.type.group === GROUPS.INVOICE;
  return (
    <div className="flex min-h-[842px] w-[595px] flex-col bg-white font-gilroy text-[10px] leading-[14px] text-[color:var(--ds-text-default)]">
      <Header doc={doc} />
      <h3 className="m-0 px-[28px] py-[14px] text-center text-[13px] font-medium">{doc.type.title}</h3>
      {invoice ? <InvoiceBody doc={doc} paid={paid} /> : <ReceiptBody doc={doc} />}
      <div className={`mt-auto flex justify-between gap-[12px] border-t-[1px] border-solid px-[60px] py-[10px] text-[9px] ${RULE} ${MUTED}`}>
        {doc.footerText ? (
          <span className="w-full text-center">{doc.footerText}</span>
        ) : (
          <>
            <span>email : <span className="text-[color:var(--ds-text-default)]">{doc.email}</span></span>
            <span>Contact : <span className="text-[color:var(--ds-text-default)]">{doc.phone}</span></span>
          </>
        )}
      </div>
    </div>
  );
}

DocumentPreview.propTypes = { doc: PropTypes.object.isRequired, paid: PropTypes.bool };

export default DocumentPreview;
