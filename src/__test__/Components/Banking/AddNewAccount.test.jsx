/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
import AddNewAccount from "../../../Pages/Banking/AddNewAccount";
import { renderWithStore } from "../../testUtils";

vi.mock("react-select", async () => {
  const R = await import("react");
  const Select = R.forwardRef(function MockSelect({ options = [], value, onChange }, ref) {
    return (
      <select
        ref={ref}
        value={value?.value ?? ""}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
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

vi.mock("../../../Pages/Banking/AddMethod/CreditCardGlobal", () => ({
  default: ({ editBankDetails }) => <div>credit-card-form {editBankDetails ? "edit" : "new"}</div>,
}));

// jsdom does not implement scrollIntoView, which validation calls on the first invalid field.
Element.prototype.scrollIntoView = vi.fn();

const setup = (props = {}, banking = {}, extra = {}) =>
  renderWithStore(<AddNewAccount show handleClose={vi.fn()} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      UsersList: {},
      bankingDetails: banking,
      ...extra,
    },
  });

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const pick = (id, value) =>
  fireEvent.change(within(screen.getByTestId(id)).getByRole("combobox"), { target: { value } });
const submitBank = () => fireEvent.click(screen.getByTestId("add-new-account-submit-bank-btn"));
const submitCash = () => fireEvent.click(screen.getByTestId("add-new-account-submit-cash-btn"));
const sagas = (store, type) => store.dispatched.filter((a) => a.type === type);

// The radios' test ids are offset: "type" = Bank, "bank-account" = Cash, "cash-account" = Card.
const toCash = () => fireEvent.click(screen.getByTestId("add-new-account-bank-account-radio"));

const fillBank = () => {
  change("add-new-account-account-name-display-name-input", "Main Acc");
  change("add-new-account-bank-name-input", "SBI");
  change("add-new-account-acc-holder-name-input", "John Doe");
};

describe("AddNewAccount", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add New Account")).not.toBeInTheDocument();
  });

  it("opens on the bank form and loads responsible persons", () => {
    const { store } = setup();
    expect(screen.getByText("Add New Account")).toBeInTheDocument();
    expect(screen.getByTestId("add-new-account-type-radio")).toBeChecked();
    expect(store.dispatched).toContainEqual({ type: "RESPONSIBLE_PERSON_LIST_SAGA", payload: "h1" });
  });

  it("validates the required bank fields and does not save", () => {
    const { store } = setup();
    submitBank();
    expect(screen.getByText("Please Enter Account Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Bank Name")).toBeInTheDocument();
    expect(screen.getByText("Please Enter Holder Name")).toBeInTheDocument();
    expect(sagas(store, "ADD_BANKING_SAGA")).toHaveLength(0);
  });

  it("strips digits from the bank and holder names", () => {
    setup();
    change("add-new-account-bank-name-input", "SBI 123");
    expect(screen.getByTestId("add-new-account-bank-name-input")).toHaveValue("SBI ");
    change("add-new-account-acc-holder-name-input", "J0hn");
    expect(screen.getByTestId("add-new-account-acc-holder-name-input")).toHaveValue("Jhn");
  });

  it("upper-cases and limits the IFSC code", () => {
    setup();
    change("add-new-account-ifsc-code-input", "sbin0001234567");
    expect(screen.getByTestId("add-new-account-ifsc-code-input")).toHaveValue("SBIN0001234");
  });

  it("validates the account number length and all-zero values", () => {
    setup();
    change("add-new-account-account-number-input", "12345");
    expect(screen.getByText("Account Number must be 9–18 digits")).toBeInTheDocument();
    change("add-new-account-account-number-input", "000000000");
    expect(screen.getByText("Account Number cannot be all zeros")).toBeInTheDocument();
    change("add-new-account-account-number-input", "123456789");
    expect(screen.queryByText("Account Number cannot be all zeros")).not.toBeInTheDocument();
    expect(screen.queryByText("Account Number must be 9–18 digits")).not.toBeInTheDocument();
  });

  it("blocks saving with a short account number", () => {
    const { store } = setup();
    fillBank();
    change("add-new-account-account-number-input", "12345");
    submitBank();
    expect(sagas(store, "ADD_BANKING_SAGA")).toHaveLength(0);
  });

  it("limits the display name to 30 characters", () => {
    setup();
    expect(screen.getByTestId("add-new-account-account-name-display-name-input")).toHaveAttribute(
      "maxLength",
      "30",
    );
  });

  it("creates a bank account and shows the saving state", () => {
    const { store } = setup();
    fillBank();
    change("add-new-account-account-number-input", "123456789012");
    change("add-new-account-bank-branch-name-input", "Anna Nagar");
    change("add-new-account-ifsc-code-input", "SBIN0001234");
    pick("add-new-account-account-type-select", "Savings");
    change("add-new-account-current-opening-balance-input", "2500.5");
    change("add-new-account-description-remarks-textarea", "primary");
    submitBank();

    expect(sagas(store, "ADD_BANKING_SAGA")[0]).toEqual({
      type: "ADD_BANKING_SAGA",
      payload: {
        hostelId: "h1",
        holderName: "John Doe",
        bankName: "SBI",
        displayName: "Main Acc",
        branchName: "Anna Nagar",
        accountNo: "123456789012",
        ifscCode: "SBIN0001234",
        description: "primary",
        isDefault: true,
        accountType: "BANK",
        bankAccountType: "Savings",
        openingBalance: 2500.5,
        cashAccountType: "",
        responsiblePerson: "",
      },
    });
    const btn = screen.getByTestId("add-new-account-submit-bank-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Saving...");
  });

  it("previews the entered bank details on the sample card", () => {
    setup();
    expect(screen.getByText("Canara Bank")).toBeInTheDocument();
    change("add-new-account-bank-name-input", "HDFC");
    expect(screen.getByText("HDFC")).toBeInTheDocument();
  });

  it("validates the cash form and does not save", () => {
    const { store } = setup();
    toCash();
    submitCash();
    expect(screen.getByText("Please Enter Account Name")).toBeInTheDocument();
    expect(screen.getByText("Please Select Cash Type")).toBeInTheDocument();
    expect(sagas(store, "ADD_BANKING_SAGA")).toHaveLength(0);
  });

  it("creates a cash account", () => {
    const { store } = setup(
      {},
      { responsiblepersonList: [{ userId: 9, firstName: "Asha", lastName: "K", roleId: 2 }] },
    );
    toCash();
    change("add-new-account-account-name-display-name-input-2", "Front Desk");
    pick("add-new-account-cash-account-type-select", "Petty Cash");
    pick("add-new-account-responsible-person-select", "9");
    change("add-new-account-current-opening-balance-cash-input", "1000");
    change("add-new-account-description-textarea", "cash box");
    submitCash();

    expect(sagas(store, "ADD_BANKING_SAGA")[0].payload).toEqual({
      hostelId: "h1",
      displayName: "Front Desk",
      description: "cash box",
      isDefault: true,
      accountType: "CASH",
      openingBalance: 1000,
      cashAccountType: "Petty Cash",
      responsiblePerson: 9,
    });
    expect(screen.getByTestId("add-new-account-submit-cash-btn")).toHaveTextContent("Saving...");
  });

  it("lists responsible persons by name", () => {
    setup({}, { responsiblepersonList: [{ userId: 9, firstName: "Asha", lastName: "K" }] });
    toCash();
    expect(
      within(screen.getByTestId("add-new-account-responsible-person-select")).getByRole("option", {
        name: "Asha K",
      }),
    ).toBeInTheDocument();
  });

  it("shows the credit card form for the Credit Card type", () => {
    setup();
    fireEvent.click(screen.getByTestId("add-new-account-cash-account-radio"));
    expect(screen.getByText("credit-card-form new")).toBeInTheDocument();
  });

  it("prefills and edits an existing bank account", () => {
    const { store } = setup({
      editBankDetails: {
        bankId: "b1",
        accountType: "BANK",
        displayName: "Main",
        bankName: "SBI",
        accountHolder: "John",
        accountNumber: "123456789",
        branchName: "Anna",
        ifscCode: "SBIN0001234",
        bankAccountType: "Current",
        balance: 10,
      },
    });
    expect(screen.getByText("Edit Account")).toBeInTheDocument();
    expect(screen.getByTestId("add-new-account-bank-name-input")).toHaveValue("SBI");
    expect(screen.getByTestId("add-new-account-ifsc-code-input")).toBeDisabled();
    expect(screen.getByTestId("add-new-account-current-opening-balance-input")).toBeDisabled();
    expect(screen.getByTestId("add-new-account-type-radio")).toBeDisabled();

    submitBank();
    expect(sagas(store, "EDIT_V2_BANKING_SAGA")[0].payload).toEqual({
      hostelId: "h1",
      bankId: "b1",
      accountHolderName: "John",
      bankName: "SBI",
      displayName: "Main",
      branchName: "Anna",
      accountNo: "123456789",
      ifscCode: "SBIN0001234",
      description: "",
      bankAccountType: "Current",
    });
    expect(sagas(store, "ADD_BANKING_SAGA")).toHaveLength(0);
    expect(screen.getByTestId("add-new-account-submit-bank-btn")).toHaveTextContent("Saving...");
  });

  it("edits an existing cash account", () => {
    const { store } = setup({
      editBankDetails: {
        bankId: "c1",
        accountType: "CASH",
        displayName: "Front Desk",
        cashAccountType: "Office Cash",
        responsiblePersonId: 9,
        responsiblePerson: "Asha",
        balance: 5,
      },
    });
    expect(screen.getByTestId("add-new-account-account-name-display-name-input-2")).toHaveValue("Front Desk");
    submitCash();
    expect(sagas(store, "EDIT_V2_BANKING_SAGA")[0].payload).toEqual({
      hostelId: "h1",
      bankId: "c1",
      displayName: "Front Desk",
      description: "",
      cashAccountType: "Office Cash",
      responsiblePerson: 9,
    });
  });

  it("closes from Cancel and the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("add-new-account-cancel-btn"));
    fireEvent.click(screen.getByTestId("add-new-account-close-icon"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("closes when creating or updating succeeds", () => {
    const close = vi.fn();
    setup({ handleClose: close }, { statusCodeForCreateBanking: 201 });
    setup({ handleClose: close }, { updateBankingSuccess: 200 });
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("shows a create error and clears it from the store", () => {
    const { store } = setup({}, { bankingCreateError: "Duplicate account", createBankingError: "x" });
    expect(screen.getByText("Duplicate account")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ADD_BANKING_ERROR" });
    expect(store.dispatched).toContainEqual({ type: "CLEAR_NETWORK_ERROR" });
  });

  it("clears an access restriction error shortly after it appears", () => {
    vi.useFakeTimers();
    const { store } = setup({}, {}, { UsersList: { accessRestrictionError: "no" } });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(store.dispatched).toContainEqual({ type: "ACCESS_RESTRICTION_ERROR_REMOVE" });
    vi.useRealTimers();
  });
});
