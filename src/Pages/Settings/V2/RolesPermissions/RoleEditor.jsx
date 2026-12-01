import React, { useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  ArrowLeftIcon,
  Cog6ToothIcon,
  ExclamationTriangleIcon,
  HomeIcon,
  LockClosedIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import {
  DsButton,
  DsCard,
  DsDialog,
  DsFormField,
  DsIcon,
  DsIconButton,
  DsInfoNote,
  DsPageHeader,
  DsTabs,
  DsTextarea,
} from "../../../../DesignSystem";
import ButtonSpinner from "../../../../Utils/ButtonSpinner";
import { fieldClass } from "../../../../Utils/FieldStyles";
import ModulePermissionsMatrix from "./ModulePermissionsMatrix";
import SettingsPermissionsPanel from "./SettingsPermissionsPanel";
import { listErrorMessage } from "../ListsCategories/lib/listService";
import { EXTRAS_SAVED, createRole, updateRole } from "./lib/rolesService";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  copyName,
  countGrants,
  emptyGrants,
  highRiskGrants,
  roleGrants,
  sanitizeRoleName,
  snapshot,
  validateRole,
} from "./lib/rolePermissionModel";

const TITLES = { create: "Create role", edit: "Edit role", duplicate: "Duplicate role" };

function initialForm(mode, role, roles, modules) {
  if (!role) return { name: "", description: "", grants: emptyGrants() };
  return {
    name: mode === "duplicate" ? copyName(role.name, roles) : role.name,
    description: role.description,
    grants: roleGrants(role, modules),
  };
}

/** Grants as the server will keep them: extras and settings only once it stores them. */
const savedPart = (grants) =>
  EXTRAS_SAVED
    ? grants
    : { settings: [], modules: Object.fromEntries(Object.entries(grants.modules).map(([id, row]) => [id, { ...row, extras: [] }])) };

