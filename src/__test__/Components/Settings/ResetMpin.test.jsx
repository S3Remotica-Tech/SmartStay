/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ResetMpin from "../../../Pages/Settings/ResetPin/ResetMpin";
import { renderWithStore } from "../../testUtils";

const setup = (props = {}) => renderWithStore(<ResetMpin show handleClose={vi.fn()} {...props} />);

const newPin = (i) => screen.getByTestId(`reset-mpin-create-a-new-m-pin-ensure-it-input-${i}`);
const confirmPin = (i) => screen.getByTestId(`reset-mpin-create-a-new-m-pin-ensure-it-input-2-${i}`);

describe("ResetMpin", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Set a New MPIN")).not.toBeInTheDocument();
  });

  it("renders four boxes for each of the new and confirm pin", () => {
    setup();
    expect(screen.getByText("Set a New MPIN")).toBeInTheDocument();
    expect(screen.getByText("Enter New MPIN")).toBeInTheDocument();
    expect(screen.getByText("Confirm New MPIN")).toBeInTheDocument();
    [0, 1, 2, 3].forEach((i) => {
      expect(newPin(i)).toBeInTheDocument();
      expect(confirmPin(i)).toBeInTheDocument();
    });
  });

  it("accepts a single digit and moves focus to the next box", () => {
    setup();
    fireEvent.change(newPin(0), { target: { value: "5" } });
    expect(newPin(0)).toHaveValue("5");
    expect(newPin(1)).toHaveFocus();
  });

  it("rejects non-digit characters", () => {
    setup();
    fireEvent.change(newPin(0), { target: { value: "a" } });
    expect(newPin(0)).toHaveValue("");
  });

  it("backspace on an empty box focuses the previous one", () => {
    setup();
    fireEvent.change(confirmPin(0), { target: { value: "1" } });
    fireEvent.keyDown(confirmPin(1), { key: "Backspace" });
    expect(confirmPin(0)).toHaveFocus();
  });

  it("closes from the icon and cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("reset-mpin-close-icon"));
    fireEvent.click(screen.getByTestId("reset-mpin-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("Proceed does not dispatch anything yet", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("reset-mpin-proceed-btn"));
    expect(store.dispatched).toHaveLength(0);
  });
});
