/* eslint-env vitest */
import { describe, it, expect } from "vitest";
import dayjs from "dayjs";
import {
  EXPORT_GROUP_BY,
  EXPORT_GROUP_BY_OPTIONS,
  DEFAULT_EXPORT_PDF_SETTINGS,
  TOTAL_KEYS,
  getExportGroupByOptions,
  getExportPdfSettings,
  getExportReportInfo,
  getFloorIdsByName,
  buildConsolidatedExportRequest,
  buildExportData,
  getExportableColumns,
  normaliseExportColumnKeys,
  getDefaultExportColumnKeys,
} from "../../../Reports/InvoiceRegister/ConsolidatedExportSettings";
import {
  buildConsolidatedColumns,
  normaliseConsolidatedBeds,
} from "../../../Reports/InvoiceRegister/ConsolidatedInvoiceTable";

const apiColumns = [
  { fieldName: "Floor", order: 1, isSelected: true, isLocked: true },
  { fieldName: "Room", order: 2, isSelected: true, isLocked: true },
  { fieldName: "Bed", order: 3, isSelected: true, isLocked: true },
  { fieldName: "Tenant Name", order: 4, isSelected: true, isLocked: false },
  { fieldName: "Actual Rent", order: 5, isSelected: false, isLocked: false },
  { fieldName: "Total Pending Amount", order: 6, isSelected: true, isLocked: true },
  { fieldName: "Mystery", order: 7, isSelected: true, isLocked: false },
];
const columns = buildConsolidatedColumns(apiColumns);

const bed = (id, name, tenant, extra = {}) => ({
  bedId: id,
  bedName: name,
  tenantName: tenant,
  status: "Pending",
  actualRent: "5000",
  pendingRent: "3000",
  ebAmount: "200",
  pendingAdvance: "0",
  pendingNonRefundable: "0",
  totalPendingAmount: "3200",
  invoices: [
    {
      invoiceNumber: `INV-${id}`,
      invoiceType: "Rent",
      invoiceAmount: "3200",
      paidAmount: "0",
      dueAmount: "3200",
      status: "Pending",
    },
  ],
  ...extra,
});

const response = {
  floors: [
    {
      floorName: "Ground",
      rooms: [
        { roomId: 1, roomName: "10", beds: [bed(1, "B2", "Asha"), bed(2, "B10", "Ravi")] },
        { roomId: 2, roomName: "9", beds: [bed(3, "B1", "Meena"), { bedId: 4, bedName: "B2" }] },
      ],
    },
    {
      floorName: "First",
      rooms: [{ roomId: 3, roomName: "201", beds: [bed(5, "B1", "Kumar", { totalPendingAmount: "1000" })] }],
    },
  ],
};
const beds = normaliseConsolidatedBeds(response);

const keys = ["floor", "room", "bed", "tenant", "totalPending"];
const settings = (over = {}) => ({
  ...DEFAULT_EXPORT_PDF_SETTINGS,
  columns: getExportableColumns(columns),
  columnKeys: keys,
  ...over,
});

describe("constants", () => {
  it("offers the two group-by modes", () => {
    expect(EXPORT_GROUP_BY).toEqual({ FLOOR_ROOM_BED: "FLOOR_ROOM_BED", ROOM_BED: "ROOM_BED" });
    expect(EXPORT_GROUP_BY_OPTIONS.map((o) => o.value)).toEqual(["FLOOR_ROOM_BED", "ROOM_BED"]);
  });

  it("defaults to floor grouping with every total and header switched on", () => {
    expect(DEFAULT_EXPORT_PDF_SETTINGS).toEqual({
      groupBy: "FLOOR_ROOM_BED",
      includeFloorSubtotals: true,
      includeGrandTotal: true,
      includePropertyAndPeriod: true,
    });
  });

  it("lists the columns that are added up in subtotals and the grand total", () => {
    expect(TOTAL_KEYS).toEqual([
      "actualRent",
      "pendingRent",
      "pendingEb",
      "pendingAdvance",
      "pendingNonRefundable",
      "totalPending",
      "pendingInvoiceCount",
    ]);
  });
});

