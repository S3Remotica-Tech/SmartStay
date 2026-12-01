/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { BuildingOfficeIcon, LockClosedIcon, PlusIcon, ShieldCheckIcon, TrashIcon, UsersIcon } from "@heroicons/react/24/outline";
import { DsButton, DsDialog, DsIcon, DsInfoNote, DsPageHeader, DsRoot } from "../../../../DesignSystem";
import { useHasPermission } from "../../../../Utils/Permission";
import withErrorBoundary from "../../../../Hoc/WithErrorBountry";
import LoadingRows from "../ListsCategories/LoadingRows";
import StateCard from "../ListsCategories/StateCard";
import useListLoader from "../ListsCategories/hooks/useListLoader";
import { listErrorMessage } from "../ListsCategories/lib/listService";
import RoleDetails from "./RoleDetails";
import RoleEditor from "./RoleEditor";
import RoleList from "./RoleList";
import { deleteRole, getRoleModules, getRoles } from "./lib/rolesService";
import { buildModules, countGrants, roleGrants } from "./lib/rolePermissionModel";

const loadAll = async (hostelId) => {
  const [roles, modules] = await Promise.all([getRoles(hostelId), getRoleModules()]);
  return { roles, modules };
};

/**
 * Settings → Roles & permissions → Roles & permissions, route `role` (Design System v2, behind VITE_ROLES_PERMISSIONS_V2).
 * List → details → create / edit / duplicate. Plan: docs/roles-permissions-v2-plan.md.
 */
