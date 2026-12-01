import RootReducer from "../../Redux/Reducer/RootReducer";
import { initialState as reportsInitial } from "../../Redux/Reducer/ReportsReducer";
import { initialState as expenseInitial } from "../../Redux/Reducer/ExpenseReducer";

const EXPECTED_KEYS = [
  "login",
  "createAccount",
  "NewPass",
  "UsersList",
  "InvoiceList",
  "ComplianceList",
  "PgList",
  "AssetList",
  "Settings",
  "ExpenseList",
  "Booking",
  "bankingDetails",
  "reports",
];

describe("RootReducer", () => {
  it("registers every module reducer under the key the pages read", () => {
    const state = RootReducer(undefined, { type: "@@INIT" });
    expect(Object.keys(state).sort()).toStrictEqual([...EXPECTED_KEYS].sort());
  });

  it("each module starts with its own initial state", () => {
    const state = RootReducer(undefined, { type: "@@INIT" });
    expect(state.reports).toStrictEqual(reportsInitial);
    expect(state.ExpenseList).toStrictEqual(expenseInitial);
  });

  it("routes an action to the module that handles it", () => {
    const state = RootReducer(undefined, { type: "@@INIT" });
    const next = RootReducer(state, {
      type: "GET_REPORTS_INVOICE_REGISTER_REDUCER",
      payload: { response: [{ id: 1 }], statusCode: 200 },
    });
    expect(next.reports.getInvoiceRegisterSuccess).toBe(200);
    expect(next.ExpenseList).toBe(state.ExpenseList);
  });

  it("RESET_ALL resets modules that handle it (logout)", () => {
    const state = RootReducer(undefined, { type: "@@INIT" });
    const dirty = RootReducer(state, {
      type: "GET_REPORTS_INVOICE_REGISTER_REDUCER",
      payload: { response: [{ id: 1 }], statusCode: 200 },
    });
    const reset = RootReducer(dirty, { type: "RESET_ALL" });
    expect(reset.reports).toStrictEqual(reportsInitial);
  });

  it("keeps the same state object for an unknown action", () => {
    const state = RootReducer(undefined, { type: "@@INIT" });
    expect(RootReducer(state, { type: "NOT_A_REAL_ACTION" })).toBe(state);
  });
});
