/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";
import WebNotification from "../../../Utils/WebNotification";

const state = { login: { selectedHostel_Id: "H7" } };

describe("WebNotification", () => {
  let play;
  let audioInstances;
  beforeEach(() => {
    // component selects the whole state; react-redux warns about it
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    audioInstances = [];
    play = vi.fn(() => Promise.resolve());
    vi.stubGlobal(
      "Audio",
      vi.fn(function (src) {
        this.src = src;
        this.play = play;
        audioInstances.push(this);
      }),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders title and message, visible after mount", () => {
    const { container } = renderWithStore(<WebNotification title="Hello" message="World" />, {
      preloadedState: state,
    });
    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("World")).toBeInTheDocument();
    expect(container.firstChild.style.opacity).toBe("1");
    expect(container.firstChild.style.transform).toBe("translateX(0)");
  });

  it("plays the sound at low volume", () => {
    renderWithStore(<WebNotification title="a" message="b" />, { preloadedState: state });
    expect(audioInstances).toHaveLength(1);
    expect(audioInstances[0].src).toBe("/new-notification.mp3");
    expect(audioInstances[0].volume).toBe(0.2);
    expect(play).toHaveBeenCalled();
  });

  it("swallows audio play rejections", async () => {
    play.mockReturnValue(Promise.reject(new Error("blocked")));
    renderWithStore(<WebNotification title="a" message="b" />, { preloadedState: state });
    await Promise.resolve();
    expect(screen.getByText("a")).toBeInTheDocument();
  });

  it("refreshes compliance list and hostel details for the selected hostel", () => {
    const { store } = renderWithStore(<WebNotification title="a" message="b" />, {
      preloadedState: state,
    });
    expect(store.dispatched).toEqual([
      { type: "COMPLIANCE-LIST", payload: { hostelId: "H7" } },
      { type: "PARTICULAR_HOSTEL_DETAILS", payload: { hostel_id: "H7" } },
    ]);
  });
});
