import ReportsReducer, { initialState } from "../../Redux/Reducer/ReportsReducer";

// [set action, remove action, data key, status key]
const RESPONSE_CASES = [
  ["GET_REPORTS_REDUCER", "CLEAR_GET_REPORTS_REDUCER", "getReportsList", "getSuccessReports"],
  ["GET_REPORTS_INVOICE_REGISTER_REDUCER", "REMOVE_GET_REPORTS_INVOICE_REGISTER_REDUCER", "getInvoiceRegister", "getInvoiceRegisterSuccess"],
  ["GET_REPORTS_CONSOLIDATED_INVOICE_REDUCER", "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_REDUCER", "getConsolidatedInvoice", "getConsolidatedInvoiceSuccess"],
  ["GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_REDUCER", "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_REDUCER", "consolidatedInvoiceExport", "consolidatedInvoiceExportSuccess"],
  ["CONSOLIDATED_INVOICE_CUSTOMIZE_REDUCER", "REMOVE_CONSOLIDATED_INVOICE_CUSTOMIZE_REDUCER", "consolidatedInvoiceCustomize", "consolidatedInvoiceCustomizeSuccess"],
  ["GET_REPORTS_EXPENSE_REGISTER_REDUCER", "REMOVE_GET_REPORTS_EXPENSE_REGISTER_REDUCER", "getExpenseRegister", "getExpenseRegisterSuccess"],
  ["GET_REPORTS_RECEIPT_REGISTER_REDUCER", "REMOVE_GET_REPORTS_RECEIPT_REGISTER_REDUCER", "getReceiptRegister", "getReceiptRegisterSuccess"],
  ["GET_REPORTS_TENANT_REGISTER_REDUCER", "REMOVE_GET_REPORTS_TENANT_REGISTER_REDUCER", "getTenantRegister", "getTenantRegisterSuccess"],
  ["REPORTS_TENANT_REGISTER_PDF_REDUCER", "REMOVE_REPORTS_TENANT_REGISTER_PDF_REDUCER", "reportsTenantsPdf", "reportsTenantsPdfSuccess"],
  ["REPORTS_RECEIPT_REGISTER_PDF_REDUCER", "REMOVE_REPORTS_RECEIPT_REGISTER_PDF_REDUCER", "reportsReceiptPdf", "reportsReceiptPdfSuccess"],
  ["REPORTS_INVOICE_REGISTER_PDF_REDUCER", "REMOVE_REPORTS_INVOICE_REGISTER_PDF_REDUCER", "reportsInvoicePdf", "reportsInvoicePdfSuccess"],
  ["REPORTS_CONSOLIDATED_INVOICE_PDF_REDUCER", "REMOVE_REPORTS_CONSOLIDATED_INVOICE_PDF_REDUCER", "reportsConsolidatedInvoicePdf", "reportsConsolidatedInvoicePdfSuccess"],
  ["REPORTS_EXPENSE_REGISTER_PDF_REDUCER", "REMOVE_REPORTS_EXPENSE_REGISTER_PDF_REDUCER", "reportsExpensePdf", "reportsExpensePdfSuccess"],
];

// [set action, remove action, state key]
const ERROR_CASES = [
  ["GET_REPORTS_CONSOLIDATED_INVOICE_ERROR", "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_ERROR", "getConsolidatedInvoiceError"],
  ["GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_ERROR", "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_ERROR", "consolidatedInvoiceExportError"],
  ["CONSOLIDATED_INVOICE_CUSTOMIZE_ERROR", "REMOVE_CONSOLIDATED_INVOICE_CUSTOMIZE_ERROR", "consolidatedInvoiceCustomizeError"],
  ["REPORTS_PDF_EXPORT_ERROR", "REMOVE_REPORTS_PDF_EXPORT_ERROR", "reportsPdfExportError"],
];