describe("getExportGroupByOptions", () => {
  it("falls back to the defaults when the API sends none", () => {
    expect(getExportGroupByOptions(undefined)).toBe(EXPORT_GROUP_BY_OPTIONS);
    expect(getExportGroupByOptions({ filters: { groupBy: [] } })).toBe(EXPORT_GROUP_BY_OPTIONS);
  });

  it("maps API options, tidies arrows and skips entries without a key", () => {
    const result = getExportGroupByOptions({
      filters: {
        groupBy: [
          { key: "A", label: "Floor -> Room -> Bed" },
          { key: "B" },
          { label: "no key" },
        ],
      },
    });
    expect(result).toEqual([
      { value: "A", label: "Floor → Room → Bed" },
      { value: "B", label: "B" },
    ]);
  });
});

describe("getExportPdfSettings", () => {
  it("uses the API flags when they are booleans", () => {
    expect(
      getExportPdfSettings({ includeSubTotals: false, includeGrandTotal: false, includeHostelName: false }),
    ).toEqual({
      groupBy: "FLOOR_ROOM_BED",
      includeFloorSubtotals: false,
      includeGrandTotal: false,
      includePropertyAndPeriod: false,
    });
  });

  it("keeps the fallback for missing or non-boolean flags", () => {
    expect(getExportPdfSettings({ includeSubTotals: "yes" })).toEqual(DEFAULT_EXPORT_PDF_SETTINGS);
    expect(getExportPdfSettings(undefined)).toEqual(DEFAULT_EXPORT_PDF_SETTINGS);
  });

  it("starts from a custom fallback", () => {
    const fallback = {
      groupBy: "ROOM_BED",
      includeFloorSubtotals: false,
      includeGrandTotal: false,
      includePropertyAndPeriod: false,
    };
    expect(getExportPdfSettings({ includeGrandTotal: true }, fallback)).toEqual({
      ...fallback,
      includeGrandTotal: true,
    });
  });
});

describe("getExportReportInfo", () => {
  it("reads property, period and generated time from the response", () => {
    const info = getExportReportInfo({
      hostelInformation: { hostelName: "Sunrise PG", fullAddress: "12 MG Road", mobile: 9000000001 },
      invoiceHeader: { startDate: "01/03/2025", endDate: "31/03/2025" },
      footerInfo: { date: "05 Mar 2025", time: "10:30" },
    });
    expect(info.propertyName).toBe("Sunrise PG");
    expect(info.propertyAddress).toBe("12 MG Road");
    expect(info.propertyMobile).toBe("9000000001");
    expect(dayjs(info.period.from).format("YYYY-MM-DD")).toBe("2025-03-01");
    expect(dayjs(info.period.to).format("YYYY-MM-DD")).toBe("2025-03-31");
    expect(info.generatedLabel).toBe("05 Mar 2025, 10:30");
  });

  it("builds the address from its parts when there is no full address", () => {
    const info = getExportReportInfo({
      hostelInformation: { houseNo: "12", street: "MG Road", city: "Chennai", state: "TN", pincode: "600001" },
    });
    expect(info.propertyAddress).toBe("12, MG Road, Chennai, TN, 600001");
  });

  it("returns empty values for an empty response", () => {
    expect(getExportReportInfo(undefined)).toEqual({
      propertyName: "",
      propertyAddress: "",
      propertyMobile: "",
      period: null,
      generatedLabel: "",
    });
  });

  it("has no period when a date is missing or invalid", () => {
    expect(getExportReportInfo({ invoiceHeader: { startDate: "01/03/2025" } }).period).toBeNull();
    expect(
      getExportReportInfo({ invoiceHeader: { startDate: "not a date", endDate: "also not" } }).period,
    ).toBeNull();
  });

  it("uses just the date when there is no time", () => {
    expect(getExportReportInfo({ footerInfo: { date: "05 Mar 2025" } }).generatedLabel).toBe("05 Mar 2025");
  });
});

