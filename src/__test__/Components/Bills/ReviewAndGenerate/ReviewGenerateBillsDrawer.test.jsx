/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../../testUtils";

// Child steps -> stubs exposing their props and callbacks.
vi.mock("../../../../Pages/Bills/ReviewAndGenerate/SingleInvoiceGenerate", () => ({
  default: ({ selectedIds, items, onClose, onConfirmGenerate }) => (
    <div data-testid="single-stub">
      selected:{selectedIds.join(",")} items:{items.length}
      <button data-testid="single-stub-close" onClick={onClose}>
        close
      </button>
      <button data-testid="single-stub-confirm" onClick={() => onConfirmGenerate(selectedIds)}>
        confirm
      </button>
    </div>
  ),
}));
vi.mock("../../../../Pages/Bills/ReviewAndGenerate/GenerateAllInvoices", () => ({
  default: ({ items, onClose, onConfirmGenerate }) => (
    <div data-testid="all-stub">
      items:{items.length}
      <button data-testid="all-stub-close" onClick={onClose}>
        close
      </button>
      <button data-testid="all-stub-confirm" onClick={() => onConfirmGenerate()}>
        confirm
      </button>
    </div>
  ),
}));
vi.mock("../../../../Pages/Bills/ReviewAndGenerate/GenerationComplete", () => ({
  default: ({ generatedCount, totalAmount, billingPeriod, onReviewRemaining, onDone }) => (
    <div data-testid="complete-stub">
      count:{generatedCount} total:{totalAmount} period:{billingPeriod}
      <button data-testid="complete-stub-review" onClick={onReviewRemaining}>
        review
      </button>
      <button data-testid="complete-stub-done" onClick={onDone}>
        done
      </button>
    </div>
  ),
}));

import ReviewGenerateBillsDrawer from "../../../../Pages/Bills/ReviewAndGenerate/ReviewGenerateBillsDrawer";

const invoices = [
  {
    id: 1,
    invoiceId: 101,
    invoiceAmount: 5000,
    invoiceStartDate: "01/09/2026",
    invoiceEndDate: "30/09/2026",
    customerInfo: { fullName: "Ravi Kumar", initials: "RK" },
    stayInfo: { roomName: "R1", bedName: "B1" },
    invoiceItems: [
      { itemId: 11, itemName: "RENT", amount: 4000 },
      { itemId: 12, itemName: "EB", amount: 1000 },
    ],
  },
  {
    id: 2,
    invoiceId: 102,
    invoiceAmount: 3000,
    invoiceStartDate: "01/09/2026",
    invoiceEndDate: "30/09/2026",
    customerInfo: { fullName: "Meena", profilePic: "http://img/meena.png" },
    stayInfo: { roomName: "R2", bedName: "B3" },
    invoiceItems: [{ itemId: 21, itemName: "RENT", amount: 3000 }],
  },
];

const bill = {
  invoicesList: invoices,
  invoiceDate: "05/09/2026",
  billingStartDate: "01/09/2026",
  billingEndDate: "30/09/2026",
  totalInvoices: 2,
};

const buildState = ({
  perms = {},
  subscription = true,
  hostelId = 7,
  billingType = "CALENDAR",
  InvoiceList = {},
} = {}) => {
  const p = permissionState(
    "Invoice",
    { canRead: true, canWrite: true, canUpdate: true, canDelete: true, ...perms },
    subscription,
  );
  return {
    login: { selectedHostel_Id: hostelId },
    AssetList: p.AssetList,
    UsersList: {
      hotelDetailsinPg: { ...p.UsersList.hotelDetailsinPg, billingType },
    },
    InvoiceList: { getReviewGenerateRecurringbill: bill, ...InvoiceList },
  };
};

const setup = ({ open = true, ...stateOpts } = {}) => {
  const onClose = vi.fn();
  const utils = renderWithStore(<ReviewGenerateBillsDrawer open={open} onClose={onClose} />, {
    preloadedState: buildState(stateOpts),
  });
  return { ...utils, onClose };
};

