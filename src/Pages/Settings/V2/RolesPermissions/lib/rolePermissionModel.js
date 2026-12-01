// Pure helpers for Roles & permissions v2: grants, counts, validation.
// Rules: docs/roles-permissions-v2-plan.md §3.
//
// grants = { modules: { [moduleId]: { view, add, edit, delete, extras: [key] } }, settings: [key] }
import { fold } from "../../ListsCategories/lib/listUtils";
import {
  GROUPS,
  LOCKED_ROLE_NAMES,
  RESERVED_NAMES,
  SETTINGS_KEYS,
  STANDARD,
  SYSTEM_ROLE_NAMES,
  describeModule,
} from "./rolePermissionCatalog";

export const NAME_MIN = 2;
export const NAME_MAX = 50;
export const DESCRIPTION_MAX = 200;

const STANDARD_KEYS = STANDARD.map((item) => item.key);
const GROUP_ORDER = GROUPS.map((group) => group.key);

export const emptyRow = () => ({ view: false, add: false, edit: false, delete: false, extras: [] });
export const emptyGrants = () => ({ modules: {}, settings: [] });

/** Server modules → screen rows, grouped in catalog order (server order inside a group). */
export function buildModules(rawModules) {
  return (Array.isArray(rawModules) ? rawModules : [])
    .filter((raw) => raw && raw.id !== null && raw.id !== undefined)
    .map((raw, index) => ({ id: String(raw.id), rawId: raw.id, name: raw.moduleName, index, ...describeModule(raw.moduleName) }))
    .sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group) || a.index - b.index);
}

/** Modules grouped for tables: [{ key, label, modules }]. */
export const groupModules = (modules) =>
  GROUPS.map((group) => ({ ...group, modules: modules.filter((module) => module.group === group.key) })).filter(
    (group) => group.modules.length > 0,
  );

export const isSystemRole = (role) =>
  Boolean(role.raw?.isSystem || role.raw?.isDefault || role.raw?.roleType === "SYSTEM") ||
  SYSTEM_ROLE_NAMES.includes(fold(role.name));

export const isLockedRole = (role) => LOCKED_ROLE_NAMES.includes(fold(role.name));

/** A saved role → editable grants. Unknown module ids and setting keys are dropped. */
export function grantsFromRole(role, modules) {
  const grants = emptyGrants();
  const known = new Set(modules.map((module) => module.id));
  (role?.permissions || []).forEach((detail) => {
    const id = String(detail.moduleId);
    if (!known.has(id)) return;
    const row = emptyRow();
    STANDARD.forEach(({ key, flag }) => {
      row[key] = Boolean(detail[flag]);
    });
    if (!row.view) return;
    grants.modules[id] = row;
  });
  (role?.extraPermissions || []).forEach(({ moduleId, key }) => {
    const row = grants.modules[String(moduleId)];
    if (row && !row.extras.includes(key)) row.extras.push(key);
  });
  grants.settings = (role?.settingsPermissions || []).filter((key) => SETTINGS_KEYS.includes(key));
  // Drop extras whose base permission isn't there (old or hand-edited data).
  modules.forEach((module) => {
    const row = grants.modules[module.id];
    if (row) row.extras = allowedExtras(row, module);
  });
  return grants;
}

/** What a role can do: a full-access role (Owner / Admin) has everything, whatever the server lists. */
export function roleGrants(role, modules) {
  if (!role?.locked) return grantsFromRole(role, modules);
  return { ...setAllModules(emptyGrants(), modules, true), settings: [...SETTINGS_KEYS] };
}

/** Extra actions of `module` whose base permission `row` has, in catalog order. */
function allowedExtras(row, module) {
  return module.extras.filter((item) => row[item.requires] && row.extras.includes(item.key)).map((item) => item.key);
}

export const extraEnabled = (row, item) => Boolean(row?.[item.requires]);

/**
 * Turns one standard permission on/off. View is the gate: off clears the row.
 * Anything else needs View on; turning it off clears extras that need it.
 */
export function setStandard(row, key, on, module) {
  if (key === "view" && !on) return emptyRow();
  const current = row || emptyRow();
  if (key !== "view" && !current.view) return current;
  const next = { ...current, [key]: on };
  return { ...next, extras: allowedExtras(next, module) };
}

/** Row "All": every standard permission and extra action, or nothing. */
export const setRowAll = (module, on) =>
  on ? { view: true, add: true, edit: true, delete: true, extras: module.extras.map((item) => item.key) } : emptyRow();

/** "all" | "some" | "none" for a row's All box. */
export function rowState(row, module) {
  if (!row?.view) return "none";
  const total = STANDARD_KEYS.length + module.extras.length;
  const on = STANDARD_KEYS.filter((key) => row[key]).length + row.extras.length;
  return on === total ? "all" : "some";
}

