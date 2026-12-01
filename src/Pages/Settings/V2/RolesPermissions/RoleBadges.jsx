import React from "react";
import PropTypes from "prop-types";
import { LockClosedIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import { DsBadge, DsIconTile } from "../../../../DesignSystem";

/** Icon tile for a role: lock for system roles, shield for custom ones. Shared by the card, table and details. */
export function RoleMark({ role, size = 44 }) {
  return (
    <DsIconTile icon={role.system ? LockClosedIcon : ShieldCheckIcon} tone={role.system ? "primary" : "violet"} size={size} />
  );
}

RoleMark.propTypes = { role: PropTypes.shape({ system: PropTypes.bool }).isRequired, size: PropTypes.number };

/** "System role" / "Custom role" badge. */
export function RoleKind({ role }) {
  return (
    <DsBadge size="xs" tone={role.system ? "neutral" : "primary"} className="shrink-0">
      {role.system ? "System role" : "Custom role"}
    </DsBadge>
  );
}

RoleKind.propTypes = { role: PropTypes.shape({ system: PropTypes.bool }).isRequired };
