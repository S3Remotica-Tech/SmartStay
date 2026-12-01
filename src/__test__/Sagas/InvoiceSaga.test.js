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
vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("../../Redux/Action/InvoiceAction", () => ({
  reveiwAndGenerateBill: vi.fn(),
  getReviewRecurringBill: vi.fn(),
  createManualInvoice: vi.fn(),
  getInitializeRecordPayment: vi.fn(),
  getInitializeMakeDiscount: vi.fn(),
  getAllBills: vi.fn(),
  getReceiptList: vi.fn(),
  InvoiceDiscount: vi.fn(),
  EditInvoiceDiscount: vi.fn(),
  RefuseInvoiceDiscount: vi.fn(),
  subscriptionPDF: vi.fn(),
  getInitializeEditRecurring: vi.fn(),
  shareWhatsappPDF: vi.fn(),
  shareWhatsappPDFReceipt: vi.fn(),
  UpdateManualUnPaid: vi.fn(),
  GetFilterInvoices: vi.fn(),
  updateRecurringTenant: vi.fn(),
  AssignAmenitiesForTenant: vi.fn(),
  UnAssignAmenitiesForTenant: vi.fn(),
  createRefund: vi.fn(),
  getInitializeRefund: vi.fn(),
  getParticularReceiptDetails: vi.fn(),
  getParticularBillsDetails: vi.fn(),
  getFinalSettlementList: vi.fn(),
  CustomerRecurringEnableDisable: vi.fn(),
  UnAssignAmenities: vi.fn(),
  ParticularAmentityList: vi.fn(),
  AssignAmenities: vi.fn(),
  DeleteUser: vi.fn(),
  DeleteAmenities: vi.fn(),
  invoicelist: vi.fn(),
  invoiceList: vi.fn(),
  RecordPayment: vi.fn(),
  InvoiceSettings: vi.fn(),
  InvoicePDf: vi.fn(),
  GetAmenities: vi.fn(),
  UpdateAmenities: vi.fn(),
  AddAmenity: vi.fn(),
  ManualInvoice: vi.fn(),
  ManualInvoiceUserData: vi.fn(),
  AddManualInvoiceBill: vi.fn(),
  EditManualInvoiceBill: vi.fn(),
  DeleteManualInvoiceBill: vi.fn(),
  ManualInvoiceNumber: vi.fn(),
  GetManualInvoices: vi.fn(),
  RecurrInvoiceamountData: vi.fn(),
  AddRecurringBill: vi.fn(),
  GetRecurrBills: vi.fn(),
  DeleteRecurrBills: vi.fn(),
  InvoiceRecurringsettings: vi.fn(),
  GetReceiptData: vi.fn(),
  AddReceipt: vi.fn(),
  ReferenceIdGet: vi.fn(),
  DeleteReceipt: vi.fn(),
  EditReceipt: vi.fn(),
  ReceiptPDf: vi.fn(),
  AddRecurrBillsUsers: vi.fn(),
  GetBillsPdfDetails: vi.fn(),
  ReceiptCustomizeData: vi.fn(),
  UpdateReveiwAndGenerateBill: vi.fn(),
  deleteReviewBills: vi.fn(),
  addNewItemsForReviewBill: vi.fn(),
  deleteBills: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/InvoiceAction";
import InvoiceSaga from "../../Redux/SagaMiddleware/InvoiceSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(InvoiceSaga);
});
afterEach(() => harness.stop());

// One payload carrying every key any saga destructures.
const PAYLOAD = {
  hostelId: 7,
  amenityId: 3,
  invoiceId: 11,
  customers: [1, 2],
  data: { amount: 100 },
  filters: { page: 1 },
};

// One response body carrying every key any saga reads on success.
const DATA = {
  hostelId: 9,
  data: [{ id: 1 }],
  message: "Done",
  user_data: [{ id: 2 }],
  receipt: { id: 3 },
  reference_id: "REF1",
  unassignedCustomers: [{ id: 4 }],
  assignedCustomers: [{ id: 5 }],
  refresh_token: "tok",
};
const SAVED_HOSTEL = { type: "SAVE_RESPONSE_HOSTEL", payload: "9" };
const MSG = "Server says no";

// ---- expected-action builders -------------------------------------------
const reducer = (type, pick = (d) => d) => (res) => ({
  type,
  payload: { response: pick(res.data), statusCode: res.status },
});
const ERROR_PUT = (res) => [{ type: "ERROR", payload: res.data.message }];

// catch-block conditions, mirroring each saga's own check
const topStatus = (...s) => (e) => s.includes(e?.status);
const resStatus = (...s) => (e) => s.includes(e?.response?.status);
const badRequestTop = (...s) => (e) => e?.code === "ERR_BAD_REQUEST" && s.includes(e?.status);
const always = () => true;

const errPut = (cond, type, { wrap = false } = {}) => (e) =>
  cond(e) ? [{ type, payload: wrap ? { response: e?.response?.data } : e?.response?.data }] : [];
const errToast = (cond, msg) => (e) => (cond(e) ? msg(e) : null);
const templated = (e) => `${e?.response?.data}`;
const raw = (e) => e?.response?.data;

// ---- saga table ---------------------------------------------------------
// trigger, fn            : the takeEvery action and the mocked API function
// action / args          : trigger action (default {type, payload: PAYLOAD}) and expected API call args
// ok                     : success status (default 200)
// put                    : expected success put
// hostel                 : success response's hostelId is saved first (SAVE_RESPONSE_HOSTEL)
// refresh                : refreshToken() runs, so refresh_token lands in the cookie
// successToast(data)     : expected toast.success message
// other                  : expected puts for an unhandled status (default none)
// extra                  : further status branches [{name, status, data, expected, toastError, toastWarn}]
// catchExtra / catchToast: saga-specific catch behaviour after handleApiError
const SAGAS = [
  {
    trigger: "CUSTOMIZE_RECEIPT_COLUMNS_SAGA",
    fn: "ReceiptCustomizeData",
    put: reducer("CUSTOMIZE_RECEIPT_COLUMNS_REDUCER"),
    hostel: true,
    successToast: () => "Updated successfully!",
  },
  {
    trigger: "REVIEW_AND_GENERATE_BILL_SAGA",
    fn: "reveiwAndGenerateBill",
    put: reducer("REVIEW_AND_GENERATE_BILL_REDUCER"),
    hostel: true,
    catchExtra: errPut(always, "REVIEW_GENERATE_BILL_ERROR"),
    catchToast: errToast(always, templated),
  },
  {
    trigger: "UPDATE_REVIEW_AND_GENERATE_BILL_SAGA",
    fn: "UpdateReveiwAndGenerateBill",
    put: reducer("UPDATE_REVIEW_AND_GENERATE_BILL_REDUCER"),
    hostel: true,
    successToast: () => "Updated successfully!",
    catchExtra: errPut(always, "UPDATE_REVIEW_GENERATE_BILL_ERROR"),
    catchToast: errToast(always, templated),
  },
  {
    trigger: "ADD_NEW_REVIEW_BILL_SAGA",
    fn: "addNewItemsForReviewBill",
    put: reducer("ADD_NEW_REVIEW_BILL_REDUCER"),
    hostel: true,
    successToast: () => "Created successfully!",
    // the add saga reports its failure under the *update* error type
    catchExtra: errPut(always, "UPDATE_REVIEW_GENERATE_BILL_ERROR"),
    catchToast: errToast(always, templated),
  },
  {
    trigger: "GET_REVIEW_GENERATE_RECURRING_SAGA",
    fn: "getReviewRecurringBill",
    put: reducer("GET_REVIEW_GENERATE_RECURRING_REDUCER"),
    hostel: true,
  },
  {
    trigger: "DELETE_REVIEW_BILLS_SAGA",
    fn: "deleteReviewBills",
    ok: 204,
    put: reducer("DELETE_REVIEW_BILLS_REDUCER"),
    successToast: () => "Deleted Successfully",
    catchExtra: errPut(always, "DELETE_REVIEW_BILLS_REDUCER_ERROR"),
    catchToast: errToast(always, templated),
  },
  {
    trigger: "DELETE_BILLS_SAGA",
    fn: "deleteBills",
    ok: 204,
    put: reducer("DELETE_BILLS_REDUCER"),
    successToast: () => "Deleted Successfully",
    catchExtra: errPut(always, "DELETE_BILLS_REDUCER_ERROR"),
    catchToast: errToast(always, templated),
  },
  {
    trigger: "INVOICE_DISCOUNT_SAGA",
    fn: "InvoiceDiscount",
    put: reducer("INVOICE_DISCOUNT_REDUCER"),
    refresh: true,
    successToast: (d) => d,
    catchExtra: errPut(topStatus(400, 403), "INVOICE_DISCOUNT_REDUCER_ERROR"),
  },
  {
    trigger: "EDIT_INVOICE_DISCOUNT",
    fn: "EditInvoiceDiscount",
    put: reducer("EDIT_INVOICE_DISCOUNT_REDUCER"),
    refresh: true,
    successToast: (d) => d,
    catchExtra: errPut(topStatus(400, 403), "EDIT_INVOICE_DISCOUNT_REDUCER_ERROR"),
  },
  {
    trigger: "REFUSE_DISCOUNT",
    fn: "RefuseInvoiceDiscount",
    put: reducer("REFUSE_DISCOUNT_REDUCER"),
    refresh: true,
    successToast: (d) => d,
    extra: [
      {
        name: "204 is also a success (empty body -> default toast)",
        status: 204,
        data: "",
        expected: [{ type: "REFUSE_DISCOUNT_REDUCER", payload: { response: "", statusCode: 204 } }],
        toastSuccess: "Discount Refused Successfully",
      },
    ],
    catchExtra: errPut(topStatus(400, 403), "REFUSE_DISCOUNT_REDUCER_ERROR"),
  },
  {
    trigger: "GETINITIALIZEEDITRECURRING",
    fn: "getInitializeEditRecurring",
    put: reducer("GET_INITIALIZE_EDIT_RECURRING"),
    hostel: true,
  },
  {
    trigger: "GETSHAREPDF",
    fn: "shareWhatsappPDF",
    put: reducer("GET_SHARE_PDF"),
    hostel: true,
    successToast: () => "PDF sent to WhatsApp successfully",
    catchExtra: errPut(topStatus(400, 403), "SHARE_PDF_ERROR"),
  },
  {
    trigger: "WHATSAPPSHAREPDFRECEIPT",
    fn: "shareWhatsappPDFReceipt",
    put: reducer("WHATSAPP_SHARE_PDF_RECEIPT"),
    hostel: true,
    successToast: () => "PDF sent to WhatsApp successfully",
    catchExtra: errPut(topStatus(400, 403), "SHARE_PDF_ERROR"),
  },
  {
    trigger: "INVOICESLISTFILTER",
    fn: "GetFilterInvoices",
    args: [7, { page: 1 }],
    put: reducer("INVOICES_LIST_FILTER"),
    hostel: true,
    other: ERROR_PUT,
  },
  {
    trigger: "UPDATE_TENANT_RECURRING",
    fn: "updateRecurringTenant",
    put: reducer("UPDATE_TENANT_RECURRING_SUCCESS"),
    refresh: true,
    successToast: (d) => d,
    catchExtra: errPut(topStatus(400, 403), "UPDATE_TENANT_RECURRING_ERROR"),
  },
  {
    trigger: "CREATEREFUND",
    fn: "createRefund",
    put: reducer("CREATE_REFUND"),
    refresh: true,
    successToast: (d) => d,
    catchExtra: errPut(topStatus(400, 403), "REFUNDABLE_ERROR"),
  },
  {
    trigger: "TENANTASSIGNAMENITIES",
    fn: "AssignAmenitiesForTenant",
    ok: 201,
    put: reducer("TENANT_ASSIGN_AMENITIES"),
    refresh: true,
    successToast: (d) => d,
  },
  {
    trigger: "TENANTUNASSIGNAMENITIES",
    fn: "UnAssignAmenitiesForTenant",
    ok: 201,
    put: reducer("TENANT_UNASSIGN_AMENITIES"),
    refresh: true,
    successToast: (d) => d,
  },
  {
    trigger: "GETINITIALIZEREFUNDDETAILS",
    fn: "getInitializeRefund",
    put: reducer("GET_INITIALIZE_REFUND_DETAILS"),
    hostel: true,
    refresh: true,
  },
  {
    trigger: "GET_INITIALIZE_RECORD_PAYMENT_SAGA",
    fn: "getInitializeRecordPayment",
    put: reducer("GET_INITIALIZE_RECORD_PAYMENT_REDUCER"),
    hostel: true,
  },
  {
    trigger: "GET_INITIALIZE_DICOUNT_SAGA",
    fn: "getInitializeMakeDiscount",
    put: reducer("GET_INITIALIZE_DICOUNT_REDUCER"),
    hostel: true,
  },
  {
    trigger: "GETFINALSETTLEMENT",
    fn: "getFinalSettlementList",
    put: reducer("GET_FINAL_SETTLEMENT"),
    hostel: true,
    refresh: true,
    catchExtra: errPut(topStatus(400, 403), "FINAL_SETTLMENT_ERROR"),
    catchToast: errToast(topStatus(400, 403), templated),
  },
  {
    trigger: "GETPARTICULARBILLSDETAILS",
    fn: "getParticularBillsDetails",
    put: reducer("GET_PARTICULAR_BILL_DETAILS"),
    hostel: true,
    refresh: true,
  },
  {
    trigger: "ALL_BILLS_LIST_SAGA",
    fn: "getAllBills",
    args: [7, { page: 1 }],
    put: reducer("ALL_BILLS_LIST_REDUCER"),
  },
  {
    trigger: "GETPARTICULARRECEIPTSDETAILS",
    fn: "getParticularReceiptDetails",
    put: reducer("GET_PARTICULAR_RECEIPT_DETAILS"),
    refresh: true,
  },
  {
    trigger: "DELETEUSER",
    fn: "DeleteUser",
    put: reducer("DELETE_USER", (d) => d.data),
    refresh: true,
    successToast: (d) => d,
    other: ERROR_PUT,
  },
  {
    trigger: "DELETEAMENITIES",
    fn: "DeleteAmenities",
    args: [3, 7],
    put: reducer("DELETE_AMENITIES", (d) => d.data),
    successToast: (d) => d,
    catchExtra: errPut(topStatus(400, 403), "ALREADY_ASSIGN_ERROR"),
    catchToast: errToast(topStatus(400, 403), () => "This amenity is assigned and cannot be deleted"),
  },
  {
    trigger: "ASSIGNAMENITIES",
    fn: "AssignAmenities",
    args: [7, 3, [1, 2]],
    put: reducer("ASSIGN_AMENITIES", (d) => d.data),
    refresh: true,
    successToast: (d) => d,
    other: ERROR_PUT,
    extra: [
      {
        name: "unhandled status without a message -> default ERROR text",
        status: 299,
        data: {},
        expected: [{ type: "ERROR", payload: "Failed to assign amenities" }],
      },
    ],
  },
  {
    trigger: "UNASSIGNAMENITIES",
    fn: "UnAssignAmenities",
    args: [7, 3, [1, 2]],
    put: reducer("UN_ASSIGN_AMENITIES", (d) => d.data),
    refresh: true,
    successToast: (d) => d,
    other: ERROR_PUT,
  },
  {
    trigger: "GET_PARTICULAR_AMENITIES",
    fn: "ParticularAmentityList",
    args: [7, 3],
    // saves the *request* hostelId (number 7), not the response's "9"
    hostelPut: { type: "SAVE_RESPONSE_HOSTEL", payload: 7 },
    put: (res) => ({
      type: "GET_ASSIGN_AMENITIES",
      payload: {
        unAssigned: res.data.unassignedCustomers,
        Assigned: res.data.assignedCustomers,
        statusCode: res.status,
      },
    }),
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "INVOICEITEM",
    fn: "invoicelist",
    args: [],
    put: (res) => ({ type: "invoicelist", payload: res.data, statusCode: res.status }),
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "INVOICELIST",
    fn: "invoiceList",
    put: reducer("INVOICE_LIST", (d) => d.data),
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "RECORD_PAYMENT",
    fn: "RecordPayment",
    args: [7, 11, { amount: 100 }],
    put: reducer("RECORD-PAYMENT"),
    refresh: true,
    successToast: (d) => d,
    catchExtra: errPut(badRequestTop(400, 403), "PAYABLE_AMOUNT"),
  },
  {
    trigger: "INVOICESETTINGS",
    fn: "InvoiceSettings",
    put: reducer("INVOICE_SETTINGS"),
    refresh: true,
    // reads response.message (not response.data.message) -> always undefined
    successToast: () => undefined,
    other: ERROR_PUT,
  },
  {
    trigger: "SUBSCRIPTION_PDF_SAGA",
    fn: "subscriptionPDF",
    put: reducer("SUBSCRIPTION_PDF"),
    catchExtra: errPut(topStatus(400), "SUBSCRIPTION_PDF_ERROR", { wrap: true }),
    catchToast: errToast(topStatus(400), raw),
  },
  {
    trigger: "INVOICEPDF",
    fn: "InvoicePDf",
    put: reducer("INVOICE_PDF"),
    catchExtra: errPut(topStatus(400), "PDF_ERROR", { wrap: true }),
    catchToast: errToast(topStatus(400), raw),
  },
  {
    trigger: "ADD_AMENITIY",
    fn: "AddAmenity",
    args: [7, { amount: 100 }],
    put: reducer("AMENITIES_SETTINGS"),
    refresh: true,
    successToast: (d) => d,
    other: ERROR_PUT,
    extra: [
      {
        name: "resolved 403 -> ERROR_AMENITIES_SETTINGS",
        status: 403,
        data: { message: "Plan limit" },
        expected: [{ type: "ERROR_AMENITIES_SETTINGS", payload: { response: { message: "Plan limit" } } }],
      },
    ],
    catchExtra: errPut((e) => e?.status === 403 || e?.response?.status === 403, "ERROR_AMENITIES_SETTINGS", {
      wrap: true,
    }),
  },
  {
    trigger: "AMENITIESLIST",
    fn: "GetAmenities",
    put: reducer("AMENITIES_LIST"),
    hostel: true,
    refresh: true,
    other: (res) => [{ type: "ERROR_AMENITIES", payload: { statusCode: res.status } }],
    extra: [
      {
        name: "201 -> NO_AMENITIES_LIST",
        status: 201,
        data: { message: "Empty" },
        expected: [{ type: "NO_AMENITIES_LIST", payload: { statusCode: 201 } }],
      },
    ],
  },
  {
    trigger: "AMENITIESUPDATE",
    fn: "UpdateAmenities",
    args: [7, 3, { amount: 100 }],
    put: reducer("AMENITIES_UPDATE"),
    refresh: true,
    successToast: (d) => d,
    other: ERROR_PUT,
    // mixes error.status (400) with error.response.status (403)
    catchExtra: errPut((e) => e?.status === 400 || e?.response?.status === 403, "ERROR_AMENITIES_SETTINGS", {
      wrap: true,
    }),
  },
  {
    trigger: "MANUAL_BILL_UPDATE_UNPAID_SAGA",
    fn: "UpdateManualUnPaid",
    args: [7, 11],
    put: reducer("MANUAL_BILL_UPDATE_UNPAID_REDUCER"),
    successToast: (d) => d.message,
    other: ERROR_PUT,
    catchExtra: errPut(resStatus(400, 403), "UNPAID_ERROR", { wrap: true }),
    catchToast: errToast(resStatus(400, 403), raw),
  },
  {
    trigger: "MANUALINVOICE",
    fn: "ManualInvoice",
    args: [],
    put: reducer("MANUAL_INVOICE"),
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "MANUAL-INVOICE-NUMBER-GET",
    fn: "ManualInvoiceNumber",
    put: reducer("MANUAL_INVOICE_NUMBER_GET"),
    refresh: true,
    other: ERROR_PUT,
    extra: [
      {
        name: "201 -> INVALID_DETAILS_ERROR",
        status: 201,
        data: { message: "Invalid" },
        expected: [{ type: "INVALID_DETAILS_ERROR", payload: "Invalid" }],
      },
    ],
  },
  {
    trigger: "GET-MANUAL-INVOICE-AMOUNTS",
    fn: "ManualInvoiceUserData",
    put: reducer("MANUAL_INVOICE_AMOUNT_GET"),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
  },
  {
    trigger: "GET-RECURRING-BILL-AMOUNTS",
    fn: "RecurrInvoiceamountData",
    put: reducer("RECURRING_BILL_GET_AMOUNT", (d) => d.data),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
    extra: [
      {
        name: "202 -> FAIL_ADD_RECURRING_BILL",
        status: 202,
        data: { recure: [{ id: 8 }], message: "Already exists" },
        expected: [
          {
            type: "FAIL_ADD_RECURRING_BILL",
            payload: { response: [{ id: 8 }], statusCode: 202, message: "Already exists" },
          },
        ],
      },
    ],
  },
  {
    trigger: "MANUAL-INVOICE-ADD",
    fn: "AddManualInvoiceBill",
    ok: 201,
    put: reducer("MANUAL_INVOICE_ADD"),
    refresh: true,
    successToast: (d) => d,
    catchExtra: errPut(badRequestTop(400, 403), "UNABLE_ADD_INVOICE_DETAILS"),
  },
  {
    trigger: "CREATE_MANUAL_BILL_SAGA",
    fn: "createManualInvoice",
    ok: 201,
    put: reducer("CREATE_MANUAL_BILL_REDUCER"),
    successToast: () => "Created Successfully",
    catchExtra: errPut(always, "UNABLE_ADD_INVOICE_DETAILS"),
  },
  {
    trigger: "MANUAL-INVOICE-EDIT",
    fn: "EditManualInvoiceBill",
    // reads hostelId/invoiceId from the action itself, payload becomes items
    action: { type: "MANUAL-INVOICE-EDIT", hostelId: 7, invoiceId: 11, payload: [{ item: "Rent" }] },
    args: [{ hostelId: 7, invoiceId: 11, items: [{ item: "Rent" }] }],
    put: reducer("MANUAL_INVOICE_EDIT"),
    successToast: () => "Updated successfully",
    catchExtra: errPut(topStatus(400, 403), "MANUAL_INVOICE_ERROR"),
  },
  {
    trigger: "MANUAL-INVOICE-DELETE",
    fn: "DeleteManualInvoiceBill",
    put: reducer("MANUAL_INVOICE_DELETE"),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
    extra: [
      {
        name: "201 -> DELETE_MANUAL_ERROR and an error toast",
        status: 201,
        data: { message: "Paid bill" },
        expected: [{ type: "DELETE_MANUAL_ERROR", payload: "Paid bill" }],
        toastError: "Paid bill",
      },
    ],
  },
  {
    trigger: "RECURRING-BILLS-ADD",
    fn: "AddRecurringBill",
    put: reducer("RECURRING_BILLS_ADD"),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
    extra: [
      {
        name: "201 -> ERROR_RECURE",
        status: 201,
        data: { message: "Exists" },
        expected: [{ type: "ERROR_RECURE", payload: { response: "Exists", statusCode: 201 } }],
      },
    ],
  },
  {
    trigger: "MANUALINVOICESLIST",
    fn: "GetManualInvoices",
    put: reducer("MANUAL_INVOICES_LIST"),
    hostel: true,
    refresh: true,
    other: ERROR_PUT,
    extra: [
      {
        // reads response.message, which axios never sets -> undefined
        name: "201 -> NODATA_BILL_LIST",
        status: 201,
        data: { message: "No bills" },
        expected: [{ type: "NODATA_BILL_LIST", payload: { response: undefined, statusCode: 201 } }],
      },
    ],
  },
  {
    trigger: "RECURRING-BILLS-LIST",
    fn: "GetRecurrBills",
    put: reducer("RECURRING_BILLS_LIST"),
    hostel: true,
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "DELETE-RECURRING-BILLS",
    fn: "DeleteRecurrBills",
    put: reducer("DELETE_RECURRING_BILLS"),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
  },
  {
    trigger: "SETTINGSADDRECURRING",
    fn: "InvoiceRecurringsettings",
    // stores the whole axios response, not response.data
    put: (res) => ({ type: "SETTINGS_ADD_RECURRING", payload: { response: res, statusCode: res.status } }),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
  },
  {
    trigger: "RECEIPTSLIST",
    fn: "GetReceiptData",
    put: reducer("RECEIPTS_LIST"),
    hostel: true,
    refresh: true,
    other: ERROR_PUT,
    extra: [
      {
        name: "resolved 400 -> NODATA_RECEIPTS_LIST",
        status: 400,
        data: { message: "No receipts" },
        expected: [{ type: "NODATA_RECEIPTS_LIST", payload: { response: undefined, statusCode: 400 } }],
      },
    ],
  },
  {
    trigger: "CUSTOMIZE_RECEIPTS_LIST_SAGA",
    fn: "getReceiptList",
    put: reducer("CUSTOMIZE_RECEIPTS_LIST_REDUCER"),
    hostel: true,
  },
  {
    trigger: "ADD_RECEIPT",
    fn: "AddReceipt",
    put: reducer("RECEIPTS_ADD"),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
    extra: [
      {
        name: "201 -> ERROR_RECEIPTS_ADD",
        status: 201,
        data: { message: "Over paid" },
        expected: [{ type: "ERROR_RECEIPTS_ADD", payload: { response: "Over paid", statusCode: 201 } }],
      },
    ],
  },
  {
    trigger: "EDIT_RECEIPTS",
    fn: "EditReceipt",
    put: reducer("RECEIPTS_EDIT"),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
  },
  {
    trigger: "DELETE_RECEIPT",
    fn: "DeleteReceipt",
    ok: 204,
    put: reducer("DELETERECEIPT"),
    successToast: () => "Deleted Successfully",
    catchExtra: errPut(always, "DELETE_RECEIPT_ERROR"),
    catchToast: errToast(topStatus(400, 403), raw),
  },
  {
    trigger: "GET_REFERENCE_ID",
    fn: "ReferenceIdGet",
    args: [],
    put: reducer("REFERENCEID_GET", (d) => d.reference_id),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
  },
  {
    trigger: "RECEIPTPDF",
    fn: "ReceiptPDf",
    put: reducer("RECEIPT_PDF"),
    catchExtra: errPut(topStatus(400), "PDF_ERROR", { wrap: true }),
    catchToast: errToast(topStatus(400), raw),
  },
  {
    trigger: "FILTERRECURRCUSTOMERS",
    fn: "AddRecurrBillsUsers",
    put: reducer("FILTER_RECURR_CUSTOMERS", (d) => d.user_data),
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "BILL_PDF_DETAILS",
    fn: "GetBillsPdfDetails",
    put: reducer("GET-BILLS-PDF-DETAILS", (d) => d.receipt),
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "RECEIPTPDF_NEWCHANGES",
    fn: "getParticularReceiptDetails",
    put: (res) => ({ type: "RECEIPT_PDF_CHANGES", payload: res.data, statusCode: res.status }),
    refresh: true,
    other: ERROR_PUT,
  },
  {
    trigger: "CUSTOMERRECURRINGENABLEDISABLE",
    fn: "CustomerRecurringEnableDisable",
    put: reducer("CUSTOMER_RECURRING_ENABLE_DISABLE", (d) => d.data),
    refresh: true,
    successToast: (d) => d.message,
    other: ERROR_PUT,
    extra: [
      {
        name: "201 -> warning toast only",
        status: 201,
        data: { message: "No bills yet" },
        expected: [],
        toastWarn: "No bills yet",
      },
    ],
  },
];

// Thrown errors: [name, error, what the shared handleApiError puts]
const ERRORS = [
  ["401", { code: "ERR_BAD_REQUEST", ...apiError(401, MSG) }, [UNAUTH]],
  ["403", { code: "ERR_BAD_REQUEST", ...apiError(403, MSG) }, [RESTRICTED]],
  ["403 on response only", { code: "ERR_BAD_REQUEST", response: { status: 403, data: MSG } }, [RESTRICTED]],
  ["400 ERR_BAD_REQUEST", { code: "ERR_BAD_REQUEST", ...apiError(400, MSG) }, []],
  ["400 without an axios code", apiError(400, MSG), []],
  ["500", { code: "ERR_BAD_RESPONSE", ...apiError(500, MSG) }, [NETWORK]],
  ["ERR_NETWORK", { code: "ERR_NETWORK", message: "Network Error" }, [NETWORK]],
];

describe("every trigger is covered", () => {
  it("has one table row per takeEvery trigger (64)", () => {
    expect(new Set(SAGAS.map((s) => s.trigger)).size).toBe(64);
  });
});

describe.each(SAGAS)("$trigger", (cfg) => {
  const action = cfg.action || { type: cfg.trigger, payload: PAYLOAD };
  const args = cfg.args || [PAYLOAD];
  const okStatus = cfg.ok || 200;
  const fn = () => api[cfg.fn];

  it("calls the API with the right args and puts the success action", async () => {
    const res = { status: okStatus, data: DATA };
    fn().mockResolvedValue(res);
    const out = await harness.run(action);

    expect(fn()).toHaveBeenCalledTimes(1);
    expect(fn()).toHaveBeenCalledWith(...args);
    const hostelPut = cfg.hostelPut || (cfg.hostel ? SAVED_HOSTEL : null);
    expect(out).toStrictEqual([...(hostelPut ? [hostelPut] : []), cfg.put(res)]);

    if (cfg.successToast) {
      expect(toast.success).toHaveBeenCalledWith(cfg.successToast(DATA), expect.any(Object));
    } else {
      expect(toast.success).not.toHaveBeenCalled();
    }
    expect(toast.error).not.toHaveBeenCalled();

    if (cfg.refresh) {
      expect(cookieSet).toHaveBeenCalledWith("token", "tok", { path: "/" });
    } else {
      expect(cookieSet).not.toHaveBeenCalled();
    }
  });

  it("an unhandled status puts only what the else-branch defines", async () => {
    const res = { status: 299, data: { message: "Nope" } };
    fn().mockResolvedValue(res);
    const out = await harness.run(action);
    expect(out).toStrictEqual(cfg.other ? cfg.other(res) : []);
    expect(toast.success).not.toHaveBeenCalled();
    expect(cookieSet).not.toHaveBeenCalled();
  });

  if (cfg.extra) {
    it.each(cfg.extra)("$name", async (extra) => {
      fn().mockResolvedValue({ status: extra.status, data: extra.data });
      const out = await harness.run(action);
      expect(out).toStrictEqual(extra.expected);
      if (extra.toastSuccess) {
        expect(toast.success).toHaveBeenCalledWith(extra.toastSuccess, expect.any(Object));
      }
      if (extra.toastError) {
        expect(toast.error).toHaveBeenCalledWith(extra.toastError, expect.any(Object));
      } else {
        expect(toast.error).not.toHaveBeenCalled();
      }
      if (extra.toastWarn) {
        expect(toast.warn).toHaveBeenCalledWith(extra.toastWarn, expect.any(Object));
      } else {
        expect(toast.warn).not.toHaveBeenCalled();
      }
    });
  }

  it.each(ERRORS)("thrown %s", async (_name, error, shared) => {
    fn().mockRejectedValue(error);
    const out = await harness.run(action);
    const extraPuts = cfg.catchExtra ? cfg.catchExtra(error) : [];
    expect(out).toStrictEqual([...shared, ...extraPuts]);

    const msg = cfg.catchToast ? cfg.catchToast(error) : null;
    if (msg !== null) {
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.error).toHaveBeenCalledWith(msg, expect.any(Object));
    } else {
      expect(toast.error).not.toHaveBeenCalled();
    }
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("saga-specific details", () => {
  it("success without a hostelId in the body does not save a hostel", async () => {
    api.getInitializeRecordPayment.mockResolvedValue({ status: 200, data: { list: [] } });
    const out = await harness.run({ type: "GET_INITIALIZE_RECORD_PAYMENT_SAGA", payload: PAYLOAD });
    expect(out).toStrictEqual([
      { type: "GET_INITIALIZE_RECORD_PAYMENT_REDUCER", payload: { response: { list: [] }, statusCode: 200 } },
    ]);
  });

  it.each([
    ["INVOICESLISTFILTER", "GetFilterInvoices", "INVOICES_LIST_FILTER"],
    ["AMENITIESLIST", "GetAmenities", "AMENITIES_LIST"],
    ["MANUALINVOICESLIST", "GetManualInvoices", "MANUAL_INVOICES_LIST"],
    ["RECEIPTSLIST", "GetReceiptData", "RECEIPTS_LIST"],
    ["CUSTOMIZE_RECEIPTS_LIST_SAGA", "getReceiptList", "CUSTOMIZE_RECEIPTS_LIST_REDUCER"],
  ])("%s falls back to [] for an empty body", async (trigger, fn, type) => {
    api[fn].mockResolvedValue({ status: 200, data: null });
    const out = await harness.run({ type: trigger, payload: PAYLOAD });
    expect(out).toStrictEqual([{ type, payload: { response: [], statusCode: 200 } }]);
  });

  it("DELETEAMENITIES falls back to [] when the body has no data list", async () => {
    api.DeleteAmenities.mockResolvedValue({ status: 200, data: "Deleted" });
    const out = await harness.run({ type: "DELETEAMENITIES", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "DELETE_AMENITIES", payload: { response: [], statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Deleted", expect.any(Object));
  });

  it.each([
    ["INVOICE_DISCOUNT_SAGA", "InvoiceDiscount", "Updated Successfully"],
    ["EDIT_INVOICE_DISCOUNT", "EditInvoiceDiscount", "Updated Successfully"],
    ["ASSIGNAMENITIES", "AssignAmenities", "Amenities assigned successfully!"],
    ["UNASSIGNAMENITIES", "UnAssignAmenities", "Amenities UnAssigned successfully!"],
  ])("%s uses its default success toast for an empty body", async (trigger, fn, msg) => {
    api[fn].mockResolvedValue({ status: 200, data: "" });
    await harness.run({ type: trigger, payload: PAYLOAD });
    expect(toast.success).toHaveBeenCalledWith(msg, expect.any(Object));
  });

  it("MANUAL_BILL_UPDATE_UNPAID_SAGA uses its default toast when the body has no message", async () => {
    api.UpdateManualUnPaid.mockResolvedValue({ status: 200, data: {} });
    await harness.run({ type: "MANUAL_BILL_UPDATE_UNPAID_SAGA", payload: PAYLOAD });
    expect(toast.success).toHaveBeenCalledWith("Bill marked as unpaid", expect.any(Object));
  });

  it("refreshToken stores the access-denied cookie on status 206", async () => {
    api.invoiceList.mockResolvedValue({ status: 206, data: { message: "Denied" } });
    const out = await harness.run({ type: "INVOICELIST", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "ERROR", payload: "Denied" }]);
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
  });

  it("RECEIPTPDF_NEWCHANGES swallows the crash when the API resolves nothing", async () => {
    api.getParticularReceiptDetails.mockResolvedValue(undefined);
    const out = await harness.run({ type: "RECEIPTPDF_NEWCHANGES", payload: PAYLOAD });
    expect(out).toStrictEqual([]);
  });

  it("REVIEW_AND_GENERATE_BILL_SAGA shows 'undefined' in the error toast for a network error", async () => {
    api.reveiwAndGenerateBill.mockRejectedValue({ code: "ERR_NETWORK" });
    const out = await harness.run({ type: "REVIEW_AND_GENERATE_BILL_SAGA", payload: PAYLOAD });
    expect(out).toStrictEqual([NETWORK, { type: "REVIEW_GENERATE_BILL_ERROR", payload: undefined }]);
    expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
  });
});
