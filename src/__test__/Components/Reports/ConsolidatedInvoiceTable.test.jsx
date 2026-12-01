/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within, waitFor, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import ConsolidatedInvoiceTable, {
  buildConsolidatedColumns,
  normaliseConsolidatedBeds,
} from "../../../Reports/InvoiceRegister/ConsolidatedInvoiceTable";
import { renderWithStore } from "../../testUtils";

// Holds the drag-end handler the customizer registers, so tests can "drop" an item.
const dnd = vi.hoisted(() => ({ onDragEnd: null }));

vi.mock("@dnd-kit/core", async (importOriginal) => {
  const actual = await importOriginal();
  const React = await import("react");
  return {
    ...actual,
    DndContext: ({ children, onDragEnd }) => {
      dnd.onDragEnd = onDragEnd;
      return React.createElement("div", { "data-testid": "dnd-context" }, children);
    },
  };
});

// The drawer has its own test file; this stand-in exposes the props the table passes.
vi.mock("../../../Reports/InvoiceRegister/ConsolidatedFilterDrawer", () => ({
  default: ({ show, onClose, onApply, filters, period, floorOptions, statusOptions }) => (
    <div
      data-testid="filter-drawer"
      data-show={String(show)}
      data-search={filters?.search}
      data-floors={(floorOptions || []).join("|")}
      data-statuses={(statusOptions || []).map((s) => s.key).join("|")}
      data-period={period ? "yes" : "no"}
    >
      <button type="button" data-testid="drawer-close" onClick={onClose}>
        close
      </button>
      <button type="button" data-testid="drawer-apply" onClick={() => onApply({ applied: true })}>
        apply
      </button>
    </div>
  ),
}));

const response = {
  floors: [
    {
      floorName: "Ground",
      rooms: [
        {
          roomId: 1,
          roomName: "101",
          beds: [
            {
              bedId: 11,
              bedName: "B1",
              tenantName: "Asha Rao",
              tenantCountryCode: "+91",
              tenantMobile: "9876543210",
              status: "Pending",
              actualRent: "5000",
              pendingRent: "3900",
              ebAmount: "100",
              pendingAdvance: "0",
              pendingNonRefundable: "0",
              totalPendingAmount: "4000",
              invoices: [
                {
                  invoiceNumber: "INV1",
                  invoiceType: "Rent",
                  invoiceDate: "01/02/2025",
                  dueDate: "05/02/2025",
                  invoiceAmount: "5000",
                  paidAmount: "1100",
                  dueAmount: "3900",
                  status: "Partially Paid",
                  isOverdue: true,
                },
                {
                  invoiceNumber: "INV2",
                  invoiceType: "EB",
                  invoiceAmount: "100",
                  paidAmount: "0",
                  dueAmount: "100",
                  status: "Pending",
                  isOverdue: false,
                },
              ],
            },
            {
              bedId: 12,
              bedName: "B2",
              tenantName: "Ravi Kumar",
              status: "Paid",
              actualRent: "4000",
              totalPendingAmount: "0",
              invoices: [
                {
                  invoiceNumber: "INV3",
                  invoiceType: "Rent",
                  invoiceAmount: "4000",
                  paidAmount: "4000",
                  dueAmount: "0",
                  status: "Paid",
                },
              ],
            },
            { bedId: 13, bedName: "B3" },
          ],
        },
      ],
    },
    {
      floorName: "First",
      rooms: [
        {
          roomId: 2,
          roomName: "201",
          beds: [
            {
              bedId: 21,
              bedName: "B1",
              tenantName: "Meena",
              status: "Pending",
              totalPendingAmount: "2000",
              invoices: [],
            },
          ],
        },
      ],
    },
  ],
};

const beds = normaliseConsolidatedBeds(response);

