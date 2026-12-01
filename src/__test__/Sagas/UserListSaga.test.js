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
vi.mock("sweetalert2/dist/sweetalert2.min.css", () => ({}));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("../../Redux/Action/UserListAction", () => ({
  deleteTenantProfilePicture: vi.fn(),
  deleteDraftTenant: vi.fn(),
  ResetReading: vi.fn(),
  RemoveRentRevision: vi.fn(),
  UpdateJobDetails: vi.fn(),
  CheckInTenantAdditional: vi.fn(),
  UpdateSaveDraftTenant: vi.fn(),
  deleteGloblTemplatesImages: vi.fn(),
  tenantCustomizeData: vi.fn(),
  finalAddRoomReading: vi.fn(),
  TenantUploadDocument: vi.fn(),
  deleteTenantUploadDocument: vi.fn(),
  deleteTemplatesImages: vi.fn(),
  cancelCheckoutInitialize: vi.fn(),
  getInitializeCheckout: vi.fn(),
  EditTenantAmount: vi.fn(),
  editAdvanceAmount: vi.fn(),
  deleteReading: vi.fn(),
  editBasicDetails: vi.fn(),
  CancelCheckOutCustomer: vi.fn(),
  getParticularCustomerReading: vi.fn(),
  getParticularRoomReading: vi.fn(),
  getCustomerReading: vi.fn(),
  cancelBookingGet: vi.fn(),
  bookingToCheckIn: vi.fn(),
  KYCReminder: vi.fn(),
  addRoomReading: vi.fn(),
  getRoomReading: vi.fn(),
  editHostelReading: vi.fn(),
  bookedDetails: vi.fn(),
  availableBedDetailsForDate: vi.fn(),
  checkoutDetailView: vi.fn(),
  customerSaveInfo: vi.fn(),
  CheckIn: vi.fn(),
  DirectCheckIn: vi.fn(),
  GetAllFloor: vi.fn(),
  settlePayment: vi.fn(),
  getParticularHostelList: vi.fn(),
  ConfirmCheckout_Due_Customer: vi.fn(),
  deleteCustomer: vi.fn(),
  AvailableCheckOutCustomer: vi.fn(),
  DeleteCheckOutCustomer: vi.fn(),
  AddCheckOutCustomer: vi.fn(),
  getCheckOutCustomer: vi.fn(),
  AddWalkInCustomer: vi.fn(),
  DeleteWalkInCustomer: vi.fn(),
  getWalkInCustomer: vi.fn(),
  KYCValidateOtpVerify: vi.fn(),
  KYCValidate: vi.fn(),
  checkOutUser: vi.fn(),
  userlist: vi.fn(),
  addUser: vi.fn(),
  hostelList: vi.fn(),
  roomsCount: vi.fn(),
  hosteliddetail: vi.fn(),
  userBillPaymentHistory: vi.fn(),
  createFloor: vi.fn(),
  roomFullCheck: vi.fn(),
  deleteFloor: vi.fn(),
  deleteRoom: vi.fn(),
  CustomerDetails: vi.fn(),
  amenitieshistory: vi.fn(),
  amnitiesnameList: vi.fn(),
  amenitieAddUser: vi.fn(),
  availableBedDetails: vi.fn(),
  exportDetails: vi.fn(),
  GetConfirmCheckOut: vi.fn(),
  AddConfirmCheckOut: vi.fn(),
  customerReAssignBed: vi.fn(),
  customerAddContact: vi.fn(),
  customerAllContact: vi.fn(),
  deleteContact: vi.fn(),
  generateAdvance: vi.fn(),
  uploadDocument: vi.fn(),
  hostelDetailsId: vi.fn(),
  EditConfirmCheckOut: vi.fn(),
  handleKycVerify: vi.fn(),
  handlegetCustomerDetailsKyc: vi.fn(),
  CustomerUnAssign: vi.fn(),
  backtoCheckin: vi.fn(),
  GenerateDetails: vi.fn(),
  conformCheckout: vi.fn(),
  TenantListGet: vi.fn(),
  tenantSearch: vi.fn(),
  SaveDraftTenant: vi.fn(),
  draftTenantSearch: vi.fn(),
  settlePaymentExpense: vi.fn(),
  BookingToCheckInV3: vi.fn(),
  CustomerListGet: vi.fn(),
  CreateRetainerInvoice: vi.fn(),
  KYCReminderAgain: vi.fn(),
}));

import Swal from "sweetalert2";
import { toast } from "react-toastify";
import * as api from "../../Redux/Action/UserListAction";
import UserListSaga from "../../Redux/SagaMiddleware/UserListSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(UserListSaga);
});
afterEach(() => harness.stop());

const res = (status, data, extra = {}) => ({ status, data, ...extra });
const badRequest = (status, data) => ({ code: "ERR_BAD_REQUEST", status, response: { status, data } });
// One payload that satisfies every saga (some destructure hostelId/customerId/datum/data, ROOMCOUNT reads floor_Id).
const P = { hostelId: 7, customerId: 3, floor_Id: 2, datum: { bed: 1 }, data: { amount: 10 } };
const run = (type, payload = P) => harness.run({ type, payload });

// Toast expectations: a literal string, or a function of response.data.
const D = (d) => d;
const MSG = (d) => d.message;
const STR = (d) => `${d}`;
const NONE = "none";
const ERR = "ERROR";

