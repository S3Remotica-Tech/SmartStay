// Roles & permissions v2: the ONLY place this screen talks to the server.
// Same Action functions and payloads as the old SETTING_ROLE_LIST /
// GETMODULES / SETTING_ADD_ROLE_LIST / EDITSETTINGROLEPERMISSION /
// DELETESETTINGROLEPERMISSION sagas. API map: docs/roles-permissions-v2-plan.md §4.
import {
  AddSettingRole,
  GetAllRoles,
  deleteRolePermission,
  editRolePermission,
  getModules,
} from "../../../../../Redux/Action/SettingsAction";
import { unwrap } from "../../ListsCategories/lib/listService";
import { isLockedRole, isSystemRole, toExtraPermissions, toPermissionList } from "./rolePermissionModel";

/**
 * The server doesn't store extra actions or settings permissions yet
 * (plan §5.1). Until VITE_ROLE_EXTRA_PERMISSIONS=true they are not sent and
 * the editor says so.
 */
export const EXTRAS_SAVED = import.meta.env.VITE_ROLE_EXTRA_PERMISSIONS === "true";

const toArray = (value) => (Array.isArray(value) ? value : []);

/** One role for the screen. `raw` is the server object; system / locked: plan §3 "Role rules". */
const toRole = (raw) => withKind({
  id: String(raw.id ?? raw.roleId),
  rawId: raw.id ?? raw.roleId,
  name: String(raw.name || raw.roleName || "").trim(),
  description: String(raw.description || "").trim(),
  userCount: Number(raw.userCount) || 0,
  createdAt: raw.createdAt || "",
  updatedAt: raw.updatedAt || "",
  permissions: toArray(raw.rolesPermissionDetails),
  extraPermissions: EXTRAS_SAVED ? toArray(raw.extraPermissions) : [],
  settingsPermissions: EXTRAS_SAVED ? toArray(raw.settingsPermissions) : [],
  raw,
});

function withKind(role) {
  return { ...role, system: isSystemRole(role), locked: isLockedRole(role) };
}

/** GET /v2/role/hostel/:hostelId → roles */
export async function getRoles(hostelId) {
  const response = unwrap(await GetAllRoles(hostelId), 200);
  const list = response.data?.roles ?? response.data;
  return toArray(list).filter((raw) => raw && (raw.id ?? raw.roleId) !== undefined).map(toRole);
}

/** GET /v2/role/modules → [{ id, moduleName }] */
export async function getRoleModules() {
  const response = unwrap(await getModules(), 200);
  return toArray(response.data?.modules ?? response.data);
}

function buildPayload(hostelId, form, modules) {
  const payload = {
    hostelId,
    roleName: form.name.trim(),
    description: form.description.trim(),
    permissionList: toPermissionList(form.grants, modules),
  };
  if (EXTRAS_SAVED) {
    payload.extraPermissions = toExtraPermissions(form.grants, modules);
    payload.settingsPermissions = [...form.grants.settings];
  }
  return payload;
}

/** POST /v2/role. form: { name, description, grants } */
export async function createRole(hostelId, form, modules) {
  unwrap(await AddSettingRole(buildPayload(hostelId, form, modules)), 200, 201);
}

/** PUT /v2/role/:id */
export async function updateRole(hostelId, role, form, modules) {
  const payload = { id: role.rawId, ...buildPayload(hostelId, form, modules), isActive: true };
  unwrap(await editRolePermission(payload), 200);
}

/** DELETE /v2/role/:id */
export async function deleteRole(role) {
  unwrap(await deleteRolePermission({ id: role.rawId }), 200, 204);
}