describe("getFloorIdsByName", () => {
  it("maps floor names to ids from the API filters", () => {
    const map = getFloorIdsByName({
      filters: {
        floors: [
          { floorId: 1, floorName: "Ground" },
          { floorId: 0, floorName: "Basement" },
          { floorId: null, floorName: "Skipped" },
          { floorId: 9 },
        ],
      },
    });
    expect([...map.entries()]).toEqual([
      ["Ground", 1],
      ["Basement", 0],
    ]);
  });

  it("fills gaps from the rows without overriding the API", () => {
    const map = getFloorIdsByName({ filters: { floors: [{ floorId: 1, floorName: "Ground" }] } }, [
      { floor: "Ground", floorId: 99 },
      { floor: "First", floorId: 2 },
      { floor: "Roof", floorId: null },
    ]);
    expect(map.get("Ground")).toBe(1);
    expect(map.get("First")).toBe(2);
    expect(map.has("Roof")).toBe(false);
  });

  it("copes with no response", () => {
    expect(getFloorIdsByName(undefined).size).toBe(0);
  });
});

describe("buildConsolidatedExportRequest", () => {
  it("builds the default request from an empty scope", () => {
    expect(buildConsolidatedExportRequest()).toEqual({
      search: undefined,
      paymentStatus: undefined,
      startDate: undefined,
      endDate: undefined,
      floorIds: undefined,
      includePaidInvoice: false,
      includeEmptyBeds: false,
      groupBy: "FLOOR_ROOM_BED",
      includeSubTotals: true,
      includeGrandTotal: true,
      includeHostelName: true,
      isPaginated: false,
      tableColumns: undefined,
    });
  });

  it("carries the scope: trimmed search, statuses, period and floor ids", () => {
    const request = buildConsolidatedExportRequest(
      {
        filters: { search: "  Asha ", statuses: ["PENDING", "", "PAID"], floors: ["Ground", "Nowhere", "First"] },
        period: { from: new Date(2025, 2, 1), to: new Date(2025, 2, 31) },
        includeAllTenants: false,
      },
      DEFAULT_EXPORT_PDF_SETTINGS,
      new Map([
        ["Ground", 1],
        ["First", 2],
      ]),
    );
    expect(request.search).toBe("Asha");
    expect(request.paymentStatus).toEqual(["PENDING", "PAID"]);
    expect(request.startDate).toBe("01-03-2025");
    expect(request.endDate).toBe("31-03-2025");
    expect(request.floorIds).toEqual([1, 2]);
  });

  it("includes paid invoices and empty beds together when all tenants are included", () => {
    const request = buildConsolidatedExportRequest({ includeAllTenants: true });
    expect(request.includePaidInvoice).toBe(true);
    expect(request.includeEmptyBeds).toBe(true);
  });

  it("switches subtotals off when grouping by room", () => {
    const request = buildConsolidatedExportRequest({}, { ...DEFAULT_EXPORT_PDF_SETTINGS, groupBy: "ROOM_BED" });
    expect(request.groupBy).toBe("ROOM_BED");
    expect(request.includeSubTotals).toBe(false);
  });

  it("follows the PDF flags", () => {
    const request = buildConsolidatedExportRequest(
      {},
      {
        groupBy: "FLOOR_ROOM_BED",
        includeFloorSubtotals: false,
        includeGrandTotal: false,
        includePropertyAndPeriod: false,
      },
    );
    expect(request.includeSubTotals).toBe(false);
    expect(request.includeGrandTotal).toBe(false);
    expect(request.includeHostelName).toBe(false);
  });

  it("lists every export column in order, flagged by what was ticked (locked always on)", () => {
    const request = buildConsolidatedExportRequest(
      {},
      DEFAULT_EXPORT_PDF_SETTINGS,
      new Map(),
      getExportableColumns(columns),
      ["tenant"],
    );
    expect(request.tableColumns).toEqual([
      { order: 1, fieldName: "Floor", isSelected: true },
      { order: 2, fieldName: "Room", isSelected: true },
      { order: 3, fieldName: "Bed", isSelected: true },
      { order: 4, fieldName: "Tenant Name", isSelected: true },
      { order: 5, fieldName: "Actual Rent", isSelected: false },
      { order: 6, fieldName: "Total Pending Amount", isSelected: true },
    ]);
  });

  it("never exports a single page", () => {
    expect(buildConsolidatedExportRequest().isPaginated).toBe(false);
  });
});

