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
vi.mock("../../Redux/Action/LoginAction", () => ({
  CreateAccountAction: vi.fn(),
  TwoStepVerification: vi.fn(),
  AccountDetails: vi.fn(),
  Addaccount: vi.fn(),
  UpdateProfile: vi.fn(),
  UpdatePassword: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/LoginAction";
import CreateAccountSaga from "../../Redux/SagaMiddleware/CreateAccountSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(CreateAccountSaga);
});
afterEach(() => harness.stop());

const res = (status, data) => ({ status, data });
const badRequest = (data) => ({ code: "ERR_BAD_REQUEST", status: 400, response: { status: 400, data } });

describe("CREATE_ACCOUNT_PAGE (sign up)", () => {
  const trigger = "CREATE_ACCOUNT_PAGE";

  it("201 -> CREATEACCOUNTPAGE and a success toast", async () => {
    api.Addaccount.mockResolvedValue(res(201, { id: 1 }));
    const out = await harness.run({ type: trigger, payload: { name: "x" } });
    expect(api.Addaccount).toHaveBeenCalledWith({ name: "x" });
    expect(out).toStrictEqual([{ type: "CREATEACCOUNTPAGE", payload: { response: { id: 1 }, statusCode: 201 } }]);
    expect(toast.success).toHaveBeenCalledWith("created successfully", expect.any(Object));
  });

  it("stores a returned refresh_token in the token cookie", async () => {
    api.Addaccount.mockResolvedValue(res(201, { refresh_token: "r1" }));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("token", "r1", { path: "/" });
  });

  it("status 206 stores the access-denied cookie", async () => {
    api.Addaccount.mockResolvedValue(res(206, {}));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("access-denied", 206, { path: "/" });
  });

  it("duplicate email -> EMAIL_ERROR", async () => {
    api.Addaccount.mockRejectedValue(badRequest({ emailStatus: "Email exists", mobileStatus: "" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "EMAIL_ERROR", payload: "Email exists" },
    ]);
  });

  it("duplicate mobile only -> MOBILE_ERROR", async () => {
    api.Addaccount.mockRejectedValue(badRequest({ emailStatus: "", mobileStatus: "Mobile exists" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "MOBILE_ERROR", payload: "Mobile exists" },
    ]);
  });

  it("500 -> NETWORK_ERROR", async () => {
    api.Addaccount.mockRejectedValue(apiError(500));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([NETWORK]);
  });
});

describe("CREATE_ACCOUNT", () => {
  const trigger = "CREATE_ACCOUNT";

  it("200 -> CREATEACCOUNT", async () => {
    api.CreateAccountAction.mockResolvedValue(res(200, { id: 2 }));
    const out = await harness.run({ type: trigger, payload: { a: 1 } });
    expect(api.CreateAccountAction).toHaveBeenCalledWith({ a: 1 });
    expect(out).toStrictEqual([{ type: "CREATEACCOUNT", payload: { response: { id: 2 }, statusCode: 200 } }]);
  });

  it("refreshes the token cookie", async () => {
    api.CreateAccountAction.mockResolvedValue(res(200, { refresh_token: "r2" }));
    await harness.run({ type: trigger, payload: {} });
    expect(cookieSet).toHaveBeenCalledWith("token", "r2", { path: "/" });
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api.CreateAccountAction.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([UNAUTH]);
  });
});

describe("PROFILE-UPDATE", () => {
  const trigger = "PROFILE-UPDATE";

  it("200 -> PROFILEUPDATE and toasts the server message", async () => {
    api.UpdateProfile.mockResolvedValue(res(200, { message: "Profile saved" }));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toStrictEqual([
      { type: "PROFILEUPDATE", payload: { response: { message: "Profile saved" }, statusCode: 200 } },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Profile saved", expect.any(Object));
  });

  it("email clash -> UPDATE_PROFILE_EMAIL_ERROR", async () => {
    api.UpdateProfile.mockRejectedValue(badRequest({ emailStatus: "Email exists", mobileStatus: "" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "UPDATE_PROFILE_EMAIL_ERROR", payload: "Email exists" },
    ]);
  });

  it("mobile clash -> UPDATE_PROFILE_PHONE_NUM_ERROR", async () => {
    api.UpdateProfile.mockRejectedValue(badRequest({ emailStatus: "", mobileStatus: "Mobile exists" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "UPDATE_PROFILE_PHONE_NUM_ERROR", payload: "Mobile exists" },
    ]);
  });
});

describe("PASSWORD_UPDATE", () => {
  const trigger = "PASSWORD_UPDATE";

  it("200 -> PASSWORD-UPDATE with the message and a toast", async () => {
    api.UpdatePassword.mockResolvedValue(res(200, { message: "Password changed" }));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toStrictEqual([
      {
        type: "PASSWORD-UPDATE",
        payload: { response: { message: "Password changed" }, statusCode: 200, message: "Password changed" },
      },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Password changed", expect.any(Object));
  });

  it.each([400, 403])("%i -> UPDATE_CHANGEPASSWORD_ERROR", async (status) => {
    api.UpdatePassword.mockRejectedValue(apiError(status, "Wrong current password"));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toContainEqual({ type: "UPDATE_CHANGEPASSWORD_ERROR", payload: "Wrong current password" });
  });
});

describe("TWOSTEPVERIFY", () => {
  const trigger = "TWOSTEPVERIFY";

  it("200 -> TWO_STEP_VERIFY and a toast", async () => {
    api.TwoStepVerification.mockResolvedValue(res(200, { message: "Enabled" }));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toStrictEqual([
      { type: "TWO_STEP_VERIFY", payload: { response: { message: "Enabled" }, statusCode: 200 } },
    ]);
    expect(toast.success).toHaveBeenCalledWith("Enabled", expect.any(Object));
  });

  it("non-200 -> ERROR with the message", async () => {
    api.TwoStepVerification.mockResolvedValue(res(201, { message: "Failed" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "Failed" }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api.TwoStepVerification.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([UNAUTH]);
  });
});

describe("ACCOUNTDETAILS", () => {
  const trigger = "ACCOUNTDETAILS";

  it("200 -> ACCOUNT_DETAILS", async () => {
    api.AccountDetails.mockResolvedValue(res(200, { name: "A" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([
      { type: "ACCOUNT_DETAILS", payload: { response: { name: "A" }, statusCode: 200 } },
    ]);
  });

  it("non-200 -> ERROR with the message", async () => {
    api.AccountDetails.mockResolvedValue(res(201, { message: "Nope" }));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([{ type: "ERROR", payload: "Nope" }]);
  });

  it("ERR_NETWORK -> NETWORK_ERROR", async () => {
    api.AccountDetails.mockRejectedValue({ code: "ERR_NETWORK" });
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([NETWORK]);
  });
});
