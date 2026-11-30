import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { BellIcon, BuildingOfficeIcon } from "@heroicons/react/24/outline";
import { DsCard, DsInfoNote, DsLinkRow, DsPageHeader, DsRoot, DsTextLink } from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { StateCard } from "../BillingRule/BillingRuleParts";
import NotificationsCard from "./NotificationsCard";
import { TENANT_CHANNELS, TENANT_EVENTS, useInstantToggles, withCell } from "./lib/notifications";
import { PREFERENCES_LIVE, loadTenantNotifications, saveTenantNotification } from "./lib/notificationsService";

const LEGACY = TENANT_EVENTS.filter((event) => event.legacyWhatsApp !== undefined);

/**
 * Settings → PG configuration → Notifications on Design System v2, behind
 * VITE_NOTIFICATIONS_V2: which automatic messages tenants get, on which
 * channel. Each switch saves at once. Where updates reach the team is per
 * person, in My profile; what tenants can request in the app is in Tenant
 * app controls — both are linked from here.
 */
function NotificationsV2() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  // The old screen's four WhatsApp switches (Redux + localStorage, the same
  // for every property). Kept as the source for those cells: Assign booking reads index 3.
  const whatsapp = useSelector((state) => state.InvoiceList?.whatsappSettings) || {};

  const state = useInstantToggles(
    () => (hostelId ? loadTenantNotifications(hostelId) : Promise.resolve(null)),
    (event, channel, enabled) => saveTenantNotification(hostelId, event, channel, enabled),
    [hostelId],
  );

  const value = state.value
    ? LEGACY.reduce((acc, event) => withCell(acc, event.key, "whatsapp", Boolean(whatsapp[event.legacyWhatsApp])), state.value)
    : null;

  const onToggle = (event, channel, enabled) => {
    const legacy = LEGACY.find((item) => item.key === event);
    if (channel === "whatsapp" && legacy) {
      dispatch({ type: "TOGGLE_WHATSAPP_SETTING", payload: { id: legacy.legacyWhatsApp, value: enabled } });
      state.markSaved();
    } else state.toggle(event, channel, enabled);
  };

  const goTo = (path) => navigate(`../${path}`, { relative: "path" });

  const body = !hostelId ? (
    <StateCard icon={BuildingOfficeIcon} title="Pick a property" message="Switch to a property to see and change the messages its tenants get." />
  ) : (
    <>
      <NotificationsCard
        title="Messages to tenants"
        description={`Sent automatically when something happens.${PREFERENCES_LIVE ? " Changes save instantly." : ""}`}
        caption="Messages to tenants"
        columns={TENANT_CHANNELS}
        rows={TENANT_EVENTS}
        state={{ ...state, value }}
        onToggle={onToggle}
        disabled={!PREFERENCES_LIVE}
        note={
          <>
            {!PREFERENCES_LIVE && (
              <DsInfoNote title="Coming soon">These settings are shown for reference. You&apos;ll be able to change them once notifications go live.</DsInfoNote>
            )}
            <DsInfoNote title="About these channels">
              WhatsApp for advance, bill, receipt and welcome messages applies to all your properties. The Tenant app column reaches only tenants who use the SmartStay tenant app; what they can request there, like a bed change or move-out notice, is set in{" "}
              <DsTextLink className="!text-[13px]" onClick={() => goTo("tenant-app-controls")}>Tenant app controls</DsTextLink>.
            </DsInfoNote>
          </>
        }
      />
      <DsCard className="w-full px-[8px] py-[4px]">
        <DsLinkRow
          icon={BellIcon}
          iconSize={18}
          title="Your own alerts"
          description="Where rent, booking and complaint updates reach you and your team is set per person, in My profile."
          last
          onClick={() => goTo("general")}
        />
      </DsCard>
    </>
  );

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader title="Notifications" description="The automatic messages your tenants get, and how they get them." />
      <div className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]">{body}</div>
    </DsRoot>
  );
}

export default withErrorBoundary(NotificationsV2);