// Sagas whose success put is { type, payload: { response: response.data, statusCode } }.
// [trigger, api fn, success status, reducer type, success toast, unhandled-status behaviour]
const STANDARD_SAGAS = [
  ["EXPENSE_SETTLEMENT_PAYMENT_SAGA", "settlePaymentExpense", 200, "EXPENSE_SETTLEMENT_PAYMENT_REDUCER", "Created Successfully!", NONE],
  ["KYC_REMINDER_SAGA", "KYCReminder", 200, "KYC_REMINDER_REDUCER", "Send Successfully!", NONE],
  ["KYC_REMINDER_AGAIN_SAGA", "KYCReminderAgain", 201, "KYC_REMINDER_REDUCER", "Send Successfully!", NONE],
  ["JOB_UPDATE_SAGA", "UpdateJobDetails", 200, "JOB_UPDATE_REDUCER", "Updated Successfully!", NONE],
  ["REMOVE_RENT_REVISION_UPDATE_SAGA", "RemoveRentRevision", 200, "CANCEL_RENT_REVISION_UPDATE_REDUCER", "Updated Successfully!", NONE],
  ["SETTLEMENT_PAYMENT_SAGA", "settlePayment", 200, "SETTLEMENT_PAYMENT_REDUCER", "Created Successfully!", NONE],
  ["SAVE_DRAFT_SAGA", "SaveDraftTenant", 201, "SAVE_DRAFT_REDUCER", null, NONE],
  ["UPDATE_SAVE_DRAFT_SAGA", "UpdateSaveDraftTenant", 200, "UPDATE_SAVE_DRAFT_REDUCER", null, NONE],
  ["DELETETENANTDOCUMENT", "deleteTenantUploadDocument", 204, "DELETE_TENANT_DOCUMENT", "Deleted successfully!", NONE],
  ["DELETE_TENANT_PROFILE_PICTURE_SAGA", "deleteTenantProfilePicture", 200, "DELETE_TENANT_PROFILE_PICTURE_REDUCER", "Deleted successfully!", NONE],
  ["DELETE_DRAFT_TENANT_SAGA", "deleteDraftTenant", 204, "DELETE_DRAFT_TENANT_REDUCER", "Deleted successfully!", NONE],
  ["DELETETEMPLATESIMAGES", "deleteTemplatesImages", 204, "DELETE_TEMPLATES_IMAGES", "Deleted successfully!", NONE],
  ["DELETE_GLOBAL_TEMPLATES_IMAGES_SAGA", "deleteGloblTemplatesImages", 204, "DELETE_GLOBAL_TEMPLATES_IMAGES_REDUCER", "Deleted successfully!", NONE],
  ["GETINITIALIZECHECKOUT", "getInitializeCheckout", 200, "GET_INITIALIZE_CHECKOUT", null, NONE],
  ["INITIALIZECANCELCHECKOUT", "cancelCheckoutInitialize", 200, "INITIALIZE_CANCEL_CHECKOUT", null, NONE],
  ["EDITADVANCE", "editAdvanceAmount", 200, "EDIT_ADVANCE", D, NONE],
  ["EDITBASICDETAILS", "editBasicDetails", 200, "EDIT_BASIC_DETAILS", D, NONE],
  ["EDITAMOUNTDETAILS", "EditTenantAmount", 200, "EDIT_AMOUNT_DETAILS", D, NONE],
  ["CANCELCHECKOUT", "CancelCheckOutCustomer", 200, "CANCEL_CHECKOUT", null, NONE],
  ["GETPARTICULARCUSTOMERREADING", "getParticularCustomerReading", 200, "GET_PARTICULAR_CUSTOMER_READING", null, NONE],
  ["GETCUSTOMERREADING", "getCustomerReading", 200, "GET_CUSTOMER_READING", null, NONE],
  ["GETPARTICULARROOMREADING", "getParticularRoomReading", 200, "GET_PARTICULAR_ROOM_READING", null, NONE],
  ["BOOKINGTOCHECKIN", "bookingToCheckIn", 201, "BOOKING_TO_CHECKIN", D, NONE],
  ["BOOKINGTOCHECKIN", "bookingToCheckIn", 200, "BOOKING_TO_CHECKIN", D, NONE],
  ["INITIALIZECANCELBOOKING", "cancelBookingGet", 200, "INITIALIZE_CANCEL_BOOKING", null, ERR],
  ["GETROOMREADING", "getRoomReading", 200, "GET_ROOM_READING", null, ERR],
  ["ADDROOMREADING", "addRoomReading", 201, "ADD_ROOM_READING", D, NONE],
  ["ADDROOMREADING", "addRoomReading", 200, "ADD_ROOM_READING", D, NONE],
  ["RESET_EB_METER_READING_SAGA", "ResetReading", 200, "RESET_EB_METER_READING_REDUCER", "Reset Successfully", NONE],
  ["FINALSETTLEMENTADDROOMREADINGSAGA", "finalAddRoomReading", 201, "FINAL_SETTLEMENT_ADD_ROOM_READING", D, NONE],
  ["FINALSETTLEMENTADDROOMREADINGSAGA", "finalAddRoomReading", 200, "FINAL_SETTLEMENT_ADD_ROOM_READING", D, NONE],
  ["EDITHOSTELREADING", "editHostelReading", 201, "EDIT_HOSTEL_READING", D, NONE],
  ["EDITHOSTELREADING", "editHostelReading", 200, "EDIT_HOSTEL_READING", D, NONE],
  ["AVAILBALEBEDDETAILS", "availableBedDetailsForDate", 200, "AVAILABLE_BED", null, ERR],
  ["BOOKEDDETAILS", "bookedDetails", 200, "BOOKED_DETAILS", null, NONE],
  ["TENANT_SEARCH_LIST_SAGA", "tenantSearch", 200, "TENANT_SEARCH_LIST_REDUCER", null, NONE],
  ["DRAFT_TENANT_LIST_SAGA", "draftTenantSearch", 200, "DRAFT_TENANT_LIST_REDUCER", null, NONE],
  ["USERLIST", "userlist", 200, "USER_LIST", null, ERR],
  ["TENANT_LIST_SAGA", "TenantListGet", 200, "TENANT_LIST_REDUCER", null, NONE],
  ["DELETECUSTOMER", "deleteCustomer", 204, "DELETE_CUSTOMER", "Deleted successfully!", ERR],
  ["DELETEREADING", "deleteReading", 204, "DELETE_READING", "Deleted successfully!", NONE],
  ["DELETEREADING", "deleteReading", 200, "DELETE_READING", "Deleted successfully!", NONE],
  ["HOSTELLIST", "hostelList", 200, "HOSTEL_LIST", null, NONE],
  ["PARTICULAR_HOSTEL_DETAILS", "getParticularHostelList", 200, "HOSTEL_LIST_All", null, NONE],
  ["CREATEFLOOR", "createFloor", 201, "CREATE_FLOOR", "Created successfully!", NONE],
  ["CHECKOUTUSER", "checkOutUser", 200, "CHECKOUT_USER", null, ERR],
  ["CUSTOMERDETAILS", "CustomerDetails", 200, "CUSTOMER_DETAILS", null, ERR],
  ["DELETEWALKINCUSTOMER", "DeleteWalkInCustomer", 200, "DELETE_WALK_IN_CUSTOMER", "Deleted Successfully", NONE],
  ["CHECKOUTCUSTOMERLIST", "getCheckOutCustomer", 200, "CHECKOUT_CUSTOMER_LIST", null, NONE],
  ["ADDCHECKOUTCUSTOMER", "AddCheckOutCustomer", 201, "ADD_CHECKOUT_CUSTOMER", STR, NONE],
  ["DELETECHECKOUTCUSTOMER", "DeleteCheckOutCustomer", 200, "DELETE_CHECK_OUT_CUSTOMER", "Deleted Successfully", NONE],
  ["GETCONFIRMCHECKOUTCUSTOMER", "GetConfirmCheckOut", 200, "GET_CONFIRM_CHECK_OUT_CUSTOMER", null, NONE],
  ["EXPORTDETAILS", "exportDetails", 200, "EXPORT_DETAILS", null, ERR],
  ["EXPORTASSETSDETAILS", "exportDetails", 200, "EXPORT_ASSETS_DETAILS", null, ERR],
  ["EXPORTEBSDETAILS", "exportDetails", 200, "EXPORT_EB_DETAILS", null, ERR],
  ["EXPORTEXPENCESDETAILS", "exportDetails", 200, "EXPORT_EXPENSE_DETAILS", null, ERR],
  ["EXPORTCOMPLIANCEDETAILS", "exportDetails", 200, "EXPORT_COMPLIANCE_DETAILS", null, ERR],
  ["EXPORTBOOKINGDETAILS", "exportDetails", 200, "EXPORT_BOOKING_DETAILS", null, ERR],
  ["EXPORTWALKINGDETAILS", "exportDetails", 200, "EXPORT_WALKIN_DETAILS", null, ERR],
  ["EXPORTCHECKOUTDETAILS", "exportDetails", 200, "EXPORT_CHECKOUT_DETAILS", null, ERR],
  ["CUSTOMERADDCONTACT", "customerAddContact", 200, "CUSTOMER_ADD_CONTACT", "Created Successfully", NONE],
  ["CONTACTALLDETAILS", "customerAllContact", 200, "CUSTOMER_ALL_DETAILS", null, ERR],
  ["CONTACTDELETE", "deleteContact", 200, "DELETE_CONTACT", "Deleted successfully", ERR],
  ["ADVANCEGENERATE", "generateAdvance", 200, "GENERATE_ADVANCE", MSG, ERR],
  ["KYCVALIDATEOTPVERIFY", "KYCValidateOtpVerify", 200, "KYC_VALIDATE_OTP_VERIFY", MSG, NONE],
  ["KYCVERIFYINGNEW", "handleKycVerify", 200, "KYC_VERIFY_NEW", "KYC verified successfully", ERR],
  ["KYCCUSTOMERDETAILS", "handlegetCustomerDetailsKyc", 200, "KYC_CUSTOMER_DETAILS", null, ERR],
  ["CUSTOMIZE_TENANT_COLUMNS_SAGA", "tenantCustomizeData", 200, "CUSTOMIZE_TENANT_COLUMNS_REDUCER", "Updated successfully!", NONE],
  ["BACKTOCHECKIN", "backtoCheckin", 200, "BACK_TO_CHECKIN_USER", MSG, ERR],
  ["ALLFLOORLIST", "GetAllFloor", 200, "ALL_FLOOR_LIST", null, NONE],
  ["CONFIRMCHECKOUT", "conformCheckout", 200, "CONFORM_CHECKOUT", "Created successfully!", NONE],
  ["CHECKOUTPROFILEDETAILS", "checkoutDetailView", 200, "CHECKOUT_PROFILE_DETAILS", null, ERR],
  ["CUSTOMER_LIST_SAGA", "CustomerListGet", 200, "CUSTOMER_LIST_REDUCER", null, NONE],
  ["CREATE_RETAINER_SAGA", "CreateRetainerInvoice", 201, "CREATE_RETAINER_REDUCER", "Created Successfully", NONE],
  ["CREATE_RETAINER_SAGA", "CreateRetainerInvoice", 200, "CREATE_RETAINER_REDUCER", "Created Successfully", NONE],
];

describe.each(STANDARD_SAGAS)("%s (status %i)", (trigger, fn, status, reducer, toastMsg, otherStatus) => {
  const data = { message: "Done", rows: [1] };

  it("calls the API with the payload and puts the reducer action", async () => {
    api[fn].mockResolvedValue(res(status, data));
    const out = await run(trigger);
    expect(api[fn]).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: reducer, payload: { response: data, statusCode: status } }]);
  });

  it(toastMsg ? "shows the success toast" : "shows no toast", async () => {
    api[fn].mockResolvedValue(res(status, data));
    await run(trigger);
    if (toastMsg) {
      const expected = typeof toastMsg === "function" ? toastMsg(data) : toastMsg;
      expect(toast.success).toHaveBeenCalledWith(expected, expect.any(Object));
    } else {
      expect(toast.success).not.toHaveBeenCalled();
    }
    expect(toast.error).not.toHaveBeenCalled();
  });

  it(`unhandled status -> ${otherStatus === ERR ? "ERROR with the message" : "nothing"}`, async () => {
    api[fn].mockResolvedValue(res(299, data));
    const out = await run(trigger);
    expect(out).toStrictEqual(otherStatus === ERR ? [{ type: "ERROR", payload: "Done" }] : []);
    expect(toast.success).not.toHaveBeenCalled();
  });
});

