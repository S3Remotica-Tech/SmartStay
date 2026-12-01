import { vi } from "vitest";
import { createSagaHarness, apiError } from "./sagaTestUtils";

vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("../../Redux/Action/ReportsAction", () => ({
  getReportsDetails: vi.fn(),
  getInvoiceRegister: vi.fn(),
  getConsolidatedInvoiceRegister: vi.fn(),
  consolidatedInvoiceCustomizeData: vi.fn(),
  getExpenseRegister: vi.fn(),
  getReceiptRegister: vi.fn(),
  getTenantRegister: vi.fn(),
  ReportsTenantRegisterPDF: vi.fn(),
  ReportsReceiptsPDF: vi.fn(),
  ReportsInvoicePDF: vi.fn(),
  ReportsExpensePDF: vi.fn(),
  ReportsConsolidatedInvoicePDF: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/ReportsAction";
import ReportSaga from "../../Redux/SagaMiddleware/ReportSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(ReportSaga);
});
afterEach(() => harness.stop());

const ok = (data, extra = {}) => ({ status: 200, data, ...extra });
const payload = { hostelId: 7, filters: { page: 1 } };

// Plain list sagas: [trigger, api fn, reducer type, error behaviour]
const LIST_SAGAS = [
  ["GET_REPORTS_INVOICE_REGISTER_SAGA", "getInvoiceRegister", "GET_REPORTS_INVOICE_REGISTER_REDUCER"],
  ["GET_REPORTS_EXPENSE_REGISTER_SAGA", "getExpenseRegister", "GET_REPORTS_EXPENSE_REGISTER_REDUCER"],
  ["GET_REPORTS_RECEIPT_REGISTER_SAGA", "getReceiptRegister", "GET_REPORTS_RECEIPT_REGISTER_REDUCER"],
  ["GET_REPORTS_TENANT_REGISTER_SAGA", "getTenantRegister", "GET_REPORTS_TENANT_REGISTER_REDUCER"],
];

describe.each(LIST_SAGAS)("%s", (trigger, fn, reducer) => {
  it("calls the API with hostelId and filters and puts the reducer action on 200", async () => {
    api[fn].mockResolvedValue(ok([{ id: 1 }]));
    const out = await harness.run({ type: trigger, payload });
    expect(api[fn]).toHaveBeenCalledWith(7, { page: 1 });
    expect(out).toContainEqual({
      type: reducer,
      payload: { response: [{ id: 1 }], statusCode: 200 },
    });
  });

  it("puts nothing when the status is not 200", async () => {
    api[fn].mockResolvedValue({ status: 204, data: [] });
    const out = await harness.run({ type: trigger, payload });
    expect(out).toStrictEqual([]);
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api[fn].mockRejectedValue(apiError(401));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual(UNAUTH);
  });

  it("403 -> ACCESS_RESTRICTION_ERROR", async () => {
    api[fn].mockRejectedValue(apiError(403));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual(RESTRICTED);
  });

  it("500 -> NETWORK_ERROR", async () => {
    api[fn].mockRejectedValue(apiError(500));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual(NETWORK);
  });

  it("ERR_NETWORK -> NETWORK_ERROR", async () => {
    api[fn].mockRejectedValue({ code: "ERR_NETWORK" });
    const out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual(NETWORK);
  });
});

describe("GET_REEPORTS_SAGA (reports details)", () => {
  it("puts GET_REPORTS_REDUCER on 200", async () => {
    api.getReportsDetails.mockResolvedValue(ok({ list: [] }));
    const out = await harness.run({ type: "GET_REEPORTS_SAGA", payload });
    expect(api.getReportsDetails).toHaveBeenCalledWith(7, { page: 1 });
    expect(out).toContainEqual({
      type: "GET_REPORTS_REDUCER",
      payload: { response: { list: [] }, statusCode: 200 },
    });
  });

  it("saves the hostel id returned by the API", async () => {
    api.getReportsDetails.mockResolvedValue(ok({ hostelId: 12 }));
    const out = await harness.run({ type: "GET_REEPORTS_SAGA", payload });
    expect(out[0]).toStrictEqual({ type: "SAVE_RESPONSE_HOSTEL", payload: "12" });
  });

  it("does not save a hostel id when the response has none", async () => {
    api.getReportsDetails.mockResolvedValue(ok({}));
    const out = await harness.run({ type: "GET_REEPORTS_SAGA", payload });
    expect(out.find((a) => a.type === "SAVE_RESPONSE_HOSTEL")).toBeUndefined();
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api.getReportsDetails.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: "GET_REEPORTS_SAGA", payload })).toContainEqual(UNAUTH);
  });
});

