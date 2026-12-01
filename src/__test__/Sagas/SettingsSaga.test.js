import { vi } from "vitest";
import { createSagaHarness, apiError } from "./sagaTestUtils";

const { cookieSet } = vi.hoisted(() => ({ cookieSet: vi.fn() }));

vi.mock("universal-cookie", () => ({
  default: class {
    set(...args) {
      cookieSet(...args);
    }
  },
}));
vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("../../Redux/Action/SettingsAction", () => ({
  AddVendorCategory: vi.fn(),
  UpdateVendorCategory: vi.fn(),
  EditExpencesSubCategory: vi.fn(),
  VendorCategoryList: vi.fn(),
  PlanList: vi.fn(),
  ChangeRoomHostelElectricity: vi.fn(),
  getModules: vi.fn(),
  RecurringRole: vi.fn(),
  AddExpencesCategory: vi.fn(),
  EditExpencesCategory: vi.fn(),
  ExpencesCategorylist: vi.fn(),
  DeleteExpenseCategory: vi.fn(),
  DeleteExpenseSubCategory: vi.fn(),
  Addcomplainttype: vi.fn(),
  DeleteVendorCategoryList: vi.fn(),
  Complainttypelist: vi.fn(),
  DeletecomplaintType: vi.fn(),
  AddEBBillingUnit: vi.fn(),
  GetEBBillingUnit: vi.fn(),
  GetAllRoles: vi.fn(),
  AddSettingRole: vi.fn(),
  AddSettingPermission: vi.fn(),
  editRolePermission: vi.fn(),
  deleteRolePermission: vi.fn(),
  addStaffUser: vi.fn(),
  GetAllStaff: vi.fn(),
  GetAllReport: vi.fn(),
  AddGeneral: vi.fn(),
  GetAllGeneral: vi.fn(),
  passwordChangesinstaff: vi.fn(),
  generalDelete: vi.fn(),
  passwordCheck: vi.fn(),
  Editcomplainttype: vi.fn(),
  DeleteElectricity: vi.fn(),
  upgradePlan: vi.fn(),
  CurrentSubscriptionPlan: vi.fn(),
  SubscriptionPdfDownload: vi.fn(),
  SettingsAddRecurring: vi.fn(),
  GetBillsFrequncyTypes: vi.fn(),
  GetBillsNotificationTypes: vi.fn(),
  SettingsGetRecurring: vi.fn(),
  AddInvoiceSettings: vi.fn(),
  SettingsGetInvoice: vi.fn(),
  AddBillTemplate: vi.fn(),
  getTemplateList: vi.fn(),
  AddGlobalSettingTemplate: vi.fn(),
  SettingsGetGlobal: vi.fn(),
  EditGeneral: vi.fn(),
  EditStaffUser: vi.fn(),
}));

import Swal from "sweetalert2";
import { toast } from "react-toastify";
import * as api from "../../Redux/Action/SettingsAction";
import SettingsSaga from "../../Redux/SagaMiddleware/SettingsSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(SettingsSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });
const badRequest = (data, status = 400) => apiError(status, data, { code: "ERR_BAD_REQUEST" });

// One payload that satisfies every handler's destructuring.
const P = { hostelId: 7, hostel_id: 7, id: 3, userId: 2, data: { name: "x" } };
const NO_ARGS = [];

