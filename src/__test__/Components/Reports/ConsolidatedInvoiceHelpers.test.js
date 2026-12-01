/* eslint-env vitest */
import { describe, it, expect } from "vitest";
import dayjs from "dayjs";
import {
  toIsoDate,
  normaliseConsolidatedBeds,
  getConsolidatedHeader,
  filterRowsByAllTenants,
  getCollectionSummary,
  getConsolidatedStatusOptions,
  getStatusLabelMap,
  isInvoiceOverdue,
  periodToRange,
  applyConsolidatedFilters,
  countActiveFilters,
  getConsolidatedFilterChips,
  getFloorOptions,
  getConsolidatedFloorOptions,
  formatAmount,
  getInitials,
  buildConsolidatedColumns,
  getVisibleColumns,
  buildColumnCustomizePayload,
  DEFAULT_CONSOLIDATED_FILTERS,
} from "../../../Reports/InvoiceRegister/ConsolidatedInvoiceTable";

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
              bedName: "B2",
              tenantName: "Asha Rao",
              tenantCountryCode: "+91",
              tenantMobile: "9876543210",
              status: "Pending",
              actualRent: "5000.0",
              pendingRent: "3900.0",
              ebAmount: "100",
              pendingAdvance: "0",
              pendingNonRefundable: "0",
              totalPendingAmount: "4000.0",
              invoices: [
                {
                  invoiceNumber: "INV1",
                  invoiceType: "Rent",
                  invoiceDate: "01/02/2025",
                  dueDate: "05/02/2025",
                  invoiceAmount: "5000",
                  paidAmount: "1100",
                  dueAmount: "3900",
                  status: "Pending",
                },
                {
                  invoiceNumber: "INV2",
                  invoiceType: "Other",
                  invoiceAmount: "100",
                  paidAmount: "0",
                  dueAmount: "100",
                  isOverdue: false,
                },
                {
                  invoiceNumber: "INV3",
                  invoiceType: "Advance",
                  invoiceAmount: "200",
                  paidAmount: "200",
                  dueAmount: "0",
                },
              ],
            },
            { bedId: 10, bedName: "B1" },
          ],
        },
      ],
    },
  ],
  rooms: [
    { roomId: 9, roomName: "Loose", beds: [{ bedId: 90, bedName: "A", tenantName: "Zed", status: "Paid", totalPendingAmount: 0, invoices: [] }] },
  ],
  filters: {
    paymentStatus: [
      { key: "PAID", label: "Paid" },
      { key: "PENDING" },
      { label: "no key" },
    ],
    floors: [{ floorName: "Ground" }, { floorName: "Ground" }, { floorName: "First" }],
  },
  invoiceHeader: { totalInvoices: "3", totalAmount: "5300", paidAmount: "1300", outstandingAmount: "4000" },
};

describe("toIsoDate", () => {
  it("converts DD/MM/YYYY to ISO", () => {
    expect(toIsoDate("01/02/2025")).toBe("2025-02-01");
  });
  it("passes other values through and handles empty", () => {
    expect(toIsoDate("2025-02-01")).toBe("2025-02-01");
    expect(toIsoDate("")).toBeNull();
    expect(toIsoDate(undefined)).toBeNull();
  });
});

describe("normaliseConsolidatedBeds", () => {
  const rows = normaliseConsolidatedBeds(response);

  it("returns an empty list for bad input", () => {
    expect(normaliseConsolidatedBeds(null)).toEqual([]);
    expect(normaliseConsolidatedBeds({ floors: "x" })).toEqual([]);
  });

  it("flattens floors then floor-less rooms and sorts floor > room > bed", () => {
    expect(rows.map((r) => r.bed)).toEqual(["B1", "B2", "A"]);
    expect(rows[2].floor).toBe("—");
  });

  it("marks beds without a tenant as vacant with zero amounts", () => {
    const vacant = rows[0];
    expect(vacant.isVacant).toBe(true);
    expect(vacant.tenant).toBeNull();
    expect(vacant.totalPending).toBe(0);
    expect(vacant.invoices).toEqual([]);
  });

  it("converts string amounts to numbers and builds the phone", () => {
    const row = rows[1];
    expect(row.isVacant).toBe(false);
    expect(row.actualRent).toBe(5000);
    expect(row.pendingRent).toBe(3900);
    expect(row.pendingEb).toBe(100);
    expect(row.totalPending).toBe(4000);
    expect(row.tenant.phone).toBe("+91 9876543210");
    expect(row.status).toBe("Pending");
  });

  it("maps invoices: ISO dates, charge column and isRentInvoice", () => {
    const [rent, other, advance] = rows[1].invoices;
    expect(rent.invoiceDate).toBe("2025-02-01");
    expect(rent.dueDate).toBe("2025-02-05");
    expect(rent.pending).toEqual({ rent: 3900, eb: 0, advance: 0, nonRefundable: 0 });
    expect(rent.isRentInvoice).toBe(true);
    expect(other.isRentInvoice).toBe(true);
    expect(other.pending.rent).toBe(0);
    expect(advance.isRentInvoice).toBe(false);
    expect(advance.pending.advance).toBe(0);
  });

  it("keeps API isOverdue boolean or null and counts only pending invoices", () => {
    const [rent, other] = rows[1].invoices;
    expect(rent.isOverdue).toBeNull();
    expect(other.isOverdue).toBe(false);
    expect(rows[1].pendingInvoiceCount).toBe(2);
  });
});

