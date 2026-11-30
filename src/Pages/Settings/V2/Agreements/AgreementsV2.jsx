/* eslint-disable react-hooks/exhaustive-deps */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { BuildingOfficeIcon, DocumentTextIcon, FunnelIcon, LockClosedIcon, MagnifyingGlassIcon, PlusIcon } from "@heroicons/react/24/outline";
import { DsButton, DsCard, DsFilterDropdown, DsIcon, DsInfoNote, DsPageHeader, DsRoot, DsSearchField } from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import Skeleton from "../../../../Utils/Skeleton";
import { StateCard } from "../BillingRule/BillingRuleParts";
import { hostelInfo } from "../BillTemplates/lib/billTemplates";
import AgreementCard from "./AgreementCard";
import { DeleteDialog, DisableDialog } from "./AgreementDialogs";
import AgreementEditor from "./AgreementEditor";
import AgreementPreview from "./AgreementPreview";
import { liveContentOf, matches, statusOf } from "./lib/agreements";
import { deleteAgreement, duplicateAgreement, loadAgreements, setAgreementEnabled } from "./lib/agreementsService";

const NEW_ID = "new";
const STATUSES = [
  { value: "active", label: "Active", empty: "No active agreements" },
  { value: "draft", label: "Draft", empty: "No drafts" },
  { value: "disabled", label: "Disabled", empty: "No disabled agreements" },
];

function LoadingState() {
  return (
    <div className="flex flex-col gap-[12px]" aria-busy="true">
      {[0, 1, 2].map((key) => (
        <DsCard key={key} className="flex items-start gap-[14px] p-[16px]">
          <Skeleton className="size-[40px]" />
          <div className="flex flex-1 flex-col gap-[8px]">
            <Skeleton className="h-[18px] w-[40%]" />
            <Skeleton className="h-[14px] w-[70%]" />
          </div>
        </DsCard>
      ))}
    </div>
  );
}

/**
 * Settings → PG configuration → Agreements & policies, on Design System v2,
 * behind VITE_AGREEMENTS_V2. Any number of agreements can be active at once;
 * at check-in the team picks the ones the tenant signs. A card opens a
 * full-screen editor for that one template (?doc=<id>, or ?doc=new).
 * Templates run on a dummy service until the backend has them.
 */
