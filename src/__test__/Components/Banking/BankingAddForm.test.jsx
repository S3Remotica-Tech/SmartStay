/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import BankingAddForm from "../../../Pages/Banking/BankingAddForm";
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
  return { default: Select, components: {} };
});

const banks = {
  statusCodeForGetBanking: 200,
  bankingList: {
    listBanks: [
      { bankingId: 11, accountHolderName: "Owner", accountType: "BANK" },
      { bankingId: 12, accountHolderName: "Cash Box", accountType: "CASH" },
    ],
  },
};

const setup = (props = {}, banking = {}) => {
  const handlers = { setEdit: vi.fn(), setShowForm: vi.fn() };
  const result = renderWithStore(
    <BankingAddForm showForm edit={false} {...handlers} {...props} />,
    {
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        createAccount: {},
        bankingDetails: banking,
      },
    },
  );
  return { ...result, ...handlers };
};

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const pick = (id, value) =>
  fireEvent.change(within(screen.getByTestId(id)).getByRole("combobox"), { target: { value } });
const tab = (name) => fireEvent.click(screen.getByTestId(`banking-add-form-active-tab-btn-${name}`));
const addCalls = (store) => store.dispatched.filter((a) => a.type === "ADD_BANKING");

describe("BankingAddForm", () => {
  it("renders nothing visible when showForm is false", () => {
    setup({ showForm: false });
    expect(screen.queryByText("Add Bank", { selector: "div" })).not.toBeInTheDocument();
  });

  it("loads the bank list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "BANKINGLIST", payload: "h1" });
  });

  it("renders the four tabs, opening on the bank form", () => {
    setup();
    expect(screen.getByText("Bank Name", { selector: "button" })).toBeInTheDocument();
    ["UPI", "CARD", "CASH"].forEach((t) =>
      expect(screen.getByTestId(`banking-add-form-active-tab-btn-${t}`)).toBeInTheDocument(),
    );
    expect(screen.getByTestId("banking-add-form-submit-bank-btn")).toHaveTextContent("Add Bank");
  });

  describe("bank tab", () => {
    it("validates the required fields and does not save", () => {
      const { store } = setup();
      fireEvent.click(screen.getByTestId("banking-add-form-submit-bank-btn"));
      expect(screen.getByText("Please Enter Beneficiary Name")).toBeInTheDocument();
      expect(screen.getByText("Please Enter Account No")).toBeInTheDocument();
      expect(addCalls(store)).toHaveLength(0);
    });

    it("accepts only letters for names and digits for the account number", () => {
      setup();
      change("banking-add-form-benificiary-name-input", "John");
      change("banking-add-form-benificiary-name-input", "John9");
      expect(screen.getByTestId("banking-add-form-benificiary-name-input")).toHaveValue("John");
      change("banking-add-form-bank-name-input", "SBI");
      change("banking-add-form-bank-name-input", "SBI1");
      expect(screen.getByTestId("banking-add-form-bank-name-input")).toHaveValue("SBI");
      change("banking-add-form-account-no-input", "12ab");
      expect(screen.getByTestId("banking-add-form-account-no-input")).toHaveValue("");
    });

    it("flags a short or all-zero account number", () => {
      setup();
      change("banking-add-form-account-no-input", "123");
      expect(screen.getByText("Account Number Must Be 9–18 Digits")).toBeInTheDocument();
      change("banking-add-form-account-no-input", "000000000");
      expect(screen.getByText("Account Number cannot be all zeros")).toBeInTheDocument();
    });

    it("adds a bank and shows the loading overlay", () => {
      const { store } = setup();
      change("banking-add-form-benificiary-name-input", "John");
      change("banking-add-form-bank-name-input", "SBI");
      change("banking-add-form-account-no-input", "123456789012");
      change("banking-add-form-ifsc-code-input", "SBIN0001");
      change("banking-add-form-description-input", "main");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-bank-btn"));

      expect(addCalls(store)[0]).toEqual({
        type: "ADD_BANKING",
        payload: {
          hostelId: "h1",
          data: {
            accountType: "BANK",
            holderName: "John",
            accountNo: 123456789012,
            bankName: "SBI",
            ifscCode: "SBIN0001",
            description: "main",
            branchName: "",
            branchCode: "",
            isDefault: true,
            upiId: "",
            cardType: "",
            cardNumber: "",
          },
        },
      });
      expect(screen.getByTestId("banking-add-form-submit-bank-btn")).toBeDisabled();
    });
  });

  describe("edit mode", () => {
    const editAddBank = {
      bankingId: 5,
      accountType: "BANK",
      accountHolderName: "John",
      accountNumber: "123456789",
      bankName: "SBI",
      ifscCode: "SBIN0001",
      description: "d",
    };

    it("prefills the form and flags the edit state", () => {
      const { setEdit } = setup({ edit: true, editAddBank });
      expect(setEdit).toHaveBeenCalledWith(true);
      expect(screen.getByText("Edit Bank")).toBeInTheDocument();
      expect(screen.getByTestId("banking-add-form-benificiary-name-input")).toHaveValue("John");
      expect(screen.getByTestId("banking-add-form-submit-bank-btn")).toHaveTextContent("Save Changes");
    });

    it("disables the other account type tabs", () => {
      setup({ edit: true, editAddBank });
      expect(screen.getByTestId("banking-add-form-active-tab-btn-UPI")).toBeDisabled();
      expect(screen.getByTestId("banking-add-form-active-tab-btn-BANK")).toBeEnabled();
    });

    it("refuses to save when nothing changed", () => {
      const { store } = setup({ edit: true, editAddBank });
      fireEvent.click(screen.getByTestId("banking-add-form-submit-bank-btn"));
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      expect(store.dispatched.find((a) => a.type === "EDIT_BANKING")).toBeUndefined();
    });

    it("saves the changed bank", () => {
      const { store } = setup({ edit: true, editAddBank });
      change("banking-add-form-bank-name-input", "HDFC");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-bank-btn"));
      const call = store.dispatched.find((a) => a.type === "EDIT_BANKING");
      expect(call.payload).toMatchObject({
        hostelId: "h1",
        bankId: 5,
        data: { accountType: "BANK", holderName: "John", accountNo: 123456789, bankName: "HDFC", isActive: true },
      });
    });
  });

  describe("UPI tab", () => {
    it("validates the required fields", () => {
      const { store } = setup();
      tab("UPI");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-upi-btn"));
      expect(screen.getByText("Please Select Bank")).toBeInTheDocument();
      expect(screen.getByText("Please Enter UPI ID")).toBeInTheDocument();
      expect(addCalls(store)).toHaveLength(0);
    });

    it("lists only bank accounts as linked banks", () => {
      setup({}, banks);
      tab("UPI");
      const select = within(screen.getByTestId("banking-add-form-bank-select"));
      expect(select.getByRole("option", { name: "Owner - BANK" })).toBeInTheDocument();
      expect(select.queryByRole("option", { name: "Cash Box - CASH" })).not.toBeInTheDocument();
    });

    it("rejects an all-zero UPI id", () => {
      setup();
      tab("UPI");
      change("banking-add-form-upi-id-input", "000");
      expect(screen.getByText("Please Enter Valid UPI ID")).toBeInTheDocument();
      expect(screen.getByTestId("banking-add-form-upi-id-input")).toHaveValue("");
    });

    it("adds the UPI account", () => {
      const { store } = setup({}, banks);
      tab("UPI");
      pick("banking-add-form-bank-select", "11");
      change("banking-add-form-upi-id-input", "john@oksbi");
      change("banking-add-form-description-input-2", "upi");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-upi-btn"));
      expect(addCalls(store)[0].payload).toEqual({
        hostelId: "h1",
        data: {
          accountType: "UPI",
          holderName: "Owner",
          accountNo: "",
          bankName: "",
          bankId: "11",
          ifscCode: "",
          description: "upi",
          branchName: "",
          branchCode: "",
          isDefault: true,
          upiId: "john@oksbi",
          cardType: "",
          cardNumber: "",
        },
      });
      expect(screen.getByTestId("banking-add-form-submit-upi-btn")).toBeDisabled();
    });
  });

  describe("card tab", () => {
    it("validates the bank and card type", () => {
      const { store } = setup();
      tab("CARD");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-card-btn"));
      expect(screen.getByText("Please Select Bank")).toBeInTheDocument();
      expect(screen.getByText("Please Select Card Type")).toBeInTheDocument();
      expect(addCalls(store)).toHaveLength(0);
    });

    it("only accepts digits and ignores an all-zero card number", () => {
      setup();
      tab("CARD");
      change("banking-add-form-card-number-input", "12a");
      expect(screen.getByTestId("banking-add-form-card-number-input")).toHaveValue("");
      change("banking-add-form-card-number-input", "000");
      expect(screen.getByTestId("banking-add-form-card-number-input")).toHaveValue("");
    });

    it("adds the card", () => {
      const { store } = setup({}, banks);
      tab("CARD");
      pick("banking-add-form-bank-select-2", "11");
      pick("banking-add-form-card-type-select", "CREDIT");
      change("banking-add-form-card-number-input", "4242");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-card-btn"));
      expect(addCalls(store)[0].payload.data).toMatchObject({
        accountType: "CARD",
        holderName: "Owner",
        bankId: "11",
        cardType: "CREDIT",
        cardNumber: "4242",
      });
    });
  });

  describe("cash tab", () => {
    it("requires a beneficiary name", () => {
      const { store } = setup();
      tab("CASH");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-cash-btn"));
      expect(screen.getByText("Please Enter Benificiary Name")).toBeInTheDocument();
      expect(addCalls(store)).toHaveLength(0);
    });

    it("adds the cash account", () => {
      const { store } = setup();
      tab("CASH");
      change("banking-add-form-benificiary-name-input-2", "Front Desk");
      change("banking-add-form-description-input-4", "petty");
      fireEvent.click(screen.getByTestId("banking-add-form-submit-cash-btn"));
      expect(addCalls(store)[0].payload.data).toMatchObject({
        accountType: "CASH",
        holderName: "Front Desk",
        description: "petty",
      });
    });
  });

  it("switching tabs clears the shown errors", () => {
    setup();
    fireEvent.click(screen.getByTestId("banking-add-form-submit-bank-btn"));
    tab("CASH");
    tab("BANK");
    expect(screen.queryByText("Please Enter Account No")).not.toBeInTheDocument();
  });

  it("closes from the close icon and resets errors", () => {
    const { setShowForm, setEdit, store } = setup();
    fireEvent.click(screen.getByTestId("banking-add-form-close-icon"));
    expect(setShowForm).toHaveBeenCalledWith(false);
    expect(setEdit).toHaveBeenCalledWith(false);
    expect(store.dispatched).toContainEqual({ type: "REMOVE_CREATE_BANKING_ERROR" });
  });

  it("closes and refreshes the list after a bank is added", () => {
    const { setShowForm, store } = setup({}, { statusCodeForAddBanking: 201 });
    expect(setShowForm).toHaveBeenCalledWith(false);
    expect(
      store.dispatched.filter((a) => a.type === "BANKINGLIST").length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("closes and refreshes the list after a bank is edited", () => {
    const { setShowForm } = setup({}, { statusCodeForEditBanking: 200 });
    expect(setShowForm).toHaveBeenCalledWith(false);
  });

  it("shows an API error", () => {
    setup({}, { bankingCreateError: "Account already exists" });
    expect(screen.getByText("Account already exists")).toBeInTheDocument();
  });
});
