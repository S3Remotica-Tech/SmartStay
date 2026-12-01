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
vi.mock("../../Redux/Action/AssetAction", () => ({
  getRoleBasedPermission: vi.fn(),
  GetAllVendorList: vi.fn(),
  updateAsset: vi.fn(),
  GetAsset: vi.fn(),
  AddAsset: vi.fn(),
  DeleteAssetList: vi.fn(),
  getHostelRooms: vi.fn(),
  AssignAsset: vi.fn(),
  addAssetInitialize: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/AssetAction";
import AssetSaga from "../../Redux/SagaMiddleware/AssetSaga";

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
  harness = createSagaHarness(AssetSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });
const badRequest = (status, data) => apiError(status, data, { code: "ERR_BAD_REQUEST" });
const payload = { hostelId: 7 };

// List sagas that also save the hostel id: [trigger, api fn, reducer type, empty-body response]
const LIST_SAGAS = [
  ["ALL_VENDOR_LIST_SAGA", "GetAllVendorList", "ALL_VENDOR_LIST_REDUCER", null],
  ["PERMISSIONROLELIST", "getRoleBasedPermission", "PERMISSION_ROLE_LIST", []],
  ["ASSETLIST", "GetAsset", "ASSET_LIST", []],
  ["ADD_ASSET_INITIALIZE_SAGA", "addAssetInitialize", "ADD_ASSET_INITIALIZE_REDUCER", []],
];

describe.each(LIST_SAGAS)("%s", (trigger, fn, reducer, emptyResponse) => {
  it("calls the API with the payload and puts the reducer action on 200", async () => {
    api[fn].mockResolvedValue(res(200, { list: [1] }));
    const out = await harness.run({ type: trigger, payload });
    expect(api[fn]).toHaveBeenCalledWith(payload);
    expect(out).toStrictEqual([{ type: reducer, payload: { response: { list: [1] }, statusCode: 200 } }]);
  });

  it("saves the hostel id from the response first", async () => {
    api[fn].mockResolvedValue(res(200, { hostelId: 12 }));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toStrictEqual([
      { type: "SAVE_RESPONSE_HOSTEL", payload: "12" },
      { type: reducer, payload: { response: { hostelId: 12 }, statusCode: 200 } },
    ]);
  });

  it("handles an empty body", async () => {
    api[fn].mockResolvedValue(res(200, null));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toStrictEqual([{ type: reducer, payload: { response: emptyResponse, statusCode: 200 } }]);
  });

  it("puts nothing for an unhandled status", async () => {
    api[fn].mockResolvedValue(res(204, {}));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api[fn].mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload })).toStrictEqual(expected);
  });
});

describe.each([
  ["PERMISSIONROLELIST", "getRoleBasedPermission", "PERMISSION_ROLE_LIST"],
  ["ASSETLIST", "GetAsset", "ASSET_LIST"],
])("%s body statusCode and token refresh", (trigger, fn, reducer) => {
  it("accepts data.statusCode 200 and reports the HTTP status", async () => {
    api[fn].mockResolvedValue(res(202, { statusCode: 200 }));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([
      { type: reducer, payload: { response: { statusCode: 200 }, statusCode: 202 } },
    ]);
  });

  it("stores a returned refresh_token in the token cookie", async () => {
    api[fn].mockResolvedValue(res(200, { refresh_token: "r1" }));
    await harness.run({ type: trigger, payload });
    expect(cookieSet).toHaveBeenCalledWith("token", "r1", { path: "/" });
  });

  it("status 206 stores the access-denied cookie", async () => {
    api[fn].mockResolvedValue(res(206, {}));
    await harness.run({ type: trigger, payload });
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
  });
});

describe("ASSETLIST 201", () => {
  it("201 -> NO_ASSET_LIST with data.assets", async () => {
    api.GetAsset.mockResolvedValue(res(201, { assets: [{ id: 1 }] }));
    expect(await harness.run({ type: "ASSETLIST", payload })).toStrictEqual([
      { type: "NO_ASSET_LIST", payload: { response: [{ id: 1 }], statusCode: 201 } },
    ]);
  });

  it("201 without assets falls back to []", async () => {
    api.GetAsset.mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: "ASSETLIST", payload })).toStrictEqual([
      { type: "NO_ASSET_LIST", payload: { response: [], statusCode: 201 } },
    ]);
  });
});

describe("ALL_VENDOR_LIST_SAGA", () => {
  it("never touches cookies", async () => {
    api.GetAllVendorList.mockResolvedValue(res(200, { refresh_token: "r1" }));
    await harness.run({ type: "ALL_VENDOR_LIST_SAGA", payload });
    expect(cookieSet).not.toHaveBeenCalled();
  });
});

