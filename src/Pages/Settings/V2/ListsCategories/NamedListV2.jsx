/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  BuildingOfficeIcon,
  LockClosedIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsDialog,
  DsIcon,
  DsIconButton,
  DsInfoNote,
  DsPageHeader,
  DsRoot,
  DsSearchField,
} from "../../../../DesignSystem";
import { useHasPermission } from "../../../../Utils/Permission";
import LoadingRows from "./LoadingRows";
import NameDialog from "./NameDialog";
import NoMatches from "./NoMatches";
import StarterChips from "./StarterChips";
import StateCard from "./StateCard";
import useListLoader from "./hooks/useListLoader";
import { countLabel, filterByName, unusedNames } from "./lib/listUtils";
import { listErrorMessage } from "./lib/listService";

/**
 * A flat, named list on Design System v2: Settings → Lists & categories →
 * Vendor categories / Complaint types. Same actions as the old screens
 * (list, add, rename, delete), plus search, duplicate-name checks, "Add
 * another" and hostel starter names on an empty property.
 *
 * `config` (see VendorCategoriesV2 / ComplaintTypesV2): copy, permission
 * module, service functions, input rule and starters.
 */
function NamedListV2({ config }) {
  const dispatch = useDispatch();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const {
    canReadModule: canRead,
    canWriteModule: canWrite,
    canUpdateModule: canUpdate,
    canDeleteModule: canDelete,
  } = useHasPermission(config.module);
  const { one, many, One } = config.noun;

  const { items, status, loadError, reload, refresh } = useListLoader(config.load, hostelId, canRead);
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null); // { mode: "add" | "rename", item?, initialName? }
  const [deleting, setDeleting] = useState(null); // { item, busy, error }

  // A switched property closes open dialogs and clears the search: they belong to the old one.
  useEffect(() => {
    setDialog(null);
    setDeleting(null);
    setQuery("");
  }, [hostelId]);

  const shown = useMemo(() => filterByName(items, query), [items, query]);
  const starters = useMemo(() => unusedNames(config.starters, items), [items]);

  /** Resolves true when saved, or an error message for the dialog. */
  const submitName = async (name) => {
    const savedFor = hostelId;
    try {
      if (dialog.mode === "add") await config.add(savedFor, name);
      else await config.rename(savedFor, dialog.item, name);
    } catch (error) {
      return listErrorMessage(error, dispatch);
    }
    toast.success(dialog.mode === "add" ? `Added "${name}"` : `Renamed to "${name}"`);
    await refresh(savedFor);
    return true;
  };

  const confirmDelete = async () => {
    const { item } = deleting;
    const savedFor = hostelId;
    setDeleting({ item, busy: true, error: "" });
    try {
      await config.remove(savedFor, item);
    } catch (error) {
      // Kept open with the reason (e.g. the server says it is still in use).
      setDeleting({ item, busy: false, error: listErrorMessage(error, dispatch) });
      return;
    }
    setDeleting(null);
    toast.success(`Deleted "${item.name}"`);
    await refresh(savedFor);
  };

  const openAdd = (initialName = "") => setDialog({ mode: "add", initialName });

  const addButton = canWrite && hostelId && canRead && status === "ready" && items.length > 0 && (
    <DsButton variant="primary" size="md" onClick={() => openAdd()}>
      <DsIcon src={PlusIcon} size={16} />
      Add {one}
    </DsButton>
  );

  let body;
  if (!hostelId) {
    body = (
      <StateCard
        icon={BuildingOfficeIcon}
        title="Pick a property"
        message={`Switch to a property to see and manage its ${many}.`}
      />
    );
  } else if (!canRead) {
    body = (
      <StateCard
        icon={LockClosedIcon}
        title={`You don't have access to ${many}`}
        message={`Ask an admin to give your role ${config.module} access.`}
      />
    );
  } else if (status === "loading") {
    body = <LoadingRows />;
  } else if (status === "error") {
    body = (
      <StateCard
        alert
        icon={config.icon}
        title={`Couldn't load ${many}`}
        message={loadError}
        action={<DsButton onClick={reload}>Retry</DsButton>}
      />
    );
  } else if (items.length === 0) {
    body = (
      <StateCard
        icon={config.icon}
        title={`No ${many} yet`}
        message={canWrite ? config.emptyMessage : `No ${many} have been added for this property yet. Ask an admin to add them.`}
        action={
          canWrite && (
            <DsButton variant="primary" size="md" onClick={() => openAdd()}>
              <DsIcon src={PlusIcon} size={16} />
              Add your own
            </DsButton>
          )
        }
      >
        {canWrite && <StarterChips names={starters} onPick={openAdd} />}
      </StateCard>
    );
  } else {
    body = (
      <DsCard className="flex flex-col overflow-hidden p-0">
        <div className="flex flex-col gap-[8px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[12px] sm:flex-row sm:items-center sm:justify-between">
          <DsSearchField
            value={query}
            onChange={setQuery}
            label={`Search ${many}`}
            placeholder={`Search ${many}`}
            className="w-full sm:max-w-[360px]"
          />
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
            {countLabel(items.length, one, many)}
          </span>
        </div>

        {shown.length > 0 ? (
          // Two columns on wide screens. -mb-[1px] tucks the last row's divider under the card edge
          // (arbitrary margins: Bootstrap's .m-0 is !important and would cancel it).
          <ul className="mx-[0px] mt-[0px] -mb-[1px] grid list-none grid-cols-1 p-0 xl:grid-cols-2">
            {shown.map((item) => (
              <li
                key={item.id}
                className="flex min-w-0 items-center gap-[12px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[12px] hover:bg-[var(--ds-bg-surface-subtle)] xl:odd:border-r-[1px]"
              >
                <span
                  aria-hidden="true"
                  className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--ds-radius-sm)] bg-[var(--ds-bg-primary-subtle)] text-[15px] font-semibold text-[color:var(--ds-text-primary)]"
                >
                  {item.name.charAt(0).toUpperCase() || "?"}
                </span>
                <span
                  className="min-w-0 flex-1 truncate text-[15px] font-medium leading-[22px] text-[color:var(--ds-text-default)]"
                  title={item.name}
                >
                  {item.name}
                </span>
                {canUpdate && (
                  <DsIconButton
                    icon={PencilSquareIcon}
                    iconSize={16}
                    variant="ghost"
                    label={`Rename ${item.name}`}
                    title="Rename"
                    onClick={() => setDialog({ mode: "rename", item, initialName: item.name })}
                  />
                )}
                {canDelete && (
                  <DsIconButton
                    icon={TrashIcon}
                    iconSize={16}
                    variant="ghost"
                    className="hover:text-[color:var(--ds-text-danger)]"
                    label={`Delete ${item.name}`}
                    title="Delete"
                    onClick={() => setDeleting({ item, busy: false, error: "" })}
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <NoMatches
            query={query}
            noun={one}
            onClear={() => setQuery("")}
            onAdd={canWrite ? (typed) => openAdd(config.sanitize(typed)) : undefined}
          />
        )}

        {!canWrite && !canUpdate && !canDelete && (
          <p className="m-0 border-t-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[12px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            You can view this list. Only roles with {config.module} add, edit or delete access can change it.
          </p>
        )}
      </DsCard>
    );
  }

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader title={config.title} description={config.description} actions={addButton || null} />
      <div className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]">{body}</div>

      {dialog && (
        <NameDialog
          key={`${dialog.mode}-${dialog.item?.id || ""}`}
          title={dialog.mode === "add" ? `Add ${one}` : `Rename ${one}`}
          label={`${One} name`}
          placeholder={config.placeholder}
          confirmLabel={dialog.mode === "add" ? `Add ${one}` : "Save name"}
          renaming={dialog.mode === "rename"}
          allowAnother={dialog.mode === "add"}
          helper={config.helper}
          sanitize={config.sanitize}
          initialName={dialog.initialName}
          siblings={items}
          exceptId={dialog.item?.id}
          duplicateScope="for this property"
          suggestions={dialog.mode === "add" ? starters.slice(0, 6) : []}
          onSubmit={submitName}
          onClose={() => setDialog(null)}
        />
      )}

      {deleting && (
        <DsDialog
          title={`Delete "${deleting.item.name}"?`}
          description={config.deleteMessage}
          icon={TrashIcon}
          tone="danger"
          danger
          confirmLabel={`Delete ${one}`}
          busy={deleting.busy}
          onConfirm={confirmDelete}
          onClose={() => !deleting.busy && setDeleting(null)}
        >
          {deleting.error && (
            <DsInfoNote tone="danger" title="Couldn't delete">
              {deleting.error}
            </DsInfoNote>
          )}
        </DsDialog>
      )}
    </DsRoot>
  );
}

NamedListV2.propTypes = {
  config: PropTypes.shape({
    title: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
    module: PropTypes.string.isRequired,
    noun: PropTypes.shape({ one: PropTypes.string, many: PropTypes.string, One: PropTypes.string }).isRequired,
    icon: PropTypes.elementType.isRequired,
    emptyMessage: PropTypes.string.isRequired,
    deleteMessage: PropTypes.string.isRequired,
    placeholder: PropTypes.string,
    helper: PropTypes.string,
    sanitize: PropTypes.func.isRequired,
    starters: PropTypes.arrayOf(PropTypes.string).isRequired,
    load: PropTypes.func.isRequired,
    add: PropTypes.func.isRequired,
    rename: PropTypes.func.isRequired,
    remove: PropTypes.func.isRequired,
  }).isRequired,
};

export default NamedListV2;