export function setAllModules(grants, modules, on) {
  const next = {};
  if (on) modules.forEach((module) => (next[module.id] = setRowAll(module, true)));
  return { ...grants, modules: next };
}

export function allModulesState(grants, modules) {
  const states = modules.map((module) => rowState(grants.modules[module.id], module));
  if (states.length && states.every((state) => state === "all")) return "all";
  return states.some((state) => state !== "none") ? "some" : "none";
}

/** Card / details stats. */
export function countGrants(grants, modules) {
  let accessible = 0;
  let permissions = grants.settings.length;
  modules.forEach((module) => {
    const row = grants.modules[module.id];
    if (!row?.view) return;
    accessible += 1;
    permissions += STANDARD_KEYS.filter((key) => row[key]).length + row.extras.length;
  });
  return { modules: accessible, permissions, restricted: modules.length - accessible };
}

/** Badge for the details table: tone + label. */
export function accessLevel(row) {
  if (!row?.view) return { tone: "neutral", label: "No access" };
  if (STANDARD_KEYS.every((key) => row[key])) return { tone: "success", label: "Full access" };
  if (!row.add && !row.edit && !row.delete) return { tone: "primary", label: "View only" };
  return { tone: "warning", label: "Partial access" };
}

/** High-risk grants that need a confirmation: risky modules beyond View, any setting. */
export function highRiskGrants(grants, modules) {
  const risky = modules
    .filter((module) => module.highRisk)
    .filter((module) => {
      const row = grants.modules[module.id];
      return row?.view && (row.add || row.edit || row.delete || row.extras.length > 0);
    })
    .map((module) => module.label);
  return { modules: risky, settings: grants.settings.length };
}

/** Typing filter: letters, numbers, spaces and & - . ' ( ) / ; one space between words. */
export const sanitizeRoleName = (text) =>
  String(text || "")
    .replace(/[^\p{L}\p{N} &\-.'()/]/gu, "")
    .replace(/\s{2,}/g, " ")
    .slice(0, NAME_MAX)
    .replace(/^\s+/, "");

/** Field errors, keyed name / description / permissions. Empty object = valid. */
export function validateRole({ name, description, grants, roles, exceptId, originalName, settingsCount = true }) {
  const errors = {};
  const trimmed = name.trim();
  if (!trimmed) errors.name = "Enter a role name";
  else if (trimmed.length < NAME_MIN) errors.name = `Use at least ${NAME_MIN} characters`;
  else if (roles.some((role) => role.id !== exceptId && fold(role.name) === fold(trimmed)))
    errors.name = "A role with this name already exists for this property";
  else if (RESERVED_NAMES.includes(fold(trimmed)) && fold(trimmed) !== fold(originalName))
    errors.name = `"${trimmed}" is reserved for the default role. Pick another name`;
  if (description.trim().length > DESCRIPTION_MAX) errors.description = `Keep it under ${DESCRIPTION_MAX} characters`;
  const anyModule = Object.values(grants.modules).some((row) => row.view);
  if (!anyModule && grants.settings.length === 0)
    errors.permissions = settingsCount
      ? "Give this role at least one permission: View on a module, or a settings permission"
      : "Give this role View on at least one module";
  return errors;
}

/** Comparable snapshot for "unsaved changes". */
export function snapshot({ name, description, grants }) {
  const modules = Object.keys(grants.modules)
    .filter((id) => grants.modules[id].view)
    .sort()
    .map((id) => {
      const row = grants.modules[id];
      return [id, STANDARD_KEYS.map((key) => (row[key] ? 1 : 0)).join(""), [...row.extras].sort().join(",")];
    });
  return JSON.stringify([name.trim(), description.trim(), modules, [...grants.settings].sort()]);
}

/** Server permissionList: one entry per module, all flags explicit. */
export const toPermissionList = (grants, modules) =>
  modules.map((module) => {
    const row = grants.modules[module.id] || emptyRow();
    return Object.fromEntries([["moduleId", module.rawId], ...STANDARD.map(({ key, flag }) => [flag, Boolean(row[key])])]);
  });

export const toExtraPermissions = (grants, modules) =>
  modules.flatMap((module) => (grants.modules[module.id]?.extras || []).map((key) => ({ moduleId: module.rawId, key })));

/** "Warden copy", or "Warden copy 2" when taken. Kept within NAME_MAX. */
export function copyName(name, roles) {
  const base = `${name.trim().slice(0, NAME_MAX - 8)} copy`;
  const taken = (candidate) => roles.some((role) => fold(role.name) === fold(candidate));
  if (!taken(base)) return base;
  let n = 2;
  while (taken(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}