function RolesPermissionsV2() {
  const dispatch = useDispatch();
  const hostelId = useSelector((state) => state.login?.selectedHostel_Id);
  const { canReadModule: canRead, canWriteModule: canWrite, canUpdateModule: canUpdate, canDeleteModule: canDelete } =
    useHasPermission("Role");

  const { items, status, loadError, reload, refresh } = useListLoader(loadAll, hostelId, canRead);
  const roles = useMemo(() => items?.roles || [], [items]);
  const modules = useMemo(() => buildModules(items?.modules), [items]);
  const stats = useMemo(
    () => Object.fromEntries(roles.map((role) => [role.id, countGrants(roleGrants(role, modules), modules)])),
    [roles, modules],
  );

  const [screen, setScreen] = useState({ name: "list" }); // + roleId, mode, from
  const [layout, setLayout] = useState("cards");
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState(null); // { role, busy, error }

  // Roles belong to a property: a switch goes back to its list.
  useEffect(() => {
    setScreen({ name: "list" });
    setDeleting(null);
    setQuery("");
  }, [hostelId]);

  const roleById = (id) => roles.find((role) => role.id === id);
  const current = screen.roleId ? roleById(screen.roleId) : null;

  const actionsFor = (role) =>
    [
      "view",
      canUpdate && !role.locked && "edit",
      canWrite && "duplicate",
      canDelete && !role.system && "delete",
    ].filter(Boolean);

  const onAction = (key, role) => {
    if (key === "delete") return setDeleting({ role, busy: false, error: "" });
    if (key === "view") return setScreen({ name: "details", roleId: role.id });
    const from = screen.name === "details" ? "details" : "list";
    return setScreen({ name: "editor", mode: key, roleId: role.id, from });
  };

  const backFromEditor = () =>
    setScreen(screen.from === "details" && screen.roleId ? { name: "details", roleId: screen.roleId } : { name: "list" });

  const onSaved = async () => {
    const savedFor = hostelId;
    backFromEditor();
    await refresh(savedFor);
  };

  const confirmDelete = async () => {
    const { role } = deleting;
    const savedFor = hostelId;
    setDeleting({ role, busy: true, error: "" });
    try {
      await deleteRole(role);
    } catch (error) {
      setDeleting({ role, busy: false, error: listErrorMessage(error, dispatch) });
      return;
    }
    setDeleting(null);
    setScreen({ name: "list" });
    toast.success(`Deleted "${role.name}"`);
    await refresh(savedFor);
  };

  const ready = hostelId && canRead && status === "ready";

  if (ready && screen.name === "editor" && (screen.mode === "create" || current)) {
    return (
      <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
        <RoleEditor
          key={`${screen.mode}-${screen.roleId || "new"}`}
          mode={screen.mode}
          role={current}
          roles={roles}
          modules={modules}
          hostelId={hostelId}
          onCancel={backFromEditor}
          onSaved={onSaved}
        />
      </DsRoot>
    );
  }

  const deleteDialog = deleting && (
    <DeleteRoleDialog deleting={deleting} onConfirm={confirmDelete} onClose={() => !deleting.busy && setDeleting(null)} />
  );

  if (ready && screen.name === "details" && current) {
    return (
      <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
        <RoleDetails role={current} modules={modules} actions={actionsFor(current)} onBack={() => setScreen({ name: "list" })} onAction={onAction} />
        {deleteDialog}
      </DsRoot>
    );
  }

  const createButton = canWrite && ready && roles.length > 0 && (
    <DsButton variant="primary" size="md" onClick={() => setScreen({ name: "editor", mode: "create", from: "list" })}>
      <DsIcon src={PlusIcon} size={16} />
      Create role
    </DsButton>
  );

  let body;
  if (!hostelId) {
    body = <StateCard icon={BuildingOfficeIcon} title="Pick a property" message="Switch to a property to see and manage its roles." />;
  } else if (!canRead) {
    body = (
      <StateCard icon={LockClosedIcon} title="You don't have access to roles" message="Ask an admin to give your role Roles & permissions access." />
    );
  } else if (status === "loading") {
    body = <LoadingRows />;
  } else if (status === "error") {
    body = (
      <StateCard alert icon={ShieldCheckIcon} title="Couldn't load roles" message={loadError} action={<DsButton onClick={reload}>Retry</DsButton>} />
    );
  } else if (roles.length === 0) {
    body = (
      <StateCard
        icon={ShieldCheckIcon}
        title="No roles yet"
        message={canWrite ? "Create a role, then give staff that role to decide what they can see and do." : "No roles have been added for this property yet. Ask an admin to add them."}
        action={
          canWrite && (
            <DsButton variant="primary" size="md" onClick={() => setScreen({ name: "editor", mode: "create", from: "list" })}>
              <DsIcon src={PlusIcon} size={16} />
              Create role
            </DsButton>
          )
        }
      />
    );
  } else {
    body = (
      <>
        <RoleList
          roles={roles}
          stats={stats}
          layout={layout}
          onLayout={setLayout}
          query={query}
          onQuery={setQuery}
          actionsFor={actionsFor}
          onAction={onAction}
        />
        {!canWrite && !canUpdate && !canDelete && (
          <p className="m-0 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
            You can view roles. Only staff with Roles & permissions add, edit or delete access can change them.
          </p>
        )}
      </>
    );
  }

  return (
    <DsRoot className="relative flex min-h-full flex-col bg-[var(--ds-bg-canvas)]">
      <DsPageHeader
        title="Roles & permissions"
        description="Decide what each staff role can see and do in this property."
        actions={createButton || null}
      />
      <div className="flex w-full flex-col gap-[12px] p-[16px] lg:p-[20px]">{body}</div>
      {deleteDialog}
    </DsRoot>
  );
}

/** Delete confirm; a role still given to staff can't be deleted (plan §3). */
function DeleteRoleDialog({ deleting, onConfirm, onClose }) {
  const { role, busy, error } = deleting;
  if (role.userCount > 0) {
    const staff = role.userCount === 1 ? "1 staff member uses" : `${role.userCount} staff use`;
    return (
      <DsDialog
        title={`Can't delete "${role.name}" yet`}
        description={`${staff} this role. Give them another role in Staff, then delete it.`}
        icon={UsersIcon}
        tone="warning"
        footer={<DsButton onClick={onClose}>Got it</DsButton>}
        onClose={onClose}
      />
    );
  }
  return (
    <DsDialog
      title={`Delete "${role.name}"?`}
      description="The role and its permissions are removed for this property. This can't be undone."
      icon={TrashIcon}
      tone="danger"
      danger
      confirmLabel="Delete role"
      busy={busy}
      onConfirm={onConfirm}
      onClose={onClose}
    >
      {error && (
        <DsInfoNote tone="danger" title="Couldn't delete">
          {error}
        </DsInfoNote>
      )}
    </DsDialog>
  );
}

DeleteRoleDialog.propTypes = {
  deleting: PropTypes.shape({ role: PropTypes.object, busy: PropTypes.bool, error: PropTypes.string }).isRequired,
  onConfirm: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default withErrorBoundary(RolesPermissionsV2);