// Every trigger (except HOSTELIDDETAILS, which has no try/catch) routes failures through handleApiError.
const ERROR_SAGAS = [
  ...new Map(STANDARD_SAGAS.map(([t, fn]) => [t, fn])).entries(),
  ["TENANTDOCUMENTUPLOADSAGA", "TenantUploadDocument"],
  ["CHECKIN", "CheckIn"],
  ["DIRECT_CHECK_IN_SAGA", "DirectCheckIn"],
  ["BOOKING_TO_CHECK_IN_SAGA", "BookingToCheckInV3"],
  ["ROOMCOUNT", "roomsCount"],
  ["HOSTELDETAILLIST", "hosteliddetail"],
  ["BILLPAYMENTHISTORY", "userBillPaymentHistory"],
  ["ROOMDETAILS", "roomsCount"],
  ["ADDUSER", "addUser"],
  ["ADDITIONAL_DETAILS_TENANT_SAGA", "CheckInTenantAdditional"],
  ["CREATECUSTOMERSAVEINFO", "customerSaveInfo"],
  ["ROOMFULL", "roomFullCheck"],
  ["DELETEFLOOR", "deleteFloor"],
  ["DELETEROOM", "deleteRoom"],
  ["AMENITESNAMES", "amnitiesnameList"],
  ["AMENITESHISTORY", "amenitieshistory"],
  ["AddUserAmnities", "amenitieAddUser"],
  ["BEDNUMBERDETAILS", "availableBedDetails"],
  ["KYCVALIDATE", "KYCValidate"],
  ["WALKINCUSTOMERLIST", "getWalkInCustomer"],
  ["ADDWALKINCUSTOMER", "AddWalkInCustomer"],
  ["AVAILABLECHECKOUTCUSTOMER", "AvailableCheckOutCustomer"],
  ["ADDCONFIRMCHECKOUTCUSTOMER", "AddConfirmCheckOut"],
  ["EDITCONFIRMCHECKOUTCUSTOMER", "EditConfirmCheckOut"],
  ["CONFIRMCHECKOUTDUECUSTOMER", "ConfirmCheckout_Due_Customer"],
  ["CUSTOMERREASSINBED", "customerReAssignBed"],
  ["UNASSIGNCUSTOMER", "CustomerUnAssign"],
  ["FINALSETTLEMENT", "GenerateDetails"],
  ["UPLOADDOCUMENT", "uploadDocument"],
  ["UPLOADOTHERDOCUMENT", "uploadDocument"],
];

describe.each(ERROR_SAGAS)("%s shared API error handling", (trigger, fn) => {
  it.each([
    ["401", () => apiError(401, "x"), UNAUTH],
    ["403", () => apiError(403, "x"), RESTRICTED],
    ["500", () => apiError(500, "x"), NETWORK],
    ["ERR_NETWORK", () => ({ code: "ERR_NETWORK" }), NETWORK],
  ])("%s -> global action", async (_label, makeError, expected) => {
    api[fn].mockRejectedValue(makeError());
    expect(await run(trigger)).toContainEqual(expected);
  });
});

// GlobalHostelId(response) -> SAVE_RESPONSE_HOSTEL as the first put.
const HOSTEL_SAGAS = [
  ["GETINITIALIZECHECKOUT", "getInitializeCheckout"],
  ["INITIALIZECANCELCHECKOUT", "cancelCheckoutInitialize"],
  ["GETPARTICULARCUSTOMERREADING", "getParticularCustomerReading"],
  ["GETCUSTOMERREADING", "getCustomerReading"],
  ["GETPARTICULARROOMREADING", "getParticularRoomReading"],
  ["INITIALIZECANCELBOOKING", "cancelBookingGet"],
  ["GETROOMREADING", "getRoomReading"],
  ["AVAILBALEBEDDETAILS", "availableBedDetailsForDate"],
  ["BOOKEDDETAILS", "bookedDetails"],
  ["TENANT_SEARCH_LIST_SAGA", "tenantSearch"],
  ["DRAFT_TENANT_LIST_SAGA", "draftTenantSearch"],
  ["USERLIST", "userlist"],
  ["TENANT_LIST_SAGA", "TenantListGet"],
  ["HOSTELLIST", "hostelList"],
  ["PARTICULAR_HOSTEL_DETAILS", "getParticularHostelList"],
  ["CUSTOMERDETAILS", "CustomerDetails"],
  ["BEDNUMBERDETAILS", "availableBedDetails"],
  ["CHECKOUTCUSTOMERLIST", "getCheckOutCustomer"],
  ["UNASSIGNCUSTOMER", "CustomerUnAssign"],
  ["CUSTOMIZE_TENANT_COLUMNS_SAGA", "tenantCustomizeData"],
  ["ALLFLOORLIST", "GetAllFloor"],
  ["CUSTOMER_LIST_SAGA", "CustomerListGet"],
];

describe.each(HOSTEL_SAGAS)("%s hostel id", (trigger, fn) => {
  it("saves the hostel id returned by the API first", async () => {
    api[fn].mockResolvedValue(res(200, { hostelId: 12 }));
    const out = await run(trigger);
    expect(out[0]).toStrictEqual({ type: "SAVE_RESPONSE_HOSTEL", payload: "12" });
  });
});

// refreshToken(response): refresh_token -> "token" cookie, status 206 -> "access-denied" cookie.
const REFRESH_SAGAS = [
  ["TENANTDOCUMENTUPLOADSAGA", "TenantUploadDocument"],
  ["EDITADVANCE", "editAdvanceAmount"],
  ["EDITBASICDETAILS", "editBasicDetails"],
  ["EDITAMOUNTDETAILS", "EditTenantAmount"],
  ["CANCELCHECKOUT", "CancelCheckOutCustomer"],
  ["GETPARTICULARCUSTOMERREADING", "getParticularCustomerReading"],
  ["GETCUSTOMERREADING", "getCustomerReading"],
  ["GETPARTICULARROOMREADING", "getParticularRoomReading"],
  ["BOOKINGTOCHECKIN", "bookingToCheckIn"],
  ["INITIALIZECANCELBOOKING", "cancelBookingGet"],
  ["GETROOMREADING", "getRoomReading"],
  ["ADDROOMREADING", "addRoomReading"],
  ["FINALSETTLEMENTADDROOMREADINGSAGA", "finalAddRoomReading"],
  ["EDITHOSTELREADING", "editHostelReading"],
  ["AVAILBALEBEDDETAILS", "availableBedDetailsForDate"],
  ["CHECKIN", "CheckIn"],
  ["DIRECT_CHECK_IN_SAGA", "DirectCheckIn"],
  ["USERLIST", "userlist"],
  ["DELETECUSTOMER", "deleteCustomer"],
  ["HOSTELLIST", "hostelList"],
  ["PARTICULAR_HOSTEL_DETAILS", "getParticularHostelList"],
  ["ROOMCOUNT", "roomsCount"],
  ["HOSTELDETAILLIST", "hosteliddetail"],
  ["BILLPAYMENTHISTORY", "userBillPaymentHistory"],
  ["CREATEFLOOR", "createFloor"],
  ["ROOMDETAILS", "roomsCount"],
  ["ADDUSER", "addUser"],
  ["ADDITIONAL_DETAILS_TENANT_SAGA", "CheckInTenantAdditional"],
  ["CREATECUSTOMERSAVEINFO", "customerSaveInfo"],
  ["ROOMFULL", "roomFullCheck"],
  ["CHECKOUTUSER", "checkOutUser"],
  ["DELETEFLOOR", "deleteFloor"],
  ["DELETEROOM", "deleteRoom"],
  ["CUSTOMERDETAILS", "CustomerDetails"],
  ["AMENITESNAMES", "amnitiesnameList"],
  ["AMENITESHISTORY", "amenitieshistory"],
  ["AddUserAmnities", "amenitieAddUser"],
  ["BEDNUMBERDETAILS", "availableBedDetails"],
  ["KYCVALIDATE", "KYCValidate"],
  ["KYCVALIDATEOTPVERIFY", "KYCValidateOtpVerify"],
  ["WALKINCUSTOMERLIST", "getWalkInCustomer"],
  ["ADDWALKINCUSTOMER", "AddWalkInCustomer"],
  ["DELETEWALKINCUSTOMER", "DeleteWalkInCustomer"],
  ["CHECKOUTCUSTOMERLIST", "getCheckOutCustomer"],
  ["ADDCHECKOUTCUSTOMER", "AddCheckOutCustomer"],
  ["DELETECHECKOUTCUSTOMER", "DeleteCheckOutCustomer"],
  ["AVAILABLECHECKOUTCUSTOMER", "AvailableCheckOutCustomer"],
  ["GETCONFIRMCHECKOUTCUSTOMER", "GetConfirmCheckOut"],
  ["ADDCONFIRMCHECKOUTCUSTOMER", "AddConfirmCheckOut"],
  ["EDITCONFIRMCHECKOUTCUSTOMER", "EditConfirmCheckOut"],
  ["EXPORTDETAILS", "exportDetails"],
  ["EXPORTASSETSDETAILS", "exportDetails"],
  ["EXPORTEBSDETAILS", "exportDetails"],
  ["EXPORTEXPENCESDETAILS", "exportDetails"],
  ["EXPORTCOMPLIANCEDETAILS", "exportDetails"],
  ["EXPORTBOOKINGDETAILS", "exportDetails"],
  ["EXPORTWALKINGDETAILS", "exportDetails"],
  ["EXPORTCHECKOUTDETAILS", "exportDetails"],
  ["CUSTOMERREASSINBED", "customerReAssignBed"],
  ["CONTACTALLDETAILS", "customerAllContact"],
  ["CONTACTDELETE", "deleteContact"],
  ["ADVANCEGENERATE", "generateAdvance"],
  ["UPLOADDOCUMENT", "uploadDocument"],
  ["UPLOADOTHERDOCUMENT", "uploadDocument"],
  ["HOSTELIDDETAILS", "hostelDetailsId"],
  ["KYCVERIFYINGNEW", "handleKycVerify"],
  ["CONFIRMCHECKOUTDUECUSTOMER", "ConfirmCheckout_Due_Customer"],
  ["UNASSIGNCUSTOMER", "CustomerUnAssign"],
  ["BACKTOCHECKIN", "backtoCheckin"],
  ["ALLFLOORLIST", "GetAllFloor"],
  ["FINALSETTLEMENT", "GenerateDetails"],
  ["CONFIRMCHECKOUT", "conformCheckout"],
  ["CHECKOUTPROFILEDETAILS", "checkoutDetailView"],
];

