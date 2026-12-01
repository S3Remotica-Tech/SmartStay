/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Approve from "../../../Pages/Request/Approve";
import { renderWithStore } from "../../testUtils";

vi.mock("react-datepicker", () => ({
  default: ({ placeholderText }) => <input placeholder={placeholderText} />,
}));

describe("Approve", () => {
  it("renders nothing when hidden", () => {
    renderWithStore(<Approve show={false} handleClose={vi.fn()} />);
    expect(screen.queryByText("Assign Amenity")).not.toBeInTheDocument();
  });

  it("shows the (static) request summary", () => {
    renderWithStore(<Approve show handleClose={vi.fn()} />);
    expect(screen.getByText("Assign Amenity")).toBeInTheDocument();
    expect(screen.getByText("Jon Snow")).toBeInTheDocument();
    expect(screen.getByText("Wifi")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Select Date")).toBeInTheDocument();
  });

  it("closes from the close icon and Cancel", () => {
    const close = vi.fn();
    renderWithStore(<Approve show handleClose={close} />);
    fireEvent.click(screen.getByTestId("approve-close-icon"));
    fireEvent.click(screen.getByTestId("approve-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("Approve dispatches nothing (not yet wired)", () => {
    const { store } = renderWithStore(<Approve show handleClose={vi.fn()} />);
    fireEvent.click(screen.getByTestId("approve-approve-btn"));
    expect(store.dispatched).toHaveLength(0);
  });
});
