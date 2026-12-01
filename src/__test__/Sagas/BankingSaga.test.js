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
vi.mock("../../Redux/Action/BankingAction", () => ({
  DeleteBankingV2: vi.fn(),
  EditBanking: vi.fn(),
  tenantPayment: vi.fn(),
  creditCardPayment: vi.fn(),
  getBankingOverview: vi.fn(),
  getBankingLedger: vi.fn(),
  LinkedPaymentMethod: vi.fn(),
  AddBanking: vi.fn(),
  AddPaymentMethod: vi.fn(),
  v3GetBanking: vi.fn(),
  getUPIAndCardTypes: vi.fn(),
  GetResponsibleList: vi.fn(),
  selfTranfer: vi.fn(),
  selfTranferV3: vi.fn(),
  selfTranferInitialize: vi.fn(),
  AddBankingDetails: vi.fn(),
  GetAddBanking: vi.fn(),
  AddDefaultAccount: vi.fn(),
  AddBankAmount: vi.fn(),
  AddMoney: vi.fn(),
  editBankTrans: vi.fn(),
  DeleteBanking: vi.fn(),
  DeleteTransactionId: vi.fn(),
  EditBankingDetails: vi.fn(),
  getAllPaymentMethod: vi.fn(),
  selfTranferInitializeV3: vi.fn(),
  AllTransaction: vi.fn(),
  creditCardInitialize: vi.fn(),
  tenantPaymentInitialize: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/BankingAction";
import CreateBankingSaga from "../../Redux/SagaMiddleware/BankingSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(CreateBankingSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });
const PAYLOAD = { hostelId: 7, id: 1 };
const BODY = { bankName: "SBI" };
const SAVE = "SAVE_RESPONSE_HOSTEL";
const NOT_OK = [[202, { message: "Nope" }, []]];

// When each saga's own catch put fires (handleApiError always runs first).
const ALWAYS = () => true;
const BAD_REQUEST_400 = (e) => e.code === "ERR_BAD_REQUEST" && e.status === 400;

/*
 * One row per takeEvery trigger.
 *  ok            status that counts as success
 *  args          expected API call args (default [payload])
 *  okData        success body (default "Done"); response = expected reducer response
 *  fallback      response.data || [] is used
 *  hostel        action type put with the hostelId from the body (null = none)
 *  toast         expected toast.success message on success (undefined = no toast)
 *  other         [status, data, expected puts] for non-success statuses
 *  catchPut      action type the catch block puts (payload = catchPayload(error))
 *  catchWhen     predicate on the error deciding whether catchPut fires
 *  catchToast    catch also shows toast.error (message = catchToastMsg(error))
 *  refresh       response goes through refreshToken (cookie writes)
 */
const ROWS = [
  { trigger: "GET_CREDIT_CARD_INITIALIZE_SAGA", fn: "creditCardInitialize", ok: 200, reducer: "GET_CREDIT_CARD_INITIALIZE_REDUCER", hostel: SAVE, fallback: true },
  { trigger: "GET_TENANT_PAYMENT_INITIALIZE_SAGA", fn: "tenantPaymentInitialize", ok: 200, reducer: "GET_TENANT_PAYMENT_INITIALIZE_REDUCER", hostel: SAVE, fallback: true },
  { trigger: "TENANT_PAYMENT_SAGA", fn: "tenantPayment", ok: 201, reducer: "TENANT_PAYMENT_REDUCER", toast: "Created Successfully", catchPut: "TENANT_PAYMENT_REDUCER_ERROR", catchWhen: ALWAYS },
  { trigger: "CREDIT_CARD_PAYMENT_SAGA", fn: "creditCardPayment", ok: 200, reducer: "CREDIT_CARD_PAYMENT_REDUCER", toast: "Updated Successfully", catchPut: "CREDIT_CARD_PAYMENT_REDUCER_ERROR", catchWhen: ALWAYS, catchToast: true },
  { trigger: "GET_BANKING_LEDGER_SAGA", fn: "getBankingLedger", ok: 200, reducer: "GET_BANKING_LEDGER_REDUCER", hostel: SAVE, fallback: true, catchPut: "ALL_TRANSACTION_ERROR", catchWhen: ALWAYS },
  { trigger: "GET_BANKING_OVERVIEW_SAGA", fn: "getBankingOverview", ok: 200, reducer: "GET_BANKING_OVERVIEW_REDUCER", hostel: SAVE, fallback: true },
  { trigger: "GET_ALL_TRANSACTION_SAGA", fn: "AllTransaction", ok: 200, reducer: "GET_ALL_TRANSACTION_REDUCER", hostel: SAVE, fallback: true, catchPut: "ALL_TRANSACTION_ERROR", catchWhen: ALWAYS },
  { trigger: "ADD_MONEY_SAGA", fn: "AddMoney", ok: 200, reducer: "ADD_MONEY_REDUCER", toast: "Done", catchPut: "ERROR_ADD_AMOUNT", catchWhen: ALWAYS, catchToast: true },
  { trigger: "GET_ALL_PAYMENTS_METHODS_SAGA", fn: "getAllPaymentMethod", ok: 200, reducer: "GET_ALL_PAYMENTS_METHODS_REDUCER", hostel: SAVE, fallback: true },
  { trigger: "GET_UPI_CARD_TYPES_SAGA", fn: "getUPIAndCardTypes", ok: 200, reducer: "GET_UPI_CARD_TYPES_REDUCER", hostel: SAVE, fallback: true },
  { trigger: "LINKED_PAYMENT_METHOD_SAGA", fn: "LinkedPaymentMethod", ok: 200, reducer: "LINKED_PAYMENT_METHOD_REDUCER", hostel: SAVE, fallback: true },
  {
    trigger: "ADD_PAYMENT_METHOD_SAGA", fn: "AddPaymentMethod", ok: 201, reducer: "ADD_PAYMENT_METHOD_REDUCER", toast: "Created Successfully",
    catchPut: "ADD_PAYEMNT_METHOD_BANKING_ERROR", catchWhen: ALWAYS, catchPayload: (e) => e?.response?.data || "",
    catchToast: true, catchToastMsg: (e) => `${e?.response?.data || e}`,
  },
  {
    trigger: "ADD_BANKING_SAGA", fn: "AddBanking", ok: 201, reducer: "ADD_BANKING_REDUCER", toast: "Created Successfully", refresh: true,
    catchPut: "ADD_BANKING_ERROR", catchWhen: ALWAYS, catchToast: true, catchToastMsg: (e) => `${e?.response?.data || e}`,
  },
  { trigger: "EDIT_V2_BANKING_SAGA", fn: "EditBanking", ok: 200, reducer: "EDIT_V2_BANKING_REDUCER", toast: "Updated Successfully", catchPut: "ADD_BANKING_ERROR", catchWhen: ALWAYS, catchToast: true },
  { trigger: "DELETE_V2_BANKING_SAGA", fn: "DeleteBankingV2", ok: 204, reducer: "DELETE_V2_BANKING_REDUCER", toast: "Deleted Successfully", refresh: true, catchPut: "DELETE_V2_BANKING_ERROR", catchWhen: ALWAYS, catchToast: true, other: [[200, {}, []]] },
  { trigger: "ADD_BANKING", fn: "AddBankingDetails", ok: 201, reducer: "ADD_USER_BANKING", payload: { hostelId: 7, data: BODY }, args: [7, BODY], toast: "Done", refresh: true, catchPut: "CREATE_BANKING_ERROR", catchWhen: BAD_REQUEST_400 },
  { trigger: "EDIT_BANKING", fn: "EditBankingDetails", ok: 200, reducer: "EDITBANKING", payload: { hostelId: 7, bankId: 3, data: BODY }, args: [7, 3, BODY], toast: "Done", refresh: true, other: [[202, { message: "Nope" }, [{ type: "ERROR_ADDBANKING", payload: "Nope" }]]] },
  {
    trigger: "BANKINGLIST", fn: "GetAddBanking", ok: 200, reducer: "BANKING_LIST", hostel: SAVE, fallback: true, refresh: true,
    other: [[201, {}, [{ type: "NO_BANKING", payload: { statusCode: 201 } }]], [202, { message: "Nope" }, [{ type: "ERROR", payload: "Nope" }]]],
  },
  { trigger: "BANKING_LIST_SAGA", fn: "v3GetBanking", ok: 200, reducer: "BANKING_LIST_REDUCER", hostel: SAVE, fallback: true, okData: { listBanks: [{ id: 1 }] }, response: [{ id: 1 }] },
  { trigger: "RESPONSIBLE_PERSON_LIST_SAGA", fn: "GetResponsibleList", ok: 200, reducer: "RESPONSIBLE_PERSON_LIST_REDUCER", hostel: SAVE, fallback: true },
  { trigger: "SELF_TRANSER_INITIALIZE_SAGA", fn: "selfTranferInitialize", ok: 200, reducer: "SELF_TRANSFER_INITIALIZE_REDUCER", hostel: SAVE },
  { trigger: "SELF_TRANSFER_INITIALIZE_V3_SAGA", fn: "selfTranferInitializeV3", ok: 200, reducer: "SELF_TRANSFER_INITIALIZE_V3_REDUCER", hostel: SAVE, catchPut: "SELF_TRANSFER_INITIALIZE_V3_ERROR", catchWhen: ALWAYS },
  { trigger: "SELF_TRANSER_SAGA", fn: "selfTranfer", ok: 200, reducer: "SELF_TRANSFER_REDUCER", hostel: SAVE, toast: "Done", catchPut: "SELF_TRANSFER_ERROR", catchWhen: ALWAYS },
  { trigger: "SELF_TRANSFER_V3_SAGA", fn: "selfTranferV3", ok: 200, reducer: "SELF_TRANSFER_REDUCER", hostel: SAVE, toast: "Done", catchPut: "SELF_TRANSFER_ERROR", catchWhen: ALWAYS, catchToast: true },
  { trigger: "DEFAULTACCOUNT", fn: "AddDefaultAccount", ok: 200, reducer: "DEFAULT_ACCOUNT", okData: { message: "Default set" }, toast: "Default set", refresh: true },
  { trigger: "ADDBANKAMOUNT", fn: "AddBankAmount", ok: 200, reducer: "ADD_BANK_AMOUNT", payload: { hostelId: 7, data: BODY }, args: [7, BODY], toast: "Done", other: [[202, { message: "Nope" }, [{ type: "ERROR_ADD_AMOUNT", payload: "Nope" }]]] },
  { trigger: "EDITBANKTRANSACTION", fn: "editBankTrans", ok: 200, reducer: "EDIT_BANK_TRANSACTION", okData: { message: "Edited" }, toast: "Edited", refresh: true, other: [[202, { message: "Nope" }, [{ type: "ERROR", payload: "Nope" }]]] },
  { trigger: "DELETEBANKDETAILS", fn: "DeleteBanking", ok: 200, reducer: "DELETE_BANKING", toast: "Deleted successfully", refresh: true, other: [[201, { message: "Linked" }, [{ type: "DELETE_BANKING_ERROR", payload: "Linked" }]], [202, {}, []]] },
  { trigger: "DELETEBANKTRANSACTIONS", fn: "DeleteTransactionId", ok: 200, reducer: "DELETE_BANKING_TRANSACTION", toast: "Deleted successfully", refresh: true, other: [[201, { message: "Locked" }, [{ type: "DELETE_TRANS_ERROR", payload: "Locked" }]], [202, {}, []]] },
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
  const response = row.response ?? okData;
  const other = row.other || NOT_OK;
  const catchPayload = row.catchPayload || ((e) => e?.response?.data);
  const catchToastMsg = row.catchToastMsg || ((e) => `${e?.response?.data}`);
  const run = () => harness.run({ type: row.trigger, payload });

  it(`calls ${row.fn} and puts ${row.reducer} on ${row.ok}`, async () => {
    api[row.fn].mockResolvedValue(res(row.ok, okData));
    const out = await run();
    expect(api[row.fn]).toHaveBeenCalledWith(...args);
    expect(out).toStrictEqual([{ type: row.reducer, payload: { response, statusCode: row.ok } }]);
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
      api[row.fn].mockResolvedValue(res(row.ok, { hostelId: 12, message: "x" }));
      const types = (await run()).map((a) => a.type);
      expect(types).not.toContain("SAVE_RESPONSE_HOSTEL");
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
    const own = fires ? [{ type: row.catchPut, payload: catchPayload(error) }] : [];
    expect(out).toStrictEqual([...shared, ...own]);
    if (fires && row.catchToast) {
      expect(toast.error).toHaveBeenCalledWith(catchToastMsg(error), expect.objectContaining({ position: "top-right" }));
    } else {
      expect(toast.error).not.toHaveBeenCalled();
    }
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("specific behaviour", () => {
  it("ADD_BANKING puts CREATE_BANKING_ERROR only for ERR_BAD_REQUEST with status 400", async () => {
    api.AddBankingDetails.mockRejectedValue({ code: "ERR_BAD_REQUEST", status: 400, response: { status: 400, data: "Account exists" } });
    let out = await harness.run({ type: "ADD_BANKING", payload: { hostelId: 7, data: BODY } });
    expect(out).toStrictEqual([{ type: "CREATE_BANKING_ERROR", payload: "Account exists" }]);

    api.AddBankingDetails.mockRejectedValue({ code: "ERR_BAD_REQUEST", status: 404, response: { status: 404, data: "No hostel" } });
    out = await harness.run({ type: "ADD_BANKING", payload: { hostelId: 7, data: BODY } });
    expect(out).toStrictEqual([]);
  });

  it("EDIT_V2_BANKING_SAGA failure reuses the add error type ADD_BANKING_ERROR", async () => {
    api.EditBanking.mockRejectedValue(apiError(400, "Invalid IFSC"));
    const out = await harness.run({ type: "EDIT_V2_BANKING_SAGA", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "ADD_BANKING_ERROR", payload: "Invalid IFSC" }]);
    expect(toast.error).toHaveBeenCalledWith("Invalid IFSC", expect.any(Object));
  });

  it("GET_BANKING_LEDGER_SAGA failure puts ALL_TRANSACTION_ERROR", async () => {
    api.getBankingLedger.mockRejectedValue(apiError(400, "Bad range"));
    const out = await harness.run({ type: "GET_BANKING_LEDGER_SAGA", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "ALL_TRANSACTION_ERROR", payload: "Bad range" }]);
  });

  it.each([["ADD_PAYMENT_METHOD_SAGA", "AddPaymentMethod"], ["ADD_BANKING_SAGA", "AddBanking"]])(
    "%s network failure toasts the stringified error object",
    async (trigger, fn) => {
      api[fn].mockRejectedValue({ code: "ERR_NETWORK" });
      await harness.run({ type: trigger, payload: PAYLOAD });
      expect(toast.error).toHaveBeenCalledWith("[object Object]", expect.any(Object));
    },
  );

  it.each([
    ["CREDIT_CARD_PAYMENT_SAGA", "creditCardPayment"],
    ["EDIT_V2_BANKING_SAGA", "EditBanking"],
    ["DELETE_V2_BANKING_SAGA", "DeleteBankingV2"],
    ["SELF_TRANSFER_V3_SAGA", "selfTranferV3"],
    ["ADD_MONEY_SAGA", "AddMoney"],
  ])("%s network failure shows an 'undefined' error toast", async (trigger, fn) => {
    api[fn].mockRejectedValue({ code: "ERR_NETWORK" });
    await harness.run({ type: trigger, payload: PAYLOAD });
    expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
  });

  it("DEFAULTACCOUNT with an empty 200 body throws inside the saga and puts nothing more", async () => {
    api.AddDefaultAccount.mockResolvedValue(res(200, undefined));
    const out = await harness.run({ type: "DEFAULTACCOUNT", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "DEFAULT_ACCOUNT", payload: { response: undefined, statusCode: 200 } }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("SELF_TRANSER_SAGA and SELF_TRANSFER_V3_SAGA share SELF_TRANSFER_REDUCER", async () => {
    api.selfTranfer.mockResolvedValue(res(200, "Moved"));
    api.selfTranferV3.mockResolvedValue(res(200, "Moved"));
    const a = await harness.run({ type: "SELF_TRANSER_SAGA", payload: PAYLOAD });
    const b = await harness.run({ type: "SELF_TRANSFER_V3_SAGA", payload: PAYLOAD });
    expect(a).toStrictEqual(b);
    expect(a[0].type).toBe("SELF_TRANSFER_REDUCER");
  });
});