const apiColumns = [
  { fieldName: "Floor", order: 1, isSelected: true, isLocked: true },
  { fieldName: "Room", order: 2, isSelected: true, isLocked: true },
  { fieldName: "Bed", order: 3, isSelected: true, isLocked: true },
  { fieldName: "Tenant Name", order: 4, isSelected: true, isLocked: false },
  { fieldName: "Contact Number", order: 5, isSelected: true, isLocked: false },
  { fieldName: "Status", order: 6, isSelected: true, isLocked: false },
  { fieldName: "Actual Rent", order: 7, isSelected: true, isLocked: false },
  { fieldName: "Pending Rent", order: 8, isSelected: true, isLocked: false },
  { fieldName: "Eb Amount", order: 9, isSelected: true, isLocked: false },
  { fieldName: "Pending Advance", order: 10, isSelected: false, isLocked: false },
  { fieldName: "Pending Non-Refundable", order: 11, isSelected: false, isLocked: false },
  { fieldName: "Total Pending Amount", order: 12, isSelected: true, isLocked: true },
  { fieldName: "Invoices", order: 13, isSelected: true, isLocked: false },
  { fieldName: "Mystery", order: 14, isSelected: true, isLocked: false },
];
const tableColumns = buildConsolidatedColumns(apiColumns);

const VISIBLE = [
  "Floor",
  "Room",
  "Bed",
  "Tenant Name",
  "Contact Number",
  "Status",
  "Actual Rent",
  "Pending Rent",
  "Eb Amount",
  "Total Pending Amount",
  "Invoices",
];

const baseProps = {
  beds,
  tableColumns,
  onCloseFilter: vi.fn(),
  onApplyFilters: vi.fn(),
};

const setup = (props = {}, { reports = {}, root = {} } = {}) =>
  renderWithStore(<ConsolidatedInvoiceTable {...baseProps} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      reports,
      ...root,
    },
  });

const row = (bedId) => screen.getByTestId(`consolidated-row-${bedId}`);
const cellTexts = (el) => within(el).getAllByRole("cell").map((c) => c.textContent);
const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);
const toggleAll = () => screen.getByTestId("consolidated-invoice-table-consolidated-include-all-btn");
const detailsBtn = (bedId) =>
  screen.getByTestId(`consolidated-invoice-table-toggle-expanded-btn-2-${bedId}`);
const customizeBtn = () => screen.getByTestId("consolidated-invoice-table-customize-columns-btn");
const openCustomizer = () => fireEvent.click(customizeBtn());
const saveBtn = () => screen.getByTestId("consolidated-invoice-table-save-btn");

beforeEach(() => {
  baseProps.onCloseFilter.mockClear();
  baseProps.onApplyFilters.mockClear();
  dnd.onDragEnd = null;
});