/** Create / edit / duplicate a role (Figma 5137:199316, 5170:130641). Rules: plan §3. */
function RoleEditor({ mode, role, roles, modules, hostelId, onCancel, onSaved }) {
  const dispatch = useDispatch();
  const start = useMemo(() => initialForm(mode, role, roles, modules), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [name, setName] = useState(start.name);
  const [description, setDescription] = useState(start.description);
  const [grants, setGrants] = useState(start.grants);
  const [tab, setTab] = useState("modules");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [dialog, setDialog] = useState(null); // "leave" | { modules, settings } (new high-risk access)
  const nameRef = useRef(null);
  const permissionsRef = useRef(null);

  const isEdit = mode === "edit";
  const exceptId = isEdit ? role.id : undefined;
  const errors = validateRole({ name, description, grants: savedPart(grants), roles, exceptId, originalName: isEdit ? role.name : "", settingsCount: EXTRAS_SAVED });
  const dirty = snapshot({ name, description, grants }) !== snapshot(start);
  const unchangedEdit = isEdit && snapshot({ name, description, grants: savedPart(grants) }) === snapshot({ ...start, grants: savedPart(start.grants) });
  const counts = countGrants(grants, modules);
  const settingsCount = grants.settings.length;

  const leave = () => (dirty && !saving ? setDialog("leave") : onCancel());

  const save = async () => {
    setDialog(null);
    setSaving(true);
    setSaveError("");
    const form = { name, description, grants };
    try {
      if (isEdit) await updateRole(hostelId, role, form, modules);
      else await createRole(hostelId, form, modules);
    } catch (error) {
      setSaving(false);
      setSaveError(listErrorMessage(error, dispatch));
      return;
    }
    toast.success(isEdit ? `Saved "${name.trim()}"` : `Created "${name.trim()}"`);
    onSaved();
  };

  const submit = (event) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.name || errors.description) {
      nameRef.current?.focus();
      return;
    }
    if (errors.permissions) {
      setTab("modules");
      permissionsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    // Ask once when this save grants more high-risk access than before.
    const risk = highRiskGrants(savedPart(grants), modules);
    const before = highRiskGrants(savedPart(start.grants), modules);
    const added = { modules: risk.modules.filter((label) => !before.modules.includes(label)), settings: risk.settings - before.settings };
    if (added.modules.length > 0 || added.settings > 0) setDialog(added);
    else save();
  };

  const saveLabel = isEdit ? "Save changes" : "Create role";

  return (
    <form onSubmit={submit} noValidate className="flex min-h-full flex-col">
      <DsPageHeader
        title={
          <span className="flex items-center gap-[8px]">
            <DsIconButton icon={ArrowLeftIcon} iconSize={20} variant="ghost" label="Back" title="Back" onClick={leave} />
            {TITLES[mode]}
          </span>
        }
        description="Name the role, then choose what it can see and do."
        actions={
          <>
            <DsButton onClick={leave} disabled={saving}>
              Cancel
            </DsButton>
            <DsButton
              type="submit"
              variant="primary"
              disabled={saving || unchangedEdit}
              title={unchangedEdit ? "No changes yet" : undefined}
            >
              {saving ? <ButtonSpinner label="Saving" /> : saveLabel}
            </DsButton>
          </>
        }
      />

      <div className="flex w-full flex-col gap-[16px] p-[16px] lg:p-[20px]">
        {saveError && (
          <DsInfoNote tone="danger" title="Couldn't save the role">
            {saveError}
          </DsInfoNote>
        )}

        {/* Compact: name and description side by side, so one short scroll reaches the permissions. */}
        <DsCard className="grid grid-cols-1 items-start gap-[16px] px-[24px] py-[20px] md:grid-cols-2">
          <h2 className="m-0 flex items-center gap-[8px] text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)] md:col-span-2">
            <span className="text-[color:var(--ds-text-primary)]">
              <DsIcon src={ShieldCheckIcon} size={20} />
            </span>
            Role details
          </h2>
          <DsFormField id="role-name" label="Role name" required error={submitted ? errors.name : ""} helper={`Up to ${NAME_MAX} characters`}>
            <input
              ref={nameRef}
              id="role-name"
              type="text"
              value={name}
              maxLength={NAME_MAX}
              onChange={(event) => setName(sanitizeRoleName(event.target.value))}
              placeholder="e.g. Hostel manager, Accountant, Front desk executive"
              aria-invalid={Boolean(submitted && errors.name) || undefined}
              aria-describedby={DsFormField.messageId("role-name")}
              className={fieldClass(Boolean(submitted && errors.name))}
              disabled={saving}
            />
          </DsFormField>
          <DsTextarea
            id="role-description"
            label="Description"
            value={description}
            onChange={(value) => setDescription(value.replace(/^\s+/, ""))}
            placeholder="e.g. Manages tenants, bookings and daily operations, no access to settings"
            helper="Optional. Shown on the role card so admins pick the right role."
            error={submitted ? errors.description : ""}
            maxLength={DESCRIPTION_MAX}
            disabled={saving}
          />
        </DsCard>

        <div ref={permissionsRef} className="scroll-mt-[16px]">
          <DsCard className="flex flex-col p-0">
            <div className="flex flex-col gap-[4px] px-[20px] pt-[20px]">
              <h2 className="m-0 flex items-center gap-[8px] text-[16px] font-semibold leading-[23px] text-[color:var(--ds-text-default)]">
                <span className="text-[color:var(--ds-text-primary)]">
                  <DsIcon src={LockClosedIcon} size={20} />
                </span>
                Permissions
              </h2>
              <p className="m-0 text-[13px] leading-[19px] text-[color:var(--ds-text-secondary)]">
                {counts.modules} of {modules.length} modules · {counts.permissions} permissions
              </p>
            </div>
            <DsTabs
              className="border-b-[1px] border-solid border-[color:var(--ds-border-default)] px-[20px]"
              value={tab}
              onChange={setTab}
              items={[
                { key: "modules", label: <TabLabel icon={HomeIcon} title="Module permissions" />, count: counts.modules },
                { key: "settings", label: <TabLabel icon={Cog6ToothIcon} title="Settings permissions" />, count: settingsCount },
              ]}
            />
            <div id={`ds-tabpanel-${tab}`} role="tabpanel" aria-labelledby={`ds-tab-${tab}`} className="flex flex-col gap-[16px] p-[20px]">
              {submitted && errors.permissions && (
                <p role="alert" className="m-0 text-[13px] leading-[19px] text-[color:var(--ds-text-danger)]">
                  {errors.permissions}
                </p>
              )}
              {!EXTRAS_SAVED && (
                <p className="m-0 text-[12px] leading-[17px] text-[color:var(--ds-text-secondary)]">
                  Extra actions and settings permissions are for planning only for now: the server saves View, Add, Edit and Delete.
                </p>
              )}
              {tab === "modules" ? (
                <ModulePermissionsMatrix modules={modules} grants={grants} onChange={setGrants} disabled={saving} />
              ) : (
                <SettingsPermissionsPanel
                  selected={grants.settings}
                  onChange={(settings) => setGrants((current) => ({ ...current, settings }))}
                  disabled={saving}
                />
              )}
            </div>
          </DsCard>
        </div>
      </div>

      {dialog && dialog !== "leave" && (
        <DsDialog
          title="Give this role high-risk access?"
          description="People with this role will be able to change money, staff or property settings."
          icon={ExclamationTriangleIcon}
          tone="warning"
          confirmLabel={saveLabel}
          onConfirm={save}
          onClose={() => setDialog(null)}
        >
          <ul className="m-0 flex list-disc flex-col gap-[4px] pl-[20px] text-[13px] leading-[19px] text-[color:var(--ds-text-default)]">
            {dialog.modules.map((label) => (
              <li key={label}>{label}: more than View</li>
            ))}
            {dialog.settings > 0 && <li>{dialog.settings === 1 ? "1 settings permission" : `${dialog.settings} settings permissions`}</li>}
          </ul>
        </DsDialog>
      )}

      {dialog === "leave" && (
        <DsDialog
          title="Discard your changes?"
          description="This role's changes haven't been saved. Leaving now drops them."
          icon={ExclamationTriangleIcon}
          tone="warning"
          danger
          confirmLabel="Discard changes"
          onConfirm={onCancel}
          onClose={() => setDialog(null)}
        />
      )}
    </form>
  );
}

function TabLabel({ icon, title }) {
  return (
    <span className="flex items-center gap-[6px]">
      <DsIcon src={icon} size={16} />
      {title}
    </span>
  );
}

TabLabel.propTypes = { icon: PropTypes.elementType.isRequired, title: PropTypes.string.isRequired };

RoleEditor.propTypes = {
  mode: PropTypes.oneOf(["create", "edit", "duplicate"]).isRequired,
  role: PropTypes.object,
  roles: PropTypes.arrayOf(PropTypes.object).isRequired,
  modules: PropTypes.arrayOf(PropTypes.object).isRequired,
  hostelId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  onCancel: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
};

export default RoleEditor;