// [trigger, api fn, call args, success response, exact puts, success toast (null = none), calls refreshToken]
const SUCCESS = [
  ["DELETE_VENDOR_CATEGORY_SAGA", "DeleteVendorCategoryList", [P], res(200, "Deleted"),
    [{ type: "DELETE_VENDOR_CATEGORY_REDUCER", payload: { response: "Deleted", statusCode: 200 } }], "Deleted", false],
  ["VENDOR_CATEGORY_SAGA", "AddVendorCategory", [P], res(201, "Created"),
    [{ type: "VENDOR_CATEGORY_REDUCER", payload: { response: "Created", statusCode: 201 } }], "Created", true],
  ["UPDATE_VENDOR_CATEGORY_SAGA", "UpdateVendorCategory", [P], res(200, "Updated"),
    [{ type: "UPDATE_VENDOR_CATEGORY_REDUCER", payload: { response: "Updated", statusCode: 200 } }], "Updated", true],
  ["VENDOR_CATEGORY_LIST_SAGA", "VendorCategoryList", [P], res(200, { list: [1], message: "ok" }),
    [{ type: "VENDOR_CATEGORY_LIST_REDUCER", payload: { response: { list: [1], message: "ok" }, statusCode: 200, message: "ok" } }], null, false],
  ["EDITSUBCATEGORYSAGA", "EditExpencesSubCategory", [P], res(200, "done"),
    [{ type: "EDIT-EXPENCES-SUB-CATEGORY", payload: { response: "done", statusCode: 200, message: "done" } }], "Updated Successfully", false],
  ["ROOMHOSTELEBCHANGE", "ChangeRoomHostelElectricity", [P], res(200, "Changed"),
    [{ type: "ROOM_HOSTEL_EB_CHANGE", payload: { response: "Changed", statusCode: 200 } }], "Changed", true],
  ["GETMODULES", "getModules", NO_ARGS, res(200, [{ id: 1 }]),
    [{ type: "GET_MODULES", payload: { response: [{ id: 1 }], statusCode: 200 } }], null, true],
  ["EXPENCES-CATEGORY-LIST", "ExpencesCategorylist", [P], res(200, [{ id: 1 }]),
    [{ type: "EXPENCES_CATEGORY_LIST", payload: { response: [{ id: 1 }], statusCode: 200 } }], null, true],
  ["EXPENCES-CATEGORY-ADD", "AddExpencesCategory", [P], res(201, { message: "m", type: "t" }),
    [{ type: "EXPENCES_ADD", payload: { response: { message: "m", type: "t" }, statusCode: 201, message: "m", Type: "t" } }],
    { message: "m", type: "t" }, true],
  ["EDIT_EXPENCES_CATEGORY", "EditExpencesCategory", [P], res(200, "done"),
    [{ type: "EDIT-EXPENCES-CATEGORY", payload: { response: "done", statusCode: 200, message: "done" } }], "Updated Successfully", false],
  ["DELETE_EXPENSE_CATEGORY_SAGA", "DeleteExpenseCategory", [P], res(200, { message: "Deleted" }),
    [{ type: "DELETE_EXPENSE_CATEGORY_REDUCER", payload: { response: { message: "Deleted" }, statusCode: 200 } }], "Deleted", true],
  ["DELETE_EXPENSE_SUBCATEGORY_SAGA", "DeleteExpenseSubCategory", [P], res(200, { message: "Deleted" }),
    [{ type: "DELETE_EXPENSE_SUBCATEGORY_REDUCER", payload: { response: { message: "Deleted" }, statusCode: 200 } }], "Deleted", true],
  ["COMPLAINT-TYPE-LIST", "Complainttypelist", [7], res(200, [{ id: 1 }]),
    [{ type: "COMPLAINT_TYPE_LIST", payload: { response: [{ id: 1 }], statusCode: 200, message: [{ id: 1 }] } }], null, true],
  ["COMPLAINT-TYPE-ADD", "Addcomplainttype", [P], res(201, "Added"),
    [{ type: "COMPLAINT_TYPE_ADD", payload: { response: "Added", statusCode: 201, message: undefined } }], "Added", true],
  ["COMPLAINT-TYPE-EDIT", "Editcomplainttype", [P], res(200, "Edited"),
    [{ type: "COMPLAINT_TYPE_EDIT", payload: { response: "Edited", statusCode: 200, message: undefined } }], "Edited", true],
  ["DELETE-COMPLAINT-TYPE", "DeletecomplaintType", [3], res(200, "Removed"),
    [{ type: "DELETE_COMPLAINT_TYPE", payload: { response: "Removed", statusCode: 200 } }], "Removed", true],
  ["EB-BILLING-UNIT-ADD", "AddEBBillingUnit", [P], res(200, "Saved"),
    [{ type: "EB_BILLING_UNIT_ADD", payload: { response: "Saved", statusCode: 200 } }], "Saved", false],
  ["EB-BILLING-UNIT-LIST", "GetEBBillingUnit", [P], res(200, [{ unit: 5 }]),
    [{ type: "EB_BILLING_UNIT_LIST", payload: { response: [{ unit: 5 }], statusCode: 200 } }], null, false],
  ["DELETE-ELECTRICITY", "DeleteElectricity", [P], res(200, { message: "Gone" }),
    [{ type: "DELETE_ELECTRICITY", payload: { response: { message: "Gone" }, statusCode: 200 } }], "Gone", true],
  ["SETTING_ROLE_LIST", "GetAllRoles", [P], res(200, [{ role: 1 }]),
    [{ type: "ROLE_LIST", payload: { response: [{ role: 1 }], statusCode: 200 } }], null, true],
  ["SETTING_ADD_ROLE_LIST", "AddSettingRole", [P], res(201, "Role added"),
    [{ type: "ADD_SETTING_ROLE", payload: { response: "Role added", statusCode: 201 } }], "Role added", true],
  ["EDITPERMISSIONROLE", "AddSettingPermission", [P], res(200, { ok: 1 }),
    [{ type: "EDIT_PERMISSION", payload: { ok: 1 }, statusCode: 200 }], null, true],
  ["EDITSETTINGROLEPERMISSION", "editRolePermission", [P], res(200, "Role edited"),
    [{ type: "EDIT_SETTING_ROLE", payload: { response: "Role edited", statusCode: 200 } }], "Role edited", true],
  ["DELETESETTINGROLEPERMISSION", "deleteRolePermission", [P], res(200, "x"),
    [{ type: "DELETE_SETTING_ROLE", payload: { response: "x", statusCode: 200 } }], "Deleted Successfully", true],
  ["ADDSTAFFUSER", "addStaffUser", [7, { name: "x" }], res(201, "Staff added"),
    [{ type: "ADD_STAFF_USER", payload: { response: "Staff added", statusCode: 201 } }], "Staff added", true],
  ["EDITSTAFFUSER", "EditStaffUser", [7, 2, { name: "x" }], res(200, "Staff edited"),
    [{ type: "EDIT_STAFF_USER", payload: { response: "Staff edited", statusCode: 200 } }], "Staff edited", true],
  ["GETUSERSTAFF", "GetAllStaff", [7], res(200, [{ id: 9 }]),
    [{ type: "USER_STAFF_LIST", payload: { response: [{ id: 9 }], statusCode: 200 } }], null, true],
  ["GETUSERREPORT", "GetAllReport", NO_ARGS, res(200, [{ r: 1 }]),
    [{ type: "REPORT_LIST", payload: { response: [{ r: 1 }], statusCode: 200 } }], null, true],
  ["ADDGENERALSETTING", "AddGeneral", [P], res(201, "General added"),
    [{ type: "SETTING_GENERAL_ADD", payload: { response: res(201, "General added"), statusCode: 201 } }], "General added", true],
  ["EDITGENERALSETTING", "EditGeneral", [P], res(200, "General edited"),
    [{ type: "SETTING_EDIT_GENERAL", payload: { response: res(200, "General edited"), statusCode: 200 } }], "General edited", true],
  ["GETALLGENERAL", "GetAllGeneral", NO_ARGS, res(200, [{ g: 1 }]),
    [{ type: "GET_ALL_GENERAL", payload: { response: [{ g: 1 }], statusCode: 200 } }], null, true],
  ["GENERALPASSWORDCHANGES", "passwordChangesinstaff", [P], res(200, { message: "Pwd changed" }),
    [{ type: "GENERAL_PASSWORD_CHANGES", payload: { response: { message: "Pwd changed" }, statusCode: 200 } }], "Pwd changed", true],
  ["GENERALDELETEGENERAL", "generalDelete", [P], res(200, "General deleted"),
    [{ type: "DELETE_GENERAL", payload: { response: "General deleted", statusCode: 200 } }], "General deleted", true],
  ["RECURRINGROLE", "RecurringRole", [P], res(200, { message: "Recurring set" }),
    [{ type: "RECURRING_ROLE", payload: { response: { message: "Recurring set" }, statusCode: 200 } }], "Recurring set", true],
  ["CHECKPASSWORD", "passwordCheck", [P], res(200, "Pwd ok"),
    [{ type: "GENERAL_PASSWORD_CHECK", payload: { response: "Pwd ok", statusCode: 200 } }], "Pwd ok", true],
  ["UPGRADE_PLAN_SAGA", "upgradePlan", [P], res(200, { plan: "pro" }),
    [{ type: "UPGRADE_PLAN_REDUCER", payload: { response: { plan: "pro" }, statusCode: 200 } }], null, false],
  ["CURRENT_PLAN_SAGA", "CurrentSubscriptionPlan", [P], res(200, { plan: "basic" }),
    [{ type: "CURRENT_PLAN_REDUCER", payload: { response: { plan: "basic" }, statusCode: 200 } }], null, false],
  ["NEWPLANLIST", "PlanList", [P], res(200, [{ p: 1 }]),
    [{ type: "NEW_PLAN_LIST", payload: { response: [{ p: 1 }], statusCode: 200 } }], null, false],
  ["SUBSCRIPTIONPDF", "SubscriptionPdfDownload", [P], res(200, { pdf_url: "a.pdf" }),
    [{ type: "SUBSCRIPTION_PDF", payload: { response: "a.pdf", statusCode: 200 } }], null, true],
  ["SETTINGSADD_RECURRING", "SettingsAddRecurring", [P], res(200, { ok: 1 }),
    [{ type: "SETTINGSADDRECURRING", payload: { response: { ok: 1 }, statusCode: 200 } }], "Updated Successfully", true],
  ["FREQUENCY_TYPES_LIST", "GetBillsFrequncyTypes", NO_ARGS, res(200, { data: ["monthly"], message: "ok" }),
    [{ type: "FREQUENCYTYPESLIST", payload: { response: ["monthly"], statusCode: 200, message: "ok" } }], null, true],
  ["NOTIFICATION_TYPES_LIST", "GetBillsNotificationTypes", [P], res(200, { data: ["sms"], message: "ok" }),
    [{ type: "NOTIFICATIONTYPESLIST", payload: { response: ["sms"], statusCode: 200, message: "ok" } }], null, true],
  ["SETTINGS_GET_RECURRING", "SettingsGetRecurring", [P], res(200, { message: "ok" }),
    [{ type: "SETTINGSGETRECURRING", payload: { response: { message: "ok" }, statusCode: 200, message: "ok" } }], null, true],
  // response.message does not exist on an axios response, so message/toast are undefined (see report)
  ["ADD_INVOICE_SETTINGS", "AddInvoiceSettings", [P], res(200, { ok: 1 }),
    [{ type: "ADDINVOICE_SETTINGS", payload: { response: { ok: 1 }, statusCode: 200, message: undefined } }], undefined, true],
  ["SETTINGS_GET_INVOICE", "SettingsGetInvoice", [P], res(200, { data: { prefix: "INV" }, message: "ok" }),
    [{ type: "SETTINGSGETINVOICE", payload: { response: { prefix: "INV" }, statusCode: 200, message: "ok" } }], null, true],
  ["ADD_BILLS_TEMPLATE", "AddBillTemplate", [P], res(200, { ok: 1 }),
    [{ type: "ADD-BILLS-TEMPLATE", payload: { response: { ok: 1 }, statusCode: 200, message: undefined } }], undefined, true],
  // a 200 also falls into the trailing else of the second if-chain and puts ERROR_TEMPLATE (see report)
  ["GET_TEMPLATE_LIST", "getTemplateList", [P], res(200, { message: "ok" }),
    [
      { type: "GET_TEMPLATELIST", payload: { response: { message: "ok" }, statusCode: 200, message: "ok" } },
      { type: "ERROR_TEMPLATE", payload: { statusCode: 200 } },
    ], null, true],
  ["ADDGLOBALSETTING", "AddGlobalSettingTemplate", [P], res(200, "Global saved"),
    [{ type: "ADD_GLOBAL_SETTINGS", payload: { response: "Global saved", statusCode: 200 } }], "Global saved", true],
  ["FETCHSETTINGTEMP", "SettingsGetGlobal", [P], res(200, { g: 1 }),
    [{ type: "GET_GLOBAL_SETTING", payload: { response: { g: 1 }, statusCode: 200 } }], null, true],
];