describe.each(REFRESH_SAGAS)("%s refresh token", (trigger, fn) => {
  it("stores a returned refresh_token in the token cookie", async () => {
    api[fn].mockResolvedValue(res(299, { refresh_token: "r1" }));
    await run(trigger);
    expect(cookieSet).toHaveBeenCalledWith("token", "r1", { path: "/" });
  });

  it("status 206 stores the access-denied cookie", async () => {
    api[fn].mockResolvedValue(res(206, {}));
    await run(trigger);
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
  });
});

const NO_REFRESH_SAGAS = [
  ["SAVE_DRAFT_SAGA", "SaveDraftTenant", 201],
  ["UPDATE_SAVE_DRAFT_SAGA", "UpdateSaveDraftTenant", 200],
  ["TENANT_LIST_SAGA", "TenantListGet", 200],
  ["BOOKING_TO_CHECK_IN_SAGA", "BookingToCheckInV3", 201],
  ["CREATE_RETAINER_SAGA", "CreateRetainerInvoice", 201],
];

describe.each(NO_REFRESH_SAGAS)("%s ignores refresh_token", (trigger, fn, status) => {
  it("never touches cookies", async () => {
    api[fn].mockResolvedValue(res(status, { refresh_token: "r1" }));
    await run(trigger);
    expect(cookieSet).not.toHaveBeenCalled();
  });
});

describe("KYCCUSTOMERDETAILS refresh token", () => {
  it("refreshes the token only on 200", async () => {
    api.handlegetCustomerDetailsKyc.mockResolvedValueOnce(res(200, { refresh_token: "r1" }));
    await run("KYCCUSTOMERDETAILS");
    expect(cookieSet).toHaveBeenCalledWith("token", "r1", { path: "/" });

    cookieSet.mockClear();
    api.handlegetCustomerDetailsKyc.mockResolvedValueOnce(res(201, { refresh_token: "r1" }));
    await run("KYCCUSTOMERDETAILS");
    expect(cookieSet).not.toHaveBeenCalled();
  });
});

// Catch blocks guarded by `if (error)`: any failure puts the error action with the server body.
// [trigger, api fn, error type, shows error toast]
const ALWAYS_ERROR_SAGAS = [
  ["EXPENSE_SETTLEMENT_PAYMENT_SAGA", "settlePaymentExpense", "EXPENSE_SETTLEMENT_ERROR", false],
  ["KYC_REMINDER_SAGA", "KYCReminder", "KEY_REMAINDER_ERROR", true],
  ["KYC_REMINDER_AGAIN_SAGA", "KYCReminderAgain", "KEY_REMAINDER_ERROR", true],
  ["JOB_UPDATE_SAGA", "UpdateJobDetails", "JOB_UPDATE_ERROR", true],
  ["REMOVE_RENT_REVISION_UPDATE_SAGA", "RemoveRentRevision", "RENT_REVISION_ERROR", true],
  ["SETTLEMENT_PAYMENT_SAGA", "settlePayment", "VENDOR_SETTLEMENT_ERROR", true],
  ["DELETE_TENANT_PROFILE_PICTURE_SAGA", "deleteTenantProfilePicture", "DELETE_TENANT_PROFILE_PICTURE_ERROR", true],
  ["BOOKINGTOCHECKIN", "bookingToCheckIn", "BED_AVAILABLE_ERROR_BOOKED", false],
  ["RESET_EB_METER_READING_SAGA", "ResetReading", "RESET_EB_METER_READING_ERROR", false],
  ["ADDITIONAL_DETAILS_TENANT_SAGA", "CheckInTenantAdditional", "ADDITIONAL_UPDATE_ERROR", true],
  ["DELETEFLOOR", "deleteFloor", "DELETE_FLOOR_ERROR", true],
  ["DELETEROOM", "deleteRoom", "DELETE_ROOM_ERROR", true],
  ["CREATE_RETAINER_SAGA", "CreateRetainerInvoice", "CREATE_RETAINER_ADD_ERROR", false],
  ["TENANT_SEARCH_LIST_SAGA", "tenantSearch", "MOBILENUMBER_ERROR", false],
  ["DRAFT_TENANT_LIST_SAGA", "draftTenantSearch", "NO_TENANT_DRAFT", false],
];

describe.each(ALWAYS_ERROR_SAGAS)("%s failure", (trigger, fn, errorType, showsToast) => {
  it(`400 -> ${errorType} with the server message`, async () => {
    api[fn].mockRejectedValue(apiError(400, "Server says no"));
    const out = await run(trigger);
    expect(out).toStrictEqual([{ type: errorType, payload: "Server says no" }]);
    if (showsToast) {
      expect(toast.error).toHaveBeenCalledWith("Server says no", expect.any(Object));
    } else {
      expect(toast.error).not.toHaveBeenCalled();
    }
  });

  it(`401 -> UN-AUTHORIZED and ${errorType}`, async () => {
    api[fn].mockRejectedValue(apiError(401, "Expired"));
    const out = await run(trigger);
    expect(out).toContainEqual(UNAUTH);
    expect(out).toContainEqual({ type: errorType, payload: "Expired" });
  });

  it("a network error still puts the error action, with an undefined payload", async () => {
    api[fn].mockRejectedValue({ code: "ERR_NETWORK" });
    const out = await run(trigger);
    expect(out).toContainEqual({ type: errorType, payload: undefined });
    if (showsToast) expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
  });
});

// Catch blocks that only react to code ERR_BAD_REQUEST with error.status === 400.
const BAD_REQUEST_SAGAS = [
  ["EDITADVANCE", "editAdvanceAmount", "EDIT_ADVANCE_ERROR"],
  ["EDITBASICDETAILS", "editBasicDetails", "ALREADY_MOBILE_BASIC_ERROR"],
  ["EDITAMOUNTDETAILS", "EditTenantAmount", "TENANT_UPDATE_ERROR"],
  ["CANCELCHECKOUT", "CancelCheckOutCustomer", "CANCEL_CHECKOUT_ERROR"],
  ["ADDROOMREADING", "addRoomReading", "ROOM_READING_ERROR"],
  ["FINALSETTLEMENTADDROOMREADINGSAGA", "finalAddRoomReading", "ROOM_READING_ERROR"],
  ["EDITHOSTELREADING", "editHostelReading", "ROOM_READING_ERROR"],
  ["CHECKIN", "CheckIn", "BED_AVAILABLE_ERROR"],
  ["BOOKING_TO_CHECK_IN_SAGA", "BookingToCheckInV3", "BOOKING_TO_CHECKIN_BED_AVAILABLE_ERROR"],
  ["ADDCHECKOUTCUSTOMER", "AddCheckOutCustomer", "ADD_CHECKOUT_CUSTOMER_LIST_ERROR"],
  ["CUSTOMERREASSINBED", "customerReAssignBed", "CHANGE_BED_ERROR"],
  ["FINALSETTLEMENT", "GenerateDetails", "FINAL_GENERATE_ERROR"],
  ["CONFIRMCHECKOUT", "conformCheckout", "CONFORM_CHECKOUT_ERROR"],
];