describe("GET_REPORTS_CONSOLIDATED_INVOICE_SAGA", () => {
  const trigger = "GET_REPORTS_CONSOLIDATED_INVOICE_SAGA";

  it("table request -> GET_REPORTS_CONSOLIDATED_INVOICE_REDUCER", async () => {
    api.getConsolidatedInvoiceRegister.mockResolvedValue(ok({ floors: [] }));
    const out = await harness.run({ type: trigger, payload });
    expect(api.getConsolidatedInvoiceRegister).toHaveBeenCalledWith(7, { page: 1 });
    expect(out).toContainEqual({
      type: "GET_REPORTS_CONSOLIDATED_INVOICE_REDUCER",
      payload: { response: { floors: [] }, statusCode: 200 },
    });
  });

  it("export request -> the separate export reducer, never the table one", async () => {
    api.getConsolidatedInvoiceRegister.mockResolvedValue(ok({ floors: [] }));
    const out = await harness.run({ type: trigger, payload: { ...payload, isExport: true } });
    const types = out.map((a) => a.type);
    expect(types).toContain("GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_REDUCER");
    expect(types).not.toContain("GET_REPORTS_CONSOLIDATED_INVOICE_REDUCER");
  });

  it("falls back to [] when the body is empty", async () => {
    api.getConsolidatedInvoiceRegister.mockResolvedValue({ status: 200, data: null });
    const out = await harness.run({ type: trigger, payload });
    expect(out[0].payload.response).toStrictEqual([]);
  });

  it("failure puts the table error with the server message", async () => {
    api.getConsolidatedInvoiceRegister.mockRejectedValue(apiError(400, "Bad dates"));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual({ type: "GET_REPORTS_CONSOLIDATED_INVOICE_ERROR", payload: "Bad dates" });
  });

  it("failure of an export puts the export error", async () => {
    api.getConsolidatedInvoiceRegister.mockRejectedValue(apiError(400, "Bad dates"));
    const out = await harness.run({ type: trigger, payload: { ...payload, isExport: true } });
    expect(out).toContainEqual({ type: "GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_ERROR", payload: "Bad dates" });
  });

  it("failure without a body uses the error message, then a default", async () => {
    api.getConsolidatedInvoiceRegister.mockRejectedValueOnce(new Error("boom"));
    let out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual({ type: "GET_REPORTS_CONSOLIDATED_INVOICE_ERROR", payload: "boom" });

    api.getConsolidatedInvoiceRegister.mockRejectedValueOnce({});
    out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual({ type: "GET_REPORTS_CONSOLIDATED_INVOICE_ERROR", payload: "Something went wrong" });
  });

  it("401 also raises UN-AUTHORIZED", async () => {
    api.getConsolidatedInvoiceRegister.mockRejectedValue(apiError(401, "no"));
    expect(await harness.run({ type: trigger, payload })).toContainEqual(UNAUTH);
  });
});