// Swap the store state in place (the drawer reads status codes from it).
const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const P = "review-generate-bills-drawer";
const tid = (id) => screen.getByTestId(id);
const q = (id) => screen.queryByTestId(id);
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const type = (id, value) => fireEvent.change(tid(id), { target: { value } });
const expand = (invoiceId) => fireEvent.click(tid(`${P}-view-btn-${invoiceId}`));
const GET = { type: "GET_REVIEW_GENERATE_RECURRING_SAGA", payload: { hostelId: 7 } };
// Mirrors the drawer's own month label (Date parses "YYYY-MM-01" as UTC).
const monthLabel = new Date("2026-09-01").toLocaleString("en-US", {
  month: "short",
  year: "numeric",
});

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("ReviewGenerateBillsDrawer", () => {
  describe("open / close and initial load", () => {
    it("dispatches the review list load with the hostel id", () => {
      const { store } = setup();
      expect(store.dispatched).toEqual([GET]);
    });

    it("renders nothing when closed but still loads the review list", () => {
      // Suspicious: the effects run before `if (!open) return null`, so a
      // closed drawer still fetches (Invoice.jsx also gates on the flag).
      const { store, container } = setup({ open: false });
      expect(container).toBeEmptyDOMElement();
      expect(store.dispatched).toEqual([GET]);
    });

    it("does not load without a selected hostel", () => {
      const { store } = setup({ hostelId: "" });
      expect(store.dispatched).toEqual([]);
    });

    it("reloads when the hostel changes", () => {
      const { store } = setup();
      updateState(store, buildState({ hostelId: 9 }));
      expect(ofType(store, "GET_REVIEW_GENERATE_RECURRING_SAGA")).toEqual([
        GET,
        { type: "GET_REVIEW_GENERATE_RECURRING_SAGA", payload: { hostelId: 9 } },
      ]);
    });

    it("close button calls onClose", () => {
      const { onClose } = setup();
      fireEvent.click(tid(`${P}-close-btn`));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("shows the heading, period, generation date and footer count", () => {
      setup();
      expect(screen.getByText("Review & Generate Bills")).toBeInTheDocument();
      expect(screen.getByText("Period:").querySelector("strong")).toHaveTextContent(
        "01/09/2026 – 30/09/2026",
      );
      expect(screen.getByText("Gen. Date:").querySelector("strong")).toHaveTextContent("05/09/2026");
      expect(screen.getByText("2 Invoices ready to generate")).toBeInTheDocument();
    });

    it("hides the period for joining-date based billing", () => {
      setup({ billingType: "JOINING_DATE_BASED" });
      expect(screen.queryByText("Period:")).not.toBeInTheDocument();
      expect(screen.getByText("Gen. Date:")).toBeInTheDocument();
    });

    it("crashes when the review bill is missing from the store", () => {
      // Suspicious: footer reads `getReviewGenerateRecurringbill.totalInvoices`
      // without optional chaining (ReviewGenerateBillsDrawer.jsx:1206-1207).
      expect(() => setup({ InvoiceList: { getReviewGenerateRecurringbill: undefined } })).toThrow(
        TypeError,
      );
    });
  });

  describe("review list", () => {
    it("renders each invoice row from the store", () => {
      setup();
      expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
      expect(screen.getByText("RK")).toBeInTheDocument();
      expect(screen.getByAltText("Meena")).toHaveAttribute("src", "http://img/meena.png");
      expect(screen.getByText("₹5,000")).toBeInTheDocument();
      expect(screen.getByText("₹3,000")).toBeInTheDocument();
      const sub = screen.getByText(/R1 \/ B1/);
      expect(sub).toHaveTextContent(`R1 / B1Rent${monthLabel}`);
      expect(screen.getByText("2 invoices")).toBeInTheDocument();
      expect(screen.getByText("Select All Eligible")).toBeInTheDocument();
    });

    it("a zero amount is shown as a bare 0 (no ₹)", () => {
      // Suspicious: formatAmount returns "0" for falsy amounts (line 24).
      setup({
        InvoiceList: {
          getReviewGenerateRecurringbill: { ...bill, invoicesList: [{ ...invoices[0], invoiceAmount: 0 }] },
        },
      });
      expect(screen.getByText("Ravi Kumar").closest(".px-3").textContent).toMatch(/0View$/);
      expect(screen.queryByText("₹0")).not.toBeInTheDocument();
    });

    it("an empty list shows No data found and disables Generate All", () => {
      setup({ InvoiceList: { getReviewGenerateRecurringbill: { ...bill, invoicesList: [] } } });
      expect(screen.getByText("No data found")).toBeInTheDocument();
      expect(screen.getByText("0 invoices")).toBeInTheDocument();
      expect(tid(`${P}-generate-all-eligible-btn`)).toBeDisabled();
      expect(tid(`${P}-select-all-checkbox`)).not.toBeChecked();
    });

    it("a non-array invoicesList keeps the list empty", () => {
      setup({ InvoiceList: { getReviewGenerateRecurringbill: { ...bill, invoicesList: null } } });
      expect(screen.getByText("No data found")).toBeInTheDocument();
    });

    it("refreshes the rows when a new list arrives", () => {
      const { store } = setup();
      updateState(
        store,
        buildState({
          InvoiceList: {
            getReviewGenerateRecurringbill: { ...bill, invoicesList: [invoices[1]] },
          },
        }),
      );
      expect(screen.queryByText("Ravi Kumar")).not.toBeInTheDocument();
      expect(screen.getByText("Meena")).toBeInTheDocument();
      expect(screen.getByText("1 invoices")).toBeInTheDocument();
    });

    it.each([
      ["tenant name", "ravi", ["Ravi Kumar"]],
      ["room", "r2", ["Meena"]],
      ["bed", "b1", ["Ravi Kumar"]],
      ["invoice id", "102", ["Meena"]],
    ])("search by %s", (_label, term, visible) => {
      setup();
      type(`${P}-search-tenant-room-or-invoice-input`, term);
      ["Ravi Kumar", "Meena"].forEach((name) => {
        if (visible.includes(name)) expect(screen.getByText(name)).toBeInTheDocument();
        else expect(screen.queryByText(name)).not.toBeInTheDocument();
      });
    });

    it("search with no match shows No data found; blank search shows all", () => {
      setup();
      type(`${P}-search-tenant-room-or-invoice-input`, "zzz");
      expect(screen.getByText("No data found")).toBeInTheDocument();
      type(`${P}-search-tenant-room-or-invoice-input`, "   ");
      expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
      expect(screen.getByText("Meena")).toBeInTheDocument();
    });
  });

  describe("selection", () => {
    it("selecting a row swaps the header for the selection bar", () => {
      setup();
      fireEvent.click(tid(`${P}-select-checkbox-102`));
      expect(tid(`${P}-select-checkbox-102`)).toBeChecked();
      expect(screen.getByText("1 invoices selected")).toBeInTheDocument();
      expect(tid(`${P}-generate-selected-btn`)).toHaveTextContent("Generate Selected (1)");
      expect(q(`${P}-select-all-checkbox`)).not.toBeInTheDocument();
    });

    it("unticking the last row brings the header back", () => {
      setup();
      fireEvent.click(tid(`${P}-select-checkbox-102`));
      fireEvent.click(tid(`${P}-select-checkbox-102`));
      expect(tid(`${P}-select-all-checkbox`)).not.toBeChecked();
    });

    it("select all selects every invoice and the clear button resets", () => {
      setup();
      fireEvent.click(tid(`${P}-select-all-checkbox`));
      expect(screen.getByText("2 invoices selected")).toBeInTheDocument();
      expect(tid(`${P}-select-checkbox-101`)).toBeChecked();
      expect(tid(`${P}-select-checkbox-102`)).toBeChecked();
      fireEvent.click(tid(`${P}-selected-ids-btn`));
      expect(tid(`${P}-select-checkbox-101`)).not.toBeChecked();
      expect(screen.getByText("2 invoices")).toBeInTheDocument();
    });

    it("select all includes rows hidden by the search", () => {
      setup();
      type(`${P}-search-tenant-room-or-invoice-input`, "meena");
      fireEvent.click(tid(`${P}-select-all-checkbox`));
      expect(screen.getByText("2 invoices selected")).toBeInTheDocument();
    });

    it("without write permission Generate Selected and Generate All are disabled", () => {
      setup({ perms: { canWrite: false } });
      expect(tid(`${P}-generate-all-eligible-btn`)).toBeDisabled();
      fireEvent.click(tid(`${P}-select-checkbox-101`));
      expect(tid(`${P}-generate-selected-btn`)).toBeDisabled();
    });

    it("an inactive subscription disables generating", () => {
      setup({ subscription: false });
      expect(tid(`${P}-generate-all-eligible-btn`)).toBeDisabled();
    });
  });

  describe("permissions", () => {
    it("without read permission shows the restricted message instead of the list", () => {
      setup({ perms: { canRead: false } });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByText("Ravi Kumar")).not.toBeInTheDocument();
      expect(q(`${P}-generate-all-eligible-btn`)).not.toBeInTheDocument();
      // header + search stay visible
      expect(tid(`${P}-search-tenant-room-or-invoice-input`)).toBeInTheDocument();
    });

    it("without update/delete permission the row actions are disabled", () => {
      setup({ perms: { canUpdate: false, canDelete: false } });
      expand(101);
      expect(tid(`${P}-edit-btn-101-1`)).toBeDisabled();
      expect(tid(`${P}-delete-btn-2-101-1`)).toBeDisabled();
      expect(tid(`${P}-add-new-row-btn-101`)).toBeDisabled();
    });
  });

  describe("expanded details", () => {
    it("View expands the breakdown and toggles back", () => {
      setup();
      expand(101);
      expect(screen.getByText("BILLING PERIOD").nextSibling).toHaveTextContent("01/09/2026 - 30/09/2026");
      expect(screen.getByText("INVOICE TYPE").nextSibling).toHaveTextContent("RENT");
      expect(screen.getByText("ROOM / BED").nextSibling).toHaveTextContent("R1 / B1");
      expect(screen.getByText("GEN. DATE").nextSibling).toHaveTextContent("05/09/2026");
      expect(screen.getByText("CALCULATION BREAKDOWN")).toBeInTheDocument();
      expect(screen.getByText("₹4,000")).toBeInTheDocument();
      expect(screen.getByText("₹1,000")).toBeInTheDocument();
      expect(screen.getByText("Invoice Total").nextSibling).toHaveTextContent("₹5,000");
      expect(screen.queryByText("Manually Edited")).not.toBeInTheDocument();

      expand(101);
      expect(screen.queryByText("CALCULATION BREAKDOWN")).not.toBeInTheDocument();
    });

    it("only one invoice is expanded at a time", () => {
      setup();
      expand(101);
      expand(102);
      expect(screen.getAllByText("CALCULATION BREAKDOWN")).toHaveLength(1);
      expect(screen.getByText("ROOM / BED").nextSibling).toHaveTextContent("R2 / B3");
    });

    it("joining-date billing hides the billing period card", () => {
      setup({ billingType: "JOINING_DATE_BASED" });
      expand(101);
      expect(screen.queryByText("BILLING PERIOD")).not.toBeInTheDocument();
    });

    it("the RENT row cannot be deleted and its name cannot be edited", () => {
      setup();
      expand(101);
      expect(tid(`${P}-delete-btn-2-101-0`)).toBeDisabled();
      expect(tid(`${P}-delete-btn-2-101-1`)).not.toBeDisabled();
      fireEvent.click(tid(`${P}-edit-btn-101-0`));
      expect(tid(`${P}-editing-value-input-101-0`)).toBeDisabled();
      expect(tid(`${P}-editing-value-input-2-101-0`)).not.toBeDisabled();
    });
  });

  describe("editing an existing item", () => {
    const startEdit = () => {
      const utils = setup();
      expand(101);
      fireEvent.click(tid(`${P}-edit-btn-101-1`));
      return utils;
    };

    it("Edit prefills the name and amount", () => {
      startEdit();
      expect(tid(`${P}-editing-value-input-101-1`)).toHaveValue("EB");
      expect(tid(`${P}-editing-value-input-2-101-1`)).toHaveValue(1000);
    });

    it("save dispatches the update with the exact payload and shows the updating overlay", () => {
      const { store } = startEdit();
      type(`${P}-editing-value-input-101-1`, "  Electricity ");
      type(`${P}-editing-value-input-2-101-1`, "1500.5");
      fireEvent.click(tid(`${P}-save-invoice-item-btn-101-1`));

      expect(store.dispatched.slice(1)).toEqual([
        { type: "REMOVE_UPDATE_REVIEW_GENERATE_BILL_ERROR" },
        {
          type: "UPDATE_REVIEW_AND_GENERATE_BILL_SAGA",
          payload: { hostelId: 7, invoiceId: 101, itemId: 12, name: "Electricity", draftAmount: 1500.5 },
        },
      ]);
      expect(screen.getByText("Updating invoice...")).toBeInTheDocument();
      // local row + totals updated, marked edited
      expect(screen.getByText("Electricity")).toBeInTheDocument();
      expect(screen.getByText("Invoice Total").nextSibling).toHaveTextContent("₹5,500.5");
      expect(screen.getByText("EDITED")).toBeInTheDocument();
      expect(screen.getByText("Manually Edited")).toBeInTheDocument();
      expect(q(`${P}-editing-value-input-101-1`)).not.toBeInTheDocument();
    });

    it("Enter in either input saves", () => {
      const { store } = startEdit();
      fireEvent.keyDown(tid(`${P}-editing-value-input-2-101-1`), { key: "Enter" });
      expect(ofType(store, "UPDATE_REVIEW_AND_GENERATE_BILL_SAGA")[0].payload).toMatchObject({
        name: "EB",
        draftAmount: 1000,
      });
    });

    it("Escape and the cancel button discard the edit", () => {
      const { store } = startEdit();
      type(`${P}-editing-value-input-101-1`, "X");
      fireEvent.keyDown(tid(`${P}-editing-value-input-101-1`), { key: "Escape" });
      expect(q(`${P}-editing-value-input-101-1`)).not.toBeInTheDocument();
      expect(screen.getByText("EB")).toBeInTheDocument();

      fireEvent.click(tid(`${P}-edit-btn-101-1`));
      fireEvent.click(tid(`${P}-cancel-field-btn-101-1`));
      expect(q(`${P}-editing-value-input-101-1`)).not.toBeInTheDocument();
      expect(store.dispatched).toEqual([GET]);
    });

    it("a blank name saves as OTHER and a blank amount as 0", () => {
      const { store } = startEdit();
      type(`${P}-editing-value-input-101-1`, "  ");
      type(`${P}-editing-value-input-2-101-1`, "");
      expect(tid(`${P}-editing-value-input-2-101-1`)).toHaveValue(null);
      fireEvent.click(tid(`${P}-save-invoice-item-btn-101-1`));
      expect(ofType(store, "UPDATE_REVIEW_AND_GENERATE_BILL_SAGA")[0].payload).toMatchObject({
        name: "OTHER",
        draftAmount: 0,
      });
    });

    it("rejects more than two decimals and zero amounts", () => {
      startEdit();
      const amount = `${P}-editing-value-input-2-101-1`;
      type(amount, "12.345");
      expect(tid(amount)).toHaveValue(1000);
      type(amount, "0");
      expect(tid(amount)).toHaveValue(1000);
      type(amount, "12.34");
      expect(tid(amount)).toHaveValue(12.34);
    });

    it("an item without itemId is updated locally only", () => {
      const { store } = setup({
        InvoiceList: {
          getReviewGenerateRecurringbill: {
            ...bill,
            invoicesList: [{ ...invoices[0], invoiceItems: [{ itemName: "EB", amount: 100 }] }],
          },
        },
      });
      expand(101);
      fireEvent.click(tid(`${P}-edit-btn-101-0`));
      type(`${P}-editing-value-input-2-101-0`, "250");
      fireEvent.click(tid(`${P}-save-invoice-item-btn-101-0`));
      expect(ofType(store, "UPDATE_REVIEW_AND_GENERATE_BILL_SAGA")).toHaveLength(0);
      expect(ofType(store, "REMOVE_UPDATE_REVIEW_GENERATE_BILL_ERROR")).toHaveLength(1);
      expect(screen.queryByText("Updating invoice...")).not.toBeInTheDocument();
      expect(screen.getByText("Invoice Total").nextSibling).toHaveTextContent("₹250");
    });

    it("update success clears the overlay, reloads and resets the reducers", () => {
      const { store } = startEdit();
      fireEvent.click(tid(`${P}-save-invoice-item-btn-101-1`));
      store.dispatched.length = 0;
      updateState(store, buildState({ InvoiceList: { updateReviewGenerateRecurringSuccess: 200 } }));
      expect(screen.queryByText("Updating invoice...")).not.toBeInTheDocument();
      expect(store.dispatched).toEqual([
        GET,
        { type: "REMOVE_UPDATE_REVIEW_AND_GENERATE_BILL_REDUCER" },
        { type: "REMOVE_ADD_NEW_REVIEW_BILL_REDUCER" },
      ]);
    });

    it("an update error clears the overlay", () => {
      const { store } = startEdit();
      fireEvent.click(tid(`${P}-save-invoice-item-btn-101-1`));
      updateState(store, buildState({ InvoiceList: { updateReviewError: "Failed" } }));
      expect(screen.queryByText("Updating invoice...")).not.toBeInTheDocument();
      // the error text itself is never shown
      expect(screen.queryByText("Failed")).not.toBeInTheDocument();
    });
  });

  describe("adding a new item", () => {
    const addRow = () => {
      const utils = setup();
      expand(101);
      fireEvent.click(tid(`${P}-add-new-row-btn-101`));
      return utils;
    };

    it("Add New Row adds an empty description/amount row", () => {
      const { store } = addRow();
      expect(tid(`${P}-description-input-101-2`)).toHaveValue("");
      expect(tid(`${P}-items-input-101-2`)).toHaveValue(null);
      expect(store.dispatched).toEqual([GET]);
    });

    it("rows are matched by `id`, so invoices without one all get the new row", () => {
      // Suspicious: handleAddInvoiceItem / the new-row inputs compare
      // `invoice.id` (lines 136, 878, 938) while everything else uses invoiceId.
      const noIds = invoices.map((inv) => ({ ...inv, id: undefined }));
      setup({ InvoiceList: { getReviewGenerateRecurringbill: { ...bill, invoicesList: noIds } } });
      expand(101);
      fireEvent.click(tid(`${P}-add-new-row-btn-101`));
      expand(102);
      expect(tid(`${P}-description-input-102-1`)).toBeInTheDocument();
    });

    it("amount input rejects zero and >2 decimals", () => {
      addRow();
      const amount = `${P}-items-input-101-2`;
      type(amount, "0");
      expect(tid(amount)).toHaveValue(null);
      type(amount, "1.234");
      expect(tid(amount)).toHaveValue(null);
      type(amount, "250.75");
      expect(tid(amount)).toHaveValue(250.75);
    });

    it("save dispatches ADD_NEW_REVIEW_BILL_SAGA and the row stays in input mode", () => {
      const { store } = addRow();
      type(`${P}-description-input-101-2`, " Laundry ");
      type(`${P}-items-input-101-2`, "300");
      fireEvent.click(tid(`${P}-new-save-invoice-item-btn-101-2`));
      expect(store.dispatched.slice(1)).toEqual([
        { type: "REMOVE_UPDATE_REVIEW_GENERATE_BILL_ERROR" },
        {
          type: "ADD_NEW_REVIEW_BILL_SAGA",
          payload: { hostelId: 7, invoiceId: 101, items: [{ name: "Laundry", amount: 300 }] },
        },
      ]);
      expect(screen.getByText("Updating invoice...")).toBeInTheDocument();
      expect(screen.getByText("Invoice Total").nextSibling).toHaveTextContent("₹5,300");
      // Suspicious: the saved row keeps isNew: true (line 305), so it stays an
      // editable input row until the list is reloaded.
      expect(tid(`${P}-description-input-101-2`)).toHaveValue(" Laundry ");
    });

    it("an empty new row saves as OTHER / 0", () => {
      const { store } = addRow();
      fireEvent.click(tid(`${P}-new-save-invoice-item-btn-101-2`));
      expect(ofType(store, "ADD_NEW_REVIEW_BILL_SAGA")[0].payload.items).toEqual([
        { name: "OTHER", amount: 0 },
      ]);
    });

    it("add success clears the overlay and reloads", () => {
      const { store } = addRow();
      fireEvent.click(tid(`${P}-new-save-invoice-item-btn-101-2`));
      store.dispatched.length = 0;
      updateState(store, buildState({ InvoiceList: { addNewItemsInReviewSuccess: 200 } }));
      expect(screen.queryByText("Updating invoice...")).not.toBeInTheDocument();
      expect(store.dispatched).toEqual([
        GET,
        { type: "REMOVE_UPDATE_REVIEW_AND_GENERATE_BILL_REDUCER" },
        { type: "REMOVE_ADD_NEW_REVIEW_BILL_REDUCER" },
      ]);
    });

    it("deleting an unsaved row removes it locally and recalculates the total", () => {
      const { store } = addRow();
      type(`${P}-items-input-101-2`, "300");
      fireEvent.click(tid(`${P}-delete-btn-101-2`));
      expect(q(`${P}-description-input-101-2`)).not.toBeInTheDocument();
      expect(store.dispatched.slice(1)).toEqual([{ type: "REMOVE_DELETE_REVIEW_BILLS_REDUCER_ERROR" }]);
      expect(screen.queryByText("Deleting invoice...")).not.toBeInTheDocument();
      // recomputed from the remaining items and flagged as edited
      expect(screen.getByText("Invoice Total").nextSibling).toHaveTextContent("₹5,000");
      expect(screen.getByText("Manually Edited")).toBeInTheDocument();
    });
  });

  describe("deleting an existing item", () => {
    it("dispatches DELETE_REVIEW_BILLS_SAGA and shows the deleting overlay", () => {
      const { store } = setup();
      expand(101);
      fireEvent.click(tid(`${P}-delete-btn-2-101-1`));
      expect(store.dispatched.slice(1)).toEqual([
        { type: "REMOVE_DELETE_REVIEW_BILLS_REDUCER_ERROR" },
        { type: "DELETE_REVIEW_BILLS_SAGA", payload: { hostelId: 7, invoiceId: 101, itemId: 12 } },
      ]);
      expect(screen.getByText("Deleting invoice...")).toBeInTheDocument();
      // the row is not removed locally before the server answers
      expect(screen.getByText("EB")).toBeInTheDocument();
    });

    it("204 clears the overlay, reloads and resets the delete reducer", () => {
      const { store } = setup();
      expand(101);
      fireEvent.click(tid(`${P}-delete-btn-2-101-1`));
      store.dispatched.length = 0;
      updateState(store, buildState({ InvoiceList: { deleteReviewBillsSuccess: 204 } }));
      expect(screen.queryByText("Deleting invoice...")).not.toBeInTheDocument();
      expect(store.dispatched).toEqual([GET, { type: "REMOVE_DELETE_REVIEW_BILLS_REDUCER" }]);
    });

    it("a delete error clears the overlay", () => {
      const { store } = setup();
      expand(101);
      fireEvent.click(tid(`${P}-delete-btn-2-101-1`));
      updateState(store, buildState({ InvoiceList: { deleteReviewError: "Nope" } }));
      expect(screen.queryByText("Deleting invoice...")).not.toBeInTheDocument();
      expect(screen.queryByText("Nope")).not.toBeInTheDocument();
    });
  });

  describe("generate all", () => {
    const openAll = () => {
      const utils = setup();
      fireEvent.click(tid(`${P}-generate-all-eligible-btn`));
      return utils;
    };

    it("opens the confirm step with every item", () => {
      const { store } = openAll();
      expect(store.dispatched.slice(1)).toEqual([{ type: "REMOVE_REVIEW_GENERATE_BILL_ERROR" }]);
      expect(tid("all-stub")).toHaveTextContent("items:2");
      expect(q("single-stub")).not.toBeInTheDocument();
    });

    it("closing the confirm step dispatches nothing", () => {
      const { store } = openAll();
      fireEvent.click(tid("all-stub-close"));
      expect(q("all-stub")).not.toBeInTheDocument();
      expect(ofType(store, "REVIEW_AND_GENERATE_BILL_SAGA")).toHaveLength(0);
    });

    it("confirm dispatches the generate saga with only the hostel id and shows progress", () => {
      const { store } = openAll();
      fireEvent.click(tid("all-stub-confirm"));
      expect(ofType(store, "REVIEW_AND_GENERATE_BILL_SAGA")).toEqual([
        { type: "REVIEW_AND_GENERATE_BILL_SAGA", payload: { hostelId: 7 } },
      ]);
      expect(q("all-stub")).not.toBeInTheDocument();
      expect(screen.getByText("Generating invoices...")).toBeInTheDocument();
      // Suspicious: hard-coded month (line 1300).
      expect(screen.getByText("Processing counts for Sep 2026")).toBeInTheDocument();
    });

    it("success hides progress, reloads and shows the completion summary", () => {
      const { store, onClose } = openAll();
      fireEvent.click(tid("all-stub-confirm"));
      store.dispatched.length = 0;
      updateState(store, buildState({ InvoiceList: { reviewGenerateRecurringSuccess: 200 } }));
      expect(screen.queryByText("Generating invoices...")).not.toBeInTheDocument();
      // Suspicious: the success code is never reset (no REMOVE_* dispatched),
      // so a second generation in the same session never sees a change.
      expect(store.dispatched).toEqual([GET]);
      // summary counts every item (not only "ready" ones)
      expect(tid("complete-stub")).toHaveTextContent("count:2 total:8000 period:05/09/2026");

      fireEvent.click(tid("complete-stub-done"));
      expect(q("complete-stub")).not.toBeInTheDocument();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("Review Remaining hides the summary without closing", () => {
      const { store, onClose } = openAll();
      fireEvent.click(tid("all-stub-confirm"));
      updateState(store, buildState({ InvoiceList: { reviewGenerateRecurringSuccess: 200 } }));
      fireEvent.click(tid("complete-stub-review"));
      expect(q("complete-stub")).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    });

    it("an error hides the progress overlay", () => {
      const { store } = openAll();
      fireEvent.click(tid("all-stub-confirm"));
      updateState(store, buildState({ InvoiceList: { recurringReviewGenerateError: "Boom" } }));
      expect(screen.queryByText("Generating invoices...")).not.toBeInTheDocument();
      expect(q("complete-stub")).not.toBeInTheDocument();
    });

    it("without a hostel the confirm step does not open", () => {
      const { store } = setup({ hostelId: null });
      fireEvent.click(tid(`${P}-generate-all-eligible-btn`));
      expect(store.dispatched).toEqual([{ type: "REMOVE_REVIEW_GENERATE_BILL_ERROR" }]);
      expect(q("all-stub")).not.toBeInTheDocument();
    });
  });

  describe("generate selected", () => {
    const openSelected = () => {
      const utils = setup();
      fireEvent.click(tid(`${P}-select-checkbox-102`));
      fireEvent.click(tid(`${P}-generate-selected-btn`));
      return utils;
    };

    it("opens the selected confirm step with the selected ids", () => {
      const { store } = openSelected();
      expect(store.dispatched.slice(1)).toEqual([{ type: "REMOVE_REVIEW_GENERATE_BILL_ERROR" }]);
      expect(tid("single-stub")).toHaveTextContent("selected:102 items:2");
      expect(q("all-stub")).not.toBeInTheDocument();
    });

    it("closing keeps the selection and dispatches nothing", () => {
      const { store } = openSelected();
      fireEvent.click(tid("single-stub-close"));
      expect(q("single-stub")).not.toBeInTheDocument();
      expect(screen.getByText("1 invoices selected")).toBeInTheDocument();
      expect(ofType(store, "REVIEW_AND_GENERATE_BILL_SAGA")).toHaveLength(0);
    });

    it("confirm dispatches the generate saga with the invoice ids", () => {
      const { store } = openSelected();
      fireEvent.click(tid("single-stub-confirm"));
      expect(ofType(store, "REVIEW_AND_GENERATE_BILL_SAGA")).toEqual([
        { type: "REVIEW_AND_GENERATE_BILL_SAGA", payload: { hostelId: 7, invoiceIds: [102] } },
      ]);
      expect(q("single-stub")).not.toBeInTheDocument();
      expect(screen.getByText("Generating invoices...")).toBeInTheDocument();
    });

    it("success shows the summary of only the selected invoices", () => {
      const { store } = openSelected();
      fireEvent.click(tid("single-stub-confirm"));
      updateState(store, buildState({ InvoiceList: { reviewGenerateRecurringSuccess: 200 } }));
      expect(tid("complete-stub")).toHaveTextContent("count:1 total:3000 period:05/09/2026");
      // the selection is not cleared after generating
      expect(screen.getByText("1 invoices selected")).toBeInTheDocument();
    });
  });
});
