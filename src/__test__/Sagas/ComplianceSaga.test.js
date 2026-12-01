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
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("../../Redux/Action/ComplianceAction", () => ({
  vendorCustomizeData: vi.fn(),
  complaintsViewUpdates: vi.fn(),
  complaintsView: vi.fn(),
  updateVendor: vi.fn(),
  ComplianceChangeStatus: vi.fn(),
  complianceList: vi.fn(),
  Compliancedetails: vi.fn(),
  VendorList: vi.fn(),
  addVendor: vi.fn(),
  DeleteVendorList: vi.fn(),
  DeleteVendorComments: vi.fn(),
  ComplianceAssign: vi.fn(),
  complianceDelete: vi.fn(),
  getComplianceComment: vi.fn(),
  addComplianceComment: vi.fn(),
  EditComplaint: vi.fn(),
  ParticularcomplianceDetails: vi.fn(),
  particularVendorOverview: vi.fn(),
  VendorOverViewExpenseList: vi.fn(),
  VendorOverViewExpensePaymentList: vi.fn(),
  vendorSettlementInitialize: vi.fn(),
  getCommentVendor: vi.fn(),
  addCommentVendor: vi.fn(),
  UpdateVendorComments: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/ComplianceAction";
import ComplianceSaga from "../../Redux/SagaMiddleware/ComplianceSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(ComplianceSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });
const PAYLOAD = { hostelId: 7, id: 1 };
const SAVE = "SAVE_RESPONSE_HOSTEL";
const NOT_OK = [[202, { message: "Nope" }, []]];
const ERROR_ON_NOT_OK = [[202, { message: "Nope" }, [{ type: "ERROR", payload: "Nope" }]]];

// When each saga's own catch put fires (handleApiError always runs first).
const ALWAYS = () => true;
const ON_400_OR_404 = (e) => e.status === 400 || e.status === 404;

/*
 * One row per takeEvery trigger.
 *  ok          status that counts as success
 *  args        expected API call args (default [payload])
 *  okData      success body (default "Done")
 *  fallback    response.data || [] is used
 *  hostel      action type put with the hostelId from the body (null = none)
 *  toast       expected toast.success message on success (undefined = no toast)
 *  other       [status, data, expected puts] for non-success statuses
 *  catchPut    action type the catch block puts with error.response.data
 *  catchWhen   predicate on the error deciding whether catchPut fires
 *  catchToast  catch also shows toast.error
 *  refresh     response goes through refreshToken (cookie writes)
 */
const ROWS = [
  { trigger: "UPDATE_VENDOR_COMMENTS_SAGA", fn: "UpdateVendorComments", ok: 200, reducer: "UPDATE_VENDOR_COMMENTS_REDUCER", toast: "Done" },
  { trigger: "DELETE_VENDOR_COMMENTS_SAGA", fn: "DeleteVendorComments", ok: 200, reducer: "DELETE_VENDOR_COMMENTS_REDUCER", toast: "Comments has been successfully deleted!" },
  { trigger: "ADD_VENDOR_COMMENTS_SAGA", fn: "addCommentVendor", ok: 201, reducer: "ADD_VENDOR_COMMENTS_REDUCER", hostel: SAVE, toast: "Done" },
  { trigger: "VENDOR_COMMENTS_SAGA", fn: "getCommentVendor", ok: 200, reducer: "VENDOR_COMMENTS_REDUCER", hostel: SAVE },
  { trigger: "VENDOR_SETTLE_INITIALIZE_SAGA", fn: "vendorSettlementInitialize", ok: 200, reducer: "VENDOR_SETTLE_INITIALIZE_REDUCER", hostel: SAVE },
  { trigger: "VENDOR_OVERVIEW_EXPENSE_PAYMENTLIST_SAGA", fn: "VendorOverViewExpensePaymentList", ok: 200, reducer: "VENDOR_OVERVIEW_EXPENSE_PAYMENTLIST_REDUCER", hostel: SAVE },
  { trigger: "VENDOR_OVERVIEW_EXPENSE_SAGA", fn: "VendorOverViewExpenseList", ok: 200, reducer: "VENDOR_OVERVIEW_EXPENSE_LIST", hostel: SAVE },
  { trigger: "PARTICULAR_VENDOR_OVERVIEW_SAGA", fn: "particularVendorOverview", ok: 200, reducer: "PARTICULAR_VENDOR_OVERVIEW", hostel: SAVE, fallback: true },
  { trigger: "COMPLAINTSVIEWUPDATES", fn: "complaintsViewUpdates", ok: 200, reducer: "COMPLAINTS_VIEW_UPDATES" },
  // hostelId is read but never put (dead code in the saga)
  { trigger: "COMPLAINTSVIEW", fn: "complaintsView", ok: 200, reducer: "COMPLAINTS_VIEW", refresh: true },
  { trigger: "COMPLIANCE-LIST", fn: "complianceList", ok: 200, reducer: "COMPLIANCE_LIST", hostel: SAVE },
  { trigger: "COMPLIANCE-ADD", fn: "Compliancedetails", ok: 201, reducer: "COMPLIANCE_ADD", toast: "Done", catchPut: "EDIT_COMPLAINT_FAILURE", catchWhen: ALWAYS, catchToast: true },
  { trigger: "EDIT_COMPLAINT", fn: "EditComplaint", ok: 200, reducer: "EDIT_COMPLAINT_SUCCESS", toast: "Done", catchPut: "EDIT_COMPLAINT_FAILURE", catchWhen: ALWAYS, catchToast: true },
  { trigger: "VENDORLIST", fn: "VendorList", ok: 200, reducer: "VENDOR_LIST", hostel: "STORE_HOSTEL_DATA", refresh: true, other: [[201, {}, [{ type: "ERROR_VENDOR_LIST", payload: { statusCode: 201 } }]], [202, {}, []]] },
  { trigger: "ADDVENDOR", fn: "addVendor", ok: 201, reducer: "ADD_VENDOR", toast: "Done", catchPut: "ALREADY_VENDOR_ERROR", catchWhen: ALWAYS },
  { trigger: "UPDATEVENDOR", fn: "updateVendor", ok: 200, reducer: "UPDATE_VENDOR", toast: "Done", catchPut: "ALREADY_VENDOR_ERROR", catchWhen: ALWAYS, refresh: true },
  { trigger: "DELETEVENDOR", fn: "DeleteVendorList", ok: 200, reducer: "DELETE_VENDOR", toast: "Vendor has been successfully deleted!", other: ERROR_ON_NOT_OK, catchPut: "DELETE_VENDOR_ERROR", catchWhen: ALWAYS, catchToast: true, refresh: true },
  { trigger: "COMPLIANCECHANGESTATUS", fn: "ComplianceChangeStatus", ok: 200, reducer: "COMPLIANCE_CHANGE_STATUS", toast: "Done", catchPut: "COMPLIANCE_CHANGE_STATUS_ERROR", catchWhen: ON_400_OR_404, refresh: true },
  { trigger: "CUSTOMIZE_VENDOR_SAGA", fn: "vendorCustomizeData", ok: 200, reducer: "CUSTOMIZE_VENDOR_REDUCER", hostel: SAVE, toast: "Updated successfully!" },
  { trigger: "DELETECOMPLIANCE", fn: "complianceDelete", ok: 200, reducer: "DELETE_COMPLIANCE", toast: "Done", other: ERROR_ON_NOT_OK, refresh: true },
  { trigger: "COMPLIANCEASSIGN", fn: "ComplianceAssign", ok: 200, reducer: "COMPLIANCE_CHANGE_ASSIGN", toast: "Done", catchPut: "COMPLIANCE_CHANGE_STATUS_ASSIGN_ERROR", catchWhen: ON_400_OR_404, refresh: true },
  { trigger: "GET_COMPLIANCE_COMMENT", fn: "getComplianceComment", ok: 200, reducer: "COMPLIANCE_COMENET_LIST", other: ERROR_ON_NOT_OK, refresh: true },
  { trigger: "Add_COMPLIANCE_COMMENT", fn: "addComplianceComment", ok: 201, reducer: "COMPLIANCE_ADD_COMMENT", payload: { complaintId: 5, data: { comment: "hi" } }, args: [5, { comment: "hi" }], toast: "Done", other: ERROR_ON_NOT_OK, refresh: true },
  { trigger: "PARTICULAR_COMPLIANT", fn: "ParticularcomplianceDetails", ok: 200, reducer: "PARTICULAR-COMPLIANT", payload: { complaintId: 5 }, args: [5], hostel: SAVE, fallback: true, other: ERROR_ON_NOT_OK, refresh: true },
];

// [label, error, puts from the shared handleApiError]
const ERRORS = [
  ["400 with a server message", apiError(400, "Bad request"), []],
  ["404 with a server message", apiError(404, "Not found"), []],
  ["ERR_BAD_REQUEST 400", apiError(400, "Bad request", { code: "ERR_BAD_REQUEST" }), []],
  ["401", apiError(401, "Denied"), [UNAUTH]],
  ["403", apiError(403, "Restricted"), [RESTRICTED]],
  ["500", apiError(500, "Down"), [NETWORK]],
  ["ERR_NETWORK", { code: "ERR_NETWORK", message: "Network Error" }, [NETWORK]],
];

describe.each(ROWS)("$trigger", (row) => {
  const payload = row.payload || PAYLOAD;
  const args = row.args || [payload];
  const okData = row.okData ?? "Done";
  const other = row.other || NOT_OK;
  const run = () => harness.run({ type: row.trigger, payload });

  it(`calls ${row.fn} and puts ${row.reducer} on ${row.ok}`, async () => {
    api[row.fn].mockResolvedValue(res(row.ok, okData));
    const out = await run();
    expect(api[row.fn]).toHaveBeenCalledWith(...args);
    expect(out).toStrictEqual([
      { type: row.reducer, payload: { response: okData, statusCode: row.ok } },
    ]);
    if (row.toast) {
      expect(toast.success).toHaveBeenCalledWith(row.toast, expect.objectContaining({ position: "bottom-center" }));
    } else {
      expect(toast.success).not.toHaveBeenCalled();
    }
    expect(toast.error).not.toHaveBeenCalled();
  });

  if (row.fallback) {
    it("falls back to [] when the body is empty", async () => {
      api[row.fn].mockResolvedValue(res(row.ok, null));
      const out = await run();
      expect(out).toStrictEqual([{ type: row.reducer, payload: { response: [], statusCode: row.ok } }]);
    });
  }

  if (row.hostel) {
    it(`puts ${row.hostel} with the hostelId from the body first`, async () => {
      api[row.fn].mockResolvedValue(res(row.ok, { hostelId: 12 }));
      const out = await run();
      expect(out[0]).toStrictEqual({ type: row.hostel, payload: "12" });
      expect(out[1].type).toBe(row.reducer);
    });
  } else {
    it("never puts a hostel action", async () => {
      api[row.fn].mockResolvedValue(res(row.ok, { hostelId: 12 }));
      const types = (await run()).map((a) => a.type);
      expect(types).not.toContain("SAVE_RESPONSE_HOSTEL");
      expect(types).not.toContain("STORE_HOSTEL_DATA");
    });
  }

  it.each(other)("status %s -> %j puts %j", async (status, data, expected) => {
    api[row.fn].mockResolvedValue(res(status, data));
    expect(await run()).toStrictEqual(expected);
    expect(toast.success).not.toHaveBeenCalled();
  });

  if (row.refresh) {
    it("stores a refresh_token from the body in the token cookie", async () => {
      api[row.fn].mockResolvedValue(res(row.ok, { refresh_token: "tok" }));
      await run();
      expect(cookieSet).toHaveBeenCalledWith("token", "tok", { path: "/" });
    });

    it("status 206 sets the access-denied cookie", async () => {
      api[row.fn].mockResolvedValue(res(206, {}));
      await run();
      expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
    });
  } else {
    it("does not touch cookies", async () => {
      api[row.fn].mockResolvedValue(res(row.ok, { refresh_token: "tok" }));
      await run();
      expect(cookieSet).not.toHaveBeenCalled();
    });
  }

  it.each(ERRORS)("rejects with %s", async (_label, error, shared) => {
    api[row.fn].mockRejectedValue(error);
    const out = await run();
    const fires = Boolean(row.catchPut) && row.catchWhen(error);
    const own = fires ? [{ type: row.catchPut, payload: error?.response?.data }] : [];
    expect(out).toStrictEqual([...shared, ...own]);
    if (fires && row.catchToast) {
      expect(toast.error).toHaveBeenCalledWith(`${error?.response?.data}`, expect.objectContaining({ position: "top-right" }));
    } else {
      expect(toast.error).not.toHaveBeenCalled();
    }
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("specific behaviour", () => {
  it("COMPLIANCE-ADD failure puts EDIT_COMPLAINT_FAILURE (the edit failure type)", async () => {
    api.Compliancedetails.mockRejectedValue(apiError(400, "Duplicate complaint"));
    const out = await harness.run({ type: "COMPLIANCE-ADD", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "EDIT_COMPLAINT_FAILURE", payload: "Duplicate complaint" }]);
    expect(toast.error).toHaveBeenCalledWith("Duplicate complaint", expect.any(Object));
  });

  it.each([["COMPLIANCE-ADD", "Compliancedetails"], ["EDIT_COMPLAINT", "EditComplaint"], ["DELETEVENDOR", "DeleteVendorList"]])(
    "%s network failure shows an 'undefined' error toast",
    async (trigger, fn) => {
      api[fn].mockRejectedValue({ code: "ERR_NETWORK" });
      await harness.run({ type: trigger, payload: PAYLOAD });
      expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
    },
  );

  it.each([["COMPLIANCECHANGESTATUS", "COMPLIANCE_CHANGE_STATUS_ERROR", "ComplianceChangeStatus"], ["COMPLIANCEASSIGN", "COMPLIANCE_CHANGE_STATUS_ASSIGN_ERROR", "ComplianceAssign"]])(
    "%s only checks the top-level error.status, not response.status",
    async (trigger, errorType, fn) => {
      api[fn].mockRejectedValue({ response: { status: 400, data: "Bad" } });
      const out = await harness.run({ type: trigger, payload: PAYLOAD });
      expect(out.map((a) => a.type)).not.toContain(errorType);
    },
  );

  it("VENDORLIST uses STORE_HOSTEL_DATA, not SAVE_RESPONSE_HOSTEL", async () => {
    api.VendorList.mockResolvedValue(res(200, { hostelId: 3, list: [] }));
    const out = await harness.run({ type: "VENDORLIST", payload: PAYLOAD });
    expect(out).toStrictEqual([
      { type: "STORE_HOSTEL_DATA", payload: "3" },
      { type: "VENDOR_LIST", payload: { response: { hostelId: 3, list: [] }, statusCode: 200 } },
    ]);
  });

  it("PARTICULAR_COMPLIANT puts ERROR with the body message on a non-200", async () => {
    api.ParticularcomplianceDetails.mockResolvedValue(res(206, { message: "Partial" }));
    const out = await harness.run({ type: "PARTICULAR_COMPLIANT", payload: { complaintId: 9 } });
    expect(api.ParticularcomplianceDetails).toHaveBeenCalledWith(9);
    expect(out).toStrictEqual([{ type: "ERROR", payload: "Partial" }]);
  });
});