describe("CONSOLIDATED_INVOICE_CUSTOMIZE_SAGA", () => {
  const trigger = "CONSOLIDATED_INVOICE_CUSTOMIZE_SAGA";

  it("saves, puts the reducer action and shows a success toast", async () => {
    api.consolidatedInvoiceCustomizeData.mockResolvedValue(ok({ saved: true }));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7, customize: {} } });
    expect(api.consolidatedInvoiceCustomizeData).toHaveBeenCalledWith({ hostelId: 7, customize: {} });
    expect(out).toContainEqual({
      type: "CONSOLIDATED_INVOICE_CUSTOMIZE_REDUCER",
      payload: { response: { saved: true }, statusCode: 200 },
    });
    expect(toast.success).toHaveBeenCalledWith("Updated successfully!", expect.any(Object));
  });

  it("failure puts the customize error and no toast", async () => {
    api.consolidatedInvoiceCustomizeData.mockRejectedValue(apiError(400, "Invalid column"));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toContainEqual({ type: "CONSOLIDATED_INVOICE_CUSTOMIZE_ERROR", payload: "Invalid column" });
    expect(toast.success).not.toHaveBeenCalled();
  });
});

// PDF sagas: [trigger, api fn, reducer type]
const PDF_SAGAS = [
  ["REPORTS_TENANT_REGISTER_PDFSAGA", "ReportsTenantRegisterPDF", "REPORTS_TENANT_REGISTER_PDF_REDUCER"],
  ["REPORTS_RECEIPT_REGISTER_PDFSAGA", "ReportsReceiptsPDF", "REPORTS_RECEIPT_REGISTER_PDF_REDUCER"],
  ["REPORTS_INVOICE_REGISTER_PDFSAGA", "ReportsInvoicePDF", "REPORTS_INVOICE_REGISTER_PDF_REDUCER"],
  ["REPORTS_EXPENSE_REGISTER_PDFSAGA", "ReportsExpensePDF", "REPORTS_EXPENSE_REGISTER_PDF_REDUCER"],
];

describe.each(PDF_SAGAS)("%s", (trigger, fn, reducer) => {
  it("puts the PDF reducer action on 200", async () => {
    api[fn].mockResolvedValue(ok({ url: "x.pdf" }));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7 } });
    expect(api[fn]).toHaveBeenCalledWith({ hostelId: 7 });
    expect(out).toStrictEqual([
      { type: reducer, payload: { response: { url: "x.pdf" }, statusCode: 200 } },
    ]);
  });

  it("status 400 -> export error action and an error toast", async () => {
    api[fn].mockRejectedValue(apiError(400, "No data"));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toContainEqual({ type: "REPORTS_PDF_EXPORT_ERROR", payload: { response: "No data" } });
    expect(toast.error).toHaveBeenCalledWith("No data", expect.any(Object));
  });

  it("401 -> UN-AUTHORIZED and no toast", async () => {
    api[fn].mockRejectedValue(apiError(401));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toContainEqual(UNAUTH);
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe("REPORTS_CONSOLIDATED_INVOICE_PDFSAGA", () => {
  const trigger = "REPORTS_CONSOLIDATED_INVOICE_PDFSAGA";

  it("puts the consolidated PDF reducer action on 200", async () => {
    api.ReportsConsolidatedInvoicePDF.mockResolvedValue(ok("pdf"));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7 } });
    expect(out).toStrictEqual([
      { type: "REPORTS_CONSOLIDATED_INVOICE_PDF_REDUCER", payload: { response: "pdf", statusCode: 200 } },
    ]);
  });

  it("always reports a failure so the Download spinner stops", async () => {
    api.ReportsConsolidatedInvoicePDF.mockRejectedValue(apiError(500));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toContainEqual(NETWORK);
    expect(out).toContainEqual({ type: "REPORTS_PDF_EXPORT_ERROR", payload: { response: "Download failed" } });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("400 shows a toast with the server message", async () => {
    api.ReportsConsolidatedInvoicePDF.mockRejectedValue(apiError(400, "No data"));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toContainEqual({ type: "REPORTS_PDF_EXPORT_ERROR", payload: { response: "No data" } });
    expect(toast.error).toHaveBeenCalledWith("No data", expect.any(Object));
  });
});