describe("header, summary and all-tenants filter", () => {
  const rows = normaliseConsolidatedBeds(response);

  it("reads the API header as numbers, null when absent", () => {
    expect(getConsolidatedHeader(response)).toMatchObject({
      totalInvoices: 3,
      totalAmount: 5300,
      outstandingAmount: 4000,
      bookingAmount: 0,
    });
    expect(getConsolidatedHeader({})).toBeNull();
  });

  it("filterRowsByAllTenants keeps only pending rows unless included", () => {
    expect(filterRowsByAllTenants(rows, false)).toHaveLength(1);
    expect(filterRowsByAllTenants(rows, true)).toHaveLength(3);
  });

  it("getCollectionSummary excludes vacant beds", () => {
    const s = getCollectionSummary(rows);
    expect(s.occupiedCount).toBe(2);
    expect(s.vacantCount).toBe(1);
    expect(s.totalInvoices).toBe(2);
    expect(s.totalAmount).toBe(5100);
    expect(s.paidAmount).toBe(1100);
    expect(s.outstandingAmount).toBe(4000);
  });
});

describe("status options", () => {
  it("uses API keys, falls back to key as label, drops keyless entries", () => {
    const opts = getConsolidatedStatusOptions(response);
    expect(opts).toEqual([
      { key: "PAID", label: "Paid" },
      { key: "PENDING", label: "PENDING" },
    ]);
    expect(getConsolidatedStatusOptions({})).toEqual([]);
    expect(getStatusLabelMap(opts)).toEqual({ PAID: "Paid", PENDING: "PENDING" });
  });
});

describe("isInvoiceOverdue", () => {
  const today = dayjs("2025-03-10");
  it("prefers the API boolean", () => {
    expect(isInvoiceOverdue({ isOverdue: true, dueDate: "2030-01-01", totalPending: 0 }, today)).toBe(true);
    expect(isInvoiceOverdue({ isOverdue: false, dueDate: "2020-01-01", totalPending: 50 }, today)).toBe(false);
  });
  it("falls back to due date and outstanding balance", () => {
    expect(isInvoiceOverdue({ dueDate: "2025-03-01", totalPending: 10 }, today)).toBe(true);
    expect(isInvoiceOverdue({ dueDate: "2025-03-10", totalPending: 10 }, today)).toBe(false);
    expect(isInvoiceOverdue({ dueDate: "2025-03-01", totalPending: 0 }, today)).toBe(false);
    expect(isInvoiceOverdue({ totalPending: 10 }, today)).toBe(false);
  });
});

describe("periodToRange", () => {
  it("returns dayjs pair or null", () => {
    const range = periodToRange({ from: "2025-01-01", to: "2025-01-31" });
    expect(range[0].format("YYYY-MM-DD")).toBe("2025-01-01");
    expect(range[1].format("YYYY-MM-DD")).toBe("2025-01-31");
    expect(periodToRange({ from: "2025-01-01" })).toBeNull();
    expect(periodToRange(null)).toBeNull();
  });
});

describe("applyConsolidatedFilters", () => {
  const rows = normaliseConsolidatedBeds(response);
  const today = dayjs("2025-03-10");

  it("returns rows unchanged with default filters", () => {
    expect(applyConsolidatedFilters(rows)).toEqual(rows);
  });

  it("searches by tenant name case-insensitively", () => {
    const out = applyConsolidatedFilters(rows, { search: " asha " });
    expect(out).toHaveLength(1);
    expect(out[0].tenant.name).toBe("Asha Rao");
  });

  it("filters by floor", () => {
    const out = applyConsolidatedFilters(rows, { floors: ["Ground"] });
    expect(out.map((r) => r.bed)).toEqual(["B1", "B2"]);
  });

  it("filters by row-level status keys", () => {
    const out = applyConsolidatedFilters(rows, { statuses: ["PAID"] });
    expect(out.map((r) => r.bed)).toEqual(["A"]);
  });

  it("leaves rows alone when a non row-level status key is selected", () => {
    const out = applyConsolidatedFilters(rows, { statuses: ["PAID", "REFUNDED"] });
    expect(out).toHaveLength(3);
  });

  it("overdueOnly keeps rows with an overdue pending invoice (date fallback)", () => {
    const out = applyConsolidatedFilters(rows, { overdueOnly: true }, null, today);
    expect(out).toHaveLength(1);
    // INV1 is overdue by date; INV2 has isOverdue=false from the API
    expect(out[0].pendingInvoices.map((i) => i.invoiceNo)).toEqual(["INV1"]);
    expect(out[0].pendingInvoiceCount).toBe(1);
  });
});

