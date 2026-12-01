/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Cookies from "universal-cookie";
import { renderWithStore } from "../../testUtils";
import Logout from "../../../Components/Logout";

describe("Logout dialog", () => {
  beforeEach(() => {
    new Cookies().remove("v2-token", { path: "/" });
    localStorage.clear();
  });

  it("renders nothing when hidden", () => {
    renderWithStore(<Logout show={false} handleClose={() => {}} />, { preloadedState: { login: {} } });
    expect(screen.queryByText("Logout?")).not.toBeInTheDocument();
  });

  it("shows the confirmation text and buttons", () => {
    renderWithStore(<Logout show handleClose={() => {}} />, { preloadedState: { login: {} } });
    expect(screen.getByText("Logout?")).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want Logout?")).toBeInTheDocument();
    expect(screen.getByTestId("logout-logout-btn")).toHaveTextContent("Logout");
  });

  it("Cancel calls handleClose", () => {
    const handleClose = vi.fn();
    renderWithStore(<Logout show handleClose={handleClose} />, { preloadedState: { login: {} } });
    fireEvent.click(screen.getByTestId("logout-cancel-btn"));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("without a token it logs out locally and shows the loading state", () => {
    const { store } = renderWithStore(<Logout show handleClose={() => {}} />, { preloadedState: { login: {} } });
    fireEvent.click(screen.getByTestId("logout-logout-btn"));
    expect(store.dispatched.map((a) => a.type)).toEqual(["LOGOUTLOADING", "LOGOUTADMINSAGA", "LOG_OUT", "RESET_ALL"]);
    expect(store.dispatched[1].payload).toEqual({ source: "WEB" });
    expect(screen.getByTestId("logout-logout-btn")).toBeDisabled();
    expect(screen.getByText("Logging out...")).toBeInTheDocument();
    expect(localStorage.getItem("login")).toBeTruthy();
  });

  it("with a token it only dispatches the saga and waits", () => {
    new Cookies().set("v2-token", "abc", { path: "/" });
    const { store } = renderWithStore(<Logout show handleClose={() => {}} />, { preloadedState: { login: {} } });
    fireEvent.click(screen.getByTestId("logout-logout-btn"));
    expect(store.dispatched.map((a) => a.type)).toEqual(["LOGOUTLOADING", "LOGOUTADMINSAGA"]);
  });

  it("on status 200 it clears session, closes and resets the reducer", () => {
    vi.useFakeTimers();
    localStorage.setItem("loginId", "5");
    const handleClose = vi.fn();
    const { store } = renderWithStore(<Logout show handleClose={handleClose} />, {
      preloadedState: { login: { logoutAdminStatusCode: 200 } },
    });
    expect(store.dispatched.map((a) => a.type)).toEqual(["LOG_OUT", "RESET_ALL"]);
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("loginId")).toBe("");
    vi.advanceTimersByTime(1000);
    expect(store.dispatched.map((a) => a.type)).toContain("REMOVE_LOGOUT_ADMIN");
    vi.useRealTimers();
  });
});