describe.each(BAD_REQUEST_SAGAS)("%s bad request", (trigger, fn, errorType) => {
  it(`ERR_BAD_REQUEST 400 -> ${errorType} with the server message`, async () => {
    api[fn].mockRejectedValue(badRequest(400, "Bed taken"));
    expect(await run(trigger)).toStrictEqual([{ type: errorType, payload: "Bed taken" }]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("ERR_BAD_REQUEST with another status puts nothing", async () => {
    api[fn].mockRejectedValue(badRequest(404, "Missing"));
    expect(await run(trigger)).toStrictEqual([]);
  });

  it("a 400 without the ERR_BAD_REQUEST code puts nothing", async () => {
    api[fn].mockRejectedValue(apiError(400, "Bed taken"));
    expect(await run(trigger)).toStrictEqual([]);
  });
});

describe.each([
  ["SAVE_DRAFT_SAGA", "SaveDraftTenant"],
  ["UPDATE_SAVE_DRAFT_SAGA", "UpdateSaveDraftTenant"],
])("%s (Add Tenant draft) failures", (trigger, fn) => {
  it("email conflict -> EMAIL_ERROR only", async () => {
    api[fn].mockRejectedValue(badRequest(400, { emailStatus: "Email exists", mobileStatus: "" }));
    expect(await run(trigger)).toStrictEqual([{ type: "EMAIL_ERROR", payload: "Email exists" }]);
  });

  it("mobile conflict -> PHONE_ERROR only", async () => {
    api[fn].mockRejectedValue(badRequest(400, { emailStatus: "", mobileStatus: "Phone exists" }));
    expect(await run(trigger)).toStrictEqual([{ type: "PHONE_ERROR", payload: "Phone exists" }]);
  });

  it("400 with empty email/mobile status -> TENANT_DRAFT_ERROR with the message", async () => {
    api[fn].mockRejectedValue(badRequest(400, { emailStatus: "", mobileStatus: "", message: "Invalid" }));
    expect(await run(trigger)).toStrictEqual([{ type: "TENANT_DRAFT_ERROR", payload: "Invalid" }]);
  });

  it("400 with a string body also puts EMAIL_ERROR(undefined) before TENANT_DRAFT_ERROR", async () => {
    api[fn].mockRejectedValue(badRequest(400, "Bad input"));
    expect(await run(trigger)).toStrictEqual([
      { type: "EMAIL_ERROR", payload: undefined },
      { type: "TENANT_DRAFT_ERROR", payload: "Bad input" },
    ]);
  });

  it("409 also puts EMAIL_ERROR(undefined) before TENANT_DRAFT_ERROR", async () => {
    api[fn].mockRejectedValue(badRequest(409, { message: "Duplicate" }));
    expect(await run(trigger)).toStrictEqual([
      { type: "EMAIL_ERROR", payload: undefined },
      { type: "TENANT_DRAFT_ERROR", payload: "Duplicate" },
    ]);
  });

  it("a client error without a message uses the default text", async () => {
    api[fn].mockRejectedValue({ response: { status: 422, data: {} } });
    expect(await run(trigger)).toStrictEqual([
      { type: "TENANT_DRAFT_ERROR", payload: "Could not save the details. Please try again." },
    ]);
  });

  it.each([
    ["401", apiError(401, "x"), UNAUTH],
    ["403", apiError(403, "x"), RESTRICTED],
    ["500", apiError(500, "x"), NETWORK],
    ["ERR_NETWORK", { code: "ERR_NETWORK" }, NETWORK],
  ])("%s -> only the global action (no TENANT_DRAFT_ERROR)", async (_label, error, expected) => {
    api[fn].mockRejectedValue(error);
    expect(await run(trigger)).toStrictEqual([expected]);
  });
});

describe("TENANTDOCUMENTUPLOADSAGA", () => {
  const trigger = "TENANTDOCUMENTUPLOADSAGA";

  it("201 -> TENANT_DOCUMENT_UPLOAD with response.message and a toast of response.data", async () => {
    api.TenantUploadDocument.mockResolvedValue(res(201, "Uploaded", { message: "msg" }));
    const out = await run(trigger);
    expect(api.TenantUploadDocument).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "TENANT_DOCUMENT_UPLOAD", payload: { response: "msg", statusCode: 201 } }]);
    expect(toast.success).toHaveBeenCalledWith("Uploaded", expect.any(Object));
  });

  it("other status puts nothing", async () => {
    api.TenantUploadDocument.mockResolvedValue(res(200, "x"));
    expect(await run(trigger)).toStrictEqual([]);
  });

  it("error with a status -> TENANT_DOCUMENT_UPLOAD_ERROR and an error toast", async () => {
    api.TenantUploadDocument.mockRejectedValue(apiError(400, "Too big"));
    expect(await run(trigger)).toStrictEqual([{ type: "TENANT_DOCUMENT_UPLOAD_ERROR", payload: "Too big" }]);
    expect(toast.error).toHaveBeenCalledWith("Too big", expect.any(Object));
  });

  it("error without a top-level status puts nothing", async () => {
    api.TenantUploadDocument.mockRejectedValue({ response: { status: 400, data: "Too big" } });
    expect(await run(trigger)).toStrictEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe("CHECKIN", () => {
  it("201 -> CHECK_IN with response.message and a toast of response.data", async () => {
    api.CheckIn.mockResolvedValue(res(201, "Checked in", { message: "m" }));
    const out = await run("CHECKIN");
    expect(api.CheckIn).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "CHECK_IN", payload: { response: "m", statusCode: 201 } }]);
    expect(toast.success).toHaveBeenCalledWith("Checked in", expect.any(Object));
  });

  it("other status puts nothing", async () => {
    api.CheckIn.mockResolvedValue(res(200, "x"));
    expect(await run("CHECKIN")).toStrictEqual([]);
  });
});

describe("DIRECT_CHECK_IN_SAGA (Add Tenant check-in)", () => {
  const trigger = "DIRECT_CHECK_IN_SAGA";

  it("201 -> DIRECT_CHECK_IN_REDUCER with response.message and no toast", async () => {
    api.DirectCheckIn.mockResolvedValue(res(201, "ok", { message: "m" }));
    const out = await run(trigger);
    expect(api.DirectCheckIn).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "DIRECT_CHECK_IN_REDUCER", payload: { response: "m", statusCode: 201 } }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("a real axios response (no .message) puts response: undefined", async () => {
    api.DirectCheckIn.mockResolvedValue(res(201, { customerId: 3 }));
    const out = await run(trigger);
    expect(out).toStrictEqual([
      { type: "DIRECT_CHECK_IN_REDUCER", payload: { response: undefined, statusCode: 201 } },
    ]);
  });

  it("other status puts nothing", async () => {
    api.DirectCheckIn.mockResolvedValue(res(200, "x"));
    expect(await run(trigger)).toStrictEqual([]);
  });

  it.each([400, 404, 409, 422])("client error %i -> BED_AVAILABLE_ERROR with the server body", async (status) => {
    api.DirectCheckIn.mockRejectedValue(badRequest(status, "Bed occupied"));
    expect(await run(trigger)).toStrictEqual([{ type: "BED_AVAILABLE_ERROR", payload: "Bed occupied" }]);
  });

  it("client error without a body uses the fallback message", async () => {
    api.DirectCheckIn.mockRejectedValue(badRequest(409, ""));
    expect(await run(trigger)).toStrictEqual([
      { type: "BED_AVAILABLE_ERROR", payload: "Check-in failed. Please try again." },
    ]);
  });

  it.each([
    ["401", apiError(401, "x"), UNAUTH],
    ["403", apiError(403, "x"), RESTRICTED],
    ["500", apiError(500, "x"), NETWORK],
    ["ERR_NETWORK", { code: "ERR_NETWORK" }, NETWORK],
  ])("%s -> only the global action", async (_label, error, expected) => {
    api.DirectCheckIn.mockRejectedValue(error);
    expect(await run(trigger)).toStrictEqual([expected]);
  });
});

describe("BOOKING_TO_CHECK_IN_SAGA", () => {
  it("201 -> BOOKING_TO_CHECK_IN_REDUCER with only the status code and a toast", async () => {
    api.BookingToCheckInV3.mockResolvedValue(res(201, "Moved"));
    const out = await run("BOOKING_TO_CHECK_IN_SAGA");
    expect(api.BookingToCheckInV3).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "BOOKING_TO_CHECK_IN_REDUCER", payload: { statusCode: 201 } }]);
    expect(toast.success).toHaveBeenCalledWith("Moved", expect.any(Object));
  });

  it("other status puts nothing", async () => {
    api.BookingToCheckInV3.mockResolvedValue(res(200, "x"));
    expect(await run("BOOKING_TO_CHECK_IN_SAGA")).toStrictEqual([]);
  });
});

describe("ADDITIONAL_DETAILS_TENANT_SAGA", () => {
  it("201 -> ADDITIONAL_DETAILS_TENANT_REDUCER with the customerId and no toast", async () => {
    api.CheckInTenantAdditional.mockResolvedValue(res(201, { customerId: 3 }));
    const out = await run("ADDITIONAL_DETAILS_TENANT_SAGA");
    expect(api.CheckInTenantAdditional).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([
      { type: "ADDITIONAL_DETAILS_TENANT_REDUCER", payload: { response: 3, statusCode: 201 } },
    ]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("other status puts nothing", async () => {
    api.CheckInTenantAdditional.mockResolvedValue(res(200, { customerId: 3 }));
    expect(await run("ADDITIONAL_DETAILS_TENANT_SAGA")).toStrictEqual([]);
  });
});

describe("ADDUSER", () => {
  const trigger = "ADDUSER";

  it("201 -> ADD_USER with the customerId and a toast of response.data", async () => {
    const data = { customerId: 3 };
    api.addUser.mockResolvedValue(res(201, data));
    const out = await run(trigger);
    expect(api.addUser).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "ADD_USER", payload: { response: 3, statusCode: 201 } }]);
    expect(toast.success).toHaveBeenCalledWith(data, expect.any(Object));
  });

  it("other status puts nothing", async () => {
    api.addUser.mockResolvedValue(res(200, {}));
    expect(await run(trigger)).toStrictEqual([]);
  });

  it("bad request with emailStatus -> EMAIL_ERROR", async () => {
    api.addUser.mockRejectedValue(badRequest(400, { emailStatus: "Email exists", mobileStatus: "" }));
    expect(await run(trigger)).toStrictEqual([{ type: "EMAIL_ERROR", payload: "Email exists" }]);
  });

  it("bad request with only mobileStatus -> PHONE_ERROR", async () => {
    api.addUser.mockRejectedValue(badRequest(400, { emailStatus: "", mobileStatus: "Phone exists" }));
    expect(await run(trigger)).toStrictEqual([{ type: "PHONE_ERROR", payload: "Phone exists" }]);
  });

  it("bad request with both statuses empty puts nothing", async () => {
    api.addUser.mockRejectedValue(badRequest(400, { emailStatus: "", mobileStatus: "" }));
    expect(await run(trigger)).toStrictEqual([]);
  });
});

