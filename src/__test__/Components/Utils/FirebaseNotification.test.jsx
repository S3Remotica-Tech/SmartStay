/* eslint-env vitest */
import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({
  apps: [],
  initializeApp: vi.fn(),
  getMessaging: vi.fn(),
  onMessage: vi.fn(),
}));

vi.mock("firebase/app", () => ({
  getApps: () => h.apps,
  initializeApp: (...a) => h.initializeApp(...a),
}));
vi.mock("firebase/messaging", () => ({
  getMessaging: (...a) => h.getMessaging(...a),
  onMessage: (...a) => h.onMessage(...a),
}));

describe("FirebaseNotification", () => {
  beforeEach(() => {
    vi.resetModules();
    h.apps = [];
    h.initializeApp.mockReset().mockReturnValue({ name: "new-app" });
    h.getMessaging.mockReset().mockReturnValue({ id: "msg" });
    h.onMessage.mockReset();
  });

  it("initializes the app when none exists and exposes messaging", async () => {
    const mod = await import("../../../Utils/FirebaseNotification");
    expect(h.initializeApp).toHaveBeenCalledTimes(1);
    expect(h.initializeApp.mock.calls[0][0]).toMatchObject({
      projectId: "smart-stay-7da3c",
      messagingSenderId: "251194789789",
    });
    expect(h.getMessaging).toHaveBeenCalledWith({ name: "new-app" });
    expect(mod.default).toEqual({ name: "new-app" });
    expect(mod.messaging).toEqual({ id: "msg" });
  });

  it("reuses the existing app", async () => {
    h.apps = [{ name: "existing" }];
    const mod = await import("../../../Utils/FirebaseNotification");
    expect(h.initializeApp).not.toHaveBeenCalled();
    expect(h.getMessaging).toHaveBeenCalledWith({ name: "existing" });
    expect(mod.default).toEqual({ name: "existing" });
  });

  it("onMessageListener forwards payloads and returns the unsubscribe", async () => {
    const unsub = vi.fn();
    h.onMessage.mockImplementation((m, cb) => {
      cb({ notification: { title: "T" } });
      return unsub;
    });
    const { onMessageListener, messaging } = await import("../../../Utils/FirebaseNotification");
    const cb = vi.fn();
    const result = onMessageListener(cb);
    expect(h.onMessage).toHaveBeenCalledWith(messaging, expect.any(Function));
    expect(cb).toHaveBeenCalledWith({ notification: { title: "T" } });
    expect(result).toBe(unsub);
  });
});
