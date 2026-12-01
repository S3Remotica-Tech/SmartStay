# Roles & permissions v2 — plan

Settings → Roles & permissions → **Roles & permissions** (Design System v2).
Branch `Settings_roles_and_permission`. Behind `VITE_ROLES_PERMISSIONS_V2=true`;
it replaces the old `RoleFile/SettingNewRole.jsx` screen on the same route (`role`); with the flag unset the old screen renders, unchanged.

Figma (Smartstay Ver-3, `mze1LoPoNsAgzmku55eR2U`):

| Node | Screen |
|---|---|
| `5137:198981` | Role list, table layout |
| `5170:130793` | Role list, card layout (system / custom badge, Users · Modules · Permissions stats, View · Edit · Duplicate · Delete) |
| `5137:199316` | Create role: basic details + Module permissions tab |
| `5170:130641` | Create role: Settings permissions tab (high-risk note, grouped checkbox tiles) |
| `5170:128771` | Module permissions matrix (All · View · Add · Edit · Delete · Extra actions) |
| `7327:258798` | "More permissions" popover (Select all, list, Reset, Apply) |
| `5569:134265` | Role details: header, Duplicate / Edit role, stats, grouped permission table |
| `5570:136283` | Role details: full grouped table with access-level badges and high-risk markers |

## 1. Screen architecture

`src/Pages/Settings/V2/RolesPermissions/`

```
RolesPermissionsV2.jsx        page: list → details → editor, permission gate, delete dialog
RoleList.jsx                  list body: search, card/table switch, empty / no-match states
RoleCard.jsx                  one card (5170:130793)
RoleTable.jsx                 table layout (5137:198981)
RoleDetails.jsx               details screen (5569 / 5570)
RoleEditor.jsx                create / edit / duplicate (5137:199316 / 5170:130641)
ModulePermissionsMatrix.jsx   module matrix (5170:128771)
MorePermissionsPopover.jsx    extra actions popover (7327:258798)
SettingsPermissionsPanel.jsx  settings permissions tab
lib/rolePermissionCatalog.js  module groups, labels, extra actions, settings permissions, high-risk flags
lib/rolePermissionModel.js    pure helpers: grants, counts, validation, diff
lib/rolesService.js           the only file that calls the server
```

The page keeps one `screen` state: `{ name: "list" }`, `{ name: "details", roleId }`,
`{ name: "editor", mode: "create" | "edit" | "duplicate", roleId? }`. No new
routes: the nav item opens the list; Back returns to where the editor was opened from.

States (same as the other v2 screens): no property selected, no `Role` read
access, loading skeleton, load error with Retry, empty, no search matches,
read-only note when the viewer can't change roles.

## 2. Modules and permissions

Rows come from the server (`GET /v2/role/modules` → `[{id, moduleName}]`) so a
new backend module shows up without a release. The catalog only adds a friendly
label, a group, extra actions and a high-risk flag, matched by `moduleName`
(the same names `useHasPermission` checks). Unknown modules land in **Other**.

| Group | Server module → label | High risk |
|---|---|---|
| Core | Dashboard → Home, Paying Guests → My PG | |
| Tenant operations | Customers → Tenants, Booking → Bookings, Checkout → Check-out, Walk in → Walk-ins, Complaints, Announcement → Announcements | |
| Billing & payments | Invoice → Invoices, Receipt → Receipts, Bills, Recurring bills, Electricity | Invoices |
| Finance | Banking, Expense → Expenses, Vendor → Vendors, Reports | Banking |
| Asset management | Assets | |
| Administration | Amenities, Agreement → Agreements, User → Staff, Role → Roles & permissions, Subscription | Staff, Roles, Subscription |

Standard permissions per module: View (`canRead`), Add (`canWrite`), Edit
(`canUpdate`), Delete (`canDelete`) — the flags the server stores today.

### Extra actions ("More permissions")

Finer actions inside a module, picked in the popover. Each needs a base
permission (`requires`); without it the action is disabled and cleared.