// Add / update share the same catch block: [trigger, api fn, success action, toast text]
const SAVE_SAGAS = [
  [
    "ADDASSET",
    "AddAsset",
    { type: "ADD_ASSET", payload: { response: [{ id: 3 }], statusCode: 200 } },
    "Created successfully",
  ],
  ["UPDATEASSET", "updateAsset", { type: "UPDATE_ASSET", payload: { statusCode: 200 } }, "Updated successfully"],
];

describe.each(SAVE_SAGAS)("%s", (trigger, fn, success, toastText) => {
  it("200 -> success action and a success toast", async () => {
    api[fn].mockResolvedValue(res(200, { assets: [{ id: 3 }] }));
    const out = await harness.run({ type: trigger, payload: { name: "Fan" } });
    expect(api[fn]).toHaveBeenCalledWith({ name: "Fan" });
    expect(out).toStrictEqual([success]);
    expect(toast.success).toHaveBeenCalledWith(toastText, expect.any(Object));
  });

  it("non-200 -> nothing and no toast", async () => {
    api[fn].mockResolvedValue(res(201, {}));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("stores a returned refresh_token in the token cookie", async () => {
    api[fn].mockResolvedValue(res(200, { refresh_token: "r9" }));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("token", "r9", { path: "/" });
  });

  it("400 duplicate serial -> SERIAL_NUMBER_ERROR", async () => {
    api[fn].mockRejectedValue(badRequest(400, "Serial number already exists"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "SERIAL_NUMBER_ERROR", payload: "Serial number already exists" },
    ]);
  });

  it("400 other message -> ASSET_NAME_ERROR", async () => {
    api[fn].mockRejectedValue(badRequest(400, "Asset name already exists"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "ASSET_NAME_ERROR", payload: "Asset name already exists" },
    ]);
  });

  it("403 bad request -> ACCESS_RESTRICTION_ERROR then ASSET_NAME_ERROR", async () => {
    api[fn].mockRejectedValue(badRequest(403, "Not allowed"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      RESTRICTED,
      { type: "ASSET_NAME_ERROR", payload: "Not allowed" },
    ]);
  });

  it("404 bad request -> nothing", async () => {
    api[fn].mockRejectedValue(badRequest(404, "Missing"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api[fn].mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("DELETEASSET", () => {
  const trigger = "DELETEASSET";

  it("200 -> DELETE_ASSET and a success toast", async () => {
    api.DeleteAssetList.mockResolvedValue(res(200, { message: "ok" }));
    const out = await harness.run({ type: trigger, payload: { id: 4 } });
    expect(api.DeleteAssetList).toHaveBeenCalledWith({ id: 4 });
    expect(out).toStrictEqual([{ type: "DELETE_ASSET", payload: { response: { message: "ok" }, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Deleted successfully!", expect.any(Object));
  });

  it("non-200 -> ERROR with the message", async () => {
    api.DeleteAssetList.mockResolvedValue(res(201, { message: "In use" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "In use" }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.DeleteAssetList.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});

describe("GETROOMS (no try/catch)", () => {
  const trigger = "GETROOMS";

  it("200 -> GET_ROOMS with data.data", async () => {
    api.getHostelRooms.mockResolvedValue(res(200, { data: [{ room: 1 }] }));
    const out = await harness.run({ type: trigger, payload: { hostelId: 7 } });
    expect(api.getHostelRooms).toHaveBeenCalledWith({ hostelId: 7 });
    expect(out).toStrictEqual([{ type: "GET_ROOMS", payload: { response: [{ room: 1 }], statusCode: 200 } }]);
  });

  it("non-200 -> ERROR with the message", async () => {
    api.getHostelRooms.mockResolvedValue(res(201, { message: "No rooms" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "No rooms" }]);
  });

  it("refreshes the token cookie", async () => {
    api.getHostelRooms.mockResolvedValue(res(200, { data: [], refresh_token: "r2" }));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("token", "r2", { path: "/" });
  });
});

describe("ASSIGNASSET", () => {
  const trigger = "ASSIGNASSET";

  it("200 -> ASSIGN_ASSET and toasts the response body", async () => {
    api.AssignAsset.mockResolvedValue(res(200, "Asset assigned"));
    const out = await harness.run({ type: trigger, payload: { assetId: 1 } });
    expect(api.AssignAsset).toHaveBeenCalledWith({ assetId: 1 });
    expect(out).toStrictEqual([{ type: "ASSIGN_ASSET", payload: { response: "Asset assigned", statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Asset assigned", expect.any(Object));
  });

  it("non-200 -> nothing", async () => {
    api.AssignAsset.mockResolvedValue(res(201, "x"));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it.each(API_ERRORS)("%s", async (_label, err, expected) => {
    api.AssignAsset.mockRejectedValue(err);
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual(expected);
  });
});