describe("CREATECUSTOMERSAVEINFO", () => {
  const trigger = "CREATECUSTOMERSAVEINFO";

  it("201 -> CREATE_CUSTOMER_SAVE_INFO with response.message and a toast of response.data", async () => {
    api.customerSaveInfo.mockResolvedValue(res(201, "Saved", { message: "m" }));
    const out = await run(trigger);
    expect(api.customerSaveInfo).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "CREATE_CUSTOMER_SAVE_INFO", payload: { response: "m", statusCode: 201 } }]);
    expect(toast.success).toHaveBeenCalledWith("Saved", expect.any(Object));
  });

  it("other status puts nothing", async () => {
    api.customerSaveInfo.mockResolvedValue(res(200, "x"));
    expect(await run(trigger)).toStrictEqual([]);
  });

  it("bad request with emailStatus -> EMAIL_ERROR", async () => {
    api.customerSaveInfo.mockRejectedValue(badRequest(400, { emailStatus: "Email exists" }));
    expect(await run(trigger)).toStrictEqual([{ type: "EMAIL_ERROR", payload: "Email exists" }]);
  });

  it("bad request with mobileStatus -> PHONE_ERROR", async () => {
    api.customerSaveInfo.mockRejectedValue(badRequest(400, { emailStatus: "", mobileStatus: "Phone exists" }));
    expect(await run(trigger)).toStrictEqual([{ type: "PHONE_ERROR", payload: "Phone exists" }]);
  });

  it("bad request with both statuses empty puts nothing", async () => {
    api.customerSaveInfo.mockRejectedValue(badRequest(400, { emailStatus: "", mobileStatus: "" }));
    expect(await run(trigger)).toStrictEqual([]);
  });

  it("bad request without mobileStatus puts PHONE_ERROR(undefined)", async () => {
    api.customerSaveInfo.mockRejectedValue(badRequest(400, {}));
    expect(await run(trigger)).toStrictEqual([{ type: "PHONE_ERROR", payload: undefined }]);
  });
});

describe("BOOKEDDETAILS failure", () => {
  it.each([
    ["top-level status", apiError(400, "No bed")],
    ["response status only", { response: { status: 400, data: "No bed" } }],
  ])("400 (%s) -> ERROR_INITIALIZE_BED and resets BOOKED_DETAILS", async (_label, error) => {
    api.bookedDetails.mockRejectedValue(error);
    expect(await run("BOOKEDDETAILS")).toStrictEqual([
      { type: "ERROR_INITIALIZE_BED", payload: "No bed" },
      { type: "BOOKED_DETAILS", payload: { response: "", statusCode: 0 } },
    ]);
  });

  it("404 puts nothing", async () => {
    api.bookedDetails.mockRejectedValue(apiError(404, "x"));
    expect(await run("BOOKEDDETAILS")).toStrictEqual([]);
  });
});

describe("TENANT_SEARCH_LIST_SAGA / DRAFT_TENANT_LIST_SAGA ordering", () => {
  it("puts the error action before the global one", async () => {
    api.tenantSearch.mockRejectedValue(apiError(401, "x"));
    expect(await run("TENANT_SEARCH_LIST_SAGA")).toStrictEqual([{ type: "MOBILENUMBER_ERROR", payload: "x" }, UNAUTH]);
    api.draftTenantSearch.mockRejectedValue(apiError(401, "x"));
    expect(await run("DRAFT_TENANT_LIST_SAGA")).toStrictEqual([{ type: "NO_TENANT_DRAFT", payload: "x" }, UNAUTH]);
  });
});

describe("USERLIST 201", () => {
  it("201 -> NO_USER_LIST with hostelData", async () => {
    api.userlist.mockResolvedValue(res(201, { hostelData: [{ id: 1 }] }));
    expect(await run("USERLIST")).toStrictEqual([
      { type: "NO_USER_LIST", payload: { response: [{ id: 1 }], statusCode: 201 } },
    ]);
  });

  it("201 without hostelData falls back to []", async () => {
    api.userlist.mockResolvedValue(res(201, {}));
    expect(await run("USERLIST")).toStrictEqual([{ type: "NO_USER_LIST", payload: { response: [], statusCode: 201 } }]);
  });
});

describe("DELETECUSTOMER 201", () => {
  it("shows the bed-assigned error toast and puts nothing", async () => {
    api.deleteCustomer.mockResolvedValue(res(201, {}));
    expect(await run("DELETECUSTOMER")).toStrictEqual([]);
    expect(toast.error).toHaveBeenCalledWith("Cannot delete, bed already assigned.", expect.any(Object));
  });
});

