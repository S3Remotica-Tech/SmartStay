/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { BuildingOfficeIcon, DocumentTextIcon, GlobeAltIcon, LockClosedIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { DsBadge, DsButton, DsCard, DsIcon, DsPageHeader, DsRoot, DsTabs } from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import Skeleton from "../../../../Utils/Skeleton";
import { StateCard } from "../BillingRule/BillingRuleParts";
import GlobalBrandingEditor from "./GlobalBrandingEditor";
import TemplateCard from "./TemplateCard";
import TemplateEditor from "./TemplateEditor";
import { LogoMark } from "./DocumentParts";
import { GLOBAL_ID, GROUPS, hostelInfo, overridingTemplates } from "./lib/billTemplates";
import { loadBillTemplates } from "./lib/billTemplatesService";

const TABS = [
  { key: "invoices", group: GROUPS.INVOICE, label: "Invoices" },
  { key: "receipts", group: GROUPS.RECEIPT, label: "Receipts" },
];

function LoadingState() {
  return (
    <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
      {[0, 1, 2].map((key) => (
        <DsCard key={key} className="flex flex-col gap-[12px] p-[16px]">
          <Skeleton className="h-[260px] w-full" />
          <Skeleton className="h-[18px] w-[60%]" />
          <Skeleton className="h-[14px] w-[40%]" />
        </DsCard>
      ))}
    </div>
  );
}

/**
 * Settings → PG configuration → Bill templates (new), on Design System v2,
 * behind VITE_BILL_TEMPLATES_V2. The list shows Global Branding and one
 * card per invoice / receipt; a card opens a full-screen editor for that
 * one template only (?doc=<id>, or ?doc=global). Draft, publish, versions
 * and copies run on a dummy service until the backend has them.
 */
function BillTemplatesV2() {
  const [params, setParams] = useSearchParams();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const details = useSelector((state) => state.UsersList?.hotelDetailsinPg);
  const { canReadModule: canRead, canUpdateModule: canUpdate } = useHasPermission("Bills");

  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const reload = useCallback(() => setLoadCount((count) => count + 1), []);

  const tab = TABS.find((item) => item.key === params.get("tab")) || TABS[0];
  const docId = params.get("doc");
  const hostel = hostelInfo(details);

  const setView = (next) => {
    const nextParams = {};
    if (next.tab && next.tab !== TABS[0].key) nextParams.tab = next.tab;
    if (next.doc) nextParams.doc = next.doc;
    // An open editor replaces the list entry, so Back never lands on a stale one.
    setParams(nextParams, { replace: Boolean(next.doc) });
  };

  useEffect(() => {
    if (!hostelId || !canRead) return undefined;
    let cancelled = false;
    setStatus("loading");
    loadBillTemplates(hostelId)
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(error?.message || "Couldn't load the templates. Please try again.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [hostelId, canRead, loadCount]);

  const upsert = (template) =>
    setData((prev) => ({
      ...prev,
      templates: prev.templates.some((item) => item.id === template.id)
        ? prev.templates.map((item) => (item.id === template.id ? template : item))
        : [...prev.templates, template],
    }));

  const ready = status === "ready" && data;
  const open = (id) => {
    const target = data.templates.find((item) => item.id === id);
    setView({ tab: target ? (target.group === GROUPS.INVOICE ? "invoices" : "receipts") : tab.key, doc: id });
  };
  const closeEditor = () => setView({ tab: tab.key });
  const editing = ready && docId && docId !== GLOBAL_ID ? data.templates.find((item) => item.id === docId) : null;

  const counts = (group) => (ready ? data.templates.filter((item) => item.group === group).length : undefined);
  const visible = ready ? data.templates.filter((item) => item.group === tab.group) : [];
  const customised = ready ? overridingTemplates(data.templates).length : 0;

  let body;
  if (!hostelId) {
    body = <StateCard icon={BuildingOfficeIcon} title="Pick a property" message="Switch to a property to see and change its bill templates." />;
  } else if (!canRead) {
    body = <StateCard icon={LockClosedIcon} title="You don't have access to bill templates" message="Ask an admin to give your role Bills access." />;
  } else if (status === "loading") {
    body = <LoadingState />;
  } else if (status === "error") {
    body = <StateCard alert icon={DocumentTextIcon} title="Couldn't load the templates" message={loadError} action={<DsButton onClick={reload}>Retry</DsButton>} />;
  } else {
    body = (
      <>
        <DsCard className="flex flex-wrap items-center justify-between gap-[16px] px-[20px] py-[16px]">
          <div className="flex min-w-0 items-center gap-[14px]">
            <span className="flex size-[48px] shrink-0 items-center justify-center overflow-hidden rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary-subtle)] text-[color:var(--ds-text-primary)]">
              {data.global.logo ? <LogoMark logo={data.global.logo} name={hostel.name} /> : <DsIcon src={GlobeAltIcon} size={24} />}
            </span>
            <div className="flex min-w-0 flex-col gap-[2px]">
              <span className="flex flex-wrap items-center gap-[8px] text-[16px] font-semibold leading-[24px]">
                Global Branding
                {customised > 0 && <DsBadge size="xs" tone="warning">{customised} customised</DsBadge>}
              </span>
              <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                Logo, contact, signature and bank shared by all {data.templates.length} templates. Change it once and every template follows.
              </span>
            </div>
          </div>
          <DsButton onClick={() => open(GLOBAL_ID)}>
            <DsIcon src={PencilSquareIcon} size={16} />
            {canUpdate ? "Edit branding" : "View branding"}
          </DsButton>
        </DsCard>
        <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((template) => (
            <TemplateCard key={template.id} template={template} global={data.global} hostel={hostel} canUpdate={canUpdate} onOpen={open} />
          ))}
        </div>
      </>
    );
  }

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <div className="contents" inert={docId ? "" : undefined}>
      <DsPageHeader
        title="Bill templates"
        stickyTabs
        description="Manage invoice and receipt templates, branding, signatures, bank details, notes and terms."
        tabs={<DsTabs items={TABS.map((item) => ({ key: item.key, label: item.label, count: counts(item.group) }))} value={tab.key} onChange={(key) => setView({ tab: key })} />}
      />
      <div role="tabpanel" id={`ds-tabpanel-${tab.key}`} aria-labelledby={`ds-tab-${tab.key}`} className="flex w-full flex-col gap-[16px] p-[16px] lg:p-[20px]">
        {body}
      </div>
      </div>

      {ready && docId === GLOBAL_ID && (
        <GlobalBrandingEditor
          key={hostelId}
          global={data.global}
          templates={data.templates}
          hostel={hostel}
          hostelId={hostelId}
          canUpdate={canUpdate}
          onSaved={(global) => setData((prev) => ({ ...prev, global }))}
          onClose={closeEditor}
        />
      )}
      {editing && (
        <TemplateEditor
          key={`${hostelId}-${editing.id}`}
          template={editing}
          global={data.global}
          hostel={hostel}
          hostelId={hostelId}
          canUpdate={canUpdate}
          onChanged={upsert}
          onOpen={open}
          onClose={closeEditor}
        />
      )}
    </DsRoot>
  );
}

export default withErrorBoundary(BillTemplatesV2);
