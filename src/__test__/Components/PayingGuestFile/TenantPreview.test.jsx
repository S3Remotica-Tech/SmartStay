/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TenantPreview from "../../../Pages/PayingGuestFile/TenantPreview";

const baseStay = {
  floor: "Floor 1",
  room: "R101",
  bed: "B1",
  joiningDate: "01/12/2026",
  bookingDate: "28/11/2026",
  stayType: "LONG",
  rentAmount: 8000,
  rentMode: "full",
  rentFirst: 8000,
  advanceAmount: 5000,
  isAdvanceRefused: false,
  bookingAmount: 1500,
  modeOfPayment: "UPI",
  transactionId: "TXN123",
  nonRefundable: [{ type: "maintenance", amount: 500 }],
  oneTime: [],
  amenities: [],
};

const basePersonal = {
  name: "Asha Rao",
  mobile: "9876543210",
  email: "asha@example.com",
  idProof: "Aadhaar",
  address: "12 MG Road",
  addressLater: false,
  guardians: [],
};

const setup = (props = {}) => {
  const handlers = {
    onConfirmChange: vi.fn(),
    onEdit: vi.fn(),
    onBack: vi.fn(),
    onSaveDraft: vi.fn(),
    onConfirm: vi.fn(),
  };
  const utils = render(
    <TenantPreview
      flow="checkin"
      property="Green PG"
      personal={basePersonal}
      stay={baseStay}
      docs={{}}
      confirmed
      canSubmit
      {...handlers}
      {...props}
    />,
  );
  return { ...handlers, ...utils };
};

const confirmBtn = () => screen.getByTestId("tenant-preview-confirm-btn");