describe("DELETEREADING failure", () => {
  it("ERR_BAD_REQUEST 400 -> DELETE_READING_ERROR and an error toast", async () => {
    api.deleteReading.mockRejectedValue(badRequest(400, "Locked"));
    expect(await run("DELETEREADING")).toStrictEqual([{ type: "DELETE_READING_ERROR", payload: "Locked" }]);
    expect(toast.error).toHaveBeenCalledWith("Locked", expect.any(Object));
  });

  it("ERR_BAD_REQUEST 403 -> ACCESS_RESTRICTION_ERROR then DELETE_READING_ERROR", async () => {
    api.deleteReading.mockRejectedValue(badRequest(403, "No access"));
    expect(await run("DELETEREADING")).toStrictEqual([
      RESTRICTED,
      { type: "DELETE_READING_ERROR", payload: "No access" },
    ]);
    expect(toast.error).toHaveBeenCalledWith("No access", expect.any(Object));
  });

  it("ERR_BAD_REQUEST 404 puts nothing", async () => {
    api.deleteReading.mockRejectedValue(badRequest(404, "x"));
    expect(await run("DELETEREADING")).toStrictEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe.each([
  ["HOSTELLIST", "hostelList", "NO_HOSTEL"],
  ["PARTICULAR_HOSTEL_DETAILS", "getParticularHostelList", "NO_HOSTEL_DETAILS"],
])("%s 201", (trigger, fn, type) => {
  it(`201 -> ${type}`, async () => {
    api[fn].mockResolvedValue(res(201, {}));
    expect(await run(trigger)).toStrictEqual([{ type, payload: { statusCode: 201 } }]);
  });
});

describe("ROOMCOUNT", () => {
  it("200 -> ROOM_COUNT with responseData", async () => {
    api.roomsCount.mockResolvedValue(res(200, { responseData: [1, 2] }));
    const out = await run("ROOMCOUNT");
    expect(api.roomsCount).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "ROOM_COUNT", payload: { response: [1, 2], statusCode: 200 } }]);
  });

  it("201 -> NO_ROOMS with the message and the requested floor id", async () => {
    api.roomsCount.mockResolvedValue(res(201, { message: "No rooms" }));
    expect(await run("ROOMCOUNT")).toStrictEqual([
      { type: "NO_ROOMS", payload: { response: "No rooms", floor_Id: 2, statusCode: 201 } },
    ]);
  });

  it("other status puts nothing", async () => {
    api.roomsCount.mockResolvedValue(res(299, {}));
    expect(await run("ROOMCOUNT")).toStrictEqual([]);
  });
});

describe("ROOMDETAILS", () => {
  it("200 -> ROOM_DETAILS with responseData and a top-level statusCode", async () => {
    api.roomsCount.mockResolvedValue(res(200, { responseData: [1] }));
    const out = await run("ROOMDETAILS");
    expect(api.roomsCount).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "ROOM_DETAILS", payload: [1], statusCode: 200 }]);
  });

  it("other status -> ERROR", async () => {
    api.roomsCount.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("ROOMDETAILS")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("HOSTELDETAILLIST", () => {
  it("200 -> HOSTEL_DETAIL_LIST with hostel_data", async () => {
    api.hosteliddetail.mockResolvedValue(res(200, { hostel_data: [{ id: 1 }] }));
    const out = await run("HOSTELDETAILLIST");
    expect(api.hosteliddetail).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "HOSTEL_DETAIL_LIST", payload: [{ id: 1 }], statusCode: 200 }]);
  });

  it("other status -> ERROR", async () => {
    api.hosteliddetail.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("HOSTELDETAILLIST")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("BILLPAYMENTHISTORY", () => {
  it("calls the API without arguments; 200 -> BILL_PAYMENT_HISTORY", async () => {
    api.userBillPaymentHistory.mockResolvedValue(res(200, [{ id: 1 }]));
    const out = await run("BILLPAYMENTHISTORY");
    expect(api.userBillPaymentHistory).toHaveBeenCalledWith();
    expect(out).toStrictEqual([{ type: "BILL_PAYMENT_HISTORY", payload: [{ id: 1 }], statusCode: 200 }]);
  });

  it("other status -> ERROR", async () => {
    api.userBillPaymentHistory.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("BILLPAYMENTHISTORY")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("CREATEFLOOR conflicts", () => {
  it("202 -> ALREADY_FLOOR_ERROR with the message", async () => {
    api.createFloor.mockResolvedValue(res(202, { message: "Floor exists" }));
    expect(await run("CREATEFLOOR")).toStrictEqual([{ type: "ALREADY_FLOOR_ERROR", payload: "Floor exists" }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("ERR_BAD_REQUEST 409 -> ALREADY_FLOOR_ERROR with the server body", async () => {
    api.createFloor.mockRejectedValue(badRequest(409, "Floor exists"));
    expect(await run("CREATEFLOOR")).toStrictEqual([{ type: "ALREADY_FLOOR_ERROR", payload: "Floor exists" }]);
  });

  it("ERR_BAD_REQUEST 400 puts nothing", async () => {
    api.createFloor.mockRejectedValue(badRequest(400, "x"));
    expect(await run("CREATEFLOOR")).toStrictEqual([]);
  });
});

describe("ROOMFULL", () => {
  it("200 with a non-empty array -> ROOM_FULL with data.data (undefined for an array)", async () => {
    api.roomFullCheck.mockResolvedValue(res(200, [{ id: 1 }]));
    const out = await run("ROOMFULL");
    expect(api.roomFullCheck).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "ROOM_FULL", payload: undefined, statusCode: 200 }]);
  });

  it("200 with an object body (no length) -> ERROR", async () => {
    api.roomFullCheck.mockResolvedValue(res(200, { data: [1], message: "m" }));
    expect(await run("ROOMFULL")).toStrictEqual([{ type: "ERROR", payload: "m" }]);
  });
});

describe("CHECKOUTUSER", () => {
  it("200 opens the success Swal", async () => {
    api.checkOutUser.mockResolvedValue(res(200, {}));
    await run("CHECKOUTUSER");
    expect(Swal.fire).toHaveBeenCalledWith({ icon: "success", text: "User Check Out Successfully" });
  });

  it("other status does not open Swal", async () => {
    api.checkOutUser.mockResolvedValue(res(299, {}));
    await run("CHECKOUTUSER");
    expect(Swal.fire).not.toHaveBeenCalled();
  });
});

describe.each([
  ["DELETEFLOOR", "deleteFloor", "DELETE_FLOOR"],
  ["DELETEROOM", "deleteRoom", "DELETE_ROOM"],
])("%s success", (trigger, fn, type) => {
  it(`200 -> ${type} with the message and a toast`, async () => {
    api[fn].mockResolvedValue(res(200, { message: "Gone" }));
    const out = await run(trigger);
    expect(api[fn]).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type, payload: { message: "Gone", statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Deleted successfully!", expect.any(Object));
  });

  it("other status puts nothing", async () => {
    api[fn].mockResolvedValue(res(299, {}));
    expect(await run(trigger)).toStrictEqual([]);
  });
});

describe("AMENITESNAMES", () => {
  it("calls the API without arguments; 200 -> AMNITIES_NAME", async () => {
    api.amnitiesnameList.mockResolvedValue(res(200, [{ id: 1 }]));
    const out = await run("AMENITESNAMES");
    expect(api.amnitiesnameList).toHaveBeenCalledWith();
    expect(out).toStrictEqual([{ type: "AMNITIES_NAME", payload: [{ id: 1 }], statusCode: 200 }]);
  });

  it("other status puts nothing", async () => {
    api.amnitiesnameList.mockResolvedValue(res(299, {}));
    expect(await run("AMENITESNAMES")).toStrictEqual([]);
  });
});

describe("AMENITESHISTORY", () => {
  it("200 -> AMENITIES_HISTORY with data.data", async () => {
    api.amenitieshistory.mockResolvedValue(res(200, { data: [1] }));
    const out = await run("AMENITESHISTORY");
    expect(api.amenitieshistory).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "AMENITIES_HISTORY", payload: { response: [1], statusCode: 200 } }]);
  });

  it("other status -> ERROR", async () => {
    api.amenitieshistory.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("AMENITESHISTORY")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("AddUserAmnities", () => {
  it("200 -> ADD_USER_AMENITIES and a success toast", async () => {
    api.amenitieAddUser.mockResolvedValue(res(200, { message: "Added" }));
    const out = await run("AddUserAmnities");
    expect(api.amenitieAddUser).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "ADD_USER_AMENITIES", payload: { message: "Added", statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Added", expect.any(Object));
  });

  it("201 -> error toast only", async () => {
    api.amenitieAddUser.mockResolvedValue(res(201, { message: "Already added" }));
    expect(await run("AddUserAmnities")).toStrictEqual([]);
    expect(toast.error).toHaveBeenCalledWith("Already added", expect.any(Object));
  });

  it("other status -> ERROR", async () => {
    api.amenitieAddUser.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("AddUserAmnities")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("BEDNUMBERDETAILS", () => {
  it("200 -> BED_NUMBER_DETAILS with the body", async () => {
    api.availableBedDetails.mockResolvedValue(res(200, { beds: [1] }));
    const out = await run("BEDNUMBERDETAILS");
    expect(api.availableBedDetails).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "BED_NUMBER_DETAILS", payload: { beds: [1] }, statusCode: 200 }]);
  });

  it("other status -> ERROR", async () => {
    api.availableBedDetails.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("BEDNUMBERDETAILS")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("KYCVALIDATE", () => {
  it("200 -> KYC_VALIDATE with the ref id and a toast of the result message", async () => {
    api.KYCValidate.mockResolvedValue(res(200, { result: { ref_id: "R1", message: "OTP sent" } }));
    const out = await run("KYCVALIDATE");
    expect(api.KYCValidate).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "KYC_VALIDATE", payload: { response: "R1", statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("OTP sent", expect.any(Object));
  });

  it("201 -> invalid Aadhaar error toast only", async () => {
    api.KYCValidate.mockResolvedValue(res(201, {}));
    expect(await run("KYCVALIDATE")).toStrictEqual([]);
    expect(toast.error).toHaveBeenCalledWith("Enter valid Aadhaar No.", expect.any(Object));
  });
});

describe("KYCVALIDATEOTPVERIFY 201", () => {
  it("201 -> ERROR and an error toast", async () => {
    api.KYCValidateOtpVerify.mockResolvedValue(res(201, { message: "Wrong OTP" }));
    expect(await run("KYCVALIDATEOTPVERIFY")).toStrictEqual([{ type: "ERROR", payload: "Wrong OTP" }]);
    expect(toast.error).toHaveBeenCalledWith("Wrong OTP", expect.any(Object));
  });
});

describe("KYCVERIFYINGNEW", () => {
  it("toasts the result message when present", async () => {
    api.handleKycVerify.mockResolvedValue(res(200, { result: { message: "Verified" } }));
    await run("KYCVERIFYINGNEW");
    expect(toast.success).toHaveBeenCalledWith("Verified", expect.any(Object));
  });

  it("other status without a message -> ERROR with the default text", async () => {
    api.handleKycVerify.mockResolvedValue(res(299, {}));
    expect(await run("KYCVERIFYINGNEW")).toStrictEqual([{ type: "ERROR", payload: "KYC verification failed" }]);
  });
});

describe("KYCCUSTOMERDETAILS 201", () => {
  it("201 -> KYC_NOT_ADDED", async () => {
    api.handlegetCustomerDetailsKyc.mockResolvedValue(res(201, { kyc: false }));
    expect(await run("KYCCUSTOMERDETAILS")).toStrictEqual([
      { type: "KYC_NOT_ADDED", payload: { response: { kyc: false }, statusCode: 201 } },
    ]);
  });
});

describe("WALKINCUSTOMERLIST", () => {
  it("200 -> WALK_IN_CUSTOMER_LIST with data.data", async () => {
    api.getWalkInCustomer.mockResolvedValue(res(200, { data: [1] }));
    const out = await run("WALKINCUSTOMERLIST");
    expect(api.getWalkInCustomer).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "WALK_IN_CUSTOMER_LIST", payload: { response: [1], statusCode: 200 } }]);
  });

  it("201 -> WALK_IN_CUSTOMER_LIST_ERROR", async () => {
    api.getWalkInCustomer.mockResolvedValue(res(201, {}));
    expect(await run("WALKINCUSTOMERLIST")).toStrictEqual([
      { type: "WALK_IN_CUSTOMER_LIST_ERROR", payload: { statusCode: 201 } },
    ]);
  });

  it("other status puts nothing", async () => {
    api.getWalkInCustomer.mockResolvedValue(res(299, {}));
    expect(await run("WALKINCUSTOMERLIST")).toStrictEqual([]);
  });
});

describe("ADDWALKINCUSTOMER", () => {
  const trigger = "ADDWALKINCUSTOMER";

  it("200 -> ADD_WALK_IN_CUSTOMER and a toast of the message", async () => {
    api.AddWalkInCustomer.mockResolvedValue(res(200, { message: "Added" }));
    const out = await run(trigger);
    expect(api.AddWalkInCustomer).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([
      { type: "ADD_WALK_IN_CUSTOMER", payload: { response: { message: "Added" }, statusCode: 200 } },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Added", expect.any(Object));
  });

  it("reads statusCode/message from the top level of an unwrapped response", async () => {
    api.AddWalkInCustomer.mockResolvedValue({ statusCode: 200, message: "Added" });
    const out = await run(trigger);
    expect(out).toStrictEqual([
      { type: "ADD_WALK_IN_CUSTOMER", payload: { response: { statusCode: 200, message: "Added" }, statusCode: 200 } },
    ]);
  });

  it("201 -> ALREADY_EXIST_ERROR with the message", async () => {
    api.AddWalkInCustomer.mockResolvedValue(res(201, { message: "Exists" }));
    expect(await run(trigger)).toStrictEqual([{ type: "ALREADY_EXIST_ERROR", payload: "Exists" }]);
  });

  it("any other status with a message -> ALREADY_EXIST_ERROR", async () => {
    api.AddWalkInCustomer.mockResolvedValue(res(299, { message: "Odd" }));
    expect(await run(trigger)).toStrictEqual([{ type: "ALREADY_EXIST_ERROR", payload: "Odd" }]);
  });

  it("other status without a message puts nothing", async () => {
    api.AddWalkInCustomer.mockResolvedValue(res(299, {}));
    expect(await run(trigger)).toStrictEqual([]);
  });
});

describe("CHECKOUTCUSTOMERLIST 201", () => {
  it("201 -> CHECKOUT_CUSTOMER_LIST_ERROR", async () => {
    api.getCheckOutCustomer.mockResolvedValue(res(201, {}));
    expect(await run("CHECKOUTCUSTOMERLIST")).toStrictEqual([
      { type: "CHECKOUT_CUSTOMER_LIST_ERROR", payload: { statusCode: 201 } },
    ]);
  });
});

describe("AVAILABLECHECKOUTCUSTOMER", () => {
  it("200 -> AVAILABLE_CHECK_OUT_CUSTOMER with user_list and no status code", async () => {
    api.AvailableCheckOutCustomer.mockResolvedValue(res(200, { user_list: [1] }));
    const out = await run("AVAILABLECHECKOUTCUSTOMER");
    expect(api.AvailableCheckOutCustomer).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "AVAILABLE_CHECK_OUT_CUSTOMER", payload: { response: [1] } }]);
  });

  it("other status puts nothing", async () => {
    api.AvailableCheckOutCustomer.mockResolvedValue(res(299, {}));
    expect(await run("AVAILABLECHECKOUTCUSTOMER")).toStrictEqual([]);
  });
});

describe.each([
  ["ADDCONFIRMCHECKOUTCUSTOMER", "AddConfirmCheckOut", "ADD_CONFIRM_CHECK_OUT_CUSTOMER", "ADD_CONFIRM_CHECKOUT_CUSTOMER_ERROR"],
  ["EDITCONFIRMCHECKOUTCUSTOMER", "EditConfirmCheckOut", "EDIT_CONFIRM_CHECK_OUT_CUSTOMER", "EDIT_CONFIRM_CHECKOUT_CUSTOMER_ERROR"],
])("%s", (trigger, fn, okType, errType) => {
  it(`200 -> ${okType} and a toast of the message`, async () => {
    api[fn].mockResolvedValue(res(200, { message: "Checked out" }));
    const out = await run(trigger);
    expect(api[fn]).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: okType, payload: { statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Checked out", expect.any(Object));
  });

  it(`201 -> ${errType} with the message`, async () => {
    api[fn].mockResolvedValue(res(201, { message: "Dues pending" }));
    expect(await run(trigger)).toStrictEqual([{ type: errType, payload: "Dues pending" }]);
  });

  it("other status puts nothing", async () => {
    api[fn].mockResolvedValue(res(299, {}));
    expect(await run(trigger)).toStrictEqual([]);
  });
});

describe("CONFIRMCHECKOUTDUECUSTOMER", () => {
  it("200 -> CONFIRM_CHECKOUT_DUE_CUSTOMER and a toast", async () => {
    api.ConfirmCheckout_Due_Customer.mockResolvedValue(res(200, {}));
    const out = await run("CONFIRMCHECKOUTDUECUSTOMER");
    expect(api.ConfirmCheckout_Due_Customer).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "CONFIRM_CHECKOUT_DUE_CUSTOMER", payload: { statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Checkouted successfully!", expect.any(Object));
  });

  it("201 -> DUE_ERROR with the message", async () => {
    api.ConfirmCheckout_Due_Customer.mockResolvedValue(res(201, { message: "Dues" }));
    expect(await run("CONFIRMCHECKOUTDUECUSTOMER")).toStrictEqual([{ type: "DUE_ERROR", payload: "Dues" }]);
  });
});

describe("CUSTOMERREASSINBED", () => {
  it("calls the API with hostelId, customerId and datum; 200 -> REASSIGN_BED and a toast", async () => {
    api.customerReAssignBed.mockResolvedValue(res(200, "Bed changed"));
    const out = await run("CUSTOMERREASSINBED");
    expect(api.customerReAssignBed).toHaveBeenCalledWith(7, 3, { bed: 1 });
    expect(out).toStrictEqual([{ type: "REASSIGN_BED", payload: { response: "Bed changed", statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Bed changed", expect.any(Object));
  });

  it("other status -> ERROR with response.message", async () => {
    api.customerReAssignBed.mockResolvedValue(res(299, {}, { message: "nope" }));
    expect(await run("CUSTOMERREASSINBED")).toStrictEqual([{ type: "ERROR", payload: "nope" }]);
  });
});

describe("CUSTOMERADDCONTACT failure", () => {
  it("400 -> CONTACT_ERROR wrapping the server body", async () => {
    api.customerAddContact.mockRejectedValue(apiError(400, "Duplicate"));
    expect(await run("CUSTOMERADDCONTACT")).toStrictEqual([
      { type: "CONTACT_ERROR", payload: { response: "Duplicate" } },
    ]);
  });

  it("403 -> ACCESS_RESTRICTION_ERROR then CONTACT_ERROR", async () => {
    api.customerAddContact.mockRejectedValue(apiError(403, "No"));
    expect(await run("CUSTOMERADDCONTACT")).toStrictEqual([
      RESTRICTED,
      { type: "CONTACT_ERROR", payload: { response: "No" } },
    ]);
  });

  it("404 puts nothing", async () => {
    api.customerAddContact.mockRejectedValue(apiError(404, "x"));
    expect(await run("CUSTOMERADDCONTACT")).toStrictEqual([]);
  });
});

describe("ADVANCEGENERATE 201", () => {
  it("201 -> GENERATE_ERROR with response.message", async () => {
    api.generateAdvance.mockResolvedValue(res(201, {}, { message: "Already generated" }));
    expect(await run("ADVANCEGENERATE")).toStrictEqual([
      { type: "GENERATE_ERROR", payload: { response: "Already generated", statusCode: 201 } },
    ]);
  });
});

describe("UPLOADDOCUMENT", () => {
  it("200 -> UPLOAD_DOCUMENT and a toast of response.message", async () => {
    api.uploadDocument.mockResolvedValue(res(200, { url: "a" }, { message: "Uploaded" }));
    const out = await run("UPLOADDOCUMENT");
    expect(api.uploadDocument).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "UPLOAD_DOCUMENT", payload: { response: { url: "a" }, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Uploaded", expect.any(Object));
  });

  it("201 -> ADHAR_UPLOAD_ERROR with response.message", async () => {
    api.uploadDocument.mockResolvedValue(res(201, {}, { message: "Invalid" }));
    expect(await run("UPLOADDOCUMENT")).toStrictEqual([
      { type: "ADHAR_UPLOAD_ERROR", payload: { response: "Invalid", statusCode: 201 } },
    ]);
  });

  it("other status -> ERROR with response.message", async () => {
    api.uploadDocument.mockResolvedValue(res(299, {}, { message: "bad" }));
    expect(await run("UPLOADDOCUMENT")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("UPLOADOTHERDOCUMENT", () => {
  it("200 -> UPLOAD_OTHER_DOCUMENT and a toast of response.message", async () => {
    api.uploadDocument.mockResolvedValue(res(200, { url: "b" }, { message: "Uploaded" }));
    const out = await run("UPLOADOTHERDOCUMENT");
    expect(api.uploadDocument).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "UPLOAD_OTHER_DOCUMENT", payload: { response: { url: "b" }, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Uploaded", expect.any(Object));
  });

  it("other status -> ERROR with response.message", async () => {
    api.uploadDocument.mockResolvedValue(res(201, {}, { message: "bad" }));
    expect(await run("UPLOADOTHERDOCUMENT")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("HOSTELIDDETAILS", () => {
  it("calls the API without arguments; 200 -> HOSTEL_ID_LIST", async () => {
    api.hostelDetailsId.mockResolvedValue(res(200, [{ id: 1 }]));
    const out = await run("HOSTELIDDETAILS");
    expect(api.hostelDetailsId).toHaveBeenCalledWith();
    expect(out).toStrictEqual([{ type: "HOSTEL_ID_LIST", payload: [{ id: 1 }], statusCode: 200 }]);
  });

  it("other status -> ERROR", async () => {
    api.hostelDetailsId.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("HOSTELIDDETAILS")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("UNASSIGNCUSTOMER", () => {
  it("200 -> UNASSIGN_CUSTOMER with listCustomers", async () => {
    api.CustomerUnAssign.mockResolvedValue(res(200, { listCustomers: [1] }));
    const out = await run("UNASSIGNCUSTOMER");
    expect(api.CustomerUnAssign).toHaveBeenCalledWith(P);
    expect(out).toStrictEqual([{ type: "UNASSIGN_CUSTOMER", payload: { response: [1], statusCode: 200 } }]);
  });

  it("other status -> ERROR", async () => {
    api.CustomerUnAssign.mockResolvedValue(res(299, { message: "bad" }));
    expect(await run("UNASSIGNCUSTOMER")).toStrictEqual([{ type: "ERROR", payload: "bad" }]);
  });
});

describe("FINALSETTLEMENT", () => {
  it.each([200, 201])("calls GenerateDetails(customerId, data); %i -> FINAL_GENERATE and a toast", async (status) => {
    api.GenerateDetails.mockResolvedValue(res(status, "Settled"));
    const out = await run("FINALSETTLEMENT");
    expect(api.GenerateDetails).toHaveBeenCalledWith(3, { amount: 10 });
    expect(out).toStrictEqual([{ type: "FINAL_GENERATE", payload: { response: "Settled", statusCode: status } }]);
    expect(toast.success).toHaveBeenCalledWith("Settled", expect.any(Object));
  });

  it("other status puts nothing", async () => {
    api.GenerateDetails.mockResolvedValue(res(299, "x"));
    expect(await run("FINALSETTLEMENT")).toStrictEqual([]);
  });
});
