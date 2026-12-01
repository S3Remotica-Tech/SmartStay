/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  location: { state: { data: { customerId: "c1" } } },
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
    useLocation: () => mocks.location,
  };
});

vi.mock("react-select", () => ({
  default: ({ options, value, onChange }) => (
    <select
      value={value?.value || ""}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value))}
    >
      <option value="">Select</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("antd", async () => {
  const React = await import("react");
  const DatePicker = React.forwardRef(function DatePicker({ "data-testid": testId }, ref) {
    return <input ref={ref} data-testid={testId} />;
  });
  return { DatePicker };
});

vi.mock("../../../Pages/ElectrictyFile/AddRoomReading", () => ({
  default: () => <div data-testid="room-reading-stub" />,
}));

import dayjs from "dayjs";
import FinalSettlement from "../../../Pages/CustomerFile/FinalSettlement";
import { renderWithStore } from "../../testUtils";

const details = (over = {}) => ({
  customerInfo: { fullName: "Asha Rao", initials: "AR", countryCode: "91", mobile: "9876543210", rentAmount: 5000 },
  stayInfo: {},
  currentMonthRentInfo: {
    fullRent: 4000,
    currentMonthPayableAmount: 1500,
    currentRentPaid: 0,
    rentDifference: 200,
    discountAmount: 0,
  },
  settlementInfo: { isRefundable: false, amountTobePaid: 1000, refundableAdvance: 700, electricityAmount: 120 },
  deductionsInfo: { listDeductions: [], pendingAmount: 0 },
  ebInfo: { isHostelReading: true },
  ...over,
});

const setup = ({ details: d = details(), users = {}, invoice = {} } = {}) =>
  renderWithStore(<FinalSettlement />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      InvoiceList: {
        finalSettlementGetStatusCode: 200,
        finalSettlementDetails: d,
        ...invoice,
      },
      UsersList: { ...users },
    },
  });

const openDeductions = () => fireEvent.click(screen.getByTestId("final-settlement-deductions-pending-add-note-action"));
const addRow = () => fireEvent.click(screen.getByTestId("final-settlement-add-action-2"));
const amountInput = (i = 0) => screen.getByTestId(`final-settlement-input-change-amount-input-${i}`);
const pickReason = (v, i = 0) =>
  fireEvent.change(within(screen.getByTestId(`final-settlement-select-${i}`)).getByRole("combobox"), {
    target: { value: v },
  });
const generate = () => fireEvent.click(screen.getByTestId("final-settlement-click-generate-btn"));
const lastOf = (store, type) => store.dispatched.filter((a) => a.type === type).pop();

beforeEach(() => {
  mocks.navigate.mockClear();
  mocks.location.state = { data: { customerId: "c1" } };
});

