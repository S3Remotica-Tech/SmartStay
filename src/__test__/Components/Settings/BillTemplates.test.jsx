/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import BillTemplates from "../../../Pages/Settings/BillTemplates/BillTemplates";
import { renderWithStore } from "../../testUtils";

vi.mock("../../../Pages/Settings/BillTemplates/Invoice", () => ({
  default: () => <div>invoice-templates</div>,
}));

const setup = (hostel = "h1") =>
  renderWithStore(<BillTemplates />, { preloadedState: { login: { selectedHostel_Id: hostel } } });

describe("BillTemplates", () => {
  it("requests the template list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "GET_TEMPLATE_LIST", payload: "h1" });
  });

  it("does not request templates without a hostel", () => {
    const { store } = setup("");
    expect(store.dispatched.find((a) => a.type === "GET_TEMPLATE_LIST")).toBeUndefined();
  });

  it("shows the invoice templates by default", () => {
    setup();
    expect(screen.getByText("Bill Templates")).toBeInTheDocument();
    expect(screen.getByText("invoice-templates")).toBeInTheDocument();
  });

  it("switches between the invoice and receipt tabs", () => {
    setup();
    fireEvent.click(screen.getByTestId("bill-templates-receipt-btn"));
    expect(screen.queryByText("invoice-templates")).not.toBeInTheDocument();
    expect(screen.getByText("Receipt", { selector: "div" })).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("bill-templates-invoice-btn"));
    expect(screen.getByText("invoice-templates")).toBeInTheDocument();
  });

  it("renders a back control", () => {
    setup();
    expect(screen.getByTestId("bill-templates-navigate-icon")).toBeInTheDocument();
  });
});