describe.each(SUCCESS)("%s success", (trigger, fn, args, response, puts, toastMsg, refreshes) => {
  it("calls the API with the right args and puts the exact actions", async () => {
    api[fn].mockResolvedValue(response);
    const out = await harness.run({ type: trigger, payload: P });
    expect(api[fn]).toHaveBeenCalledWith(...args);
    expect(out).toStrictEqual(puts);
  });

  it(toastMsg === null ? "shows no success toast" : "shows the success toast", async () => {
    api[fn].mockResolvedValue(response);
    await harness.run({ type: trigger, payload: P });
    if (toastMsg === null) {
      expect(toast.success).not.toHaveBeenCalled();
    } else {
      expect(toast.success).toHaveBeenCalledWith(toastMsg, expect.any(Object));
    }
    expect(toast.error).not.toHaveBeenCalled();
  });

  it(refreshes ? "stores a returned refresh_token cookie" : "never touches the token cookie", async () => {
    api[fn].mockResolvedValue({ ...response, data: { ...(typeof response.data === "object" ? response.data : {}), refresh_token: "r1" } });
    await harness.run({ type: trigger, payload: P });
    if (refreshes) {
      expect(cookieSet).toHaveBeenCalledWith("token", "r1", { path: "/" });
    } else {
      expect(cookieSet).not.toHaveBeenCalled();
    }
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api[fn].mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: P })).toContainEqual(UNAUTH);
  });

  it("500 -> NETWORK_ERROR", async () => {
    api[fn].mockRejectedValue(apiError(500));
    expect(await harness.run({ type: trigger, payload: P })).toContainEqual(NETWORK);
  });

  it("ERR_NETWORK -> NETWORK_ERROR", async () => {
    api[fn].mockRejectedValue({ code: "ERR_NETWORK" });
    expect(await harness.run({ type: trigger, payload: P })).toContainEqual(NETWORK);
  });

  it("403 -> ACCESS_RESTRICTION_ERROR", async () => {
    api[fn].mockRejectedValue(apiError(403));
    expect(await harness.run({ type: trigger, payload: P })).toContainEqual(RESTRICTED);
  });
});

