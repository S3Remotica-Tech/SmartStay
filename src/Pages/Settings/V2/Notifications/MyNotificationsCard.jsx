import React from "react";
import { DsInfoNote } from "../../../../DesignSystem";
import NotificationsCard from "./NotificationsCard";
import { PERSONAL_CHANNELS, PERSONAL_EVENTS, useInstantToggles } from "./lib/notifications";
import { PREFERENCES_LIVE, loadMyNotifications, saveMyNotification } from "./lib/notificationsService";

/**
 * My profile → Overview → Notifications (Figma 160:6054): where each update
 * reaches the signed-in person. Security alerts are always on.
 */
function MyNotificationsCard() {
  const state = useInstantToggles(loadMyNotifications, saveMyNotification, []);
  return (
    <NotificationsCard
      title="Notifications"
      description="Pick where each update reaches you. Security alerts are always on."
      caption="Your notifications"
      columns={PERSONAL_CHANNELS}
      rows={PERSONAL_EVENTS}
      state={state}
      disabled={!PREFERENCES_LIVE}
      note={
        PREFERENCES_LIVE ? null : (
          <DsInfoNote title="Coming soon">You&apos;ll be able to change these once notifications go live.</DsInfoNote>
        )
      }
    />
  );
}

export default MyNotificationsCard;
