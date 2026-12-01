/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AddMethod from "../../../Pages/Banking/AddMethod/AddMethod";
import { renderWithStore } from "../../testUtils";

vi.mock("../../../Pages/Banking/AddMethod/UPI", () => ({ default: () => <div>upi-form</div> }));
vi.mock("../../../Pages/Banking/AddMethod/Credit", () => ({ default: () => <div>credit-form</div> }));
vi.mock("../../../Pages/Banking/AddMethod/Debit", () => ({ default: () => <div>debit-form</div> }));

describe("AddMethod", () => {
  it("opens on the UPI form", () => {
    renderWithStore(<AddMethod handleClose={vi.fn()} />);
    expect(screen.getByText("Add Payment Method")).toBeInTheDocument();
    expect(screen.getByTestId("add-method-type-radio-0")).toBeChecked();
    expect(screen.getByText("upi-form")).toBeInTheDocument();
  });

  it("switches between the card forms", () => {
    renderWithStore(<AddMethod handleClose={vi.fn()} />);
    fireEvent.click(screen.getByTestId("add-method-type-radio-1"));
    expect(screen.getByText("credit-form")).toBeInTheDocument();
    expect(screen.queryByText("upi-form")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("add-method-type-radio-2"));
    expect(screen.getByText("debit-form")).toBeInTheDocument();
    expect(screen.queryByText("credit-form")).not.toBeInTheDocument();
  });

  it("closes from the close button", () => {
    const close = vi.fn();
    renderWithStore(<AddMethod handleClose={close} />);
    fireEvent.click(screen.getByTestId("add-method-close-btn"));
    expect(close).toHaveBeenCalled();
  });
});