| Module | Extra actions (requires) |
|---|---|
| Tenants | Check-in tenant (add), Check-out tenant (edit), Bed change approval (edit), Final settlement (edit), Notice period (edit), View KYC documents (view), Export tenant list (view) |
| Bookings | Convert to check-in (edit), Cancel booking (edit), Refund booking advance (edit) |
| Check-out | Approve check-out (edit), Refund deposit (edit) |
| Walk-ins | Convert to booking (edit) |
| Complaints | Assign complaint (edit), Change status (edit), Close complaint (edit) |
| Announcements | Send to all tenants (add) |
| Invoices | Record payment (edit), Apply discount / waiver (edit), Cancel invoice (delete), Send reminder (view), Download / export (view) |
| Receipts | Download / share receipt (view), Void receipt (delete) |
| Bills | Generate bills (add), Send bills to tenants (view) |
| Recurring bills | Pause / resume recurring (edit) |
| Electricity | Add meter reading (add), Edit past readings (edit) |
| Banking | Transfer between accounts (add), Set default account (edit), View balances (view) |
| Expenses | Approve expense (edit), Export expenses (view) |
| Reports | Export reports (view), View financial reports (view) |
| Assets | Assign to room (edit), Export assets (view) |
| My PG | Manage floors, rooms & beds (edit), Change room rent (edit) |
| Home | View revenue figures (view) |
| Amenities | Assign to tenants (edit) |
| Staff | Reset staff password (edit), Block / unblock staff (edit) |

### Settings permissions (System control tab)

| Group | Permissions |
|---|---|
| Account & security | Manage users, Manage roles, Reset passwords, Block / unblock users |
| Property setup | Manage PG details, Electricity settings, Billing rules, Bill templates, Agreements & policies, Notifications |
| Lists & categories | Expense categories, Vendor categories, Complaint types, Amenities |
| Subscription & apps | View subscription, Change plan, Tenant app controls, Integrations |

The whole tab is high risk (warning note at the top, as in Figma).

## 3. Rules and validations

Role details
- Name required, trimmed, 2–50 characters; letters, numbers, spaces and `& - . ' ( ) /` (other typed characters are dropped).
- Name unique within the property, case and spaces ignored (system roles included).
- Reserved names can't be used: Owner, Admin, Super Admin, Master.
- Description optional, max 200 characters (counter shown).

Permissions
- At least one module with View, or one settings permission.
- View is the gate: unticking View clears Add, Edit, Delete and every extra action of that module; Add / Edit / Delete / More permissions are disabled until View is on (Figma guide text).
- An extra action needs its base permission; removing that base clears the action.
- Row "All" ticks View + Add + Edit + Delete + every extra action; unticking clears the row. It shows indeterminate when partly on.
- Header "All" does the same for every module (indeterminate when mixed).
- High-risk grants (a high-risk module beyond View, or any settings permission) ask for one confirmation on save, listing what is granted.

Editor behaviour
- Save is disabled while saving; errors show under their field and in a summary note.
- Leaving with changes (Back, Cancel) asks to discard. An edit with no changes can't be saved ("No changes yet").
- Switching property closes the editor (roles belong to a property).
- Duplicate opens the editor with the role's permissions and the name "<name> copy" (numbered if taken).

Role rules
- System roles (server flag, or default role names) can be viewed, edited and duplicated, not deleted. The Owner / Admin role is full access: view and duplicate only.
- A role with staff can't be deleted: the dialog says how many staff use it. Server errors stay in the dialog.
- Permissions on this screen only hide UI: the server must enforce them.

Screen access
- `useHasPermission("Role")`: read → see roles; write → Create / Duplicate; update → Edit; delete → Delete.

Counts on cards and details
- Modules = modules with View; Permissions = every ticked box (standard + extra + settings); Restricted = modules without View.

## 4. API mapping (`lib/rolesService.js`)

| Action | Call | OK status |
|---|---|---|
| List roles | `GetAllRoles(hostelId)` → `GET /v2/role/hostel/:hostelId` | 200 |
| Modules | `getModules()` → `GET /v2/role/modules` | 200 |
| Create / duplicate | `AddSettingRole(payload)` → `POST /v2/role` | 200 / 201 |
| Update | `editRolePermission(payload)` → `PUT /v2/role/:id` | 200 |
| Delete | `deleteRolePermission({id})` → `DELETE /v2/role/:id` | 200 / 204 |

Payload (same as the old AddRole):
`{ hostelId, roleName, description, permissionList: [{ moduleId, canRead, canWrite, canUpdate, canDelete }] }`,
plus `id` and `isActive: true` on update.

## 5. Backend needs

1. **Extra actions and settings permissions** — store and return
   `extraPermissions: [{ moduleId, key }]` and `settingsPermissions: [key]` on a
   role. Until then the editor shows them with a "not saved yet" note and does
   not send them; set `VITE_ROLE_EXTRA_PERMISSIONS=true` once the API accepts
   them (the service then sends and reads both fields).
2. An `isSystem` (or `roleType`) flag on roles, instead of matching default names.
3. `userCount`, `createdAt` and `updatedAt` on every role.
4. Enforce every permission server-side (extra actions included).
5. Reject duplicate role names per property with a 400 message.
6. `DELETE` returns 400 with a message while staff still use the role.