describe("TenantPreview", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });

  it("renders the check-in summary", () => {
    setup();
    expect(screen.getAllByText("Asha Rao").length).toBeGreaterThan(0);
    expect(screen.getByText("Check-in")).toBeInTheDocument();
    expect(screen.getByText("Accommodation")).toBeInTheDocument();
    expect(screen.getByText("Rental & Billing")).toBeInTheDocument();
    expect(screen.getByText("Green PG")).toBeInTheDocument();
    expect(screen.getByText("R101 · B1")).toBeInTheDocument();
    expect(screen.getByText("Long Stay")).toBeInTheDocument();
    expect(screen.getByText("Full rent for the first month")).toBeInTheDocument();
    expect(screen.getByText("Confirm Check-in")).toBeInTheDocument();
  });

  it("renders the booking summary instead of rental sections", () => {
    setup({ flow: "booking" });
    expect(screen.getByText("Booking")).toBeInTheDocument();
    expect(screen.getByText("Booking Details")).toBeInTheDocument();
    expect(screen.getByText("Booking Payment")).toBeInTheDocument();
    expect(screen.getByText("TXN123")).toBeInTheDocument();
    expect(screen.getByText("UPI")).toBeInTheDocument();
    expect(screen.getByText("Booking summary")).toBeInTheDocument();
    expect(screen.queryByText("Rental & Billing")).not.toBeInTheDocument();
    expect(screen.queryByText(/Estimates only/)).not.toBeInTheDocument();
    expect(screen.getByText("Confirm Booking")).toBeInTheDocument();
  });

  it("labels the check-in billing summary as an estimate", () => {
    setup();
    expect(screen.getByText("Billing summary · estimate")).toBeInTheDocument();
    expect(screen.getByText(/Estimates only/)).toBeInTheDocument();
    expect(screen.getByText("Security deposit (refundable)")).toBeInTheDocument();
    expect(screen.getByText("Base rent (full)")).toBeInTheDocument();
  });

  it("labels base rent by rent mode", () => {
    setup({ stay: { ...baseStay, rentMode: "prorated" } });
    expect(screen.getByText("Base rent (pro-rata, current month)")).toBeInTheDocument();
  });

  it("hides the deposit when the advance is refused", () => {
    setup({ stay: { ...baseStay, isAdvanceRefused: true } });
    expect(screen.queryByText("Security deposit")).not.toBeInTheDocument();
    expect(screen.queryByText("Security deposit (refundable)")).not.toBeInTheDocument();
  });

  it("shows security deposit and non-refundable charges with tags", () => {
    setup();
    expect(screen.getByText("Security deposit")).toBeInTheDocument();
    expect(screen.getByText("Refundable")).toBeInTheDocument();
    expect(screen.getByText("maintenance")).toBeInTheDocument();
    expect(screen.getByText("Non-refundable")).toBeInTheDocument();
    expect(screen.getByText("Deducted from the deposit")).toBeInTheDocument();
  });

  it("lists amenities with estimates and adds them to the summary", () => {
    const amenities = [
      { key: "a1", name: "wifi", planName: "Monthly", frequency: "Monthly", price: "300", estimate: 300 },
      { key: "a2", name: "laundry", planName: "Once", frequency: "Once", price: "100", oneTime: true, estimate: 100 },
    ];
    setup({ stay: { ...baseStay, amenities } });
    expect(screen.getByText("Amenities")).toBeInTheDocument();
    expect(screen.getByText("wifi")).toBeInTheDocument();
    expect(screen.getByText("laundry")).toBeInTheDocument();
    expect(screen.getByText("One-time")).toBeInTheDocument();
    expect(screen.getAllByText("first charge (est.)")).toHaveLength(2);
    expect(screen.getByText("Amenities (first charges)")).toBeInTheDocument();
  });

  it("omits the amenities section when there are none or in booking flow", () => {
    const { unmount } = setup();
    expect(screen.queryByText("Amenities")).not.toBeInTheDocument();
    unmount();
    const amenities = [{ key: "a1", name: "wifi", planName: "P", frequency: "Monthly", price: "1", estimate: 1 }];
    setup({ flow: "booking", stay: { ...baseStay, amenities } });
    expect(screen.queryByText("Amenities")).not.toBeInTheDocument();
  });

  it("shows guardians and hides the address when address is deferred", () => {
    setup({
      personal: {
        ...basePersonal,
        addressLater: true,
        guardians: [{ name: "Ravi", mobile: "9000000000" }],
      },
    });
    expect(screen.getByText("Ravi · 9000000000")).toBeInTheDocument();
    expect(screen.queryByText("12 MG Road")).not.toBeInTheDocument();
  });

  it("shows address and no guardian field by default", () => {
    setup();
    expect(screen.getByText("12 MG Road")).toBeInTheDocument();
    expect(screen.queryByText("Guardian")).not.toBeInTheDocument();
  });

  it("shows the documents section for check-in only when a document exists", () => {
    const { unmount } = setup();
    expect(screen.queryByText("Documents")).not.toBeInTheDocument();
    unmount();

    setup({ docs: { aadhaar: "https://cdn.test/files/aadhaar%20card.pdf" } });
    expect(screen.getByText("Documents")).toBeInTheDocument();
    expect(screen.getByText("Aadhaar Card")).toBeInTheDocument();
    expect(screen.getByText("aadhaar card.pdf")).toBeInTheDocument();
    expect(screen.queryByText("PAN Card")).not.toBeInTheDocument();
  });

  it("previews an uploaded image file", () => {
    const file = new File(["x"], "pan.png", { type: "image/png" });
    setup({ docs: { pan: file } });
    expect(screen.getByAltText("PAN Card")).toHaveAttribute("src", "blob:preview");
    expect(screen.getByText("pan.png")).toBeInTheDocument();
  });

  it("routes each section's Edit to the step that owns the data", () => {
    const { onEdit } = setup({ docs: { aadhaar: "a.pdf" } });
    fireEvent.click(screen.getByLabelText("Edit Personal Details"));
    fireEvent.click(screen.getByLabelText("Edit Accommodation"));
    fireEvent.click(screen.getByLabelText("Edit Rental & Billing"));
    fireEvent.click(screen.getByLabelText("Edit Documents"));
    expect(onEdit.mock.calls.map((c) => c[0])).toEqual([1, 2, 2, 3]);
  });

  it("calls onBack and onSaveDraft", () => {
    const { onBack, onSaveDraft } = setup();
    fireEvent.click(screen.getByTestId("tenant-preview-back-btn"));
    fireEvent.click(screen.getByTestId("tenant-preview-save-draft-btn"));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onSaveDraft).toHaveBeenCalledTimes(1);
  });

  it("reports checkbox changes without submitting", () => {
    const { onConfirmChange, onConfirm } = setup({ confirmed: false });
    fireEvent.click(screen.getByTestId("tenant-preview-tenant-confirm-checkbox"));
    expect(onConfirmChange).toHaveBeenCalledWith(true);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("submits only through the Confirm button", () => {
    const { onConfirm } = setup();
    expect(confirmBtn()).not.toBeDisabled();
    fireEvent.click(confirmBtn());
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("disables Confirm until confirmed, and when canSubmit is false or a draft is saving", () => {
    const { unmount } = setup({ confirmed: false });
    expect(confirmBtn()).toBeDisabled();
    unmount();
    const second = setup({ canSubmit: false });
    expect(confirmBtn()).toBeDisabled();
    second.unmount();
    setup({ draftSaving: true });
    expect(confirmBtn()).toBeDisabled();
    expect(screen.getByTestId("tenant-preview-save-draft-btn")).toHaveTextContent("Saving...");
    expect(screen.getByTestId("tenant-preview-save-draft-btn")).toBeDisabled();
  });

  it("locks the form while submitting", () => {
    const { onConfirm } = setup({ submitting: true });
    expect(confirmBtn()).toBeDisabled();
    expect(confirmBtn()).toHaveTextContent("Checking in...");
    expect(screen.getByTestId("tenant-preview-back-btn")).toBeDisabled();
    expect(screen.getByTestId("tenant-preview-save-draft-btn")).toBeDisabled();
    expect(screen.getByTestId("tenant-preview-tenant-confirm-checkbox")).toBeDisabled();
    fireEvent.click(confirmBtn());
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("shows Booking... while submitting a booking", () => {
    setup({ flow: "booking", submitting: true });
    expect(confirmBtn()).toHaveTextContent("Booking...");
  });

  it("displays an error message when provided", () => {
    setup({ error: "Mobile number already exists" });
    expect(screen.getByText("Mobile number already exists")).toBeInTheDocument();
  });
});
