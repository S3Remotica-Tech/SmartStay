import React from "react";
import PropTypes from "prop-types";
import { CheckIcon } from "@heroicons/react/24/outline";
import { DsButton, DsCard, DsChannelIcon, DsIcon, DsSectionHeader, DsToggleMatrix } from "../../../../DesignSystem";
import Skeleton from "../../../../Utils/Skeleton";

/** Quiet confirmation after each instant save (announced politely). */
function SavedHint({ saved }) {
  return (
    <span aria-live="polite" className="flex h-[32px] shrink-0 items-center gap-[4px] text-[12px] font-medium leading-[16px] text-[color:var(--ds-text-success)]">
      {saved && (
        <>
          <DsIcon src={CheckIcon} size={16} />
          Saved
        </>
      )}
    </span>
  );
}

SavedHint.propTypes = { saved: PropTypes.bool };

/**
 * A notifications card (Figma 160:6054): section header, an optional note,
 * then the event × channel matrix. `state` comes from useInstantToggles.
 */
function NotificationsCard({ title, description, note, caption, columns, rows, state, onToggle, disabled = false }) {
  // Each channel column gets its coloured logo, so it's quick to find.
  const withIcons = columns.map((column) => ({
    ...column,
    icon: <DsChannelIcon channel={column.key} size={28} />,
    smallIcon: <DsChannelIcon channel={column.key} size={22} />,
  }));
  let body;
  if (state.status === "loading") {
    body = (
      <div className="flex flex-col gap-[14px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] p-[16px]" aria-busy="true">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="flex items-center gap-[16px]">
            <div className="flex flex-1 flex-col gap-[6px]">
              <Skeleton className="h-[16px] w-[40%]" />
              <Skeleton className="h-[12px] w-[60%]" />
            </div>
            <Skeleton className="hidden h-[18px] w-[260px] md:block" />
          </div>
        ))}
      </div>
    );
  } else if (state.status === "error") {
    body = (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-[12px] rounded-[var(--ds-radius-sm)] border-[1px] border-solid border-[color:var(--ds-border-default)] px-[16px] py-[14px]">
        <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-danger)]">{state.error}</span>
        <DsButton size="sm" onClick={state.reload}>Retry</DsButton>
      </div>
    );
  } else {
    body = (
      <DsToggleMatrix
        caption={caption}
        columns={withIcons}
        rows={rows}
        value={state.value}
        pending={state.pending}
        disabled={disabled}
        onToggle={onToggle || state.toggle}
      />
    );
  }

  return (
    <DsCard className="flex w-full min-w-0 flex-col gap-[12px] p-[16px]">
      <DsSectionHeader title={title} description={description} action={<SavedHint saved={state.saved} />} />
      {note}
      {body}
    </DsCard>
  );
}

NotificationsCard.propTypes = {
  title: PropTypes.node.isRequired,
  description: PropTypes.node,
  /** Shown between the header and the matrix (e.g. a DsInfoNote). */
  note: PropTypes.node,
  caption: PropTypes.string.isRequired,
  columns: PropTypes.array.isRequired,
  rows: PropTypes.array.isRequired,
  state: PropTypes.shape({
    status: PropTypes.string.isRequired,
    error: PropTypes.string,
    value: PropTypes.object,
    pending: PropTypes.instanceOf(Set),
    saved: PropTypes.bool,
    toggle: PropTypes.func.isRequired,
    reload: PropTypes.func.isRequired,
  }).isRequired,
  /** Overrides state.toggle (e.g. to route some switches elsewhere). */
  onToggle: PropTypes.func,
  /** View only. */
  disabled: PropTypes.bool,
};

export default NotificationsCard;
