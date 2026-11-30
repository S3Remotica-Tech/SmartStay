import React from "react";
import PropTypes from "prop-types";
import { FaWhatsapp } from "react-icons/fa";
import { BellAlertIcon, ChatBubbleOvalLeftEllipsisIcon, EnvelopeIcon } from "@heroicons/react/24/solid";
import tenantAppGlyph from "../assets/tenant-app-glyph.svg";

// Coloured logo for a message channel, so each column of a notifications
// matrix is easy to spot: an app-icon style circle (soft top-to-bottom
// gradient, a thin inner highlight and a small drop shadow) with a solid
// white mark. The Tenant app icon is Figma "Tenant app icon" (256:17550):
// brand-blue circle, SmartStay house glyph and a "TENANT" label; the label
// only shows from 48px, smaller it can't be read.

const DESIGN = 107; // Figma frame width of the Tenant app icon.
const TILE = "inline-flex shrink-0 items-center justify-center rounded-full text-white [box-shadow:var(--ds-shadow-channel)]";

function TenantAppIcon({ size }) {
  const withLabel = size >= 48;
  const scale = size / DESIGN;
  const glyph = withLabel ? 50.816 * scale : size * 0.54;
  return (
    <span aria-hidden="true" className={`${TILE} flex-col bg-[var(--ds-bg-primary)]`} style={{ width: size, height: size }}>
      <img src={tenantAppGlyph} alt="" className="block" style={{ width: glyph, height: glyph }} />
      {withLabel && (
        <span
          className="font-gilroy font-bold uppercase leading-[1.44] text-white"
          style={{ fontSize: 11.306 * scale, letterSpacing: 0.3392 * scale, marginTop: 3.66 * scale }}
        >
          Tenant
        </span>
      )}
    </span>
  );
}

TenantAppIcon.propTypes = { size: PropTypes.number.isRequired };

// react-icons size by `size`, not width/height.
const WhatsAppMark = ({ width }) => <FaWhatsapp aria-hidden="true" size={width} className="block" />;
WhatsAppMark.propTypes = { width: PropTypes.number.isRequired };

// `scale`: the mark's size as a share of the circle (logos differ in visual weight).
const CHANNELS = {
  whatsapp: { from: "var(--ds-brand-whatsapp-from)", to: "var(--ds-brand-whatsapp-to)", Mark: WhatsAppMark, scale: 0.6 },
  sms: { from: "var(--ds-brand-sms-from)", to: "var(--ds-brand-sms-to)", Mark: ChatBubbleOvalLeftEllipsisIcon, scale: 0.54 },
  email: { from: "var(--ds-brand-email-from)", to: "var(--ds-brand-email-to)", Mark: EnvelopeIcon, scale: 0.52 },
  push: { from: "var(--ds-brand-push-from)", to: "var(--ds-brand-push-to)", Mark: BellAlertIcon, scale: 0.54 },
};

function DsChannelIcon({ channel, size = 28 }) {
  if (channel === "app") return <TenantAppIcon size={size} />;
  const item = CHANNELS[channel];
  if (!item) return null;
  const { Mark } = item;
  const mark = Math.round(size * item.scale);
  return (
    <span
      aria-hidden="true"
      className={TILE}
      style={{ width: size, height: size, backgroundImage: `linear-gradient(180deg, ${item.from} 0%, ${item.to} 100%)` }}
    >
      <Mark aria-hidden="true" width={mark} height={mark} className="block" />
    </span>
  );
}

DsChannelIcon.propTypes = {
  /** whatsapp | sms | email | push | app (Tenant app). */
  channel: PropTypes.oneOf(["whatsapp", "sms", "email", "push", "app"]).isRequired,
  size: PropTypes.number,
};

export default DsChannelIcon;