function AgreementsV2() {
  const [params, setParams] = useSearchParams();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const details = useSelector((state) => state.UsersList?.hotelDetailsinPg);
  const { canReadModule: canRead, canWriteModule: canWrite, canUpdateModule: canUpdate, canDeleteModule: canDelete } = useHasPermission("Agreement");
  const permissions = { canWrite: Boolean(canWrite), canUpdate: Boolean(canUpdate), canDelete: Boolean(canDelete) };

  const [templates, setTemplates] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [loadCount, setLoadCount] = useState(0);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState("");
  const [dialog, setDialog] = useState(null); // { kind: "disable" | "delete", template }
  const [previewing, setPreviewing] = useState(null);
  const reload = useCallback(() => setLoadCount((count) => count + 1), []);

  const filter = STATUSES.find((item) => item.value === params.get("status")) || null;
  const docId = params.get("doc");
  const hostel = hostelInfo(details);
  const ready = status === "ready";

  const setView = (next, replace = Boolean(next.doc)) => {
    const nextParams = {};
    if (next.status) nextParams.status = next.status;
    if (next.doc) nextParams.doc = next.doc;
    // An open editor replaces the list entry, so Back never lands on a stale one.
    setParams(nextParams, { replace });
  };

  useEffect(() => {
    if (!hostelId || !canRead) return undefined;
    let cancelled = false;
    setStatus("loading");
    loadAgreements(hostelId)
      .then((next) => {
        if (cancelled) return;
        setTemplates(next);
        setStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(error?.message || "Couldn't load the agreements. Please try again.");
        setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [hostelId, canRead, loadCount]);

  const upsert = (template) =>
    setTemplates((prev) => (prev.some((item) => item.id === template.id) ? prev.map((item) => (item.id === template.id ? template : item)) : [template, ...prev]));
  const removeLocal = (id) => setTemplates((prev) => prev.filter((item) => item.id !== id));

  const open = (id) => setView({ status: filter?.value, doc: id });
  const closeEditor = () => setView({ status: filter?.value }, true);

  const run = async (name, work) => {
    setBusy(name);
    try {
      await work();
      return true;
    } catch (error) {
      toast.error(error?.message || "Something went wrong. Please try again.");
      return false;
    } finally {
      setBusy("");
    }
  };

  const onAction = (action, template) => {
    if (action === "open") open(template.id);
    else if (action === "preview") setPreviewing(template);
    else if (action === "duplicate") {
      if (busy) return;
      run("duplicate", async () => {
        const copy = await duplicateAgreement(hostelId, liveContentOf(template));
        upsert(copy);
        toast.success(`${copy.draft.title} created`);
        open(copy.id);
      });
    } else if (action === "enable") {
      run("enable", async () => {
        upsert(await setAgreementEnabled(hostelId, template.id, true));
        toast.success("Agreement enabled");
      });
    } else setDialog({ kind: action, template });
  };

  const confirmDialog = async () => {
    const { kind, template } = dialog;
    const ok = await run(kind, async () => {
      if (kind === "delete") {
        await deleteAgreement(hostelId, template.id);
        removeLocal(template.id);
        toast.success(`${liveContentOf(template).title} deleted`);
      } else {
        upsert(await setAgreementEnabled(hostelId, template.id, false));
        toast.success("Agreement disabled");
      }
    });
    if (ok) setDialog(null);
  };

  const countOf = (status) => templates.filter((template) => statusOf(template).key === status).length;
  const inTab = templates.filter((template) => !filter || statusOf(template).key === filter.value);
  const visible = inTab.filter((template) => matches(template, search));
  const activeCount = templates.filter((template) => statusOf(template).key === "active").length;
  const editing = ready && docId && docId !== NEW_ID ? templates.find((item) => item.id === docId) : null;
  const creating = ready && docId === NEW_ID && permissions.canWrite;

  // Switching property closes the open editor (its template belongs to the old one).
  const hostelRef = useRef(hostelId);
  useEffect(() => {
    const previous = hostelRef.current;
    if (previous === hostelId) return;
    hostelRef.current = hostelId;
    if (previous && docId) closeEditor();
  }, [hostelId]);

  // A ?doc that can't open (deleted template, no permission to create) falls back to the list.
  useEffect(() => {
    if (!ready || !docId || editing || creating) return;
    if (docId !== NEW_ID) toast.info("That agreement no longer exists.");
    closeEditor();
  }, [ready, docId, Boolean(editing), creating]);

  const newButton = permissions.canWrite ? (
    <DsButton variant="primary" size="md" onClick={() => open(NEW_ID)}>
      <DsIcon src={PlusIcon} size={16} />
      New template
    </DsButton>
  ) : null;

  let body;
  if (!hostelId) {
    body = <StateCard icon={BuildingOfficeIcon} title="Pick a property" message="Switch to a property to see and change its agreements." />;
  } else if (!canRead) {
    body = <StateCard icon={LockClosedIcon} title="You don't have access to agreements" message="Ask an admin to give your role Agreement access." />;
  } else if (status === "loading") {
    body = <LoadingState />;
  } else if (status === "error") {
    body = <StateCard alert icon={DocumentTextIcon} title="Couldn't load the agreements" message={loadError} action={<DsButton onClick={reload}>Retry</DsButton>} />;
  } else if (templates.length === 0) {
    body = <StateCard icon={DocumentTextIcon} title="Create your first agreement" message="Write the rules and terms once. Tenant details are filled in at check-in." action={newButton} />;
  } else {
    body = (
      <>
        <DsInfoNote title={`${activeCount} active agreement${activeCount === 1 ? "" : "s"}`}>
          Keep as many agreements active as you need. At check-in, your team picks the ones the tenant signs.
        </DsInfoNote>
        <div className="flex flex-wrap items-center gap-[12px]">
          <DsSearchField value={search} onChange={setSearch} placeholder="Search by title, code or description" label="Search agreements" className="w-full sm:w-[360px]" />
          <DsFilterDropdown
            label="Status"
            icon={FunnelIcon}
            options={STATUSES.map((item) => ({ value: item.value, label: `${item.label} (${countOf(item.value)})` }))}
            value={filter?.value || ""}
            onChange={(status) => setView({ status })}
          />
        </div>
        {visible.length === 0 ? (
          <StateCard
            icon={search ? MagnifyingGlassIcon : DocumentTextIcon}
            title={search ? "No agreements match your search" : filter?.empty}
            message={search ? "Try another title or code." : "Agreements show up here when they're in this state."}
            action={search ? <DsButton onClick={() => setSearch("")}>Clear search</DsButton> : <DsButton onClick={() => setView({})}>Show all agreements</DsButton>}
          />
        ) : (
          <div className="flex flex-col gap-[12px]">
            {visible.map((template) => (
              <AgreementCard key={template.id} template={template} permissions={permissions} busy={Boolean(busy)} onAction={onAction} />
            ))}
          </div>
        )}
      </>
    );
  }

  const dialogTitle = dialog ? liveContentOf(dialog.template).title : "";
  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <div className="contents" inert={editing || creating || previewing ? "" : undefined}>
        <DsPageHeader
          title="Agreements & policies"
          description="Rental agreements and house policies your tenants sign at check-in."
          actions={ready && templates.length > 0 ? newButton : null}
        />
        <div className="flex w-full flex-col gap-[16px] p-[16px] lg:p-[20px]">
          {body}
        </div>
      </div>

      {creating && (
        <AgreementEditor key={`${hostelId}-new`} template={null} templates={templates} hostel={hostel} hostelId={hostelId} permissions={permissions}
          onChanged={upsert} onDeleted={removeLocal} onOpen={open} onClose={closeEditor} />
      )}
      {editing && (
        <AgreementEditor key={`${hostelId}-${editing.id}`} template={editing} templates={templates} hostel={hostel} hostelId={hostelId} permissions={permissions}
          onChanged={upsert} onDeleted={(id) => { removeLocal(id); closeEditor(); }} onOpen={open} onClose={closeEditor} />
      )}
      {previewing && <AgreementPreview content={liveContentOf(previewing)} code={previewing.code} hostel={hostel} onClose={() => setPreviewing(null)} />}
      {dialog?.kind === "disable" && <DisableDialog title={dialogTitle} busy={busy === "disable"} onConfirm={confirmDialog} onClose={() => setDialog(null)} />}
      {dialog?.kind === "delete" && <DeleteDialog title={dialogTitle} busy={busy === "delete"} onConfirm={confirmDialog} onClose={() => setDialog(null)} />}
    </DsRoot>
  );
}

export default withErrorBoundary(AgreementsV2);
