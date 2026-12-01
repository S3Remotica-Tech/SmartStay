/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import UPI from "../../../Pages/Banking/AddMethod/UPI";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange }, ref) {
    return (
      <select
        ref={ref}
        value={value?.value ?? ""}
        onChange={(e) => onChange(options.find((o) => o.value === e.target.value) || null)}
      >
        <option value="">--</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  });
  return { default: Select };
});

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<UPI handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      UsersList: {},
      createAccount: {},
      bankingDetails: { OverviewBankDetails: { bankId: "b1", bankName: "SBI" }, ...banking },
      ...extra,
    },
  });

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const save = () => fireEvent.click(screen.getByTestId("upi-save-upi-btn"));
const addSaga = (store) => store.dispatched.find((a) => a.type === "ADD_PAYMENT_METHOD_SAGA");

describe("UPI", () => {
  it("shows the linked bank read-only", () => {
    setup();
    const bank = screen.getByTestId("upi-linked-bank-input");
    expect(bank).toHaveValue("SBI");
    expect(bank).toBeDisabled();
  });

  it("offers the supported UPI apps", () => {
    setup();
    const select = within(screen.getByTestId("upi-upi-app-select"));
    expect(select.getByRole("option", { name: "Google Pay" })).toBeInTheDocument();
    expect(select.getByRole("option", { name: "PhonePe" })).toBeInTheDocument();
  });

  it("validates the required fields and does not save", () => {
    const { store } = setup();
    save();
    expect(screen.getByText("Please select UPI app")).toBeInTheDocument();
    expect(screen.getByText("Please Enter UPI ID")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Display Name")).toBeInTheDocument();
    expect(addSaga(store)).toBeUndefined();
  });

  it("flags an invalid UPI ID while typing", () => {
    setup();
    change("upi-upi-id-input", "bad");
    expect(screen.getByText("Enter a valid UPI ID")).toBeInTheDocument();
    change("upi-upi-id-input", "smart@oksbi");
    expect(screen.queryByText("Enter a valid UPI ID")).not.toBeInTheDocument();
  });

  it("rejects an invalid UPI ID on save", () => {
    const { store } = setup();
    change("upi-upi-id-input", "bad");
    save();
    expect(screen.getByText("Please Enter a Valid UPI ID")).toBeInTheDocument();
    expect(addSaga(store)).toBeUndefined();
  });

  it("flags an emptied display name", () => {
    setup();
    change("upi-display-name-input", "x");
    change("upi-display-name-input", " ");
    expect(screen.getByText("Please Enter Display Name")).toBeInTheDocument();
  });

  it("saves the UPI method and shows the saving state", () => {
    const { store } = setup();
    fireEvent.change(within(screen.getByTestId("upi-upi-app-select")).getByRole("combobox"), {
      target: { value: "GPAY" },
    });
    change("upi-upi-id-input", "smart@oksbi");
    change("upi-display-name-input", "  Gpay UPI ");
    change("upi-description-textarea", " note ");
    save();

    expect(addSaga(store)).toEqual({
      type: "ADD_PAYMENT_METHOD_SAGA",
      payload: {
        hostelId: "h1",
        bankId: "b1",
        paymentMethod: "UPI",
        upiId: "smart@oksbi",
        upiApp: "GPAY",
        displayName: "Gpay UPI",
        description: "note",
        qrImage: "",
      },
    });
    const btn = screen.getByTestId("upi-save-upi-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving");
  });

  it("previews and removes the QR image", () => {
    URL.createObjectURL = vi.fn(() => "blob:qr");
    setup();
    const file = new File(["a"], "qr.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("upi-add-qr-image-file"), { target: { files: [file] } });
    expect(screen.getByAltText("preview")).toBeInTheDocument();
    expect(screen.getByText("qr.png")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("upi-btn"));
    expect(screen.queryByAltText("preview")).not.toBeInTheDocument();
  });

  it("closes from Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("upi-cancel-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("closes when the store reports success", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { addPaymentMethodSuccessCode: 201 });
    expect(close).toHaveBeenCalled();
  });

  it("shows and clears an API error", () => {
    const { store } = setup({}, { addPaymentError: "Duplicate UPI" });
    expect(screen.getByText("Duplicate UPI")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_PAYEMNT_METHOD_BANKING_ERROR" });
  });

  it("clears network and access restriction errors", () => {
    const { store } = setup({}, {}, { createAccount: { networkError: "offline" } });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
    expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
  });
});
