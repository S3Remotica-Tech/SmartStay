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
vi.mock("../../Redux/Action/ExpensesAction", () => ({
  GetInitializeExpense: vi.fn(),
  GetUnits: vi.fn(),
  GetExpenseCatogory: vi.fn(),
  AddExpense: vi.fn(),
  UpdateExpense: vi.fn(),
  GetExpense: vi.fn(),
  DeleteExpense: vi.fn(),
  transactionHistory: vi.fn(),
  AddExpenseTag: vi.fn(),
  particularExpenseverview: vi.fn(),
  expenseCustomizeData: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/ExpensesAction";
import ExpenseSaga from "../../Redux/SagaMiddleware/ExpensesSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

// Shared handleApiError behaviour: [label, rejection, expected puts]
const API_ERRORS = [
  ["401 -> UN-AUTHORIZED", apiError(401), [UNAUTH]],
  ["403 -> ACCESS_RESTRICTION_ERROR", apiError(403), [RESTRICTED]],
  ["500 -> NETWORK_ERROR", apiError(500), [NETWORK]],
  ["ERR_NETWORK -> NETWORK_ERROR", { code: "ERR_NETWORK" }, [NETWORK]],
  ["404 -> nothing", apiError(404), []],
];

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(ExpenseSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });
const badRequest = (status, data) => apiError(status, data, { code: "ERR_BAD_REQUEST" });

// Plain 200-only sagas: [trigger, api fn, reducer type, called with payload?]
const SIMPLE_SAGAS = [
  ["EXPENSE_CUSTOMIZE_SAGA", "expenseCustomizeData", "EXPENSE_CUSTOMIZE_REDUCER", true],
  ["EXPENSE_OVERVIEW_SAGA", "particularExpenseverview", "EXPENSE_OVERVIEW_REDUCER", true],
  ["UNITS_LIST_SAGA", "GetUnits", "UNITS_LIST_REDUCER", false],
];

describe.each(SIMPLE_SAGAS)("%s", (trigger, fn, reducer, withPayload) => {
  it("calls the API and puts the reducer action on 200", async () => {
    api[fn].mockResolvedValue(res(200, { list: [1] }));
    const out = await harness.run({ type: trigger, payload: { id: 5 } });
    if (withPayload) expect(api[fn]).toHaveBeenCalledWith({ id: 5 });
    else expect(api[fn]).toHaveBeenCalledWith();
    expect(out).toStrictEqual([{ type: reducer, payload: { response: { list: [1] }, statusCode: 200 } }]);
  });

  it("puts nothing when the status is not 200", async () => {
    api[fn].mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api[fn].mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("CATEGORYLIST", () => {
  const trigger = "CATEGORYLIST";

  it("200 -> CATEGORY_LIST with data.data", async () => {
    api.GetExpenseCatogory.mockResolvedValue(res(200, { data: [{ id: 1 }] }));
    const out = await harness.run({ type: trigger });
    expect(api.GetExpenseCatogory).toHaveBeenCalledWith();
    expect(out).toStrictEqual([{ type: "CATEGORY_LIST", payload: { response: [{ id: 1 }], statusCode: 200 } }]);
  });

  it("non-200 -> ERROR with the message", async () => {
    api.GetExpenseCatogory.mockResolvedValue(res(201, { message: "None" }));
    expect(await harness.run({ type: trigger })).toStrictEqual([{ type: "ERROR", payload: "None" }]);
  });

  it("refreshes the token cookie", async () => {
    api.GetExpenseCatogory.mockResolvedValue(res(200, { data: [], refresh_token: "r1" }));
    await harness.run({ type: trigger });
    expect(cookieSet).toHaveBeenCalledWith("token", "r1", { path: "/" });
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.GetExpenseCatogory.mockRejectedValue(err);
    expect(await harness.run({ type: trigger })).toStrictEqual(expected);
  });
});

describe("EXPENSELIST", () => {
  const trigger = "EXPENSELIST";

  it("200 -> EXPENSES_LIST", async () => {
    api.GetExpense.mockResolvedValue(res(200, { expenses: [] }));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7 } });
    expect(api.GetExpense).toHaveBeenCalledWith({ hostelId: 7 });
    expect(out).toStrictEqual([{ type: "EXPENSES_LIST", payload: { response: { expenses: [] }, statusCode: 200 } }]);
  });

  it("saves the hostel id from the response first", async () => {
    api.GetExpense.mockResolvedValue(res(200, { hostelId: 9 }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "SAVE_RESPONSE_HOSTEL", payload: "9" },
      { type: "EXPENSES_LIST", payload: { response: { hostelId: 9 }, statusCode: 200 } },
    ]);
  });

  it("201 -> NOEXPENSEDATA", async () => {
    api.GetExpense.mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "NOEXPENSEDATA", payload: { statusCode: 201 } },
    ]);
  });

  it("other statuses put nothing; 206 stores the access-denied cookie", async () => {
    api.GetExpense.mockResolvedValue(res(206, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.GetExpense.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("INITIALIZEEXPENSESLIST", () => {
  const trigger = "INITIALIZEEXPENSESLIST";

  it("200 -> INITIALIZE_EXPENSES_LIST", async () => {
    api.GetInitializeExpense.mockResolvedValue(res(200, { a: 1 }));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7 } });
    expect(api.GetInitializeExpense).toHaveBeenCalledWith({ hostelId: 7 });
    expect(out).toStrictEqual([{ type: "INITIALIZE_EXPENSES_LIST", payload: { response: { a: 1 }, statusCode: 200 } }]);
  });

  it("saves the hostel id from the response first", async () => {
    api.GetInitializeExpense.mockResolvedValue(res(200, { hostelId: 3 }));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out[0]).toStrictEqual({ type: "SAVE_RESPONSE_HOSTEL", payload: "3" });
  });

  it("non-200 -> nothing", async () => {
    api.GetInitializeExpense.mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.GetInitializeExpense.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("ADDEXPENSE", () => {
  const trigger = "ADDEXPENSE";
  const FUND = (payload) => ({ type: "BANK_INSUFFICIANT_FUND_ERROR", payload });

  it("201 -> ADD_EXPENSE and toasts the response body", async () => {
    api.AddExpense.mockResolvedValue(res(201, "Expense added"));
    const out = await harness.run({ type: trigger, payload: { amount: 10 } });
    expect(api.AddExpense).toHaveBeenCalledWith({ amount: 10 });
    expect(out).toStrictEqual([{ type: "ADD_EXPENSE", payload: { response: "Expense added", statusCode: 201 } }]);
    expect(toast.success).toHaveBeenCalledWith("Expense added", expect.any(Object));
  });

  it("200 -> nothing and no toast", async () => {
    api.AddExpense.mockResolvedValue(res(200, "x"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("400 -> BANK_INSUFFICIANT_FUND_ERROR with the server message", async () => {
    api.AddExpense.mockRejectedValue(badRequest(400, "Insufficient funds"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([FUND("Insufficient funds")]);
  });

  // Every failure also puts BANK_INSUFFICIANT_FUND_ERROR, even auth/network ones.
  it.each([
    ["401", apiError(401), [UNAUTH, FUND(undefined)]],
    ["403", apiError(403, "Denied"), [RESTRICTED, FUND("Denied")]],
    ["500", apiError(500), [NETWORK, FUND(undefined)]],
    ["ERR_NETWORK", { code: "ERR_NETWORK" }, [NETWORK, FUND(undefined)]],
  ])("%s -> shared error plus BANK_INSUFFICIANT_FUND_ERROR", async (_label, err, expected) => {
    api.AddExpense.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("UPDATE_EXPENSE_SAGA", () => {
  const trigger = "UPDATE_EXPENSE_SAGA";

  it("200 -> UPDATE_EXPENSE_REDUCER with data.data and toasts the body", async () => {
    api.UpdateExpense.mockResolvedValue(res(200, "Updated"));
    const out = await harness.run({ type: trigger, payload: { id: 1 } });
    expect(api.UpdateExpense).toHaveBeenCalledWith({ id: 1 });
    expect(out).toStrictEqual([{ type: "UPDATE_EXPENSE_REDUCER", payload: { response: undefined, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Updated", expect.any(Object));
  });

  it("an object body is toasted as [object Object]", async () => {
    api.UpdateExpense.mockResolvedValue(res(200, { data: { id: 1 } }));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toStrictEqual([{ type: "UPDATE_EXPENSE_REDUCER", payload: { response: { id: 1 }, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("[object Object]", expect.any(Object));
  });

  it("non-200 -> nothing", async () => {
    api.UpdateExpense.mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it("400 bad request -> BANK_INSUFFICIANT_FUND_ERROR", async () => {
    api.UpdateExpense.mockRejectedValue(badRequest(400, "Insufficient funds"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "BANK_INSUFFICIANT_FUND_ERROR", payload: "Insufficient funds" },
    ]);
  });

  it("403 bad request -> ACCESS_RESTRICTION_ERROR then BANK_INSUFFICIANT_FUND_ERROR", async () => {
    api.UpdateExpense.mockRejectedValue(badRequest(403, "Denied"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      RESTRICTED,
      { type: "BANK_INSUFFICIANT_FUND_ERROR", payload: "Denied" },
    ]);
  });

  it("404 bad request -> nothing", async () => {
    api.UpdateExpense.mockRejectedValue(badRequest(404, "Missing"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.UpdateExpense.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("ADDEXPENSETAG", () => {
  const trigger = "ADDEXPENSETAG";

  it("200 -> ADD_EXPENSE_TAG with data.data and toasts the message", async () => {
    api.AddExpenseTag.mockResolvedValue(res(200, { data: { tag: 1 }, message: "Tagged" }));
    const out = await harness.run({ type: trigger, payload: { tag: "x" } });
    expect(api.AddExpenseTag).toHaveBeenCalledWith({ tag: "x" });
    expect(out).toStrictEqual([{ type: "ADD_EXPENSE_TAG", payload: { response: { tag: 1 }, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Tagged", expect.any(Object));
  });

  it("201 -> EXPENCE_NETBANKIG with the message", async () => {
    api.AddExpenseTag.mockResolvedValue(res(201, { message: "Net banking" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "EXPENCE_NETBANKIG", payload: "Net banking" },
    ]);
  });

  it("other status -> ERROR with the message", async () => {
    api.AddExpenseTag.mockResolvedValue(res(202, { message: "Bad" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "Bad" }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.AddExpenseTag.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("DELETEEXPENSE", () => {
  const trigger = "DELETEEXPENSE";
  const DEL_ERR = (payload) => ({ type: "DELETE_EXPENSE_ERROR", payload });

  it("204 -> DELETE_EXPENSE and a success toast", async () => {
    api.DeleteExpense.mockResolvedValue(res(204, { data: { id: 1 } }));
    const out = await harness.run({ type: trigger, payload: { id: 1 } });
    expect(api.DeleteExpense).toHaveBeenCalledWith({ id: 1 });
    expect(out).toStrictEqual([{ type: "DELETE_EXPENSE", payload: { response: { id: 1 }, statusCode: 204 } }]);
    expect(toast.success).toHaveBeenCalledWith("Deleted successfully", expect.any(Object));
  });

  it("200 -> ERROR with the message", async () => {
    api.DeleteExpense.mockResolvedValue(res(200, { message: "Nope" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "Nope" }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("400 -> DELETE_EXPENSE_ERROR and an error toast with the server message", async () => {
    api.DeleteExpense.mockRejectedValue(badRequest(400, "Linked to bank"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([DEL_ERR("Linked to bank")]);
    expect(toast.error).toHaveBeenCalledWith("Linked to bank", expect.any(Object));
  });

  // Every failure also puts DELETE_EXPENSE_ERROR and toasts, even without a body.
  it.each([
    ["401", apiError(401), [UNAUTH, DEL_ERR(undefined)]],
    ["403", apiError(403), [RESTRICTED, DEL_ERR(undefined)]],
    ["500", apiError(500), [NETWORK, DEL_ERR(undefined)]],
    ["ERR_NETWORK", { code: "ERR_NETWORK" }, [NETWORK, DEL_ERR(undefined)]],
  ])("%s -> shared error plus DELETE_EXPENSE_ERROR and an 'undefined' toast", async (_label, err, expected) => {
    api.DeleteExpense.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
    expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
  });
});

describe("TRANSACTIONHISTORY", () => {
  const trigger = "TRANSACTIONHISTORY";

  it("200 -> TRANSACTION_HISTORY with data.data", async () => {
    api.transactionHistory.mockResolvedValue(res(200, { data: [{ id: 1 }] }));
    const out = await harness.run({ type: trigger, payload: { id: 2 } });
    expect(api.transactionHistory).toHaveBeenCalledWith({ id: 2 });
    expect(out).toStrictEqual([
      { type: "TRANSACTION_HISTORY", payload: { response: [{ id: 1 }], statusCode: 200 } },
    ]);
  });

  it("non-200 -> ERROR with the message", async () => {
    api.transactionHistory.mockResolvedValue(res(201, { message: "Empty" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "Empty" }]);
  });

  it("refreshes the token cookie", async () => {
    api.transactionHistory.mockResolvedValue(res(200, { data: [], refresh_token: "r3" }));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("token", "r3", { path: "/" });
  });

  it("an undefined response puts ERROR and the refreshToken crash is swallowed", async () => {
    api.transactionHistory.mockResolvedValue(undefined);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: undefined }]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.transactionHistory.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});