// [action, filter state key]
const FILTER_CASES = [
  ["SET_TENANT_REGISTER_FILTERS", "tenantRegisterFilters"],
  ["SET_EXPENSE_REGISTER_FILTERS", "expenseRegisterFilters"],
  ["SET_RECEIPT_REGISTER_FILTERS", "receiptRegisterFilters"],
  ["SET_CONSOLIDATED_INVOICE_FILTERS", "consolidatedInvoiceFilters"],
  ["SET_INVOICE_REGISTER_FILTERS", "invoiceRegisterFilters"],
];

describe("ReportsReducer", () => {
  it("returns the initial state when state is undefined", () => {
    expect(ReportsReducer(undefined, { type: "UNKNOWN" })).toStrictEqual(initialState);
  });

  it("returns the same state for an unknown action", () => {
    const state = { ...initialState, getSuccessReports: 200 };
    expect(ReportsReducer(state, { type: "UNKNOWN" })).toBe(state);
  });

  it("RESET_ALL restores the initial state", () => {
    const modified = {
      ...initialState,
      getSuccessReports: 200,
      getInvoiceRegister: [{ id: 1 }],
      consolidatedInvoiceFilters: { search: "abc", statuses: ["paid"], overdueOnly: true, floors: ["F1"] },
    };
    expect(ReportsReducer(modified, { type: "RESET_ALL" })).toStrictEqual(initialState);
  });

  describe.each(RESPONSE_CASES)("%s", (setType, removeType, dataKey, statusKey) => {
    it("stores the response and status code", () => {
      const response = { data: [1, 2, 3] };
      const result = ReportsReducer(initialState, {
        type: setType,
        payload: { response, statusCode: 200 },
      });
      expect(result).toStrictEqual({
        ...initialState,
        [dataKey]: response,
        [statusKey]: 200,
      });
    });

    it(`${removeType} resets only the status code`, () => {
      const loaded = { ...initialState, [dataKey]: { data: [1] }, [statusKey]: 200 };
      const result = ReportsReducer(loaded, { type: removeType });
      expect(result[statusKey]).toBe(0);
      expect(result[dataKey]).toStrictEqual({ data: [1] });
    });
  });

  describe.each(ERROR_CASES)("%s", (setType, removeType, key) => {
    it("stores the error message", () => {
      const result = ReportsReducer(initialState, { type: setType, payload: "Something failed" });
      expect(result).toStrictEqual({ ...initialState, [key]: "Something failed" });
    });

    it(`${removeType} clears the error`, () => {
      const result = ReportsReducer({ ...initialState, [key]: "Something failed" }, { type: removeType });
      expect(result[key]).toBe("");
    });
  });

  describe.each(FILTER_CASES)("%s", (type, key) => {
    it("merges the payload into the existing filters", () => {
      const result = ReportsReducer(initialState, { type, payload: { search: "tenant" } });
      expect(result[key]).toStrictEqual({ ...initialState[key], search: "tenant" });
    });

    it("keeps filters that are not in the payload", () => {
      const first = ReportsReducer(initialState, { type, payload: { search: "a" } });
      const second = ReportsReducer(first, { type, payload: { startDate: "01-11-2026" } });
      expect(second[key]).toStrictEqual({ ...initialState[key], search: "a", startDate: "01-11-2026" });
    });

    it("does not mutate the previous state", () => {
      const before = structuredClone(initialState);
      ReportsReducer(initialState, { type, payload: { search: "x" } });
      expect(initialState).toStrictEqual(before);
    });
  });

  it("changing one section leaves the other sections untouched", () => {
    const result = ReportsReducer(initialState, {
      type: "GET_REPORTS_EXPENSE_REGISTER_REDUCER",
      payload: { response: [{ id: 1 }], statusCode: 200 },
    });
    expect(result.getInvoiceRegister).toStrictEqual([]);
    expect(result.consolidatedInvoiceFilters).toStrictEqual(initialState.consolidatedInvoiceFilters);
  });
});
