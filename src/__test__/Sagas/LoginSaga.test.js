import { vi } from "vitest";
import { createSagaHarness, apiError } from "./sagaTestUtils";

vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("../../Redux/Action/LoginAction", () => ({
  demoRequest: vi.fn(),
  login: vi.fn(),
  OTPverification: vi.fn(),
  loginV2: vi.fn(),
  GetAllNotification: vi.fn(),
  FCM_Token: vi.fn(),
  LogoutAdmin: vi.fn(),
  ReadNotification: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/LoginAction";
import LoginSaga from "../../Redux/SagaMiddleware/LoginSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };
const INVALID = { type: "INVALID_CREDENTIALS", payload: "Invalid email or password" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(LoginSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });

describe("LOGININFO (login v1)", () => {
  const trigger = "LOGININFO";
  const payload = { email: "a@b.com", password: "pw" };

  it("200 -> LOGIN-INFO", async () => {
    api.login.mockResolvedValue(res(200, { token: "t" }));
    const out = await harness.run({ type: trigger, payload });
    expect(api.login).toHaveBeenCalledWith(payload);
    expect(out).toStrictEqual([{ type: "LOGIN-INFO", payload: { response: { token: "t" }, statusCode: 200 } }]);
  });

  it("201 -> ERROR_EMAIL with the message", async () => {
    api.login.mockResolvedValue(res(201, { message: "No such email" }));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([
      { type: "ERROR_EMAIL", payload: { response: "No such email", statusCode: 201 } },
    ]);
  });

  it("202 -> ERROR_PASSWORD with the message", async () => {
    api.login.mockResolvedValue(res(202, { message: "Wrong password" }));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([
      { type: "ERROR_PASSWORD", payload: { response: "Wrong password", statusCode: 202 } },
    ]);
  });

  it("203 -> OTP_SUCCESS", async () => {
    api.login.mockResolvedValue(res(203, { otp: true }));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([
      { type: "OTP_SUCCESS", payload: { response: { otp: true }, statusCode: 203 } },
    ]);
  });

  it("an unexpected status puts nothing", async () => {
    api.login.mockResolvedValue(res(204, {}));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([]);
  });

  it("error status 403 -> restriction error and INVALID_CREDENTIALS", async () => {
    api.login.mockRejectedValue(apiError(403));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual(RESTRICTED);
    expect(out).toContainEqual(INVALID);
  });

  it("401 -> UN-AUTHORIZED, no INVALID_CREDENTIALS", async () => {
    api.login.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([UNAUTH]);
  });

  it("500 -> NETWORK_ERROR", async () => {
    api.login.mockRejectedValue(apiError(500));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([NETWORK]);
  });
});

describe("LOGINVERSION2", () => {
  const trigger = "LOGINVERSION2";

  it("200 -> LOGIN_VERSION_2", async () => {
    api.loginV2.mockResolvedValue(res(200, { token: "t" }));
    const out = await harness.run({ type: trigger, payload: { a: 1 } });
    expect(api.loginV2).toHaveBeenCalledWith({ a: 1 });
    expect(out).toStrictEqual([{ type: "LOGIN_VERSION_2", payload: { response: { token: "t" }, statusCode: 200 } }]);
  });

  it("203 -> OTP_SUCCESS", async () => {
    api.loginV2.mockResolvedValue(res(203, { otp: true }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "OTP_SUCCESS", payload: { response: { otp: true }, statusCode: 203 } },
    ]);
  });

  it("any failure also puts INVALID_CREDENTIALS", async () => {
    api.loginV2.mockRejectedValue(apiError(400));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([INVALID]);
  });

  it("401 puts UN-AUTHORIZED then INVALID_CREDENTIALS", async () => {
    api.loginV2.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([UNAUTH, INVALID]);
  });
});

describe("OTPVERIFY", () => {
  const trigger = "OTPVERIFY";

  it("200 -> OTP_VERIFY", async () => {
    api.OTPverification.mockResolvedValue(res(200, { ok: 1 }));
    expect(await harness.run({ type: trigger, payload: { otp: "1" } })).toStrictEqual([
      { type: "OTP_VERIFY", payload: { response: { ok: 1 }, statusCode: 200 } },
    ]);
    expect(api.OTPverification).toHaveBeenCalledWith({ otp: "1" });
  });

  it("201 -> ERROR_OTP_CODE with the message", async () => {
    api.OTPverification.mockResolvedValue(res(201, { message: "Invalid OTP" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "ERROR_OTP_CODE", payload: "Invalid OTP" },
    ]);
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api.OTPverification.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([UNAUTH]);
  });
});

// Simple 200-only sagas: [trigger, api fn, reducer type]
describe.each([
  ["ALLNOTIFICATION", "GetAllNotification", "ALL_NOTIFICATION"],
  ["FCMTOKENSAGA", "FCM_Token", "FCM_TOKEN"],
  ["LOGOUTADMINSAGA", "LogoutAdmin", "LOGOUT_ADMIN"],
  ["READNOTIFICATION", "ReadNotification", "READ_NOTIFICATION"],
])("%s", (trigger, fn, reducer) => {
  it("200 -> reducer action", async () => {
    api[fn].mockResolvedValue(res(200, { list: [] }));
    const out = await harness.run({ type: trigger, payload: { id: 1 } });
    expect(api[fn]).toHaveBeenCalledWith({ id: 1 });
    expect(out).toStrictEqual([{ type: reducer, payload: { response: { list: [] }, statusCode: 200 } }]);
  });

  it("non-200 puts nothing", async () => {
    api[fn].mockResolvedValue(res(204, null));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([]);
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api[fn].mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([UNAUTH]);
  });

  it("ERR_NETWORK -> NETWORK_ERROR", async () => {
    api[fn].mockRejectedValue({ code: "ERR_NETWORK" });
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([NETWORK]);
  });
});

describe("DEMOREQUESTSAGA", () => {
  const trigger = "DEMOREQUESTSAGA";

  it("200 -> DEMO_REQUEST_REDUCER and a success toast", async () => {
    api.demoRequest.mockResolvedValue(res(200, { id: 1 }));
    const out = await harness.run({ type: trigger, payload: { name: "x" } });
    expect(out).toStrictEqual([{ type: "DEMO_REQUEST_REDUCER", payload: { response: { id: 1 }, statusCode: 200 } }]);
    expect(toast.success).toHaveBeenCalledWith("Send Successfully", expect.any(Object));
  });

  it("ERR_BAD_REQUEST -> DEMO_ERROR and an error toast", async () => {
    api.demoRequest.mockRejectedValue({ code: "ERR_BAD_REQUEST", response: { status: 400, data: "Invalid phone" } });
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toStrictEqual([{ type: "DEMO_ERROR", payload: "Invalid phone" }]);
    expect(toast.error).toHaveBeenCalledWith("Invalid phone", expect.any(Object));
  });

  it("other failures show no toast", async () => {
    api.demoRequest.mockRejectedValue(apiError(500));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([NETWORK]);
    expect(toast.error).not.toHaveBeenCalled();
  });
});
