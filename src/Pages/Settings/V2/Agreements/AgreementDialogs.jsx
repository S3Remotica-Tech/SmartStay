import React from "react";
import PropTypes from "prop-types";
import { CheckCircleIcon, NoSymbolIcon, TrashIcon } from "@heroicons/react/24/outline";
import { DsDialog } from "../../../../DesignSystem";

/** Activating makes the agreement (or its new version) the one handed out at check-in. */
export function ActivateDialog({ title, liveVersion, busy, onConfirm, onClose }) {
  return (
    <DsDialog
      title={liveVersion ? "Activate these changes?" : "Activate agreement?"}
      description={
        liveVersion
          ? `Tenants who check in from now get v${liveVersion + 1}. Agreements already signed don't change.`
          : `${title} can be picked at check-in from now on. Other active agreements stay active.`
      }
      icon={CheckCircleIcon}
      tone="primary"
      confirmLabel="Activate"
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

ActivateDialog.propTypes = { title: PropTypes.string.isRequired, liveVersion: PropTypes.number, busy: PropTypes.bool, onConfirm: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired };

export function DisableDialog({ title, busy, onConfirm, onClose }) {
  return (
    <DsDialog
      title={`Disable ${title}?`}
      description="It can't be picked at check-in until you enable it again. Agreements tenants already signed are kept."
      icon={NoSymbolIcon}
      tone="warning"
      confirmLabel="Disable"
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

DisableDialog.propTypes = { title: PropTypes.string.isRequired, busy: PropTypes.bool, onConfirm: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired };

export function DeleteDialog({ title, busy, onConfirm, onClose }) {
  return (
    <DsDialog
      title={`Delete ${title}?`}
      description="The template and its versions are removed for good. Agreements tenants already signed are kept."
      icon={TrashIcon}
      tone="danger"
      danger
      confirmLabel="Delete"
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

DeleteDialog.propTypes = { title: PropTypes.string.isRequired, busy: PropTypes.bool, onConfirm: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired };
