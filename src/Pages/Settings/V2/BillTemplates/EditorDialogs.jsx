import React, { useEffect } from "react";
import PropTypes from "prop-types";
import { ExclamationTriangleIcon, RocketLaunchIcon } from "@heroicons/react/24/outline";
import { DsButton, DsDialog } from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";

/** Warns the browser before a tab close / reload while there are unsaved edits. */
export function useUnsavedGuard(dirty) {
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

/** "You have unsaved changes." Discard / Save (draft) / Continue editing. */
export function LeaveDialog({ saveLabel, saving, onDiscard, onSave, onStay }) {
  return (
    <DsDialog
      title="You have unsaved changes."
      description="Leave now and your changes are lost, or save them first."
      icon={ExclamationTriangleIcon}
      tone="warning"
      onClose={onStay}
      footer={
        <>
          <DsButton size="md" variant="destructive" onClick={onDiscard} disabled={saving}>Discard</DsButton>
          <DsButton size="md" onClick={onStay} disabled={saving}>Continue editing</DsButton>
          <DsButton size="md" variant="primary" onClick={onSave} disabled={saving}>
            {saving ? <ButtonSpinner label="Saving..." /> : saveLabel}
          </DsButton>
        </>
      }
    />
  );
}

LeaveDialog.propTypes = {
  saveLabel: PropTypes.string.isRequired,
  saving: PropTypes.bool,
  onDiscard: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  onStay: PropTypes.func.isRequired,
};

/** Publishing makes this the template used for new documents. */
export function PublishDialog({ name, busy, onConfirm, onClose }) {
  return (
    <DsDialog
      title="Publish template?"
      description={`${name} becomes the live template for future documents. Documents already sent don't change.`}
      icon={RocketLaunchIcon}
      tone="primary"
      confirmLabel="Publish"
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

PublishDialog.propTypes = { name: PropTypes.string.isRequired, busy: PropTypes.bool, onConfirm: PropTypes.func.isRequired, onClose: PropTypes.func.isRequired };
