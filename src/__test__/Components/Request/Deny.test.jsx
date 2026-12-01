/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Deny from "../../../Pages/Request/Deny";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", () => ({
  default: ({ options = [], placeholder }) => (
    <select aria-label={placeholder}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

describe("Deny", () => {
  it("renders nothing when hidden", () => {
    renderWithStore(<Deny show={false} handleClose={vi.fn()} heading="Deny Request" />);
    expect(screen.queryByText("Deny Request")).not.toBeInTheDocument();
  });

  it("shows the heading, status options and commands box", () => {
    renderWithStore(<Deny show handleClose={vi.fn()} heading="Deny Request" />);
    expect(screen.getByText("Deny Request")).toBeInTheDocument();
    expect(screen.getByText("On Hold")).toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
    expect(screen.getByTestId("deny-commands-textarea")).toBeInTheDocument();
  });

  it("closes from the close icon and Cancel", () => {
    const close = vi.fn();
    renderWithStore(<Deny show handleClose={close} heading="Deny" />);
    fireEvent.click(screen.getByTestId("deny-close-icon"));
    fireEvent.click(screen.getByTestId("deny-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });
});