// Sagas that save the hostel id returned by the API before anything else.
const HOSTEL_ID_SAGAS = [
  ["GETMODULES", "getModules"],
  ["EXPENCES-CATEGORY-LIST", "ExpencesCategorylist"],
  ["VENDOR_CATEGORY_LIST_SAGA", "VendorCategoryList"],
  ["COMPLAINT-TYPE-LIST", "Complainttypelist"],
  ["EB-BILLING-UNIT-LIST", "GetEBBillingUnit"],
  ["SETTING_ROLE_LIST", "GetAllRoles"],
  ["GETUSERSTAFF", "GetAllStaff"],
  ["GETALLGENERAL", "GetAllGeneral"],
  ["CURRENT_PLAN_SAGA", "CurrentSubscriptionPlan"],
  ["NEWPLANLIST", "PlanList"],
  ["SETTINGS_GET_RECURRING", "SettingsGetRecurring"],
  ["GET_TEMPLATE_LIST", "getTemplateList"],
];

describe.each(HOSTEL_ID_SAGAS)("%s hostel id", (trigger, fn) => {
  it("puts SAVE_RESPONSE_HOSTEL first when the response carries a hostelId", async () => {
    api[fn].mockResolvedValue(res(200, { hostelId: 12 }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out[0]).toStrictEqual({ type: "SAVE_RESPONSE_HOSTEL", payload: "12" });
  });

  it("does not save a hostel id when the response has none", async () => {
    api[fn].mockResolvedValue(res(200, {}));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out.find((a) => a.type === "SAVE_RESPONSE_HOSTEL")).toBeUndefined();
  });
});

describe("refreshToken", () => {
  it("status 206 stores the access-denied cookie", async () => {
    api.GetAllReport.mockResolvedValue(res(206, {}));
    const out = await harness.run({ type: "GETUSERREPORT" });
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
    expect(out).toStrictEqual([{ type: "ERROR", payload: undefined }]);
  });
});

// Non-success statuses that fall into a plain `else { put ERROR }` branch with the message.
const ERROR_ELSE = [
  ["GETMODULES", "getModules"],
  ["RECURRINGROLE", "RecurringRole"],
  ["COMPLAINT-TYPE-EDIT", "Editcomplainttype"],
  ["DELETE-ELECTRICITY", "DeleteElectricity"],
  ["EDITPERMISSIONROLE", "AddSettingPermission"],
  ["GETUSERREPORT", "GetAllReport"],
  ["SUBSCRIPTIONPDF", "SubscriptionPdfDownload"],
  ["ADD_INVOICE_SETTINGS", "AddInvoiceSettings"],
  ["ADD_BILLS_TEMPLATE", "AddBillTemplate"],
  ["FETCHSETTINGTEMP", "SettingsGetGlobal"],
];

