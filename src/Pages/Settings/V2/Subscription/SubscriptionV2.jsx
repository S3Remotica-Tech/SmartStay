/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { BuildingOfficeIcon, ExclamationTriangleIcon, LockClosedIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { DsButton, DsIcon, DsPageHeader, DsRoot, DsTextLink } from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import { StateCard } from "../BillingRule/BillingRuleParts";
import StatusCard from "./StatusCard";
import { BillingSection, PastInvoicesSection, PaymentMethodsSection } from "./BillingSections";
import InvoiceInfoSection from "./InvoiceInfoSection";
import PlansPanel from "./PlansPanel";
import { AutoRenewDialog, CheckoutDialog, ContactSalesDialog, UsageDialog } from "./SubscriptionDialogs";
import { planById, subscriptionView } from "./lib/subscription";
import * as service from "./lib/subscriptionService";
import "./subscription.css";

const PAGES = {
  billing: { title: "Billing", description: "Your current plan, payment methods and invoices.", route: "subscription" },
  plans: { title: "Plans", description: "Compare plans and upgrade when you need more.", route: "allplans" },
};

/**
 * Settings → Billing & plans on Design System v2, behind
 * VITE_SUBSCRIPTION_V2. Two settings sub-pages under "Billing & plans":
 * Billing (/subscription — Figma "Billing cards" 5221:143609 + the ClickUp-style
 * billing layout): status card, payment methods, invoice information, past
 * invoices. Plans (/allplans — Figma "Upgrade" 5213:138607): plan cards, the
 * sticky "Compare all features" table and checkout. All data goes through lib/subscriptionService.js
 * (dummy until the API exists — see src/Pages/Settings/V2/Subscription/plan.md).
 */
function SubscriptionV2({ page = "billing" }) {
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const { canReadModule: canRead } = useHasPermission("Subscription");

  const navigate = useNavigate();
  const isPlans = page === "plans";
  const [scenario, setScenario] = useState("active");
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [cycle, setCycle] = useState("monthly");
  const [dialog, setDialog] = useState(null); // { type, ...args }
  const [bannerHidden, setBannerHidden] = useState(false);
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    if (!hostelId) return;
    const request = ++requestRef.current;
    setError(false);
    try {
      const next = await service.loadBilling(hostelId, scenario);
      if (request !== requestRef.current) return; // a newer load is on its way
      setData(next);
      setCycle(next.subscription.cycle || "monthly");
    } catch {
      if (request === requestRef.current) setError(true);
    }
  }, [hostelId, scenario]);

  // A new property starts from the skeleton; a preview-state change swaps in place.
  useEffect(() => {
    setData(null);
    setDialog(null);
  }, [hostelId]);
  useEffect(() => {
    setBannerHidden(false);
    load();
  }, [load]);

  const sub = data?.subscription;
  const view = useMemo(() => subscriptionView(sub), [sub]);
  const patch = (changes) => setData((prev) => ({ ...prev, ...changes }));
  const close = () => setDialog(null);
  const goPage = (key) => navigate(`/settings/${hostelId}/${PAGES[key].route}`);
  const goPlans = () => {
    close();
    if (!isPlans) goPage("plans");
  };

  // ---- actions (each one goes through the service, then updates local state) ----
  const checkout = async (planId, chosenCycle) => {
    const next = await service.startCheckout(hostelId, planId, chosenCycle);
    setData(next);
    setCycle(chosenCycle);
    setScenario("active");
    goPage("billing");
    toast.success(`You're on ${planById(planId)?.name} now. The invoice is on its way to your email.`);
  };

  const actions = {
    onUpgrade: goPlans,
    onSeePlans: goPlans,
    onChoosePlan: goPlans,
    onRenew: (planId) => setDialog({ type: "checkout", planId: planId || sub.planId, cycle: sub.cycle || "monthly" }),
    onContactSales: () => setDialog({ type: "sales" }),
    onToggleAutoRenew: () => setDialog({ type: "autorenew" }),
    canViewInvoice: Boolean(data?.invoices?.length) && !invoiceBusy,
    onViewInvoice: async () => {
      const latest = data.invoices[0];
      setInvoiceBusy(true);
      try {
        await service.downloadInvoice(hostelId, latest);
        toast.success(`Invoice ${latest.number} downloaded`);
      } catch {
        toast.error("Couldn't download the invoice. Try again.");
      } finally {
        setInvoiceBusy(false);
      }
    },
  };

  const bannerText = {
    "trial-ending": `Your free trial ends in ${view.daysLeft} ${view.daysLeft === 1 ? "day" : "days"}.`,
    renewing: sub?.autoRenew ? null : `Your subscription expires in ${view.daysLeft} ${view.daysLeft === 1 ? "day" : "days"}.`,
  }[view.kind];

  const previewSwitch = service.SHOW_PREVIEW_SWITCH && (
    <label className="flex items-center gap-[8px] text-[12px] leading-[16px] text-[color:var(--ds-text-placeholder)]">
      Preview state
      <select
        value={scenario}
        onChange={(event) => setScenario(event.target.value)}
        className="h-[32px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-strong)] bg-[var(--ds-bg-surface)] px-[8px] text-[13px] text-[color:var(--ds-text-default)]"
      >
        {service.PREVIEW_SCENARIOS.map((option) => (
          <option key={option.key} value={option.key}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );

  let body;
  if (!canRead) {
    body = <StateCard icon={LockClosedIcon} title="No access to billing" message="Ask the account owner to give your role access to Subscription." />;
  } else if (!hostelId) {
    body = <StateCard icon={BuildingOfficeIcon} title="Pick a property" message="Switch to a property to see its subscription and billing." />;
  } else if (error) {
    body = (
      <StateCard
        alert
        icon={ExclamationTriangleIcon}
        title="Couldn't load billing"
        message="Check your connection and try again."
        action={
          <DsButton size="md" onClick={load}>
            Try again
          </DsButton>
        }
      />
    );
  } else if (!data) {
    body = (
      <div className="flex w-full flex-col gap-[16px]" aria-busy="true" aria-label="Loading billing">
        {[188, 120, 200].map((height) => (
          <div key={height} className="w-full animate-pulse rounded-[var(--ds-radius-md)] bg-[var(--ds-bg-surface-muted)]" style={{ height }} />
        ))}
      </div>
    );
  } else if (isPlans) {
    body = (
      <PlansPanel
        sub={sub}
        view={view}
        usage={data.usage}
        cycle={cycle}
        onCycleChange={setCycle}
        onCheckout={(planId, chosenCycle) => setDialog({ type: "checkout", planId, cycle: chosenCycle })}
        onContactSales={actions.onContactSales}
        onViewUsage={() => setDialog({ type: "usage" })}
      />
    );
  } else {
    body = (
      <>
        <BillingSection
          title="Current subscription"
          action={
            <DsButton size="sm" onClick={goPlans}>
              Explore plans
            </DsButton>
          }
        >
          <StatusCard key={`${scenario}-${view.kind}`} sub={sub} view={view} {...actions} />
        </BillingSection>
        <PaymentMethodsSection
          delay={80}
          methods={data.paymentMethods}
          onAdd={async (type) => {
            patch({ paymentMethods: await service.addPaymentMethod(hostelId, type) });
            toast.success("Payment method added");
          }}
          onMakeDefault={async (id) => patch({ paymentMethods: await service.makeDefaultPaymentMethod(hostelId, id) })}
          onRemove={async (id) => {
            patch({ paymentMethods: await service.removePaymentMethod(hostelId, id) });
            toast.success("Payment method removed");
          }}
        />
        <InvoiceInfoSection
          delay={160}
          invoiceEmails={data.invoiceEmails}
          billingAddress={data.billingAddress}
          memo={data.memo}
          onToggleEmails={async (enabled) => {
            patch({ invoiceEmails: enabled });
            try {
              await service.saveInvoiceEmails(hostelId, enabled);
            } catch {
              patch({ invoiceEmails: !enabled });
              toast.error("Couldn't save. Try again.");
            }
          }}
          onSaveAddress={async (address) => {
            patch({ billingAddress: await service.saveBillingAddress(hostelId, address) });
            toast.success("Billing address saved");
          }}
          onSaveMemo={async (memo) => {
            patch({ memo: await service.saveInvoiceMemo(hostelId, memo) });
            toast.success(memo.trim() ? "Memo saved" : "Memo removed");
          }}
        />
        <PastInvoicesSection
          delay={240}
          invoices={data.invoices}
          onDownload={async (invoice) => {
            await service.downloadInvoice(hostelId, invoice);
            toast.success(`Invoice ${invoice.number} downloaded`);
          }}
        />
      </>
    );
  }

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      {data && bannerText && !bannerHidden && (
        <div role="status" className="flex w-full items-center gap-[10px] border-b-[1px] border-solid border-[color:var(--sub-amber-border)] bg-[image:var(--sub-gradient-banner)] px-[16px] py-[10px] lg:px-[24px]">
          <DsIcon src={ExclamationTriangleIcon} size={18} className="text-[color:var(--sub-amber-text)]" />
          <p className="flex-1 text-[14px] leading-[20px] text-[color:var(--ds-text-default)]">
            <span className="font-semibold">Note:</span> {bannerText}{" "}
            <DsTextLink className="font-semibold underline" onClick={view.kind === "renewing" ? actions.onToggleAutoRenew : goPlans}>
              {view.kind === "renewing" ? "Renew now →" : "Upgrade now →"}
            </DsTextLink>
          </p>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setBannerHidden(true)}
            className="flex size-[28px] items-center justify-center rounded-[var(--ds-radius-sm)] text-[color:var(--ds-text-secondary)] hover:bg-[var(--ds-bg-surface-hover)]"
          >
            <DsIcon src={XMarkIcon} size={14} />
          </button>
        </div>
      )}
      <DsPageHeader
        title={PAGES[isPlans ? "plans" : "billing"].title}
        description={PAGES[isPlans ? "plans" : "billing"].description}
        actions={previewSwitch}
      />
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-[28px] p-[16px] lg:p-[24px]">
        {body}
      </div>

      {dialog?.type === "checkout" && (
        <CheckoutDialog planId={dialog.planId} initialCycle={dialog.cycle} currentPlanId={view.kind === "trial-expired" ? null : sub?.planId} onClose={close} onConfirm={checkout} />
      )}
      {dialog?.type === "sales" && <ContactSalesDialog onClose={close} onSubmit={(note) => service.requestSalesCall(hostelId, note)} />}
      {dialog?.type === "usage" && data && <UsageDialog usage={data.usage} plan={view.plan} onClose={close} onUpgrade={goPlans} />}
      {dialog?.type === "autorenew" && (
        <AutoRenewDialog
          enabled={sub.autoRenew}
          endDate={sub.endDate}
          onClose={close}
          onConfirm={async (enabled) => {
            await service.setAutoRenew(hostelId, enabled);
            patch({ subscription: { ...sub, autoRenew: enabled } });
          }}
        />
      )}
    </DsRoot>
  );
}

SubscriptionV2.propTypes = {
  page: PropTypes.oneOf(["billing", "plans"]),
};

export default withErrorBoundary(SubscriptionV2);
