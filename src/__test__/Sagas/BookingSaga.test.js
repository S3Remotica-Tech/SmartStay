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
vi.mock("../../Redux/Action/BookingAction", () => ({
  AddBooking: vi.fn(),
  GetBooking: vi.fn(),
  DeleteBooking: vi.fn(),
  assignBooking: vi.fn(),
  assignBookingBed: vi.fn(),
  bookingInActive: vi.fn(),
  ApplyInvoice: vi.fn(),
  advanceRedeemInitialize: vi.fn(),
  ApplyAdvanceInvoice: vi.fn(),
  bookingCustomizeData: vi.fn(),
  getRetainerInvoice: vi.fn(),
  ApplyRetainerInvoice: vi.fn(),
  getAllRetainerInvoice: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/BookingAction";
import CreateBookinSaga from "../../Redux/SagaMiddleware/BookingSaga";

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
  harness = createSagaHarness(CreateBookinSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });
const badRequest = (status, data) => apiError(status, data, { code: "ERR_BAD_REQUEST" });

// Plain 200-only sagas: [trigger, api fn, reducer type]
const SIMPLE_SAGAS = [
  ["REDEEM_ADVANCE_INITIALIZE_SAGA", "advanceRedeemInitialize", "REDEEM_ADVANCE_INITIALIZE"],
  ["GET_RETAINER_INVOICE_SAGA", "getRetainerInvoice", "GET_RETAINER_INVOICE_REDUCER"],
  ["GET_BOOKING_LIST", "GetBooking", "BOOKING_LIST"],
];

describe.each(SIMPLE_SAGAS)("%s", (trigger, fn, reducer) => {
  it("calls the API with the payload and puts the reducer action on 200", async () => {
    api[fn].mockResolvedValue(res(200, { list: [1] }));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7 } });
    expect(api[fn]).toHaveBeenCalledWith({ hostelId: 7 });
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

describe("ALL_RETAINER_INVOICE_SAGA", () => {
  const trigger = "ALL_RETAINER_INVOICE_SAGA";

  it("calls the API with hostelId and filters and puts the reducer action on 200", async () => {
    api.getAllRetainerInvoice.mockResolvedValue(res(200, { rows: [] }));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7, filters: { page: 2 } } });
    expect(api.getAllRetainerInvoice).toHaveBeenCalledWith(7, { page: 2 });
    expect(out).toStrictEqual([
      { type: "ALL_RETAINER_INVOICE_REDUCER", payload: { response: { rows: [] }, statusCode: 200 } },
    ]);
  });

  it("puts nothing when the status is not 200", async () => {
    api.getAllRetainerInvoice.mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it("a missing payload is swallowed without calling the API", async () => {
    expect(await harness.run({ type: trigger })).toStrictEqual([]);
    expect(api.getAllRetainerInvoice).not.toHaveBeenCalled();
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.getAllRetainerInvoice.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("ADD_BOOKING", () => {
  const trigger = "ADD_BOOKING";

  it("200 -> ADD_USER_BOOKING with no toast", async () => {
    api.AddBooking.mockResolvedValue(res(200, { id: 1 }));
    const out = await harness.run({ type: trigger, payload: { name: "A" } });
    expect(api.AddBooking).toHaveBeenCalledWith({ name: "A" });
    expect(out).toStrictEqual([{ type: "ADD_USER_BOOKING", payload: { response: { id: 1 }, statusCode: 200 } }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("non-200 -> nothing", async () => {
    api.AddBooking.mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it("stores a returned refresh_token in the token cookie", async () => {
    api.AddBooking.mockResolvedValue(res(200, { refresh_token: "r1" }));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("token", "r1", { path: "/" });
  });

  it("status 206 stores the access-denied cookie", async () => {
    api.AddBooking.mockResolvedValue(res(206, {}));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
  });

  it("400 bad request -> ERROR_BOOKING with the server message", async () => {
    api.AddBooking.mockRejectedValue(badRequest(400, "Bed already booked"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "ERROR_BOOKING", payload: "Bed already booked" },
    ]);
  });

  it("403 bad request -> only ACCESS_RESTRICTION_ERROR", async () => {
    api.AddBooking.mockRejectedValue(badRequest(403, "Denied"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([RESTRICTED]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.AddBooking.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

// Apply sagas: [trigger, api fn, success status, reducer type, toast text or null, error type, refreshes token]
const APPLY_SAGAS = [
  ["APPLY_ADVANCE_INVOICE_SAGA", "ApplyAdvanceInvoice", 200, "APPLY_ADVANCE_INVOICE_REDUCER", null, "ERROR_APPLY_ADVANCE_INVOICE", true],
  ["APPLY_INVOICE_SAGA", "ApplyInvoice", 201, "APPLY_INVOICE_REDUCER", "Updated Successfully", "ERROR_APPLY_INVOICE", true],
  ["APPLY_RETAINER_SAGA", "ApplyRetainerInvoice", 200, "APPLY_RETAINER_REDUCER", "Updated Successfully", "ERROR_APPLY_RETAINER", false],
];

describe.each(APPLY_SAGAS)("%s", (trigger, fn, okStatus, reducer, toastText, errorType, refreshes) => {
  it(`${okStatus} -> reducer action (and toast when the code shows one)`, async () => {
    api[fn].mockResolvedValue(res(okStatus, { applied: true }));
    const out = await harness.run({ type: trigger, payload: { invoiceId: 3 } });
    expect(api[fn]).toHaveBeenCalledWith({ invoiceId: 3 });
    expect(out).toStrictEqual([{ type: reducer, payload: { response: { applied: true }, statusCode: okStatus } }]);
    if (toastText) expect(toast.success).toHaveBeenCalledWith(toastText, expect.any(Object));
    else expect(toast.success).not.toHaveBeenCalled();
  });

  it("any other status -> nothing", async () => {
    api[fn].mockResolvedValue(res(okStatus === 200 ? 201 : 200, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it(refreshes ? "refreshes the token cookie" : "never touches cookies", async () => {
    api[fn].mockResolvedValue(res(okStatus, { refresh_token: "r2" }));
    await harness.run({ type: trigger, payload: {} });
    if (refreshes) expect(cookieSet).toHaveBeenCalledWith("token", "r2", { path: "/" });
    else expect(cookieSet).not.toHaveBeenCalled();
  });

  it("400 bad request -> error action with the server message", async () => {
    api[fn].mockRejectedValue(badRequest(400, "Already applied"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: errorType, payload: "Already applied" },
    ]);
  });

  it("403 bad request -> ACCESS_RESTRICTION_ERROR then the error action", async () => {
    api[fn].mockRejectedValue(badRequest(403, "Denied"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      RESTRICTED,
      { type: errorType, payload: "Denied" },
    ]);
  });

  it("bad request without a top-level status -> nothing", async () => {
    api[fn].mockRejectedValue({ code: "ERR_BAD_REQUEST", response: { data: "x" } });
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api[fn].mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("DELETE_BOOKING_CUSTOMER", () => {
  const trigger = "DELETE_BOOKING_CUSTOMER";

  it("200 -> DELETE_BOOKING and a success toast", async () => {
    api.DeleteBooking.mockResolvedValue(res(200, { ok: true }));
    const out = await harness.run({ type: trigger, payload: { id: 1 } });
    expect(api.DeleteBooking).toHaveBeenCalledWith({ id: 1 });
    expect(out).toStrictEqual([{ type: "DELETE_BOOKING", payload: { response: { ok: true }, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Deleted successfully", expect.any(Object));
  });

  it("201 -> DELETE_BOOKING_ERROR with the message", async () => {
    api.DeleteBooking.mockResolvedValue(res(201, { message: "Cannot delete" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "DELETE_BOOKING_ERROR", payload: "Cannot delete" },
    ]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("other status -> nothing", async () => {
    api.DeleteBooking.mockResolvedValue(res(202, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.DeleteBooking.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("ASSIGN_BOOKING", () => {
  const trigger = "ASSIGN_BOOKING";

  it("200 -> ASSIGN_USER_BOOKING (statusCode is a boolean) and toasts the message", async () => {
    api.assignBooking.mockResolvedValue(res(200, { message: "Checked in" }));
    const out = await harness.run({ type: trigger, payload: { id: 1 } });
    expect(api.assignBooking).toHaveBeenCalledWith({ id: 1 });
    expect(out).toStrictEqual([
      { type: "ASSIGN_USER_BOOKING", payload: { response: { message: "Checked in" }, statusCode: true } },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Checked in", expect.any(Object));
  });

  it.each([
    [201, "ERROR_BOOKING_DATE"],
    [202, "ERROR_ASSIGN_BOOKING"],
    [203, "ALREADY_MOBILE_ERROR"],
  ])("%i -> %s with the message", async (status, type) => {
    api.assignBooking.mockResolvedValue(res(status, { message: "Problem" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type, payload: "Problem" }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("other status -> nothing", async () => {
    api.assignBooking.mockResolvedValue(res(204, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.assignBooking.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("BOOKINGBEDDETAILS", () => {
  const trigger = "BOOKINGBEDDETAILS";

  it("200 -> BOOKING_BED_DETAILS with the body as payload and statusCode on the action", async () => {
    api.assignBookingBed.mockResolvedValue(res(200, { beds: [] }));
    const out = await harness.run({ type: trigger, payload: { roomId: 2 } });
    expect(api.assignBookingBed).toHaveBeenCalledWith({ roomId: 2 });
    expect(out).toStrictEqual([{ type: "BOOKING_BED_DETAILS", payload: { beds: [] }, statusCode: 200 }]);
  });

  it("non-200 -> ERROR with the message", async () => {
    api.assignBookingBed.mockResolvedValue(res(201, { message: "No beds" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "No beds" }]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.assignBookingBed.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("BOOKINGACTIVE", () => {
  const trigger = "BOOKINGACTIVE";

  it("200 -> BOOKING_INACTIVE and toasts the body", async () => {
    api.bookingInActive.mockResolvedValue(res(200, "Marked inactive"));
    const out = await harness.run({ type: trigger, payload: { id: 1 } });
    expect(api.bookingInActive).toHaveBeenCalledWith({ id: 1 });
    expect(out).toStrictEqual([{ type: "BOOKING_INACTIVE", payload: { response: "Marked inactive", statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Marked inactive", expect.any(Object));
  });

  it("non-200 -> nothing", async () => {
    api.bookingInActive.mockResolvedValue(res(201, "x"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("400 bad request -> ERROR_MAKEASINACTIVE with the server message", async () => {
    api.bookingInActive.mockRejectedValue(badRequest(400, "Has invoices"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "ERROR_MAKEASINACTIVE", payload: "Has invoices" },
    ]);
  });

  it("403 bad request -> only ACCESS_RESTRICTION_ERROR", async () => {
    api.bookingInActive.mockRejectedValue(badRequest(403, "Denied"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([RESTRICTED]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.bookingInActive.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("CUSTOMIZE_COLUMNS_BOOKING_SAGA", () => {
  const trigger = "CUSTOMIZE_COLUMNS_BOOKING_SAGA";

  it("200 -> CUSTOMIZE_COLUMNS_BOOKING_REDUCER and a success toast", async () => {
    api.bookingCustomizeData.mockResolvedValue(res(200, { saved: true }));
    const out = await harness.run({ type: trigger, payload: { columns: [] } });
    expect(api.bookingCustomizeData).toHaveBeenCalledWith({ columns: [] });
    expect(out).toStrictEqual([
      { type: "CUSTOMIZE_COLUMNS_BOOKING_REDUCER", payload: { response: { saved: true }, statusCode: 200 } },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Updated successfully!", expect.any(Object));
  });

  it("non-200 -> nothing and no cookie refresh", async () => {
    api.bookingCustomizeData.mockResolvedValue(res(201, { refresh_token: "r" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
    expect(cookieSet).not.toHaveBeenCalled();
  });

  it("a rejection with no error value puts nothing", async () => {
    api.bookingCustomizeData.mockRejectedValue(undefined);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.bookingCustomizeData.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});
