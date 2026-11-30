/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { BuildingOfficeIcon, FolderIcon, LockClosedIcon, PlusIcon } from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsIcon,
  DsPageHeader,
  DsRoot,
  DsSearchField,
} from "../../../../DesignSystem";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import { useHasPermission } from "../../../../Utils/Permission";
import NameDialog from "../ListsCategories/NameDialog";
import NoMatches from "../ListsCategories/NoMatches";
import StarterChips from "../ListsCategories/StarterChips";
import StateCard from "../ListsCategories/StateCard";
import useListLoader from "../ListsCategories/hooks/useListLoader";
import { listErrorMessage as expenseCategoryErrorMessage } from "../ListsCategories/lib/listService";
import CategoryRow from "./CategoryRow";
import LoadingState from "./LoadingState";
import { searchCategories, subCount, unusedStarters } from "./lib/expenseCategories";
import {
  addCategory,
  addSubCategory,
  getExpenseCategories,
  renameCategory,
  renameSubCategory,
} from "./lib/expenseCategoryService";

// Dialog copy per mode (shared NameDialog).
const DIALOG_COPY = {
  "add-category": { title: "Add category", label: "Category name", placeholder: "e.g. Maintenance & repairs", confirm: "Add category" },
  "rename-category": { title: "Rename category", label: "Category name", placeholder: "e.g. Maintenance & repairs", confirm: "Save name" },
  "add-sub": { title: "Add sub-category", label: "Sub-category name", placeholder: "e.g. Plumbing", confirm: "Add sub-category" },
  "rename-sub": { title: "Rename sub-category", label: "Sub-category name", placeholder: "e.g. Plumbing", confirm: "Save name" },
};

/**
 * Settings → Lists & categories → Expense category on Design System v2,
 * behind VITE_EXPENSE_CATEGORIES_V2. Same actions as the old screen: list,
 * add / rename a category, add / rename a sub-category. Delete is left out:
 * the backend has no delete endpoint (the old dialog's button was disabled).
 * Adds search, duplicate-name checks, "Add another" for sub-categories and
 * hostel starter categories on an empty property.
 */
