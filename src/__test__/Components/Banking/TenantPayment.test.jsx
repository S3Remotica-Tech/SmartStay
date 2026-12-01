/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import TenantPayment from "../../../Pages/Banking/TenantPayment";
import { renderWithStore } from "../../testUtils";

// The component passes no tenant options and an empty payment option list, so
// the mock always offers one selectable entry.
vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ value, onChange }, ref) {
    return (
      <select
        ref={ref}
        value={value?.value ?? ""}
        onChange={(e) => onChange(e.target.value ? { value: e.target.value, label: e.target.value } : null)}
      >
        <option value="">--</option>
        <option value="x">Pick</option>
      </select>
    );
  });
  return { default: Select, components: {} };
});

vi.mock("react-datepicker", () => ({
  default: ({ selected, onChange }) => (
    <input
      type="text"
      value={selected ? "picked" : ""}
      onChange={() => onChange(new Date(2026, 10, 5))}
    />
  ),
}));

vi.mock("../../../Pages/Banking/Works", () => ({
  default: ({ label }) => <div>works:{label}</div>,
}));

const setup = (props = {}, banking = {}) =>
  renderWithStore(<TenantPayment show handleClose={vi.fn()} {...props} />, {
    preloadedState: { login: { selectedHostel_Id: "h1" }, bankingDetails: banking },
  });

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const pick = (id) =>
  fireEvent.change(within(screen.getByTestId(id)).getByRole("combobox"), { target: { value: "x" } });
const submit = () => fireEvent.click(screen.getByTestId("tenant-payment-submit-btn"));

describe("TenantPayment", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Tenant Payment")).not.toBeInTheDocument();
  });

  it("renders the form and default invoice rows", () => {
    setup();
    expect(screen.getByText("Tenant Payment")).toBeInTheDocument();
    expect(screen.getByText("#INV-987")).toBeInTheDocument();
    expect(screen.getByText("#ADV-287")).toBeInTheDocument();
    expect(screen.getByTestId("tenant-payment-amount-apply-change-input-1")).toHaveValue(4500);
  });

  it("validates the required fields", () => {
    setup();
    submit();
    expect(screen.getByText("Please Select Tenant")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Amount Received")).toBeInTheDocument();
    expect(screen.getByText("Please Select Date")).toBeInTheDocument();
    expect(screen.getByText("Please Select Payment Method")).toBeInTheDocument();
    expect(screen.getByTestId("tenant-payment-submit-btn")).toHaveTextContent("Save");
  });

  it("clears a field error once it is filled", () => {
    setup();
    submit();
    change("tenant-payment-amount-received-inr-input", "100");
    expect(screen.queryByText("Please Enter Amount Received")).not.toBeInTheDocument();
  });

  it("recomputes the summary from received and applied amounts", () => {
    setup();
    change("tenant-payment-amount-received-inr-input", "6000");
    change("tenant-payment-amount-apply-change-input-2", "500");
    expect(screen.getByText("Amount used for Payments").nextSibling).toHaveTextContent("₹ 5,000");
    expect(screen.getByText("Balance").nextSibling).toHaveTextContent("₹ 1,000");
  });

  it("shows a negative balance in red", () => {
    setup();
    change("tenant-payment-amount-received-inr-input", "100");
    expect(screen.getByText("Balance").nextSibling).toHaveClass("text-red-500");
  });

  it("enters the Saving state on a valid submit and only clears the error action", () => {
    const { store } = setup();
    pick("tenant-payment-tenant-select");
    change("tenant-payment-amount-received-inr-input", "4500");
    fireEvent.change(within(screen.getByTestId("tenant-payment-date")).getByRole("textbox"), {
      target: { value: "x" },
    });
    pick("tenant-payment-payment-method-select");
    submit();
    const btn = screen.getByTestId("tenant-payment-submit-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving...");
    expect(store.dispatched.map((a) => a.type)).toEqual(["REMOVE_TENANT_PAYMENT_REDUCER_ERROR"]);
  });

  it("shows previews for chosen files", () => {
    URL.createObjectURL = vi.fn(() => "blob:x");
    setup();
    const file = new File(["a"], "proof.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("tenant-payment-attachments-proofs-if-any-file"), {
      target: { files: [file] },
    });
    expect(screen.getByTestId("tenant-payment-preview-img-0")).toBeInTheDocument();
  });

  it("toggles the how-it-works help", () => {
    setup();
    fireEvent.click(screen.getByTestId("tenant-payment-show-works-icon"));
    expect(screen.getByText("works:Tenant-Payment")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText("works:Tenant-Payment")).not.toBeInTheDocument();
  });

  it("closes from Cancel and the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("tenant-payment-cancel-btn"));
    fireEvent.click(screen.getByTestId("tenant-payment-close-icon"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("closes when the store reports a created payment", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { createTenantPaymentSuccessCode: 201 });
    expect(close).toHaveBeenCalled();
  });
});