describe.each(ERROR_ELSE)("%s unexpected status", (trigger, fn) => {
  it("puts ERROR with the response message", async () => {
    api[fn].mockResolvedValue(res(202, { message: "odd" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ERROR", payload: "odd" }]);
  });
});

// Non-success statuses that put ERROR with a statusCode object.
describe.each([
  ["FREQUENCY_TYPES_LIST", "GetBillsFrequncyTypes"],
  ["NOTIFICATION_TYPES_LIST", "GetBillsNotificationTypes"],
  ["SETTINGS_GET_INVOICE", "SettingsGetInvoice"],
])("%s unexpected status", (trigger, fn) => {
  it("puts ERROR with the status code", async () => {
    api[fn].mockResolvedValue(res(202, {}));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ERROR", payload: { statusCode: 202 } }]);
  });
});

// Sagas that put nothing for a 2xx other than their success status.
describe.each([
  ["VENDOR_CATEGORY_SAGA", "AddVendorCategory", 200],
  ["UPDATE_VENDOR_CATEGORY_SAGA", "UpdateVendorCategory", 204],
  ["VENDOR_CATEGORY_LIST_SAGA", "VendorCategoryList", 204],
  ["DELETE_VENDOR_CATEGORY_SAGA", "DeleteVendorCategoryList", 204],
  ["EDITSUBCATEGORYSAGA", "EditExpencesSubCategory", 204],
  ["ROOMHOSTELEBCHANGE", "ChangeRoomHostelElectricity", 204],
  ["EXPENCES-CATEGORY-ADD", "AddExpencesCategory", 200],
  ["EDIT_EXPENCES_CATEGORY", "EditExpencesCategory", 204],
  ["EB-BILLING-UNIT-ADD", "AddEBBillingUnit", 204],
  ["SETTING_ADD_ROLE_LIST", "AddSettingRole", 200],
  ["EDITSETTINGROLEPERMISSION", "editRolePermission", 204],
  ["ADDSTAFFUSER", "addStaffUser", 200],
  ["EDITSTAFFUSER", "EditStaffUser", 204],
  ["ADDGENERALSETTING", "AddGeneral", 200],
  ["EDITGENERALSETTING", "EditGeneral", 204],
  ["GENERALPASSWORDCHANGES", "passwordChangesinstaff", 204],
  ["CHECKPASSWORD", "passwordCheck", 204],
  ["UPGRADE_PLAN_SAGA", "upgradePlan", 204],
  ["CURRENT_PLAN_SAGA", "CurrentSubscriptionPlan", 204],
  ["NEWPLANLIST", "PlanList", 204],
  ["SETTINGSADD_RECURRING", "SettingsAddRecurring", 204],
  ["ADDGLOBALSETTING", "AddGlobalSettingTemplate", 204],
])("%s other 2xx", (trigger, fn, status) => {
  it(`status ${status} puts nothing and shows no toast`, async () => {
    api[fn].mockResolvedValue(res(status, {}));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([]);
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("DELETE_VENDOR_CATEGORY_SAGA specifics", () => {
  const trigger = "DELETE_VENDOR_CATEGORY_SAGA";

  it("accepts a statusCode-only success response", async () => {
    api.DeleteVendorCategoryList.mockResolvedValue({ statusCode: 200, data: "ok" });
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([
      { type: "DELETE_VENDOR_CATEGORY_REDUCER", payload: { response: "ok", statusCode: 200 } },
    ]);
  });

  it("400 -> DELETE_VENDOR_CATEGORY_ERROR with the server message and an error toast", async () => {
    api.DeleteVendorCategoryList.mockRejectedValue(apiError(400, "In use"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "DELETE_VENDOR_CATEGORY_ERROR", payload: "In use" }]);
    expect(toast.error).toHaveBeenCalledWith("In use", expect.any(Object));
  });

  it("401 also puts the delete error and toasts the string 'undefined'", async () => {
    api.DeleteVendorCategoryList.mockRejectedValue(apiError(401));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([UNAUTH, { type: "DELETE_VENDOR_CATEGORY_ERROR", payload: undefined }]);
    expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
  });
});

describe.each([
  ["VENDOR_CATEGORY_SAGA", "AddVendorCategory"],
  ["UPDATE_VENDOR_CATEGORY_SAGA", "UpdateVendorCategory"],
])("%s errors", (trigger, fn) => {
  it("400 -> ALREADY_VENDOR_CATEGORY_ERROR with the server message", async () => {
    api[fn].mockRejectedValue(apiError(400, "Exists"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ALREADY_VENDOR_CATEGORY_ERROR", payload: "Exists" }]);
  });

  it("any error (e.g. 500) also puts ALREADY_VENDOR_CATEGORY_ERROR", async () => {
    api[fn].mockRejectedValue(apiError(500));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([NETWORK, { type: "ALREADY_VENDOR_CATEGORY_ERROR", payload: undefined }]);
  });
});

describe.each([
  ["EXPENCES-CATEGORY-ADD", "AddExpencesCategory"],
  ["EDIT_EXPENCES_CATEGORY", "EditExpencesCategory"],
  ["EDITSUBCATEGORYSAGA", "EditExpencesSubCategory"],
])("%s errors", (trigger, fn) => {
  it("ERR_BAD_REQUEST 400 -> ALREADY_EXPENCE_CATEGORY_ERROR", async () => {
    api[fn].mockRejectedValue(badRequest("Category exists"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ALREADY_EXPENCE_CATEGORY_ERROR", payload: "Category exists" }]);
  });

  it("400 without ERR_BAD_REQUEST puts nothing", async () => {
    api[fn].mockRejectedValue(apiError(400, "x"));
    expect(await harness.run({ type: trigger, payload: P })).toStrictEqual([]);
  });

  it("ERR_BAD_REQUEST 404 puts nothing", async () => {
    api[fn].mockRejectedValue(badRequest("x", 404));
    expect(await harness.run({ type: trigger, payload: P })).toStrictEqual([]);
  });
});

describe("EXPENCES-CATEGORY-LIST statuses", () => {
  it("other status -> ERROR_CATEGORY", async () => {
    api.ExpencesCategorylist.mockResolvedValue(res(204, {}));
    const out = await harness.run({ type: "EXPENCES-CATEGORY-LIST", payload: P });
    expect(out).toStrictEqual([{ type: "ERROR_CATEGORY", payload: { statusCode: 204 } }]);
  });

  it("resolved 401 -> Swal warning and no put", async () => {
    api.ExpencesCategorylist.mockResolvedValue(res(401, { message: "Expired" }));
    const out = await harness.run({ type: "EXPENCES-CATEGORY-LIST", payload: P });
    expect(out).toStrictEqual([]);
    expect(Swal.fire).toHaveBeenCalledWith({ icon: "warning", title: "Error", text: "Expired" });
  });
});

describe("COMPLAINT-TYPE-LIST statuses", () => {
  const trigger = "COMPLAINT-TYPE-LIST";

  it("falls back to [] when the body is empty", async () => {
    api.Complainttypelist.mockResolvedValue(res(200, null));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([
      { type: "COMPLAINT_TYPE_LIST", payload: { response: [], statusCode: 200, message: null } },
    ]);
  });

  it("other status -> ERROR_COMPLIANTS", async () => {
    api.Complainttypelist.mockResolvedValue(res(204, {}));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ERROR_COMPLIANTS", payload: { statusCode: 204 } }]);
  });

  it("resolved 401 -> Swal with the body as text", async () => {
    api.Complainttypelist.mockResolvedValue(res(401, "Expired"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([]);
    expect(Swal.fire).toHaveBeenCalledWith({ icon: "warning", title: "Error", text: "Expired" });
  });
});

describe("COMPLAINT-TYPE-ADD statuses and errors", () => {
  const trigger = "COMPLAINT-TYPE-ADD";

  it("resolved 403 -> PLAN-EXPIRED", async () => {
    api.Addcomplainttype.mockResolvedValue(res(403, { message: "Plan expired" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "PLAN-EXPIRED", payload: "Plan expired" }]);
  });

  it("resolved 200 -> ERROR", async () => {
    api.Addcomplainttype.mockResolvedValue(res(200, { message: "odd" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ERROR", payload: "odd" }]);
  });

  it("ERR_BAD_REQUEST 400 -> ALREADY_COMPLAINTTYPE_ERROR", async () => {
    api.Addcomplainttype.mockRejectedValue(badRequest("Type exists"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ALREADY_COMPLAINTTYPE_ERROR", payload: "Type exists" }]);
  });

  it("ERR_BAD_REQUEST 403 -> ACCESS_RESTRICTION_ERROR and ALREADY_COMPLAINTTYPE_ERROR", async () => {
    api.Addcomplainttype.mockRejectedValue(badRequest("No access", 403));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([RESTRICTED, { type: "ALREADY_COMPLAINTTYPE_ERROR", payload: "No access" }]);
  });

  it("400 without ERR_BAD_REQUEST puts nothing", async () => {
    api.Addcomplainttype.mockRejectedValue(apiError(400, "x"));
    expect(await harness.run({ type: trigger, payload: P })).toStrictEqual([]);
  });
});

describe("COMPLAINT-TYPE-EDIT statuses and errors", () => {
  const trigger = "COMPLAINT-TYPE-EDIT";

  it("resolved 201 -> ALREADY_COMPLAINTTYPE_ERROR and an error toast", async () => {
    api.Editcomplainttype.mockResolvedValue(res(201, { message: "Duplicate" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ALREADY_COMPLAINTTYPE_ERROR", payload: "Duplicate" }]);
    expect(toast.error).toHaveBeenCalledWith("Duplicate", expect.any(Object));
  });

  it("ERR_BAD_REQUEST 400 -> ALREADY_COMPLAINTTYPE_ERROR", async () => {
    api.Editcomplainttype.mockRejectedValue(badRequest("Type exists"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ALREADY_COMPLAINTTYPE_ERROR", payload: "Type exists" }]);
  });
});

describe("DELETE-COMPLAINT-TYPE statuses and errors", () => {
  const trigger = "DELETE-COMPLAINT-TYPE";

  it("other status -> error toast with the message and no put", async () => {
    api.DeletecomplaintType.mockResolvedValue(res(202, { message: "Cannot" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([]);
    expect(toast.error).toHaveBeenCalledWith("Cannot", expect.any(Object));
  });

  it("other status without a message -> default toast", async () => {
    api.DeletecomplaintType.mockResolvedValue(res(202, {}));
    await harness.run({ type: trigger, payload: P });
    expect(toast.error).toHaveBeenCalledWith("Something went wrong", expect.any(Object));
  });

  it("ERR_BAD_REQUEST 400 -> ALREADY_ASSIGNCOMPLAINTTYPE_ERROR", async () => {
    api.DeletecomplaintType.mockRejectedValue(badRequest("Assigned"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ALREADY_ASSIGNCOMPLAINTTYPE_ERROR", payload: "Assigned" }]);
  });
});

describe("EB-BILLING-UNIT-ADD errors", () => {
  const trigger = "EB-BILLING-UNIT-ADD";

  it("400 -> UPDATE_EB_RULE_ERROR with the server message", async () => {
    api.AddEBBillingUnit.mockRejectedValue(apiError(400, "Bad unit"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "UPDATE_EB_RULE_ERROR", payload: "Bad unit" }]);
  });

  it("403 -> ACCESS_RESTRICTION_ERROR then UPDATE_EB_RULE_ERROR", async () => {
    api.AddEBBillingUnit.mockRejectedValue(apiError(403, "No access"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([RESTRICTED, { type: "UPDATE_EB_RULE_ERROR", payload: "No access" }]);
  });

  it("404 puts nothing", async () => {
    api.AddEBBillingUnit.mockRejectedValue(apiError(404, "x"));
    expect(await harness.run({ type: trigger, payload: P })).toStrictEqual([]);
  });
});

describe("EB-BILLING-UNIT-LIST statuses", () => {
  it("other status -> ERROR_EB_BILLING_UNIT_LIST", async () => {
    api.GetEBBillingUnit.mockResolvedValue(res(204, {}));
    const out = await harness.run({ type: "EB-BILLING-UNIT-LIST", payload: P });
    expect(out).toStrictEqual([{ type: "ERROR_EB_BILLING_UNIT_LIST", payload: { statusCode: 204 } }]);
  });
});

describe("DELETE-ELECTRICITY statuses", () => {
  it("resolved 201 -> error toast and no put", async () => {
    api.DeleteElectricity.mockResolvedValue(res(201, { message: "Has readings" }));
    const out = await harness.run({ type: "DELETE-ELECTRICITY", payload: P });
    expect(out).toStrictEqual([]);
    expect(toast.error).toHaveBeenCalledWith("Has readings", expect.any(Object));
  });
});

describe("SETTING_ROLE_LIST statuses and errors", () => {
  it("other status -> ERROR_ROLE", async () => {
    api.GetAllRoles.mockResolvedValue(res(204, {}));
    const out = await harness.run({ type: "SETTING_ROLE_LIST", payload: P });
    expect(out).toStrictEqual([{ type: "ERROR_ROLE", payload: { statusCode: 204 } }]);
  });
});

describe.each([
  ["SETTING_ROLE_LIST", "GetAllRoles"],
  ["SETTING_ADD_ROLE_LIST", "AddSettingRole"],
  ["EDITSETTINGROLEPERMISSION", "editRolePermission"],
])("%s role errors", (trigger, fn) => {
  it("ERR_BAD_REQUEST 400 -> ROLE_ERROR with the server message", async () => {
    api[fn].mockRejectedValue(badRequest("Role exists"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ROLE_ERROR", payload: "Role exists" }]);
  });

  it("ERR_BAD_REQUEST 404 puts nothing", async () => {
    api[fn].mockRejectedValue(badRequest("x", 404));
    expect(await harness.run({ type: trigger, payload: P })).toStrictEqual([]);
  });
});

describe("DELETESETTINGROLEPERMISSION statuses and errors", () => {
  const trigger = "DELETESETTINGROLEPERMISSION";

  it("204 also counts as deleted", async () => {
    api.deleteRolePermission.mockResolvedValue(res(204, ""));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "DELETE_SETTING_ROLE", payload: { response: "", statusCode: 204 } }]);
  });

  it("resolved 400 -> ASSIGNED_ERROR", async () => {
    api.deleteRolePermission.mockResolvedValue(res(400, {}));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ASSIGNED_ERROR", payload: { statusCode: 400 } }]);
  });

  it("rejected 400 -> ASSIGNED_ERROR and the 'assigned' error toast", async () => {
    api.deleteRolePermission.mockRejectedValue(apiError(400, "x"));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ASSIGNED_ERROR", payload: { statusCode: 400 } }]);
    // toastStyle is a `var` assigned after the call, so it is still undefined here
    expect(toast.error).toHaveBeenCalledWith(
      "This role is assigned to user",
      expect.objectContaining({ style: undefined }),
    );
  });
});

describe.each([
  ["ADDSTAFFUSER", "addStaffUser", "EMAIL_ID_ERROR", "PHONE_NUM_ERROR"],
  ["EDITSTAFFUSER", "EditStaffUser", "EMAIL_ID_ERROR", "PHONE_NUM_ERROR"],
  ["ADDGENERALSETTING", "AddGeneral", "GENERAL_EMAIL_ERROR", "MOBILE_ERROR"],
  ["EDITGENERALSETTING", "EditGeneral", "GENERAL_EMAIL_ERROR", "MOBILE_ERROR"],
])("%s email/mobile errors", (trigger, fn, emailType, mobileType) => {
  it("400 with emailStatus -> email error", async () => {
    api[fn].mockRejectedValue(badRequest({ emailStatus: "Email exists", mobileStatus: "" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: emailType, payload: "Email exists" }]);
  });

  it("400 with only mobileStatus -> mobile error", async () => {
    api[fn].mockRejectedValue(badRequest({ emailStatus: "", mobileStatus: "Mobile exists" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: mobileType, payload: "Mobile exists" }]);
  });

  it("emailStatus missing (undefined !== '') still picks the email error", async () => {
    api[fn].mockRejectedValue(badRequest({ mobileStatus: "Mobile exists" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: emailType, payload: undefined }]);
  });

  it("both statuses empty puts nothing", async () => {
    api[fn].mockRejectedValue(badRequest({ emailStatus: "", mobileStatus: "" }));
    expect(await harness.run({ type: trigger, payload: P })).toStrictEqual([]);
  });
});

describe("EDITGENERALSETTING checks error.status, not the error code", () => {
  it("400 without ERR_BAD_REQUEST still maps the email error", async () => {
    api.EditGeneral.mockRejectedValue(apiError(400, { emailStatus: "Email exists", mobileStatus: "" }));
    const out = await harness.run({ type: "EDITGENERALSETTING", payload: P });
    expect(out).toStrictEqual([{ type: "GENERAL_EMAIL_ERROR", payload: "Email exists" }]);
  });

  it("ADDGENERALSETTING ignores a 400 without ERR_BAD_REQUEST", async () => {
    api.AddGeneral.mockRejectedValue(apiError(400, { emailStatus: "Email exists", mobileStatus: "" }));
    expect(await harness.run({ type: "ADDGENERALSETTING", payload: P })).toStrictEqual([]);
  });
});

describe("GETUSERSTAFF statuses", () => {
  it("falls back to [] when the body is empty", async () => {
    api.GetAllStaff.mockResolvedValue(res(200, null));
    const out = await harness.run({ type: "GETUSERSTAFF", payload: P });
    expect(out).toStrictEqual([{ type: "USER_STAFF_LIST", payload: { response: [], statusCode: 200 } }]);
  });

  it("204 -> NO_USER_STAFF_LIST_ERROR", async () => {
    api.GetAllStaff.mockResolvedValue(res(204, null));
    const out = await harness.run({ type: "GETUSERSTAFF", payload: P });
    expect(out).toStrictEqual([{ type: "NO_USER_STAFF_LIST_ERROR", payload: { statusCode: 204 } }]);
  });
});

describe("GETALLGENERAL statuses", () => {
  it("204 -> GET_ALL_GENERAL with []", async () => {
    api.GetAllGeneral.mockResolvedValue(res(204, null));
    const out = await harness.run({ type: "GETALLGENERAL" });
    expect(out).toStrictEqual([{ type: "GET_ALL_GENERAL", payload: { response: [], statusCode: 204 } }]);
  });

  it("other status -> ERROR", async () => {
    api.GetAllGeneral.mockResolvedValue(res(202, { message: "odd" }));
    const out = await harness.run({ type: "GETALLGENERAL" });
    expect(out).toStrictEqual([{ type: "ERROR", payload: "odd" }]);
  });
});

describe("GENERALDELETEGENERAL statuses", () => {
  it("201 -> DELETE_GENERAL_ERROR with the message", async () => {
    api.generalDelete.mockResolvedValue(res(201, { message: "In use" }));
    const out = await harness.run({ type: "GENERALDELETEGENERAL", payload: P });
    expect(out).toStrictEqual([{ type: "DELETE_GENERAL_ERROR", payload: "In use" }]);
  });
});

describe("UPGRADE_PLAN_SAGA errors", () => {
  it("400 -> UPGRADE_PLAN_ERROR", async () => {
    api.upgradePlan.mockRejectedValue(apiError(400, "Bad plan"));
    const out = await harness.run({ type: "UPGRADE_PLAN_SAGA", payload: P });
    expect(out).toStrictEqual([{ type: "UPGRADE_PLAN_ERROR", payload: "Bad plan" }]);
  });

  it("403 -> ACCESS_RESTRICTION_ERROR then UPGRADE_PLAN_ERROR", async () => {
    api.upgradePlan.mockRejectedValue(apiError(403, "No"));
    const out = await harness.run({ type: "UPGRADE_PLAN_SAGA", payload: P });
    expect(out).toStrictEqual([RESTRICTED, { type: "UPGRADE_PLAN_ERROR", payload: "No" }]);
  });
});

describe("SETTINGSADD_RECURRING errors", () => {
  it("400 -> BILLING_RULE_ERROR with the server message", async () => {
    api.SettingsAddRecurring.mockRejectedValue(apiError(400, "Bad rule"));
    const out = await harness.run({ type: "SETTINGSADD_RECURRING", payload: P });
    expect(out).toStrictEqual([{ type: "BILLING_RULE_ERROR", payload: "Bad rule" }]);
  });

  it("403 without a body -> default message", async () => {
    api.SettingsAddRecurring.mockRejectedValue(apiError(403));
    const out = await harness.run({ type: "SETTINGSADD_RECURRING", payload: P });
    expect(out).toStrictEqual([RESTRICTED, { type: "BILLING_RULE_ERROR", payload: "Something went wrong" }]);
  });

  it("404 puts nothing", async () => {
    api.SettingsAddRecurring.mockRejectedValue(apiError(404, "x"));
    expect(await harness.run({ type: "SETTINGSADD_RECURRING", payload: P })).toStrictEqual([]);
  });
});

describe("SETTINGS_GET_RECURRING statuses", () => {
  it("201 -> RECURRINGOFF", async () => {
    api.SettingsGetRecurring.mockResolvedValue(res(201, {}));
    const out = await harness.run({ type: "SETTINGS_GET_RECURRING", payload: P });
    expect(out).toStrictEqual([{ type: "RECURRINGOFF", payload: { statusCode: 201 } }]);
  });

  it("other status puts nothing", async () => {
    api.SettingsGetRecurring.mockResolvedValue(res(204, {}));
    expect(await harness.run({ type: "SETTINGS_GET_RECURRING", payload: P })).toStrictEqual([]);
  });
});

describe("SETTINGS_GET_INVOICE statuses", () => {
  it("201 -> ERROR_SETTINGS_GETINVOICE with the message", async () => {
    api.SettingsGetInvoice.mockResolvedValue(res(201, { message: "Not set" }));
    const out = await harness.run({ type: "SETTINGS_GET_INVOICE", payload: P });
    expect(out).toStrictEqual([
      { type: "ERROR_SETTINGS_GETINVOICE", payload: { message: "Not set", statusCode: 201 } },
    ]);
  });
});

describe("GET_TEMPLATE_LIST statuses", () => {
  const trigger = "GET_TEMPLATE_LIST";

  it("resolved 500 -> ERROR_TEMPLATELIST", async () => {
    api.getTemplateList.mockResolvedValue(res(500, { message: "Down" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ERROR_TEMPLATELIST", payload: { statusCode: 500, message: "Down" } }]);
  });

  it("resolved 401 -> Swal warning and no put", async () => {
    api.getTemplateList.mockResolvedValue(res(401, { message: "Expired" }));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([]);
    expect(Swal.fire).toHaveBeenCalledWith({ icon: "warning", title: "Error", text: "Expired" });
  });

  it("other status -> ERROR_TEMPLATE", async () => {
    api.getTemplateList.mockResolvedValue(res(204, {}));
    const out = await harness.run({ type: trigger, payload: P });
    expect(out).toStrictEqual([{ type: "ERROR_TEMPLATE", payload: { statusCode: 204 } }]);
  });
});

describe("ADDGLOBALSETTING errors", () => {
  it("400 -> ERROR_GLOBAL_SETTINGS and an error toast with the server message", async () => {
    api.AddGlobalSettingTemplate.mockRejectedValue(apiError(400, "Invalid"));
    const out = await harness.run({ type: "ADDGLOBALSETTING", payload: P });
    expect(out).toStrictEqual([{ type: "ERROR_GLOBAL_SETTINGS", payload: "Invalid" }]);
    expect(toast.error).toHaveBeenCalledWith("Invalid", expect.any(Object));
  });

  it("401 also puts ERROR_GLOBAL_SETTINGS and toasts 'undefined'", async () => {
    api.AddGlobalSettingTemplate.mockRejectedValue(apiError(401));
    const out = await harness.run({ type: "ADDGLOBALSETTING", payload: P });
    expect(out).toStrictEqual([UNAUTH, { type: "ERROR_GLOBAL_SETTINGS", payload: undefined }]);
    expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
  });
});

describe("handleApiError", () => {
  it("other statuses (404) put nothing from the shared handler", async () => {
    api.GetAllReport.mockRejectedValue(apiError(404));
    expect(await harness.run({ type: "GETUSERREPORT" })).toStrictEqual([]);
  });

  it("reads a top-level status when there is no response", async () => {
    api.GetAllReport.mockRejectedValue({ status: 401 });
    expect(await harness.run({ type: "GETUSERREPORT" })).toStrictEqual([UNAUTH]);
  });
});
