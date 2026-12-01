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
vi.mock("../../Redux/Action/PgListAction", () => ({
  updatePgList: vi.fn(),
  UpdateBed: vi.fn(),
  getAllBed: vi.fn(),
  dashboardNew: vi.fn(),
  updateRoom: vi.fn(),
  getAllRoom: vi.fn(),
  add_sub_comments: vi.fn(),
  get_comments: vi.fn(),
  add_comments: vi.fn(),
  delete_announcement: vi.fn(),
  deleteHostelImages: vi.fn(),
  UpdateFloor: vi.fn(),
  DeletePG: vi.fn(),
  DeleteBed: vi.fn(),
  createBed: vi.fn(),
  createPgList: vi.fn(),
  createRoom: vi.fn(),
  CheckRoomId: vi.fn(),
  CheckBedDetails: vi.fn(),
  Checkeblist: vi.fn(),
  CreateEbbill: vi.fn(),
  EB_Customerlist: vi.fn(),
  EB_startmeterlist: vi.fn(),
  dashboardReports: vi.fn(),
  OccupiedCustomer: vi.fn(),
  EB_CustomerListTable: vi.fn(),
  editElectricity: vi.fn(),
  deleteElectricity: vi.fn(),
  dashboardFilter: vi.fn(),
  ebAddHostelReading: vi.fn(),
  ebHostelBasedRead: vi.fn(),
  ebAddHostelEdit: vi.fn(),
  ebAddHostelDelete: vi.fn(),
  announcement_list: vi.fn(),
  add_announcement: vi.fn(),
  DeleteHostel: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/PgListAction";
import PgListSaga from "../../Redux/SagaMiddleware/PgListSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(PgListSaga);
});
afterEach(() => harness.stop());

// One response body that carries every field any handler reads.
const DATA = {
  message: "Done",
  data: [{ id: 1 }],
  eb_details: [{ id: 2 }],
  comments: [{ id: 3 }],
};
const PAYLOAD = { hostelId: 9, roomId: 5 };
const std = (type) => (d, s) => [{ type, payload: { response: d, statusCode: s } }];
const deletePgError = (e) => [{ type: "DELETE_PG_ERROR", payload: e?.response?.data }];
const conflict = () => apiError(409, "Already exists", { code: "ERR_BAD_REQUEST" });

// Handlers wrapped in try/catch -> handleApiError.
// toast: expected success-toast message (fn of data) or null; elseError: non-success status puts ERROR;
// refreshes: calls refreshToken; errorExtra: puts the catch adds after handleApiError for every error.
const TRY_ROWS = [
  { trigger: "UPDATEBED", fn: "UpdateBed", status: 200, puts: std("UPDATE_BED"), toast: (d) => `${d}`, refreshes: true },
  {
    trigger: "GETALLROOMSLIST", fn: "getAllRoom", status: 200, puts: std("GET_ALL_ROOMS"), toast: null, refreshes: false, hostel: true,
  },
  {
    trigger: "GETALLBEDSLIST", fn: "getAllBed", status: 200,
    puts: (d, s) => [{ type: "GET_ALL_BEDS", payload: { response: d, statusCode: s, roomId: 5 } }],
    toast: null, refreshes: true, hostel: true,
  },
  { trigger: "CREATEPG", fn: "createPgList", status: 201, puts: std("CREATE_PG"), toast: (d) => `${d}`, refreshes: true },
  { trigger: "UPDATEPG", fn: "updatePgList", status: 200, puts: std("UPDATE_PG"), toast: (d) => `${d}`, refreshes: true },
  {
    trigger: "CREATEROOM", fn: "createRoom", status: 201,
    puts: (d, s) => [
      { type: "CREATE_ROOM", payload: { response: d, statusCode: s } },
      { type: "UPDATE_MESSAGE_AFTER_CREATION", message: "CREATED SUCCESSFULLY" },
    ],
    toast: (d) => `${d}`, refreshes: true,
  },
  { trigger: "UPDATEROOM", fn: "updateRoom", status: 200, puts: std("UPDATE_ROOM"), toast: (d) => `${d}`, refreshes: true },
  { trigger: "CREATEEB", fn: "CreateEbbill", status: 200, puts: std("CREATE_EB"), toast: (d) => d.message, refreshes: true },
  {
    trigger: "PGDASHBOARD", fn: "dashboardReports", status: 200, puts: std("CREATE_PG_DASHBOARD"), toast: null, refreshes: true, hostel: true,
  },
  {
    trigger: "GET_DASHBOARD_SAGA", fn: "dashboardNew", status: 200, payload: { hostelId: 3, filters: { month: 1 } },
    args: [3, { month: 1 }], puts: std("GET_DASHBOARD_REDUCER"), toast: null, refreshes: false, hostel: true,
  },
  { trigger: "CREATEBED", fn: "createBed", status: 201, puts: std("CREATE_BED"), toast: () => "Created successfully", refreshes: true },
  { trigger: "DELETEBED", fn: "DeleteBed", status: 200, puts: std("DELETE_BED"), toast: () => "Deleted successfully", refreshes: false },
  {
    trigger: "DELETEPG", fn: "DeletePG", status: 200, puts: std("DELETE_PG"), toast: () => "Deleted successfully", refreshes: true,
    errorExtra: deletePgError,
  },
  { trigger: "UPDATEFLOOR", fn: "UpdateFloor", status: 200, puts: std("UPDATE_FLOOR"), toast: () => "Updated successfully ", refreshes: true },
  {
    trigger: "OCCUPIEDCUSTOMER", fn: "OccupiedCustomer", status: 200, puts: std("OCCUPIED_CUSTOMER"), toast: null, refreshes: true, hostel: true,
  },
  {
    trigger: "DELETEHOSTELIMAGES", fn: "deleteHostelImages", status: 200,
    puts: (d, s) => [{ type: "DELETE_HOSTEL_IMAGES", payload: { response: d.message, statusCode: s } }],
    toast: () => "Deleted successfully ", refreshes: false,
  },
  { trigger: "EDITELECTRICITY", fn: "editElectricity", status: 200, puts: std("EDIT_ELECTRICITY"), toast: (d) => d.message, refreshes: true },
  {
    trigger: "DELETEECTRICITY", fn: "deleteElectricity", status: 200, puts: std("DELETE_ELECTRICITY"), toast: (d) => d.message,
    refreshes: true, elseError: true,
  },
  { trigger: "DASHBOARDFILTER", fn: "dashboardFilter", status: 200, puts: std("DASHBOARD_FILTER_DETAILS"), toast: null, refreshes: true, elseError: true },
  { trigger: "DASHBOARDFILTERCASHBACK", fn: "dashboardFilter", status: 200, puts: std("DASHBOARD_FILTER_CASHBACK"), toast: null, refreshes: true, elseError: true },
  { trigger: "DASHBOARDFILTERREVENUE", fn: "dashboardFilter", status: 200, puts: std("DASHBOARD_FILTER_REVENUE"), toast: null, refreshes: true, elseError: true },
  { trigger: "DASHBOARDFILTERADVANCE", fn: "dashboardFilter", status: 200, puts: std("DASHBOARD_FILTER_ADVANCE"), toast: null, refreshes: true, elseError: true },
  {
    trigger: "HOSTELBASEDEBLIST", fn: "ebHostelBasedRead", status: 200,
    puts: (d) => [{ type: "EB_CUSTOMER_HOSTEL_EBLIST", payload: d }], toast: null, refreshes: true, elseError: true,
  },
  {
    trigger: "HOSTELBASEDDELETEEB", fn: "ebAddHostelDelete", status: 200, puts: std("DELETE_HOSTEL_BASED"), toast: (d) => d.message,
    refreshes: true, elseError: true,
  },
  { trigger: "HOSTELBASEDEDITEB", fn: "ebAddHostelEdit", status: 200, puts: std("EDIT_HOSTEL_BASED"), toast: (d) => d.message, refreshes: true },
  { trigger: "HOSTELBASEDADDEB", fn: "ebAddHostelReading", status: 200, puts: std("ADD_HOSTEL_BASED"), toast: (d) => d.message, refreshes: true },
  { trigger: "ANNOUNCEMENTLIST", fn: "announcement_list", status: 200, puts: std("ANNOUNCEMENT_LIST"), toast: null, refreshes: true, elseError: true },
  { trigger: "ADDANNOUNCEMENT", fn: "add_announcement", status: 200, puts: std("ADD_ANNOUNCEMENT"), toast: (d) => d.message, refreshes: true },
  {
    trigger: "DELETEANNOUNCEMENT", fn: "delete_announcement", status: 200, puts: std("DELETE_ANNOUNCEMENT"), toast: () => "Deleted Successfully",
    refreshes: true,
  },
  { trigger: "CREATECOMMENTS", fn: "add_comments", status: 200, puts: std("CREATE_COMMENTS"), toast: () => "Send Successfully", refreshes: true },
  {
    trigger: "GETCOMMENTS", fn: "get_comments", status: 200,
    puts: (d, s) => [{ type: "GET_COMMENTS", payload: { response: d.comments, statusCode: s } }], toast: null, refreshes: true,
  },
  { trigger: "CREATESUBCOMMENTS", fn: "add_sub_comments", status: 200, puts: std("CREATE_SUB_COMMENTS"), toast: () => "Send Successfully", refreshes: true },
  {
    trigger: "DELETEHOSTEL", fn: "DeleteHostel", status: 200, puts: std("DELETE_HOSTEL"), toast: () => "Deleted successfully", refreshes: true,
    errorExtra: deletePgError,
  },
];

// Handlers with no try/catch at all.
const NO_TRY_ROWS = [
  {
    trigger: "CHECKROOM", fn: "CheckRoomId", status: 200, payload: undefined, args: [],
    puts: (d) => [{ type: "CHECK_ROOM", payload: d.data }], toast: null, elseError: true,
  },
  {
    trigger: "EBLIST", fn: "EB_Customerlist", status: 200, payload: undefined, args: [],
    puts: (d) => [{ type: "EB_LIST", payload: d.data }], toast: null, elseError: true,
  },
  {
    trigger: "EBSTARTMETERLIST", fn: "EB_startmeterlist", status: 200,
    puts: (d, s) => [{ type: "EB_STARTMETER_LIST", payload: { response: d.data, statusCode: s } }], toast: null, elseError: true,
  },
  {
    trigger: "CUSTOMEREBLIST", fn: "EB_CustomerListTable", status: 200,
    puts: (d, s) => [{ type: "EB_CUSTOMER_EBLIST", payload: { response: d.eb_details, statusCode: s } }], toast: null, elseError: true,
  },
  {
    trigger: "CHECKEB", fn: "Checkeblist", status: 200,
    puts: (d) => [{ type: "CHECK_EB", payload: d }], toast: (d) => d.message, elseError: true,
  },
  {
    trigger: "BEDDETAILS", fn: "CheckBedDetails", status: 200, puts: std("BED_DETAILS"), toast: null, elseError: false,
  },
];

const ALL_ROWS = [...TRY_ROWS, ...NO_TRY_ROWS];
const payloadOf = (row) => ("payload" in row ? row.payload : PAYLOAD);
const argsOf = (row) => row.args ?? [payloadOf(row)];
const fire = (row) => harness.run({ type: row.trigger, payload: payloadOf(row) });

describe.each(ALL_ROWS)("$trigger -> $fn (success paths)", (row) => {
  it("calls the API with the right args and puts the success action(s)", async () => {
    api[row.fn].mockResolvedValue({ status: row.status, data: DATA });
    const out = await fire(row);
    expect(api[row.fn]).toHaveBeenCalledTimes(1);
    expect(api[row.fn]).toHaveBeenCalledWith(...argsOf(row));
    expect(out).toStrictEqual(row.puts(DATA, row.status));
  });

  it(row.toast ? "shows the success toast" : "shows no toast", async () => {
    api[row.fn].mockResolvedValue({ status: row.status, data: DATA });
    await fire(row);
    if (row.toast) {
      expect(toast.success).toHaveBeenCalledTimes(1);
      expect(toast.success).toHaveBeenCalledWith(row.toast(DATA), expect.objectContaining({ position: "bottom-center" }));
    } else {
      expect(toast.success).not.toHaveBeenCalled();
    }
    expect(toast.error).not.toHaveBeenCalled();
  });

  it(row.elseError ? "unhandled status -> ERROR with the message" : "unhandled status puts nothing", async () => {
    api[row.fn].mockResolvedValue({ status: 202, data: { message: "Nope" } });
    const out = await fire(row);
    expect(out).toStrictEqual(row.elseError ? [{ type: "ERROR", payload: "Nope" }] : []);
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe.each(TRY_ROWS)("$trigger (shared handleApiError)", (row) => {
  it.each([
    ["401", apiError(401), UNAUTH],
    ["500", apiError(500), NETWORK],
    ["ERR_NETWORK", { code: "ERR_NETWORK" }, NETWORK],
    ["403", apiError(403, "Forbidden"), RESTRICTED],
  ])("%s -> handled", async (_label, err, expected) => {
    api[row.fn].mockRejectedValue(err);
    const out = await fire(row);
    expect(out).toStrictEqual([expected, ...(row.errorExtra ? row.errorExtra(err) : [])]);
  });

  it("an unrecognised error status puts nothing from handleApiError", async () => {
    const err = apiError(418, "teapot");
    api[row.fn].mockRejectedValue(err);
    const out = await fire(row);
    expect(out).toStrictEqual(row.errorExtra ? row.errorExtra(err) : []);
  });
});

describe("refreshToken", () => {
  it.each(ALL_ROWS.map((r) => [r.trigger, r]))("%s with refresh_token in the body", async (_t, row) => {
    api[row.fn].mockResolvedValue({ status: row.status, data: { ...DATA, refresh_token: "rt" } });
    await fire(row);
    if (row.refreshes === false) {
      expect(cookieSet).not.toHaveBeenCalled();
    } else {
      expect(cookieSet).toHaveBeenCalledWith("token", "rt", { path: "/" });
    }
  });

  it("206 without a refresh_token sets the access-denied cookie", async () => {
    api.updatePgList.mockResolvedValue({ status: 206, data: {} });
    const out = await harness.run({ type: "UPDATEPG", payload: {} });
    expect(out).toStrictEqual([]);
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
  });

  it("no body and non-206 status sets no cookie", async () => {
    api.updatePgList.mockResolvedValue({ status: 200 });
    await harness.run({ type: "UPDATEPG", payload: {} });
    expect(cookieSet).not.toHaveBeenCalled();
  });
});

describe("SAVE_RESPONSE_HOSTEL from GlobalHostelId", () => {
  it.each(TRY_ROWS.filter((r) => r.hostel).map((r) => [r.trigger, r]))(
    "%s puts SAVE_RESPONSE_HOSTEL (stringified) before the success action",
    async (_t, row) => {
      const data = { ...DATA, hostelId: 7 };
      api[row.fn].mockResolvedValue({ status: row.status, data });
      const out = await fire(row);
      expect(out).toStrictEqual([{ type: "SAVE_RESPONSE_HOSTEL", payload: "7" }, ...row.puts(data, row.status)]);
    },
  );

  it("also puts SAVE_RESPONSE_HOSTEL on a non-200 response", async () => {
    api.getAllRoom.mockResolvedValue({ status: 204, data: { hostelId: 4 } });
    const out = await harness.run({ type: "GETALLROOMSLIST", payload: {} });
    expect(out).toStrictEqual([{ type: "SAVE_RESPONSE_HOSTEL", payload: "4" }]);
  });
});

describe("409 conflict branches (ERR_BAD_REQUEST + status 409)", () => {
  it.each([
    ["UPDATEBED", "UpdateBed", "ALREADY_BED"],
    ["CREATEBED", "createBed", "ALREADY_BED"],
    ["CREATEROOM", "createRoom", "ALREADY_ROOM_ERROR"],
    ["UPDATEROOM", "updateRoom", "ALREADY_ROOM_ERROR"],
    ["UPDATEFLOOR", "UpdateFloor", "UPDATE_FLOOR_ERROR"],
  ])("%s -> %s with the server message", async (trigger, fn, type) => {
    api[fn].mockRejectedValue(conflict());
    const out = await harness.run({ type: trigger, payload: PAYLOAD });
    expect(out).toStrictEqual([{ type, payload: "Already exists" }]);
  });

  it("409 without code ERR_BAD_REQUEST puts nothing", async () => {
    api.createBed.mockRejectedValue(apiError(409, "Already exists"));
    expect(await harness.run({ type: "CREATEBED", payload: PAYLOAD })).toStrictEqual([]);
  });
});

describe("other status branches", () => {
  it("DELETEBED also treats 204 as success", async () => {
    api.DeleteBed.mockResolvedValue({ status: 204, data: "" });
    const out = await harness.run({ type: "DELETEBED", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "DELETE_BED", payload: { response: "", statusCode: 204 } }]);
    expect(toast.success).toHaveBeenCalledWith("Deleted successfully", expect.any(Object));
  });

  it.each([
    ["DASHBOARDFILTERCASHBACK", "dashboardFilter", { type: "NO_DASHBOARD_LIST", payload: { statusCode: 201 } }],
    ["HOSTELBASEDEBLIST", "ebHostelBasedRead", { type: "NO_EB_HOSTEL_BASED", payload: { statusCode: 201 } }],
    ["HOSTELBASEDEDITEB", "ebAddHostelEdit", { type: "EDIT_SAME_DATE_ALREADY", payload: { response: "Same date" } }],
    ["EBSTARTMETERLIST", "EB_startmeterlist", { type: "NO_ROOM_BASED", payload: { statusCode: 201 } }],
    ["CUSTOMEREBLIST", "EB_CustomerListTable", { type: "NO_HOSTEL", payload: { statusCode: 201 } }],
    ["BEDDETAILS", "CheckBedDetails", { type: "NO_USER_BED", payload: { response: "Same date", statusCode: 201 } }],
  ])("%s 201 -> %o", async (trigger, fn, expected) => {
    api[fn].mockResolvedValue({ status: 201, data: { message: "Same date" } });
    const out = await harness.run({ type: trigger, payload: PAYLOAD });
    expect(out).toStrictEqual([expected]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("CHECKEB success toast uses response.data.message with autoClose 1000", async () => {
    api.Checkeblist.mockResolvedValue({ status: 200, data: DATA });
    await harness.run({ type: "CHECKEB", payload: PAYLOAD });
    expect(toast.success).toHaveBeenCalledWith("Done", expect.objectContaining({ autoClose: 1000 }));
  });

  it("no-try handler with an undefined response puts ERROR with undefined payload", async () => {
    api.CheckRoomId.mockResolvedValue(undefined);
    const out = await harness.run({ type: "CHECKROOM" });
    expect(out).toStrictEqual([{ type: "ERROR", payload: undefined }]);
    expect(cookieSet).not.toHaveBeenCalled();
  });

  it("GET_DASHBOARD_SAGA without a payload: destructuring throws, is caught, nothing is put", async () => {
    const out = await harness.run({ type: "GET_DASHBOARD_SAGA" });
    expect(api.dashboardNew).not.toHaveBeenCalled();
    expect(out).toStrictEqual([]);
  });
});

describe("catch-specific branches", () => {
  it("DELETEBED ERR_BAD_REQUEST 400 -> DELETE_BED_ERROR and an error toast", async () => {
    api.DeleteBed.mockRejectedValue(apiError(400, "Bed occupied", { code: "ERR_BAD_REQUEST" }));
    const out = await harness.run({ type: "DELETEBED", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "DELETE_BED_ERROR", payload: "Bed occupied" }]);
    expect(toast.error).toHaveBeenCalledWith("Bed occupied", expect.objectContaining({ position: "top-right" }));
  });

  it("DELETEBED 400 without ERR_BAD_REQUEST does nothing", async () => {
    api.DeleteBed.mockRejectedValue(apiError(400, "Bed occupied"));
    expect(await harness.run({ type: "DELETEBED", payload: PAYLOAD })).toStrictEqual([]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("DELETEHOSTELIMAGES 400 -> error toast only, no put", async () => {
    api.deleteHostelImages.mockRejectedValue(apiError(400, "Image missing"));
    const out = await harness.run({ type: "DELETEHOSTELIMAGES", payload: PAYLOAD });
    expect(out).toStrictEqual([]);
    expect(toast.error).toHaveBeenCalledWith("Image missing", expect.objectContaining({ position: "top-right" }));
  });

  it.each([400, 404])("DELETEPG %i -> DELETE_PG_ERROR with the server message, no toast", async (status) => {
    api.DeletePG.mockRejectedValue(apiError(status, "Has tenants"));
    const out = await harness.run({ type: "DELETEPG", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "DELETE_PG_ERROR", payload: "Has tenants" }]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it.each([400, 404])("DELETEHOSTEL %i -> DELETE_PG_ERROR and an error toast", async (status) => {
    api.DeleteHostel.mockRejectedValue(apiError(status, "Has tenants"));
    const out = await harness.run({ type: "DELETEHOSTEL", payload: PAYLOAD });
    expect(out).toStrictEqual([{ type: "DELETE_PG_ERROR", payload: "Has tenants" }]);
    expect(toast.error).toHaveBeenCalledWith("Has tenants", expect.objectContaining({ position: "top-right" }));
  });

  it("DELETEHOSTEL 401 still puts DELETE_PG_ERROR and toasts 'undefined'", async () => {
    api.DeleteHostel.mockRejectedValue(apiError(401));
    const out = await harness.run({ type: "DELETEHOSTEL", payload: PAYLOAD });
    expect(out).toStrictEqual([UNAUTH, { type: "DELETE_PG_ERROR", payload: undefined }]);
    expect(toast.error).toHaveBeenCalledWith("undefined", expect.any(Object));
  });
});

describe("handlers without try/catch", () => {
  it("a rejected API call in CHECKROOM kills the root saga, so later triggers are ignored", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    api.CheckRoomId.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: "CHECKROOM" })).toStrictEqual([]);

    api.UpdateBed.mockResolvedValue({ status: 200, data: "ok" });
    expect(await harness.run({ type: "UPDATEBED", payload: PAYLOAD })).toStrictEqual([]);
    expect(api.UpdateBed).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