function ExpenseCategoriesV2() {
  const dispatch = useDispatch();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const {
    canReadModule: canRead,
    canWriteModule: canWrite,
    canUpdateModule: canUpdate,
  } = useHasPermission("Expense");

  const {
    items: categories,
    status,
    loadError,
    reload,
    refresh,
  } = useListLoader(getExpenseCategories, hostelId, canRead);
  const [query, setQuery] = useState("");
  // { mode, category?, sub?, initialName? } for NameDialog
  const [dialog, setDialog] = useState(null);

  // A switched property closes an open dialog and clears the search: they belong to the old one.
  useEffect(() => {
    setDialog(null);
    setQuery("");
  }, [hostelId]);

  const shown = useMemo(() => searchCategories(categories, query), [categories, query]);
  const totalSubs = categories.reduce((sum, category) => sum + category.subs.length, 0);
  const starters = useMemo(() => unusedStarters(categories), [categories]);

  /** Runs a save, then reloads the list in place (no loading flash). Resolves true or an error message. */
  const save = async (call, message) => {
    const savedFor = hostelId;
    try {
      await call();
    } catch (error) {
      return expenseCategoryErrorMessage(error, dispatch);
    }
    toast.success(message);
    await refresh(savedFor);
    return true;
  };

  const submitDialog = (name) => {
    const { mode, sub } = dialog;
    const category = dialog.category ? fullCategory(dialog.category.id) || dialog.category : null;
    if (mode === "add-category") return save(() => addCategory(hostelId, name), `Added "${name}"`);
    // rawId: the ids go back exactly as the server sent them (the old sagas did the same).
    if (mode === "rename-category") {
      return save(() => renameCategory(hostelId, category.rawId, name), `Renamed to "${name}"`);
    }
    if (mode === "add-sub") {
      return save(() => addSubCategory(hostelId, category.rawId, name), `Added "${name}" to ${category.name}`);
    }
    return save(() => renameSubCategory(hostelId, sub.rawId, name), `Renamed to "${name}"`);
  };

  const openAddCategory = (initialName = "") => setDialog({ mode: "add-category", initialName });
  // The full category (not a search-filtered copy) so the duplicate check sees every sub-category.
  const fullCategory = (id) => categories.find((category) => category.id === id);

  const addButton = canWrite && hostelId && canRead && status === "ready" && categories.length > 0 && (
    <DsButton variant="primary" size="md" onClick={() => openAddCategory()}>
      <DsIcon src={PlusIcon} size={16} />
      Add category
    </DsButton>
  );

  let body;
  if (!hostelId) {
    body = (
      <StateCard
        icon={BuildingOfficeIcon}
        title="Pick a property"
        message="Switch to a property to see and manage its expense categories."
      />
    );
  } else if (!canRead) {
    body = (
      <StateCard
        icon={LockClosedIcon}
        title="You don't have access to expense categories"
        message="Ask an admin to give your role Expense access."
      />
    );
  } else if (status === "loading") {
    body = <LoadingState />;
  } else if (status === "error") {
    body = (
      <StateCard
        alert
        icon={FolderIcon}
        title="Couldn't load expense categories"
        message={loadError}
        action={<DsButton onClick={reload}>Retry</DsButton>}
      />
    );
  } else if (categories.length === 0) {
    body = (
      <StateCard
        icon={FolderIcon}
        title="No expense categories yet"
        message={
          canWrite
            ? "Categories group what this property spends on, so every expense you record can be tracked and reported by type. Start with a common one or add your own."
            : "No categories have been added for this property yet. Ask an admin to add them."
        }
        action={
          canWrite && (
            <DsButton variant="primary" size="md" onClick={() => openAddCategory()}>
              <DsIcon src={PlusIcon} size={16} />
              Add your own category
            </DsButton>
          )
        }
      >
        {canWrite && <StarterChips names={starters} onPick={openAddCategory} />}
      </StateCard>
    );
  } else {
    body = (
      <DsCard className="flex flex-col p-0">
        <div className="flex flex-col gap-[8px] border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[12px] sm:flex-row sm:items-center sm:justify-between">
          <DsSearchField
            value={query}
            onChange={setQuery}
            label="Search categories"
            placeholder="Search categories and sub-categories"
            className="w-full sm:max-w-[360px]"
          />
          <span className="text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
            {categories.length} categor{categories.length === 1 ? "y" : "ies"}, {subCount(totalSubs)}
          </span>
        </div>

        {shown.length > 0 ? (
          <ul className="m-0 list-none p-0">
            {shown.map((category) => {
              const full = fullCategory(category.id);
              return (
                <CategoryRow
                  key={category.id}
                  category={category}
                  totalSubs={full.subs.length}
                  canWrite={canWrite}
                  canUpdate={canUpdate}
                  onRename={() =>
                    setDialog({ mode: "rename-category", category: full, initialName: full.name })
                  }
                  onAddSub={() => setDialog({ mode: "add-sub", category: full })}
                  onRenameSub={(sub) =>
                    setDialog({ mode: "rename-sub", category: full, sub, initialName: sub.name })
                  }
                />
              );
            })}
          </ul>
        ) : (
          <NoMatches
            query={query}
            noun="category"
            onClear={() => setQuery("")}
            onAdd={canWrite ? openAddCategory : undefined}
          />
        )}

        {!canWrite && !canUpdate && (
          <p className="m-0 border-t-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px] py-[12px] text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            You can view these categories. Only roles with Expense add or edit access can change them.
          </p>
        )}
      </DsCard>
    );
  }

  // Re-read the category from the latest list, so names added with "Add another" count as taken.
  const dialogCategory = dialog?.category ? fullCategory(dialog.category.id) || dialog.category : null;
  const subMode = dialog?.mode === "add-sub" || dialog?.mode === "rename-sub";
  const siblings = subMode ? dialogCategory.subs : categories;
  let exceptId;
  if (dialog?.mode === "rename-sub") exceptId = dialog.sub.id;
  else if (dialog?.mode === "rename-category") exceptId = dialog.category.id;

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader
        title="Expense categories"
        description="Group what this property spends on. Every expense you record is filed under a category and sub-category."
        actions={addButton || null}
      />
      <div className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]">{body}</div>

      {dialog && (
        <NameDialog
          key={`${dialog.mode}-${dialog.category?.id || ""}-${dialog.sub?.id || ""}`}
          title={DIALOG_COPY[dialog.mode].title}
          description={subMode ? `Under ${dialogCategory.name}` : undefined}
          label={DIALOG_COPY[dialog.mode].label}
          placeholder={DIALOG_COPY[dialog.mode].placeholder}
          confirmLabel={DIALOG_COPY[dialog.mode].confirm}
          renaming={dialog.mode.startsWith("rename")}
          allowAnother={dialog.mode === "add-sub"}
          initialName={dialog.initialName}
          siblings={siblings}
          exceptId={exceptId}
          duplicateScope={subMode ? `in ${dialogCategory.name}` : "for this property"}
          suggestions={dialog.mode === "add-category" ? starters.slice(0, 6) : []}
          onSubmit={submitDialog}
          onClose={() => setDialog(null)}
        />
      )}
    </DsRoot>
  );
}

export default withErrorBoundary(ExpenseCategoriesV2);
