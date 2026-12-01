import { vi } from "vitest";
import { createSagaHarness, apiError } from "./sagaTestUtils";

vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("react-toastify/dist/ReactToastify.css", () => ({}));
vi.mock("../../Redux/Action/ForgetAction", () => ({
  forgetpage: vi.fn(),
  otpSend: vi.fn(),
  OTPverificationForForgotPassword: vi.fn(),
}));

import { toast } from "react-toastify";
import * as api from "../../Redux/Action/ForgetAction";
import ForgetSaga from "../../Redux/SagaMiddleware/ForgetSaga";

const NETWORK = { type: "NETWORK_ERROR", payload: "Network error occurred" };
const UNAUTH = { type: "UN-AUTHORIZED", payload: "Access Denied" };
const RESTRICTED = { type: "ACCESS_RESTRICTION_ERROR", payload: "Access Restricted" };

let harness;
beforeEach(() => {
  vi.clearAllMocks();
  harness = createSagaHarness(ForgetSaga);
});
afterEach(() => harness.stop());

const ok = (data) => ({ status: 200, data });

describe("FORGETPAGE (change password)", () => {
  const trigger = "FORGETPAGE";
  const payload = { email: "a@b.com", password: "x" };

  it("calls the API, puts NEWPASSWORD_LIST and shows a success toast", async () => {
    api.forgetpage.mockResolvedValue(ok({ message: "done" }));
    const out = await harness.run({ type: trigger, payload });
    expect(api.forgetpage).toHaveBeenCalledWith(payload);
    expect(out).toStrictEqual([
      { type: "NEWPASSWORD_LIST", payload: { response: { message: "done" }, statusCode: 200 } },
    ]);
    expect(toast.success).toHaveBeenCalledWith("updated successfully", expect.any(Object));
  });

  it("non-200 success status does nothing", async () => {
    api.forgetpage.mockResolvedValue({ status: 204 });
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it.each([400, 404, 403])("%i -> FORGOT_CHANGE_ERROR with the server message", async (status) => {
    api.forgetpage.mockRejectedValue(apiError(status, "Invalid"));
    const out = await harness.run({ type: trigger, payload });
    expect(out).toContainEqual({ type: "FORGOT_CHANGE_ERROR", payload: "Invalid" });
  });

  it("403 also raises ACCESS_RESTRICTION_ERROR", async () => {
    api.forgetpage.mockRejectedValue(apiError(403, "Invalid"));
    expect(await harness.run({ type: trigger, payload })).toContainEqual(RESTRICTED);
  });

  it("401 -> UN-AUTHORIZED only", async () => {
    api.forgetpage.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([UNAUTH]);
  });

  it("500 -> NETWORK_ERROR", async () => {
    api.forgetpage.mockRejectedValue(apiError(500));
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([NETWORK]);
  });

  it("ERR_NETWORK -> NETWORK_ERROR", async () => {
    api.forgetpage.mockRejectedValue({ code: "ERR_NETWORK" });
    expect(await harness.run({ type: trigger, payload })).toStrictEqual([NETWORK]);
  });
});

describe("OTPSEND", () => {
  const trigger = "OTPSEND";

  it("puts OTP_SEND with the userId and shows a toast", async () => {
    api.otpSend.mockResolvedValue(ok({ userId: 42 }));
    const out = await harness.run({ type: trigger, payload: { email: "a@b.com" } });
    expect(api.otpSend).toHaveBeenCalledWith({ email: "a@b.com" });
    expect(out).toStrictEqual([
      { type: "OTP_SEND", payload: { response: { userId: 42 }, statusCode: 200, userId: 42 } },
    ]);
    expect(toast.success).toHaveBeenCalledWith("OTP has been sent successfully", expect.any(Object));
  });

  it.each([400, 404])("%i -> EMAIL_ERROR with the server message", async (status) => {
    api.otpSend.mockRejectedValue(apiError(status, "Email not found"));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toStrictEqual([{ type: "EMAIL_ERROR", payload: "Email not found" }]);
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("401 -> UN-AUTHORIZED", async () => {
    api.otpSend.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([UNAUTH]);
  });

  it("500 -> NETWORK_ERROR", async () => {
    api.otpSend.mockRejectedValue(apiError(500));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([NETWORK]);
  });
});

describe("OTPVERIFYFORGOTPASSWORD", () => {
  const trigger = "OTPVERIFYFORGOTPASSWORD";

  it("puts OTPVERIFY_FORGOT_PASSWORD with the Otp", async () => {
    api.OTPverificationForForgotPassword.mockResolvedValue(ok({ Otp: "1234" }));
    const out = await harness.run({ type: trigger, payload: { otp: "1234" } });
    expect(api.OTPverificationForForgotPassword).toHaveBeenCalledWith({ otp: "1234" });
    expect(out).toStrictEqual([
      { type: "OTPVERIFY_FORGOT_PASSWORD", payload: { response: { Otp: "1234" }, statusCode: 200, Otp: "1234" } },
    ]);
  });

  it.each([400, 403, 404])("%i -> OTP_INVALID_ERROR with the server message", async (status) => {
    api.OTPverificationForForgotPassword.mockRejectedValue(apiError(status, "Wrong OTP"));
    const out = await harness.run({ type: trigger, payload: {} });
    expect(out).toContainEqual({ type: "OTP_INVALID_ERROR", payload: "Wrong OTP" });
  });

  it("401 -> UN-AUTHORIZED only", async () => {
    api.OTPverificationForForgotPassword.mockRejectedValue(apiError(401));
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([UNAUTH]);
  });

  it("ERR_NETWORK -> NETWORK_ERROR", async () => {
    api.OTPverificationForForgotPassword.mockRejectedValue({ code: "ERR_NETWORK" });
    expect(await harness.run({ type: trigger, payload: {} })).toStrictEqual([NETWORK]);
  });
});