describe("filter counts and chips", () => {
  it("counts active filters", () => {
    expect(countActiveFilters()).toBe(0);
    expect(
      countActiveFilters({ search: "a", statuses: ["PAID"], overdueOnly: true, floors: ["G"] }),
    ).toBe(4);
    expect(countActiveFilters({ ...DEFAULT_CONSOLIDATED_FILTERS, search: "  " })).toBe(0);
  });

  it("builds chips with status labels", () => {
    const chips = getConsolidatedFilterChips(
      { search: " bob ", statuses: ["PAID", "X"], overdueOnly: true, floors: ["G", "F"] },
      [{ key: "PAID", label: "Paid" }],
    );
    expect(chips).toEqual([
      { key: "search", label: "Tenant", value: "bob" },
      { key: "statuses", label: "Status is", value: "Paid, X" },
      { key: "overdue", label: "Overdue", value: "Yes" },
      { key: "floors", label: "Floor is", value: "G, F" },
    ]);
    expect(getConsolidatedFilterChips()).toEqual([]);
  });
});

describe("floor options", () => {
  it("orders floors from rows and de-dupes API floors", () => {
    const rows = normaliseConsolidatedBeds(response);
    expect(getFloorOptions(rows)).toEqual(["Ground", "—"]);
    expect(getConsolidatedFloorOptions(response, rows)).toEqual(["Ground", "First"]);
    expect(getConsolidatedFloorOptions({}, rows)).toEqual(["Ground", "—"]);
  });
});

describe("formatters", () => {
  it("formatAmount uses Indian grouping and tolerates junk", () => {
    expect(formatAmount(1234567.5)).toBe("12,34,567.5");
    expect(formatAmount("abc")).toBe("0");
  });
  it("getInitials takes up to two uppercase initials", () => {
    expect(getInitials("  asha rao kumar ")).toBe("AR");
    expect(getInitials("zed")).toBe("Z");
    expect(getInitials()).toBe("");
  });
});

describe("columns", () => {
  const apiCols = [
    { fieldName: "Bed", order: 2, isSelected: true, isLocked: false },
    { fieldName: "Floor", order: 1, isSelected: false, isLocked: true },
    { fieldName: "Mystery", order: 3, isSelected: true },
    { fieldName: "Status", order: 4, isSelected: false },
    { order: 5, isSelected: true },
  ];

  it("falls back to the built-in column set", () => {
    const cols = buildConsolidatedColumns(null);
    expect(cols[0].fieldName).toBe("Floor");
    expect(cols.find((c) => c.fieldName === "Total Pending Amount").locked).toBe(true);
    expect(cols.every((c) => c.known)).toBe(true);
  });

  it("sorts by order, forces locked to selected and flags unknown columns", () => {
    const cols = buildConsolidatedColumns(apiCols);
    expect(cols.map((c) => c.fieldName)).toEqual(["Floor", "Bed", "Mystery", "Status"]);
    expect(cols[0]).toMatchObject({ selected: true, locked: true, key: "floor" });
    expect(cols[2]).toMatchObject({ known: false, key: "Mystery" });
    expect(buildConsolidatedColumns([{ fieldName: "Pending Rent", order: 1 }])[0]).toMatchObject({
      chargeKey: "rent",
      align: "right",
    });
  });

  it("getVisibleColumns keeps known + selected only", () => {
    const cols = buildConsolidatedColumns(apiCols);
    expect(getVisibleColumns(cols).map((c) => c.fieldName)).toEqual(["Floor", "Bed"]);
  });

  it("buildColumnCustomizePayload renumbers and keeps locked selected", () => {
    const cols = buildConsolidatedColumns(apiCols);
    expect(buildColumnCustomizePayload(cols)[0]).toEqual({ fieldName: "Floor", isSelected: true, order: 1 });
    expect(buildColumnCustomizePayload(cols)[3]).toEqual({ fieldName: "Status", isSelected: false, order: 4 });
  });
});