describe("FinalSettlement", () => {
  it("requests the settlement for the customer and the current leaving date on mount", () => {
    const { store } = setup();
    expect(store.dispatched.filter((a) => a.type === "GETFINALSETTLEMENT")).toEqual([
      { type: "GETFINALSETTLEMENT", payload: { customerId: "c1", leavingDate: dayjs().format("DD-MM-YYYY") } },
    ]);
  });

  it("does not fetch when no customer id is available", () => {
    mocks.location.state = {};
    const { store } = setup();
    expect(store.dispatched.some((a) => a.type === "GETFINALSETTLEMENT")).toBe(false);
  });

  it("falls back to the tenetId when customerId is missing", () => {
    mocks.location.state = { data: { tenetId: "t9" } };
    const { store } = setup();
    expect(lastOf(store, "GETFINALSETTLEMENT").payload.customerId).toBe("t9");
  });

  it("clears the generate error on unmount", () => {
    const { store, unmount } = setup();
    unmount();
    expect(store.dispatched.some((a) => a.type === "REMOVE_FINAL_GENERATE_ERROR")).toBe(true);
  });

  it("renders customer details from the store", () => {
    setup();
    expect(screen.getByText("Asha Rao")).toBeInTheDocument();
    expect(screen.getByText(/9876543210/)).toBeInTheDocument();
    expect(screen.getByText("AR")).toBeInTheDocument();
  });

  it("shows outstanding payable with the rounded total when the tenant owes money", () => {
    setup();
    expect(screen.getAllByText("Outstanding Amount Payable").length).toBeGreaterThan(0);
    expect(screen.getByText("₹ 1,000")).toBeInTheDocument();
  });

  it("shows refund wording when the total is not positive", () => {
    setup({ details: details({ settlementInfo: { isRefundable: true, amountTobePaid: -500 } }) });
    expect(screen.getByText("Total Refund Payable")).toBeInTheDocument();
    expect(screen.getByText("Refund")).toBeInTheDocument();
    expect(screen.getByText("₹ -500")).toBeInTheDocument();
  });

  it("subtracts the store discount from the total and shows it", () => {
    setup({
      details: details({
        currentMonthRentInfo: { fullRent: 4000, currentMonthPayableAmount: 1500, discountAmount: 100 },
      }),
    });
    expect(screen.getByText("₹ 900")).toBeInTheDocument();
    expect(screen.getByText("₹ 100")).toBeInTheDocument();
  });

  it("labels the rent row Payable Rent for a positive amount", () => {
    setup();
    expect(screen.getByText("Payable Rent")).toBeInTheDocument();
    expect(screen.getByText("₹1500")).toBeInTheDocument();
  });

  it("shows Refundable Rent when the rent amount is negative", () => {
    setup({
      details: details({
        currentMonthRentInfo: { fullRent: 4000, currentMonthPayableAmount: -300, discountAmount: 0 },
      }),
    });
    expect(screen.getByText("Refundable Rent")).toBeInTheDocument();
  });

  it("shows the breakdown figures when View Breakdown is opened", () => {
    setup();
    fireEvent.click(screen.getByTestId("final-settlement-view-breakdown-action"));
    expect(screen.getByText("Total Deductions")).toBeInTheDocument();
    expect(screen.getByText(/700/)).toBeInTheDocument();
    expect(screen.getByText(/120/)).toBeInTheDocument();
    expect(screen.getByTestId("final-settlement-advance-input")).toHaveValue("1,000");
  });

  it("adds and removes a deduction row", () => {
    setup();
    openDeductions();
    expect(screen.getByText("No deductions available")).toBeInTheDocument();
    addRow();
    expect(amountInput(0)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("final-settlement-icon-3-0"));
    expect(screen.queryByTestId("final-settlement-input-change-amount-input-0")).not.toBeInTheDocument();
    expect(screen.getByText("No deductions available")).toBeInTheDocument();
  });

  it("clears the confirm-checkout error when a row is added or removed", () => {
    const { store } = setup();
    addRow();
    fireEvent.click(screen.getByTestId("final-settlement-icon-3-0"));
    expect(store.dispatched.filter((a) => a.type === "CLEAR_EDIT_CONFIRM_CHECKOUT_CUSTOMER_ERROR")).toHaveLength(2);
  });

  it("sanitises the deduction amount input", () => {
    setup();
    addRow();
    fireEvent.change(amountInput(), { target: { value: "ab12.5x" } });
    expect(amountInput()).toHaveValue("12.5");
    fireEvent.change(amountInput(), { target: { value: "007" } });
    expect(amountInput()).toHaveValue("7");
  });

  it("ignores an amount that starts with a decimal point", () => {
    setup();
    addRow();
    fireEvent.change(amountInput(), { target: { value: ".5" } });
    expect(amountInput()).toHaveValue("");
  });

  it("adds user deductions to the pending deduction and the total", () => {
    setup();
    addRow();
    pickReason("maintenance");
    fireEvent.change(amountInput(), { target: { value: "200" } });
    expect(screen.getByText("₹ 200")).toBeInTheDocument();
    expect(screen.getByText("₹ 1,200")).toBeInTheDocument();
  });

  it("shows a custom reason input when Others is chosen", () => {
    setup();
    addRow();
    pickReason("others");
    expect(screen.getByTestId("final-settlement-custom-reason-input-0")).toBeInTheDocument();
  });

  it("blocks submit and shows validation errors for an incomplete row", () => {
    const { store } = setup();
    addRow();
    generate();
    expect(screen.getByText("Please select a reason")).toBeInTheDocument();
    expect(screen.getByText("Please enter amount")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "FINALSETTLEMENT")).toBe(false);
  });

  it("requires a custom reason when Others is selected", () => {
    const { store } = setup();
    addRow();
    pickReason("others");
    fireEvent.change(amountInput(), { target: { value: "50" } });
    generate();
    expect(screen.getByText("Please enter custom reason")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "FINALSETTLEMENT")).toBe(false);
  });

  it("dispatches FINALSETTLEMENT with the entered deductions and shows the loading label", () => {
    const { store } = setup();
    addRow();
    pickReason("maintenance");
    fireEvent.change(amountInput(), { target: { value: "200" } });
    addRow();
    pickReason("others", 1);
    fireEvent.change(screen.getByTestId("final-settlement-custom-reason-input-1"), { target: { value: " Paint " } });
    fireEvent.change(amountInput(1), { target: { value: "50" } });
    generate();
    expect(lastOf(store, "FINALSETTLEMENT")).toEqual({
      type: "FINALSETTLEMENT",
      payload: {
        customerId: "c1",
        data: {
          discountAmount: 0,
          deductions: [
            { item: "maintenance", amount: 200 },
            { item: "Paint", amount: 50 },
          ],
          shouldCollectFullRent: false,
          customRent: "",
        },
      },
    });
    expect(screen.getByText("Generating...")).toBeInTheDocument();
    expect(screen.getByTestId("final-settlement-click-generate-btn")).toBeDisabled();
  });

  it("dispatches an empty deduction list when there are no rows", () => {
    const { store } = setup();
    generate();
    expect(lastOf(store, "FINALSETTLEMENT").payload.data.deductions).toEqual([]);
  });

  it("edits the discount, sanitises it and includes it in the payload", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("final-settlement-btn"));
    const input = screen.getByTestId("final-settlement-temp-discount-input");
    fireEvent.change(input, { target: { value: "5a" } });
    expect(input).toHaveValue("0");
    fireEvent.change(input, { target: { value: "250" } });
    fireEvent.click(screen.getByTestId("final-settlement-btn"));
    expect(screen.getByText("₹ 250")).toBeInTheDocument();
    expect(screen.getByText("₹ 750")).toBeInTheDocument();
    generate();
    expect(lastOf(store, "FINALSETTLEMENT").payload.data.discountAmount).toBe(250);
  });

  it("collecting full rent adds the rent difference and sends the flag with the rent", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("final-settlement-collect-full-rent-checkbox"));
    expect(screen.getByText("₹ 1,200")).toBeInTheDocument();
    expect(screen.getByTestId("final-settlement-amount-input")).toHaveValue(4000);
    generate();
    const data = lastOf(store, "FINALSETTLEMENT").payload.data;
    expect(data.shouldCollectFullRent).toBe(true);
    expect(data.customRent).toBe(4000);
  });

  it("uses the custom full rent once Set is pressed", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("final-settlement-collect-full-rent-checkbox"));
    fireEvent.change(screen.getByTestId("final-settlement-amount-input"), { target: { value: "5000" } });
    fireEvent.click(screen.getByTestId("final-settlement-set-btn"));
    // 1000 + rentDifference 200 + (5000 - 4000)
    expect(screen.getByText("₹ 2,200")).toBeInTheDocument();
    generate();
    expect(lastOf(store, "FINALSETTLEMENT").payload.data.customRent).toBe(5000);
  });

  it("lists system-generated deductions as read-only and excludes them from the payload", () => {
    const { store } = setup({
      details: details({
        deductionsInfo: { listDeductions: [{ item: "Rent due", pendingAmount: 300 }], pendingAmount: 300 },
      }),
    });
    openDeductions();
    expect(screen.getByTestId("final-settlement-custom-reason-input-0")).toBeDisabled();
    expect(screen.getByTestId("final-settlement-custom-reason-input-0")).toHaveValue("Rent due");
    expect(amountInput(0)).toBeDisabled();
    expect(screen.queryByTestId("final-settlement-icon-3-0")).not.toBeInTheDocument();
    generate();
    expect(lastOf(store, "FINALSETTLEMENT").payload.data.deductions).toEqual([]);
  });

  it("shows the server error from the store", () => {
    setup({ users: { finalError: "Settlement already generated" } });
    fireEvent.click(screen.getByTestId("final-settlement-view-breakdown-action"));
    expect(screen.getByText("Settlement already generated")).toBeInTheDocument();
  });

  it("navigates to the tenant list on the back arrow and cancel", () => {
    setup();
    fireEvent.click(screen.getByTestId("final-settlement-close-icon"));
    expect(mocks.navigate).toHaveBeenLastCalledWith("/tenant/h1");
    fireEvent.click(screen.getByTestId("final-settlement-cancel-btn"));
    expect(mocks.navigate).toHaveBeenCalledTimes(2);
  });

  it("returns to the paying guest page when opened from there", () => {
    mocks.location.state = { data: { customerId: "c1" }, isPGWay: true };
    setup();
    fireEvent.click(screen.getByTestId("final-settlement-close-icon"));
    expect(mocks.navigate).toHaveBeenLastCalledWith("/paying-guest/h1");
  });

  it("returns to tenant details when opened from the tenant overview", () => {
    mocks.location.state = { data: { customerId: "c1" }, isTenantOverview: true, isPgWayTrigger: false };
    setup();
    fireEvent.click(screen.getByTestId("final-settlement-close-icon"));
    expect(mocks.navigate).toHaveBeenLastCalledWith("/tenant/details/h1", {
      state: { isTenantOverview: true, navigatePg: false, navigateTenant: undefined },
    });
  });

  it("closes and refreshes the user list after a successful settlement", () => {
    const { store } = setup({ users: { statusCodeForFinalSettlement: 201 } });
    expect(mocks.navigate).toHaveBeenCalledWith("/tenant/h1");
    expect(lastOf(store, "USERLIST").payload).toEqual({ hostel_id: "h1", size: 10, page: 1 });
  });
});