describe("ConsolidatedInvoiceTable", () => {
  describe("columns", () => {
    it("renders the selected, known columns in API order plus Details", () => {
      setup();
      const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
      expect(headers).toEqual([...VISIBLE, "Details"]);
    });

    it("hides unselected and unknown columns", () => {
      setup();
      expect(screen.queryByRole("columnheader", { name: "Pending Advance" })).not.toBeInTheDocument();
      expect(screen.queryByRole("columnheader", { name: "Pending Non-Refundable" })).not.toBeInTheDocument();
      expect(screen.queryByRole("columnheader", { name: "Mystery" })).not.toBeInTheDocument();
    });

    it("shows only the Details column when no columns are provided", () => {
      setup({ tableColumns: [] });
      expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Details"]);
    });
  });

  describe("rows", () => {
    it("lists only tenants with an outstanding balance by default", () => {
      setup();
      expect(screen.getByTestId("consolidated-row-11")).toBeInTheDocument();
      expect(screen.getByTestId("consolidated-row-21")).toBeInTheDocument();
      expect(screen.queryByTestId("consolidated-row-12")).not.toBeInTheDocument(); // fully paid
      expect(screen.queryByTestId("consolidated-row-13")).not.toBeInTheDocument(); // vacant
    });

    it("renders a tenant row with amounts, phone and pending invoice count", () => {
      setup();
      expect(cellTexts(row(11))).toEqual([
        "Ground",
        "101",
        "B1",
        "ARAsha Rao",
        "+91 9876543210",
        "Pending",
        "₹5,000",
        "₹3,900",
        "₹100",
        "₹4,000",
        "2",
        "",
      ]);
    });

    it("shows a dash for a missing phone and a plain 0 when nothing is pending", () => {
      setup();
      expect(cellTexts(row(21))).toEqual([
        "First",
        "201",
        "B1",
        "MMeena",
        "—",
        "Pending",
        "₹0",
        "₹0",
        "₹0",
        "₹2,000",
        "0",
        "",
      ]);
      // a 0 count is not a button
      expect(within(row(21)).queryByRole("button", { name: /^\d+ pending invoices for/ })).not.toBeInTheDocument();
    });

    it("separates floors with a heavier top border", () => {
      setup();
      expect(within(row(11)).getAllByRole("cell")[0].className).not.toContain("border-t-2");
      expect(within(row(21)).getAllByRole("cell")[0].className).toContain("border-t-2");
    });

    it("marks the Room column with a left divider", () => {
      setup();
      expect(within(row(11)).getAllByRole("cell")[1].className).toContain("border-l");
    });

    it("right-aligns amounts and centres the invoice count", () => {
      setup();
      const cells = within(row(11)).getAllByRole("cell");
      expect(cells[6].className).toContain("text-right");
      expect(cells[10].className).toContain("text-center");
      expect(cells[3].className).toContain("text-left");
    });
  });

  describe("Include Fully Paid Tenants & Empty Beds", () => {
    it("is off by default", () => {
      setup();
      expect(toggleAll()).toHaveAttribute("aria-checked", "false");
    });

    it("lists paid tenants and vacant beds when switched on", () => {
      setup();
      fireEvent.click(toggleAll());
      expect(toggleAll()).toHaveAttribute("aria-checked", "true");
      expect(screen.getByTestId("consolidated-row-12")).toBeInTheDocument();
      expect(screen.getByTestId("consolidated-row-13")).toBeInTheDocument();
    });

    it("renders a vacant bed with dashes", () => {
      setup();
      fireEvent.click(toggleAll());
      const cells = cellTexts(row(13));
      expect(cells.slice(0, 3)).toEqual(["Ground", "101", "B3"]);
      expect(cells[3]).toBe("—"); // tenant
      expect(cells[4]).toBe("—"); // contact
      expect(cells[6]).toBe("—"); // actual rent
      expect(cells[9]).toBe("₹0"); // total pending
      expect(cells[10]).toBe("—"); // invoices
    });

    it("can be switched back off", () => {
      setup();
      fireEvent.click(toggleAll());
      fireEvent.click(toggleAll());
      expect(screen.queryByTestId("consolidated-row-12")).not.toBeInTheDocument();
    });

    it("reports the change to a controlling parent instead of changing itself", () => {
      const onChange = vi.fn();
      setup({ includeAllTenants: true, onIncludeAllTenantsChange: onChange });
      expect(toggleAll()).toHaveAttribute("aria-checked", "true");
      fireEvent.click(toggleAll());
      expect(onChange).toHaveBeenCalledWith(false);
      expect(toggleAll()).toHaveAttribute("aria-checked", "true");
    });

    it("explains the current view in the info icon", () => {
      setup();
      expect(
        screen.getByRole("img", { name: "Only pending and unpaid tenants are listed in this view." }),
      ).toBeInTheDocument();
      fireEvent.click(toggleAll());
      expect(
        screen.getByRole("img", {
          name: "Showing all tenants, including fully paid tenants and empty beds.",
        }),
      ).toBeInTheDocument();
    });
  });

  describe("footer", () => {
    it("counts pending tenant stays by default", () => {
      setup();
      expect(screen.getByText("Showing 2 pending tenant stays")).toBeInTheDocument();
      expect(screen.getByText("Grouped by Floor → Room → Bed")).toBeInTheDocument();
    });

    it("counts tenant stays and vacant beds when everything is included", () => {
      setup();
      fireEvent.click(toggleAll());
      expect(screen.getByText("Showing 3 tenant stays and 1 vacant beds")).toBeInTheDocument();
    });

    it("renders the pagination node and the view switcher it is given", () => {
      setup({
        pagination: <div data-testid="pager">pager</div>,
        viewSwitcher: <div data-testid="switcher">switcher</div>,
      });
      expect(screen.getByTestId("pager")).toBeInTheDocument();
      expect(screen.getByTestId("switcher")).toBeInTheDocument();
    });
  });

  describe("expanding invoices", () => {
    it("starts collapsed", () => {
      setup();
      expect(screen.queryByTestId("invoice-row-INV1")).not.toBeInTheDocument();
      expect(detailsBtn(11)).toHaveAttribute("aria-expanded", "false");
      expect(detailsBtn(11)).toHaveAttribute("aria-label", "View invoices for Asha Rao");
    });

    it("expands from the pending-invoice count and lists every invoice", () => {
      setup();
      fireEvent.click(screen.getByRole("button", { name: "2 pending invoices for Asha Rao" }));
      expect(screen.getByTestId("invoice-row-INV1")).toBeInTheDocument();
      expect(screen.getByTestId("invoice-row-INV2")).toBeInTheDocument();
      expect(detailsBtn(11)).toHaveAttribute("aria-expanded", "true");
      expect(detailsBtn(11)).toHaveAttribute("aria-label", "Hide invoices for Asha Rao");
    });

    it("expands and collapses from the eye button", () => {
      setup();
      fireEvent.click(detailsBtn(11));
      expect(screen.getByTestId("invoice-row-INV1")).toBeInTheDocument();
      fireEvent.click(detailsBtn(11));
      expect(screen.queryByTestId("invoice-row-INV1")).not.toBeInTheDocument();
    });

    it("keeps other tenants collapsed", () => {
      setup();
      fireEvent.click(detailsBtn(11));
      fireEvent.click(toggleAll());
      expect(screen.queryByTestId("invoice-row-INV3")).not.toBeInTheDocument();
    });

    it("shows an invoice's number, type, date, due date and paid amount", () => {
      setup();
      fireEvent.click(detailsBtn(11));
      const inv = within(screen.getByTestId("invoice-row-INV1"));
      expect(inv.getByText("INV1")).toBeInTheDocument();
      expect(inv.getByText("Rent · 01 Feb 2025")).toBeInTheDocument();
      expect(inv.getByText("Due 05 Feb 2025 · Overdue")).toBeInTheDocument();
      expect(inv.getByText("Paid ₹1,100 of ₹5,000")).toBeInTheDocument();
      expect(inv.getByText("Partially Paid")).toBeInTheDocument();
    });

    it("lines each invoice's due amount up under its charge column", () => {
      setup();
      fireEvent.click(detailsBtn(11));
      const rent = within(screen.getByTestId("invoice-row-INV1")).getAllByRole("cell");
      // Actual Rent shows the full amount for a rent invoice; Pending Rent shows its due
      expect(rent[6]).toHaveTextContent("₹5,000");
      expect(rent[7]).toHaveTextContent("₹3,900");
      expect(rent[8]).toHaveTextContent("₹0");
      expect(rent[9]).toHaveTextContent("₹3,900");

      const eb = within(screen.getByTestId("invoice-row-INV2")).getAllByRole("cell");
      expect(eb[6]).toHaveTextContent("—"); // not a rent invoice
      expect(eb[7]).toHaveTextContent("₹0");
      expect(eb[8]).toHaveTextContent("₹100");
      expect(eb[9]).toHaveTextContent("₹100");
    });

    it("flags overdue invoices in red and not the others", () => {
      setup();
      fireEvent.click(detailsBtn(11));
      expect(screen.getByText("Due 05 Feb 2025 · Overdue").className).toContain("text-[#C10007]");
      const notOverdue = screen.getByText("Due —");
      expect(notOverdue.className).toContain("text-[#314158]");
      expect(notOverdue.textContent).not.toContain("Overdue");
    });

    it("lets a fully paid tenant's invoices be viewed even though none are pending", () => {
      setup();
      fireEvent.click(toggleAll());
      expect(detailsBtn(12)).toBeEnabled();
      fireEvent.click(detailsBtn(12));
      expect(screen.getByTestId("invoice-row-INV3")).toBeInTheDocument();
    });

    it("disables Details when a tenant has no invoices, with the reason", () => {
      setup();
      expect(detailsBtn(21)).toBeDisabled();
      expect(detailsBtn(21)).toHaveAttribute("aria-label", "No pending invoices for this tenant");
      expect(screen.getByTestId("consolidated-invoice-table-details-disabled-21")).toBeInTheDocument();
    });

    it("disables Details for a vacant bed, with the reason", () => {
      setup();
      fireEvent.click(toggleAll());
      expect(detailsBtn(13)).toBeDisabled();
      expect(detailsBtn(13)).toHaveAttribute("aria-label", "Vacant bed – no tenant, so no invoices");
    });
  });

  describe("status badges", () => {
    const bare = {
      bedId: "x1",
      floor: "G",
      floorOrder: 0,
      room: "1",
      bed: "A",
      isVacant: false,
      tenant: { id: 1, name: "Zed", phone: "1" },
      actualRent: 0,
      pendingRent: 0,
      pendingEb: 0,
      pendingAdvance: 0,
      pendingNonRefundable: 0,
      totalPending: 10,
      pendingInvoiceCount: 0,
      pendingInvoices: [],
      invoices: [],
    };

    it.each([
      ["Pending", "bg-[#EF4444]"],
      ["Partially Paid", "bg-[#F59E0B]"],
      ["Paid", "bg-[#22C55E]"],
      ["Vacant", "bg-[#3B82F6]"],
      ["Refund", "bg-[#64748B]"], // any other status gets the neutral badge
    ])("%s gets its own dot colour", (status, dot) => {
      setup({ beds: [{ ...bare, status }] });
      const badge = screen.getByText(status, { selector: "span" });
      expect(badge.querySelector("span").className).toContain(dot);
    });

    it("shows a dash when there is no status", () => {
      setup({ beds: [{ ...bare, status: "" }] });
      expect(within(row("x1")).getAllByRole("cell")[5]).toHaveTextContent("—");
    });
  });

  describe("filters", () => {
    it("narrows the rows by tenant name", () => {
      setup({ filters: { search: "asha", statuses: [], overdueOnly: false, floors: [] } });
      expect(screen.getByTestId("consolidated-row-11")).toBeInTheDocument();
      expect(screen.queryByTestId("consolidated-row-21")).not.toBeInTheDocument();
    });

    it("narrows the rows by floor", () => {
      setup({ filters: { search: "", statuses: [], overdueOnly: false, floors: ["First"] } });
      expect(screen.queryByTestId("consolidated-row-11")).not.toBeInTheDocument();
      expect(screen.getByTestId("consolidated-row-21")).toBeInTheDocument();
    });

    it("keeps only tenants with an overdue invoice and counts just those invoices", () => {
      setup({ filters: { search: "", statuses: [], overdueOnly: true, floors: [] } });
      expect(screen.queryByTestId("consolidated-row-21")).not.toBeInTheDocument();
      // INV1 is overdue, INV2 is not -> count 1
      expect(within(row(11)).getAllByRole("cell")[10]).toHaveTextContent("1");
    });

    it("shows the no-search-results message when filters leave nothing", () => {
      setup({ filters: { search: "zzz", statuses: [], overdueOnly: false, floors: [] } });
      expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });

    it("shows the plain empty message when there is simply nothing pending", () => {
      setup({ beds: [] });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Pending Collections found yet")).toBeInTheDocument();
    });
  });

  describe("loading", () => {
    it("shows skeleton rows and a loading footer", () => {
      const { container } = setup({ isLoading: true });
      expect(container.querySelectorAll("tbody tr[aria-hidden='true']")).toHaveLength(5);
      expect(screen.getByText("Loading collection sheet…")).toBeInTheDocument();
      expect(screen.queryByTestId("consolidated-row-11")).not.toBeInTheDocument();
      expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
    });

    it("does not show the empty message while loading", () => {
      setup({ beds: [], isLoading: true });
      expect(screen.queryByText("No Data Found !")).not.toBeInTheDocument();
      expect(screen.getByRole("table")).toBeInTheDocument();
    });
  });

  describe("filter drawer", () => {
    it("is passed its props and stays hidden by default", () => {
      setup({
        filters: { search: "asha", statuses: [], overdueOnly: false, floors: [] },
        floorOptions: ["Ground", "First"],
        statusOptions: [{ key: "PAID", label: "Paid" }],
        period: { from: new Date(), to: new Date() },
      });
      const drawer = screen.getByTestId("filter-drawer");
      expect(drawer).toHaveAttribute("data-show", "false");
      expect(drawer).toHaveAttribute("data-search", "asha");
      expect(drawer).toHaveAttribute("data-floors", "Ground|First");
      expect(drawer).toHaveAttribute("data-statuses", "PAID");
      expect(drawer).toHaveAttribute("data-period", "yes");
    });

    it("is shown when showFilter is set and reports close and apply", () => {
      setup({ showFilter: true });
      expect(screen.getByTestId("filter-drawer")).toHaveAttribute("data-show", "true");
      fireEvent.click(screen.getByTestId("drawer-close"));
      expect(baseProps.onCloseFilter).toHaveBeenCalled();
      fireEvent.click(screen.getByTestId("drawer-apply"));
      expect(baseProps.onApplyFilters).toHaveBeenCalledWith({ applied: true });
    });
  });

  describe("column customizer", () => {
    it("is closed by default with a badge counting hidden known columns", () => {
      setup();
      expect(screen.queryByRole("dialog", { name: "Customize Tabs" })).not.toBeInTheDocument();
      // Pending Advance + Pending Non-Refundable; the unknown column is not counted
      expect(within(customizeBtn()).getByText("2")).toBeInTheDocument();
      expect(customizeBtn()).toHaveAttribute("aria-expanded", "false");
    });

    it("shows no badge when nothing is hidden", () => {
      setup({ tableColumns: buildConsolidatedColumns(apiColumns.map((c) => ({ ...c, isSelected: true }))) });
      expect(within(customizeBtn()).queryByText("2")).not.toBeInTheDocument();
    });

    it("opens and closes from the button", () => {
      setup();
      openCustomizer();
      expect(screen.getByRole("dialog", { name: "Customize Tabs" })).toBeInTheDocument();
      expect(customizeBtn()).toHaveAttribute("aria-expanded", "true");
      openCustomizer();
      expect(screen.queryByRole("dialog", { name: "Customize Tabs" })).not.toBeInTheDocument();
    });

    it("closes on a click outside", () => {
      setup();
      openCustomizer();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole("dialog", { name: "Customize Tabs" })).not.toBeInTheDocument();
    });

    it("stays open on a click inside", () => {
      setup();
      openCustomizer();
      fireEvent.mouseDown(screen.getByText("Customize Tabs"));
      expect(screen.getByRole("dialog", { name: "Customize Tabs" })).toBeInTheDocument();
    });

    it("lists every column, with locked ones ticked, disabled and marked", () => {
      setup();
      openCustomizer();
      const dialog = within(screen.getByRole("dialog"));
      apiColumns.forEach((c) => expect(dialog.getByText(c.fieldName)).toBeInTheDocument());
      const box = (name) => dialog.getByText(name).closest("label").querySelector("input");
      expect(box("Floor")).toBeChecked();
      expect(box("Floor")).toBeDisabled();
      expect(box("Total Pending Amount")).toBeDisabled();
      expect(box("Tenant Name")).toBeEnabled();
      expect(box("Pending Advance")).not.toBeChecked();
      expect(dialog.getAllByTitle("Always shown")).toHaveLength(4);
    });

    it("toggles an unlocked column", () => {
      setup();
      openCustomizer();
      const box = screen.getByText("Pending Advance").closest("label").querySelector("input");
      fireEvent.click(box);
      expect(box).toBeChecked();
      fireEvent.click(box);
      expect(box).not.toBeChecked();
    });

    it("select all ticks everything, then unselect all keeps only locked columns", () => {
      setup();
      openCustomizer();
      const toggle = screen.getByTestId("consolidated-invoice-table-select-all-btn");
      expect(toggle).toHaveTextContent("Select all");
      fireEvent.click(toggle);
      expect(toggle).toHaveTextContent("Unselect all");
      expect(screen.getByText("Pending Advance").closest("label").querySelector("input")).toBeChecked();
      fireEvent.click(toggle);
      expect(toggle).toHaveTextContent("Select all");
      const dialog = within(screen.getByRole("dialog"));
      expect(dialog.getByText("Tenant Name").closest("label").querySelector("input")).not.toBeChecked();
      expect(dialog.getByText("Floor").closest("label").querySelector("input")).toBeChecked();
    });

    it("filters the list by the search text and says when nothing matches", () => {
      setup();
      openCustomizer();
      const search = screen.getByTestId("consolidated-invoice-table-search-columns-input");
      fireEvent.change(search, { target: { value: "pending" } });
      const dialog = within(screen.getByRole("dialog"));
      expect(dialog.getByText("Pending Rent")).toBeInTheDocument();
      expect(dialog.getByText("Total Pending Amount")).toBeInTheDocument();
      expect(dialog.queryByText("Tenant Name")).not.toBeInTheDocument();
      fireEvent.change(search, { target: { value: "zzz" } });
      expect(dialog.getByText("No results found")).toBeInTheDocument();
    });

    it("reset puts the draft back to the saved columns", () => {
      setup();
      openCustomizer();
      const box = screen.getByText("Pending Advance").closest("label").querySelector("input");
      fireEvent.click(box);
      fireEvent.click(screen.getByTestId("consolidated-invoice-table-reset-btn"));
      expect(screen.getByText("Pending Advance").closest("label").querySelector("input")).not.toBeChecked();
    });

    it("starts from the saved columns each time it opens", () => {
      setup();
      openCustomizer();
      fireEvent.click(screen.getByText("Pending Advance").closest("label").querySelector("input"));
      openCustomizer(); // close
      openCustomizer(); // reopen
      expect(screen.getByText("Pending Advance").closest("label").querySelector("input")).not.toBeChecked();
    });

    it("save sends the draft order and selection to the customize API", () => {
      const { store } = setup();
      openCustomizer();
      fireEvent.click(screen.getByText("Pending Advance").closest("label").querySelector("input"));
      fireEvent.click(saveBtn());
      const action = ofType(store, "CONSOLIDATED_INVOICE_CUSTOMIZE_SAGA")[0];
      expect(action.payload.hostelId).toBe("h1");
      expect(action.payload.customize).toHaveLength(14);
      expect(action.payload.customize[0]).toEqual({ fieldName: "Floor", isSelected: true, order: 1 });
      expect(action.payload.customize[9]).toEqual({ fieldName: "Pending Advance", isSelected: true, order: 10 });
      expect(action.payload.customize[10]).toEqual({
        fieldName: "Pending Non-Refundable",
        isSelected: false,
        order: 11,
      });
    });

    it("shows a saving state on the button while the request is out", () => {
      setup();
      openCustomizer();
      fireEvent.click(saveBtn());
      expect(saveBtn()).toBeDisabled();
      expect(saveBtn()).toHaveTextContent("Saving...");
    });

    it("does nothing on save without a selected hostel", () => {
      const { store } = setup({}, { root: { login: {} } });
      openCustomizer();
      fireEvent.click(saveBtn());
      expect(ofType(store, "CONSOLIDATED_INVOICE_CUSTOMIZE_SAGA")).toHaveLength(0);
      expect(saveBtn()).toHaveTextContent("Save");
    });

    it("refuses to save when no column would be visible and clears the warning on change", () => {
      const none = buildConsolidatedColumns([
        { fieldName: "Tenant Name", order: 1, isSelected: false, isLocked: false },
        { fieldName: "Status", order: 2, isSelected: false, isLocked: false },
      ]);
      const { store } = setup({ tableColumns: none });
      openCustomizer();
      fireEvent.click(saveBtn());
      expect(screen.getByText("Please select at least one column")).toBeInTheDocument();
      expect(ofType(store, "CONSOLIDATED_INVOICE_CUSTOMIZE_SAGA")).toHaveLength(0);
      fireEvent.click(screen.getByText("Status").closest("label").querySelector("input"));
      expect(screen.queryByText("Please select at least one column")).not.toBeInTheDocument();
    });

    describe("drag and drop", () => {
      const savedOrder = (store) =>
        ofType(store, "CONSOLIDATED_INVOICE_CUSTOMIZE_SAGA")[0].payload.customize.map((c) => c.fieldName);

      it("reorders unlocked columns and keeps locked ones in place", () => {
        const { store } = setup();
        openCustomizer();
        act(() => dnd.onDragEnd({ active: { id: "Tenant Name" }, over: { id: "Status" } }));
        fireEvent.click(saveBtn());
        expect(savedOrder(store)).toEqual([
          "Floor",
          "Room",
          "Bed",
          "Contact Number",
          "Status",
          "Tenant Name",
          "Actual Rent",
          "Pending Rent",
          "Eb Amount",
          "Pending Advance",
          "Pending Non-Refundable",
          "Total Pending Amount",
          "Invoices",
          "Mystery",
        ]);
      });

      it.each([
        ["dropped outside the list", { active: { id: "Tenant Name" }, over: null }],
        ["dropped on itself", { active: { id: "Status" }, over: { id: "Status" } }],
        ["dropped on a locked column", { active: { id: "Status" }, over: { id: "Floor" } }],
        ["a locked column dragged", { active: { id: "Floor" }, over: { id: "Status" } }],
      ])("leaves the order alone when %s", (_label, event) => {
        const { store } = setup();
        openCustomizer();
        act(() => dnd.onDragEnd(event));
        fireEvent.click(saveBtn());
        expect(savedOrder(store)).toEqual(apiColumns.map((c) => c.fieldName));
      });
    });
  });

  describe("saving columns end to end", () => {
    // A store whose reducer reacts to the save action, like the saga + reducer would.
    const renderWithResponse = (outcome, onColumnsSaved) => {
      const dispatched = [];
      const store = createStore(
        (state, action) => {
          if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
          if (action.type === "CONSOLIDATED_INVOICE_CUSTOMIZE_SAGA") {
            return {
              ...state,
              reports:
                outcome === "success"
                  ? { consolidatedInvoiceCustomizeSuccess: 200 }
                  : { consolidatedInvoiceCustomizeError: "boom" },
            };
          }
          return state;
        },
        { login: { selectedHostel_Id: "h1" }, reports: {} },
      );
      render(
        <Provider store={store}>
          <MemoryRouter>
            <ConsolidatedInvoiceTable {...baseProps} onColumnsSaved={onColumnsSaved} />
          </MemoryRouter>
        </Provider>,
      );
      return dispatched;
    };

    it("hands the saved columns to the parent, closes the panel and clears the result", async () => {
      const onColumnsSaved = vi.fn();
      const dispatched = renderWithResponse("success", onColumnsSaved);
      openCustomizer();
      fireEvent.click(screen.getByText("Pending Advance").closest("label").querySelector("input"));
      fireEvent.click(saveBtn());

      await waitFor(() => expect(onColumnsSaved).toHaveBeenCalledTimes(1));
      const saved = onColumnsSaved.mock.calls[0][0];
      expect(saved.find((c) => c.fieldName === "Pending Advance").selected).toBe(true);
      expect(screen.queryByRole("dialog", { name: "Customize Tabs" })).not.toBeInTheDocument();
      await waitFor(() =>
        expect(
          dispatched.filter((a) => a.type === "REMOVE_CONSOLIDATED_INVOICE_CUSTOMIZE_REDUCER"),
        ).toHaveLength(1),
      );
    });

    it("keeps the panel open, stops saving and clears the error when the save fails", async () => {
      const onColumnsSaved = vi.fn();
      const dispatched = renderWithResponse("error", onColumnsSaved);
      openCustomizer();
      fireEvent.click(saveBtn());

      await waitFor(() =>
        expect(
          dispatched.filter((a) => a.type === "REMOVE_CONSOLIDATED_INVOICE_CUSTOMIZE_ERROR"),
        ).toHaveLength(1),
      );
      expect(onColumnsSaved).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog", { name: "Customize Tabs" })).toBeInTheDocument();
      expect(saveBtn()).toBeEnabled();
      expect(saveBtn()).toHaveTextContent("Save");
    });
  });
});