describe("buildExportData", () => {
  it("groups by floor with a subtotal per floor and a grand total", () => {
    const data = buildExportData(beds, { includeAllTenants: false }, settings());
    expect(data.groups.map((g) => g.label)).toEqual(["Ground", "First"]);
    expect(data.groups[0].rows).toHaveLength(3);
    expect(data.groups[0].subtotal.totalPending).toBe(9600);
    expect(data.groups[0].subtotal.tenantCount).toBe(3);
    expect(data.groups[1].subtotal.totalPending).toBe(1000);
    expect(data.grandTotal.totalPending).toBe(10600);
    expect(data.grandTotal.tenantCount).toBe(4);
  });

  it("adds up every amount column and the pending invoice count", () => {
    const data = buildExportData(beds, {}, settings());
    expect(data.grandTotal).toMatchObject({
      // four pending tenants, each with 5000 rent / 3000 pending / 200 EB / 1 invoice
      actualRent: 5000 * 4,
      pendingRent: 3000 * 4,
      pendingEb: 200 * 4,
      pendingInvoiceCount: 4,
    });
  });

  it("leaves out subtotals and the grand total when they are switched off", () => {
    const data = buildExportData(
      beds,
      {},
      settings({ includeFloorSubtotals: false, includeGrandTotal: false }),
    );
    expect(data.groups.every((g) => g.subtotal === null)).toBe(true);
    expect(data.grandTotal).toBeNull();
  });

  it("puts everything in one group, sorted by room then bed, when grouping by room", () => {
    const data = buildExportData(
      beds,
      { includeAllTenants: true },
      settings({ groupBy: "ROOM_BED" }),
    );
    expect(data.groups).toHaveLength(1);
    expect(data.groups[0].label).toBeNull();
    expect(data.groups[0].subtotal).toBeNull();
    // numeric-aware: room 9 before 10 before 201; B2 before B10
    expect(data.groups[0].rows.map((r) => `${r.room}/${r.bed}`)).toEqual([
      "9/B1",
      "9/B2",
      "10/B2",
      "10/B10",
      "201/B1",
    ]);
  });

  it("counts occupied and vacant beds and keeps vacant beds out of totals", () => {
    const data = buildExportData(beds, { includeAllTenants: true }, settings());
    expect(data.rowCount).toBe(5);
    expect(data.occupiedCount).toBe(4);
    expect(data.vacantCount).toBe(1);
    expect(data.grandTotal.tenantCount).toBe(4);
  });

  it("lists only pending tenants by default", () => {
    const data = buildExportData(beds, { includeAllTenants: false }, settings());
    expect(data.rowCount).toBe(4);
    expect(data.vacantCount).toBe(0);
  });

  it("applies the scope's filters", () => {
    const data = buildExportData(
      beds,
      { filters: { search: "kumar", statuses: [], overdueOnly: false, floors: [] } },
      settings(),
    );
    expect(data.rowCount).toBe(1);
    expect(data.groups[0].label).toBe("First");
  });

  it("returns only the chosen columns, in API order", () => {
    const data = buildExportData(beds, {}, settings({ columnKeys: ["totalPending", "tenant", "floor"] }));
    expect(data.columnKeys).toEqual(["totalPending", "tenant", "floor"]);
    expect(data.columns.map((c) => c.key)).toEqual(["floor", "tenant", "totalPending"]);
  });

  it("handles no rows", () => {
    const data = buildExportData([], {}, settings());
    expect(data.rowCount).toBe(0);
    expect(data.groups).toEqual([]);
    expect(data.grandTotal.tenantCount).toBe(0);
  });
});

describe("export column helpers", () => {
  it("offers only known columns", () => {
    expect(getExportableColumns(columns).map((c) => c.fieldName)).toEqual([
      "Floor",
      "Room",
      "Bed",
      "Tenant Name",
      "Actual Rent",
      "Total Pending Amount",
    ]);
  });

  it("always keeps locked columns and drops unknown keys, in API order", () => {
    expect(normaliseExportColumnKeys(columns, ["actualRent", "nope"])).toEqual([
      "floor",
      "room",
      "bed",
      "actualRent",
      "totalPending",
    ]);
    expect(normaliseExportColumnKeys(columns, [])).toEqual(["floor", "room", "bed", "totalPending"]);
  });

  it("starts from the columns visible in the table", () => {
    expect(getDefaultExportColumnKeys(columns)).toEqual(["floor", "room", "bed", "tenant", "totalPending"]);
  });

  it("copes with no columns", () => {
    expect(getExportableColumns(undefined)).toEqual([]);
    expect(getDefaultExportColumnKeys(undefined)).toEqual([]);
  });
});
