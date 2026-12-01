/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import SettingsNotifications from "../../../Pages/Settings/SettingsNotifications";
import { renderWithStore } from "../../testUtils";

const setup = (whatsappSettings) =>
  renderWithStore(<SettingsNotifications />, {
    preloadedState: { InvoiceList: { whatsappSettings } },
  });

afterEach(() => vi.unstubAllEnvs());

describe("SettingsNotifications", () => {
  it("shows Coming Soon outside development", () => {
    setup([]);
    expect(screen.getByText("Notifications")).toBeInTheDocument();
    expect(screen.getByText("Coming Soon")).toBeInTheDocument();
  });

  describe("in development", () => {
    it("opens the WhatsApp settings and lists automations", () => {
      vi.stubEnv("MODE", "development");
      setup([true, false, false, false]);
      fireEvent.click(screen.getByTestId("settings-notifications-whatsapp-manage-and-automate-action"));
      expect(screen.getByText("Advance Generation Message")).toBeInTheDocument();
      expect(screen.getByText("Payment Receipt")).toBeInTheDocument();
      expect(screen.getAllByText("On")).toHaveLength(1);
      expect(screen.getAllByText("Off")).toHaveLength(3);
    });

    it("dispatches TOGGLE_WHATSAPP_SETTING with the inverted value", () => {
      vi.stubEnv("MODE", "development");
      const { store } = setup([true, false, false, false]);
      fireEvent.click(screen.getByTestId("settings-notifications-whatsapp-manage-and-automate-action"));
      fireEvent.click(screen.getByTestId("settings-notifications-toggle-checkbox-0"));
      fireEvent.click(screen.getByTestId("settings-notifications-toggle-checkbox-1"));
      expect(store.dispatched).toContainEqual({ type: "TOGGLE_WHATSAPP_SETTING", payload: { id: 0, value: false } });
      expect(store.dispatched).toContainEqual({ type: "TOGGLE_WHATSAPP_SETTING", payload: { id: 1, value: true } });
    });

    it("goes back to the list", () => {
      vi.stubEnv("MODE", "development");
      setup([]);
      fireEvent.click(screen.getByTestId("settings-notifications-whatsapp-manage-and-automate-action"));
      fireEvent.click(screen.getByTestId("settings-notifications-show-whats-app-settings-icon"));
      expect(screen.getByTestId("settings-notifications-whatsapp-manage-and-automate-action")).toBeInTheDocument();
    });
  });
});
