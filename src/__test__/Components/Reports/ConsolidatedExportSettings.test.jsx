/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, waitFor, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import dayjs from "dayjs";
import ConsolidatedExportSettings from "../../../Reports/InvoiceRegister/ConsolidatedExportSettings";

// PDF capture needs a real browser; the mock records what it was asked to capture.
const pdf = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock("../../../Utils/ExportPdf", () => ({
  createPdfFromPages: (...args) => pdf.fn(...args),
}));

beforeAll(() => {
  // react-bootstrap Offcanvas/Modal read window.matchMedia, which jsdom lacks.
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
  window.requestAnimationFrame = window.requestAnimationFrame || ((cb) => setTimeout(cb, 0));
});

// ---------------------------------------------------------------- fixtures

const bed = (id, name, tenant, extra = {}) => ({
  bedId: id,
  bedName: name,
  tenantName: tenant,
  tenantCountryCode: "+91",
  tenantMobile: `90000000${id}`,
  status: "Pending",
  actualRent: "5000",
  pendingRent: "3900",
  ebAmount: "100",
  pendingAdvance: "0",
  pendingNonRefundable: "0",
  totalPendingAmount: "4000",
  invoices: [
    {
      invoiceNumber: `INV-${id}`,
      invoiceType: "Rent",
      invoiceAmount: "5000",
      paidAmount: "1100",
      dueAmount: "3900",
      status: "Pending",
    },
    {
      invoiceNumber: `INV-${id}-EB`,
      invoiceType: "EB",
      invoiceAmount: "100",
      paidAmount: "0",
      dueAmount: "100",
      status: "Pending",
    },
  ],
  ...extra,
});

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

const COLUMN_KEYS = [
  "floor",
  "room",
  "bed",
  "tenant",
  "contact",
  "status",
  "actualRent",
  "pendingRent",
  "pendingEb",
  "pendingAdvance",
  "pendingNonRefundable",
  "totalPending",
  "pendingInvoiceCount",
];

const floorsData = ({ withPaidAndVacant = false } = {}) => [
  {
    floorName: "Ground",
    rooms: [
      {
        roomId: 1,
        roomName: "101",
        beds: [
          bed(11, "B1", "Asha Rao"),
          ...(withPaidAndVacant
            ? [
              bed(12, "B2", "Ravi Kumar", {
                status: "Paid",
                totalPendingAmount: "0",
                invoices: [],
              }),
              { bedId: 13, bedName: "B3" },
            ]
            : []),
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
        beds: [bed(21, "B1", "Meena", { totalPendingAmount: "2000", pendingRent: "2000", ebAmount: "0" })],
      },
    ],
  },
];

const apiResponse = (over = {}) => ({
  hostelInformation: { hostelName: "Sunrise PG", fullAddress: "12 MG Road", mobile: "9000000001" },
  invoiceHeader: { startDate: "01/03/2025", endDate: "31/03/2025" },
  footerInfo: { date: "05 Mar 2025", time: "10:30" },
  filters: {
    paymentStatus: [
      { key: "PENDING", label: "Pending" },
      { key: "PAID", label: "Paid" },
    ],
    floors: [
      { floorId: 1, floorName: "Ground" },
      { floorId: 2, floorName: "First" },
    ],
    groupBy: [
      { key: "FLOOR_ROOM_BED", label: "Floor -> Room -> Bed" },
      { key: "ROOM_BED", label: "Room -> Bed" },
    ],
  },
  tableColumns: apiColumns,
  includeSubTotals: true,
  includeGrandTotal: true,
  includeHostelName: true,
  floors: floorsData({ withPaidAndVacant: true }),
  ...over,
});

// What the export API returns: already filtered to the pending rows.
const exportResponse = (over = {}) => apiResponse({ floors: floorsData(), ...over });

const scope = (over = {}) => ({
  filters: { search: "", statuses: [], overdueOnly: false, floors: [] },
  period: { from: dayjs("2025-03-01"), to: dayjs("2025-03-31") },
  includeAllTenants: false,
  ...over,
});

// ---------------------------------------------------------------- harness

// The saga + reducer are simulated: the export fetch and the PDF download each
// answer according to `ctrl`, so a click can be followed through to its result.
const ctrl = { export: "success", exportBody: null, pdf: "success", pdfResult: "http://files/sheet.pdf" };

const mountPanel = ({
  register = apiResponse(),
  scopeProp = scope(),
  show = true,
  hostel = "h1",
  onClose = vi.fn(),
  onPreviewClosed = vi.fn(),
  initialReports = {},
} = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      const reports = state.reports;
      switch (action.type) {
        case "GET_REPORTS_CONSOLIDATED_INVOICE_SAGA":
          if (ctrl.export === "success") {
            return {
              ...state,
              reports: {
                ...reports,
                consolidatedInvoiceExportSuccess: 200,
                consolidatedInvoiceExport: ctrl.exportBody || exportResponse(),
              },
            };
          }
          if (ctrl.export === "error") {
            return { ...state, reports: { ...reports, consolidatedInvoiceExportError: "boom" } };
          }
          return state;
        case "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_REDUCER":
          return {
            ...state,
            reports: { ...reports, consolidatedInvoiceExportSuccess: undefined, consolidatedInvoiceExport: undefined },
          };
        case "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_ERROR":
          return { ...state, reports: { ...reports, consolidatedInvoiceExportError: undefined } };
        case "REPORTS_CONSOLIDATED_INVOICE_PDFSAGA":
          if (ctrl.pdf === "success") {
            return {
              ...state,
              reports: {
                ...reports,
                reportsConsolidatedInvoicePdfSuccess: 200,
                reportsConsolidatedInvoicePdf: ctrl.pdfResult,
              },
            };
          }
          if (ctrl.pdf === "error") {
            return { ...state, reports: { ...reports, reportsPdfExportError: "boom" } };
          }
          return state;
        case "REMOVE_REPORTS_CONSOLIDATED_INVOICE_PDF_REDUCER":
          return {
            ...state,
            reports: { ...reports, reportsConsolidatedInvoicePdfSuccess: undefined, reportsConsolidatedInvoicePdf: undefined },
          };
        default:
          return state;
      }
    },
    {
      login: { selectedHostel_Id: hostel },
      reports: { getConsolidatedInvoice: register, ...initialReports },
    },
  );
  const tree = (showNow) => (
    <Provider store={store}>
      <MemoryRouter>
        <ConsolidatedExportSettings
          show={showNow}
          onClose={onClose}
          onPreviewClosed={onPreviewClosed}
          scope={scopeProp}
        />
      </MemoryRouter>
    </Provider>
  );
  const utils = render(tree(show));
  return {
    store,
    dispatched,
    onClose,
    onPreviewClosed,
    setShow: (next) => utils.rerender(tree(next)),
    ...utils,
  };
};

const ofType = (list, type) => list.filter((a) => a.type === type);
const prepareBtn = () => screen.getByTestId("consolidated-export-settings-prepare-btn");
const region = (name) => within(screen.getByRole("region", { name }));
const box = (key) => screen.getByTestId(`consolidated-export-settings-toggle-column-checkbox-${key}`);
const switchOf = (field) =>
  screen.getByTestId(`consolidated-export-settings-pdf-field-switch-${field}`);
const includeAll = () => screen.getByTestId("consolidated-export-settings-include-all-switch");
const footer = () => screen.getByTestId("export-footer-summary");
const pdfSagas = (d) => ofType(d, "REPORTS_CONSOLIDATED_INVOICE_PDFSAGA");
const exportSagas = (d) => ofType(d, "GET_REPORTS_CONSOLIDATED_INVOICE_SAGA");

// Runs prepare and waits for the preview to open (the PDF mock resolves).
const prepareAndWaitForPreview = async () => {
  fireEvent.click(prepareBtn());
  await screen.findByText("Preview · Pending Collection Sheet");
};

beforeEach(() => {
  ctrl.export = "success";
  ctrl.exportBody = null;
  ctrl.pdf = "success";
  ctrl.pdfResult = "http://files/sheet.pdf";
  pdf.fn.mockReset();
  pdf.fn.mockImplementation(async (elements, opts) => {
    opts?.onProgress?.(elements.length, elements.length);
    return { images: elements.map((_, i) => `data:image/png;base64,PAGE${i + 1}`) };
  });
});

afterEach(() => {
  vi.useRealTimers();
  try {
    localStorage.removeItem("selectedHostelName");
  } catch {
    /* ignore */
  }
});

// ================================================================ settings drawer

describe("ConsolidatedExportSettings - settings drawer", () => {
  it("renders nothing when hidden", () => {
    mountPanel({ show: false });
    expect(screen.queryByText("Export Pending Collection Sheet")).not.toBeInTheDocument();
  });

  it("renders the title, description and the three sections", () => {
    mountPanel();
    expect(screen.getByText("Export Pending Collection Sheet")).toBeInTheDocument();
    expect(screen.getByText(/Get a floor-wise list of tenants with pending payments/)).toBeInTheDocument();
    ["Report Scope", "Choose What to Include", "PDF Settings"].forEach((name) =>
      expect(screen.getByRole("region", { name })).toBeInTheDocument(),
    );
  });

  describe("report scope", () => {
    it("shows all statuses and floors when nothing is filtered", () => {
      mountPanel();
      expect(screen.getByTestId("consolidated-export-settings-collection-status-btn")).toHaveTextContent("All statuses");
      expect(screen.getByTestId("consolidated-export-settings-floor-btn")).toHaveTextContent("All Floors");
      expect(screen.queryByText("Filters applied")).not.toBeInTheDocument();
      expect(screen.queryByText("Tenant Search")).not.toBeInTheDocument();
    });

    it("starts from the current view's filters", () => {
      mountPanel({
        scopeProp: scope({
          filters: { search: "asha", statuses: ["PENDING"], overdueOnly: false, floors: ["Ground"] },
        }),
      });
      expect(screen.getByTestId("consolidated-export-settings-collection-status-btn")).toHaveTextContent("Pending");
      expect(screen.getByTestId("consolidated-export-settings-floor-btn")).toHaveTextContent("Ground");
      expect(screen.getByText("Filters applied")).toBeInTheDocument();
      expect(screen.getByText("Tenant Search")).toBeInTheDocument();
    });

    it("lists the API's statuses and floors in the dropdowns", () => {
      mountPanel();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-collection-status-btn"));
      expect(screen.getByTestId("consolidated-export-settings-collection-status-option-PENDING")).toBeInTheDocument();
      expect(screen.getByText("Paid")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-floor-btn"));
      expect(screen.getByTestId("consolidated-export-settings-floor-option-Ground")).toBeInTheDocument();
      expect(screen.getByTestId("consolidated-export-settings-floor-option-First")).toBeInTheDocument();
    });

    it("multi-selects statuses with API labels and shows them on the button", () => {
      mountPanel();
      const btn = screen.getByTestId("consolidated-export-settings-collection-status-btn");
      fireEvent.click(btn);
      expect(btn).toHaveAttribute("aria-expanded", "true");
      fireEvent.click(screen.getByTestId("consolidated-export-settings-collection-status-option-PENDING"));
      expect(btn).toHaveTextContent("Pending");
      fireEvent.click(screen.getByTestId("consolidated-export-settings-collection-status-option-PAID"));
      expect(btn).toHaveTextContent("Pending, Paid");
      fireEvent.click(screen.getByTestId("consolidated-export-settings-collection-status-option-PENDING"));
      expect(btn).toHaveTextContent("Paid");
    });

    it("closes a dropdown on a click outside", () => {
      mountPanel();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-floor-btn"));
      expect(screen.getByRole("listbox")).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    });

    it("shows the tenant search and lets it be removed", () => {
      mountPanel({ scopeProp: scope({ filters: { search: "asha", statuses: [], overdueOnly: false, floors: [] } }) });
      expect(screen.getByText("asha")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-remove-tenant-search-from-export-btn"));
      expect(screen.queryByText("Tenant Search")).not.toBeInTheDocument();
    });

    it("explains the scope and counts the stays before preparing", () => {
      mountPanel();
      expect(screen.getByText("Pending tenants only")).toBeInTheDocument();
      expect(screen.getByTestId("export-scope-count")).toHaveTextContent(
        "2 tenant stays with pending balances will be exported.",
      );
    });

    it("updates the count live when the filters change", () => {
      mountPanel();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-floor-btn"));
      fireEvent.click(screen.getByTestId("consolidated-export-settings-floor-option-First"));
      expect(screen.getByTestId("export-scope-count")).toHaveTextContent("1 tenant stays with pending balances");
    });

    it("includes fully paid tenants and empty beds when switched on", () => {
      mountPanel();
      expect(includeAll()).toHaveAttribute("aria-checked", "false");
      fireEvent.click(includeAll());
      expect(includeAll()).toHaveAttribute("aria-checked", "true");
      expect(screen.getByText("All tenants and empty beds")).toBeInTheDocument();
      expect(screen.getByTestId("export-scope-count")).toHaveTextContent(
        "3 tenant stays and 1 empty beds will be exported.",
      );
      expect(screen.getByText(/Fully paid tenants and empty beds for Sunrise PG are included/)).toBeInTheDocument();
    });

    it("starts with the toggle on when the current view includes everyone", () => {
      mountPanel({ scopeProp: scope({ includeAllTenants: true }) });
      expect(includeAll()).toHaveAttribute("aria-checked", "true");
    });

    it("falls back to the stored property name when the API has none", () => {
      localStorage.setItem("selectedHostelName", "Local PG");
      mountPanel({ register: apiResponse({ hostelInformation: undefined }) });
      expect(screen.getByText(/unpaid, partially paid and overdue balances for Local PG/)).toBeInTheDocument();
    });

    it("says 'this property' when no name is known anywhere", () => {
      mountPanel({ register: apiResponse({ hostelInformation: undefined }) });
      expect(screen.getByText(/balances for this property/)).toBeInTheDocument();
    });
  });

  describe("choose what to include", () => {
    it("lists every known column with locked ones ticked, disabled and marked", () => {
      mountPanel();
      COLUMN_KEYS.forEach((key) => expect(box(key)).toBeInTheDocument());
      expect(screen.queryByText("Mystery")).not.toBeInTheDocument();
      ["floor", "room", "bed", "totalPending"].forEach((key) => {
        expect(box(key)).toBeChecked();
        expect(box(key)).toBeDisabled();
      });
      expect(region("Choose What to Include").getAllByTitle("Always included")).toHaveLength(4);
    });

    it("starts from the columns visible in the table", () => {
      mountPanel();
      expect(box("tenant")).toBeChecked();
      expect(box("pendingAdvance")).not.toBeChecked();
      expect(box("pendingNonRefundable")).not.toBeChecked();
      expect(footer()).toHaveTextContent("11 columns");
    });

    it("toggles an unlocked column and updates the footer", () => {
      mountPanel();
      fireEvent.click(box("pendingAdvance"));
      expect(box("pendingAdvance")).toBeChecked();
      expect(footer()).toHaveTextContent("12 columns");
      fireEvent.click(box("tenant"));
      expect(box("tenant")).not.toBeChecked();
      expect(footer()).toHaveTextContent("11 columns");
    });

    it("Select All ticks every column and Reset to Default restores the table's columns", () => {
      mountPanel();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-all-btn"));
      COLUMN_KEYS.forEach((key) => expect(box(key)).toBeChecked());
      expect(footer()).toHaveTextContent("13 columns");
      fireEvent.click(screen.getByTestId("consolidated-export-settings-reset-to-default-btn"));
      expect(box("pendingAdvance")).not.toBeChecked();
      expect(footer()).toHaveTextContent("11 columns");
    });
  });

  describe("PDF settings", () => {
    it("offers the API's group-by options with tidy arrows", () => {
      mountPanel();
      const select = screen.getByTestId("consolidated-export-settings-group-by-select");
      expect(select).toHaveValue("FLOOR_ROOM_BED");
      expect(within(select).getByText("Floor → Room → Bed")).toBeInTheDocument();
      expect(within(select).getByText("Room → Bed")).toBeInTheDocument();
    });

    it("shows the fixed A4 landscape orientation", () => {
      mountPanel();
      expect(screen.getByText("Landscape")).toBeInTheDocument();
      expect(screen.getByText("Fixed")).toBeInTheDocument();
    });

    it("starts the switches from the API flags", () => {
      mountPanel({
        register: apiResponse({ includeSubTotals: false, includeGrandTotal: true, includeHostelName: false }),
      });
      expect(switchOf("includeFloorSubtotals")).toHaveAttribute("aria-checked", "false");
      expect(switchOf("includeGrandTotal")).toHaveAttribute("aria-checked", "true");
      expect(switchOf("includePropertyAndPeriod")).toHaveAttribute("aria-checked", "false");
    });

    it("turns each switch on and off", () => {
      mountPanel();
      ["includeFloorSubtotals", "includeGrandTotal", "includePropertyAndPeriod"].forEach((field) => {
        expect(switchOf(field)).toHaveAttribute("aria-checked", "true");
        fireEvent.click(switchOf(field));
        expect(switchOf(field)).toHaveAttribute("aria-checked", "false");
      });
    });

    it("disables floor subtotals when grouping by room, with a note", () => {
      mountPanel();
      fireEvent.change(screen.getByTestId("consolidated-export-settings-group-by-select"), {
        target: { value: "ROOM_BED" },
      });
      expect(switchOf("includeFloorSubtotals")).toBeDisabled();
      expect(switchOf("includeFloorSubtotals")).toHaveAttribute("aria-checked", "false");
      expect(screen.getByText("Available when grouped by floor.")).toBeInTheDocument();
      fireEvent.change(screen.getByTestId("consolidated-export-settings-group-by-select"), {
        target: { value: "FLOOR_ROOM_BED" },
      });
      expect(switchOf("includeFloorSubtotals")).toBeEnabled();
      expect(switchOf("includeFloorSubtotals")).toHaveAttribute("aria-checked", "true");
    });

    it("draws a layout preview that follows the switches", () => {
      mountPanel();
      expect(screen.getByText("Layout preview")).toBeInTheDocument();
      expect(screen.getByText("A4 landscape · headings repeat on each page")).toBeInTheDocument();
    });
  });

  describe("footer and buttons", () => {
    it("summarises stays, columns and paper size", () => {
      mountPanel();
      expect(footer()).toHaveTextContent("2 tenant stays · 11 columns · A4 landscape");
    });

    it("mentions empty beds only when some are included", () => {
      mountPanel();
      fireEvent.click(includeAll());
      expect(footer()).toHaveTextContent("3 tenant stays · 1 empty beds · 11 columns · A4 landscape");
    });

    it("Cancel and the close icon both close the drawer", () => {
      const { onClose } = mountPanel();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-cancel-btn"));
      fireEvent.click(screen.getByTestId("consolidated-export-settings-close-export-btn"));
      expect(onClose).toHaveBeenCalledTimes(2);
    });
  });

  describe("preparing the export", () => {
    it("asks for a date range first", () => {
      const { dispatched } = mountPanel({ scopeProp: scope({ period: null }) });
      fireEvent.click(prepareBtn());
      expect(screen.getByRole("alert")).toHaveTextContent("Select a date range for the export.");
      expect(exportSagas(dispatched)).toHaveLength(0);
    });

    it("does nothing without a selected hostel", () => {
      const { dispatched } = mountPanel({ hostel: null });
      fireEvent.click(prepareBtn());
      expect(exportSagas(dispatched)).toHaveLength(0);
      expect(screen.queryByText("Preparing your collection sheet…")).not.toBeInTheDocument();
    });

    it("sends the export request with the scope, flags and every column", async () => {
      ctrl.export = "none";
      const { dispatched } = mountPanel();
      fireEvent.click(prepareBtn());
      const action = exportSagas(dispatched)[0];
      expect(action.payload.hostelId).toBe("h1");
      expect(action.payload.isExport).toBe(true);
      expect(action.payload.filters).toEqual({
        search: undefined,
        paymentStatus: undefined,
        startDate: "01-03-2025",
        endDate: "31-03-2025",
        floorIds: undefined,
        includePaidInvoice: false,
        includeEmptyBeds: false,
        groupBy: "FLOOR_ROOM_BED",
        includeSubTotals: true,
        includeGrandTotal: true,
        includeHostelName: true,
        isPaginated: false,
        tableColumns: apiColumns
          .filter((c) => c.fieldName !== "Mystery")
          .map((c, i) => ({ order: i + 1, fieldName: c.fieldName, isSelected: c.isSelected })),
      });
    });

    it("reflects the chosen filters, columns and settings in the request", () => {
      ctrl.export = "none";
      const { dispatched } = mountPanel({
        scopeProp: scope({
          filters: { search: "  asha ", statuses: ["PENDING"], overdueOnly: false, floors: ["Ground"] },
          includeAllTenants: true,
        }),
      });
      fireEvent.click(box("pendingAdvance"));
      fireEvent.click(box("tenant"));
      fireEvent.change(screen.getByTestId("consolidated-export-settings-group-by-select"), {
        target: { value: "ROOM_BED" },
      });
      fireEvent.click(switchOf("includeGrandTotal"));
      fireEvent.click(prepareBtn());

      const filters = exportSagas(dispatched)[0].payload.filters;
      expect(filters).toMatchObject({
        search: "asha",
        paymentStatus: ["PENDING"],
        floorIds: [1],
        includePaidInvoice: true,
        includeEmptyBeds: true,
        groupBy: "ROOM_BED",
        includeSubTotals: false,
        includeGrandTotal: false,
      });
      const selected = (name) => filters.tableColumns.find((c) => c.fieldName === name).isSelected;
      expect(selected("Pending Advance")).toBe(true);
      expect(selected("Tenant Name")).toBe(false);
      expect(selected("Floor")).toBe(true); // locked
    });

    it("shows a preparing state and blocks the buttons while the request is out", () => {
      ctrl.export = "none";
      mountPanel();
      fireEvent.click(prepareBtn());
      expect(screen.getByText("Preparing your collection sheet…")).toBeInTheDocument();
      expect(prepareBtn()).toBeDisabled();
      expect(prepareBtn()).toHaveTextContent("Preparing…");
      expect(screen.getByTestId("consolidated-export-settings-cancel-btn")).toBeDisabled();
      expect(screen.getByTestId("consolidated-export-settings-close-export-btn")).toBeDisabled();
    });

    it("clears the API result from the store once it has been read", async () => {
      const { dispatched } = mountPanel();
      await prepareAndWaitForPreview();
      expect(ofType(dispatched, "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_REDUCER")).toHaveLength(1);
    });

    it("keeps the drawer open with a message when the export has no rows", async () => {
      ctrl.exportBody = exportResponse({ floors: [] });
      mountPanel();
      fireEvent.click(prepareBtn());
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No tenant stays match this scope. Change the filters or include fully paid tenants and empty beds.",
      );
      expect(screen.queryByText("Preview · Pending Collection Sheet")).not.toBeInTheDocument();
      expect(prepareBtn()).toBeEnabled();
    });

    it("shows an error with Try again when the export fails, and Try again re-sends", async () => {
      ctrl.export = "error";
      const { dispatched } = mountPanel();
      fireEvent.click(prepareBtn());
      expect(await screen.findByText("We couldn't prepare the collection sheet.")).toBeInTheDocument();
      expect(ofType(dispatched, "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_ERROR")).toHaveLength(1);

      ctrl.export = "success";
      fireEvent.click(screen.getByTestId("consolidated-export-settings-try-again-btn-2"));
      expect(await screen.findByText("Preview · Pending Collection Sheet")).toBeInTheDocument();
      expect(exportSagas(dispatched)).toHaveLength(2);
    });

    it("clears a stale export error without showing anything", () => {
      const { dispatched } = mountPanel({ initialReports: { consolidatedInvoiceExportError: "old" } });
      expect(ofType(dispatched, "REMOVE_GET_REPORTS_CONSOLIDATED_INVOICE_EXPORT_ERROR")).toHaveLength(1);
      expect(screen.queryByText("We couldn't prepare the collection sheet.")).not.toBeInTheDocument();
    });

    it("reseeds the scope each time it opens but remembers columns and PDF settings after an export", async () => {
      const { setShow } = mountPanel({
        scopeProp: scope({ filters: { search: "", statuses: ["PENDING"], overdueOnly: false, floors: [] } }),
      });
      // change scope, columns and PDF settings, then export
      fireEvent.click(screen.getByTestId("consolidated-export-settings-collection-status-btn"));
      fireEvent.click(screen.getByTestId("consolidated-export-settings-collection-status-option-PAID"));
      fireEvent.click(box("tenant"));
      fireEvent.click(switchOf("includeGrandTotal"));
      await prepareAndWaitForPreview();

      // Back to settings, close and reopen
      fireEvent.click(screen.getByTestId("consolidated-export-settings-back-to-settings-btn"));
      await waitFor(() => expect(screen.queryByText("Preview · Pending Collection Sheet")).not.toBeInTheDocument());
      setShow(false);
      setShow(true);

      // scope comes back from the page...
      expect(screen.getByTestId("consolidated-export-settings-collection-status-btn")).toHaveTextContent(/^Pending$/);
      // ...columns and PDF settings are remembered
      expect(box("tenant")).not.toBeChecked();
      expect(switchOf("includeGrandTotal")).toHaveAttribute("aria-checked", "false");
    });
  });
});

// ================================================================ preview

describe("ConsolidatedExportSettings - PDF preview", () => {
  describe("opening", () => {
    it("opens the preview with the file name built from the property and period", async () => {
      mountPanel();
      await prepareAndWaitForPreview();
      expect(
        screen.getByText("Pending-Collection-Sheet_Sunrise-PG_01-03-2025_to_31-03-2025.pdf"),
      ).toBeInTheDocument();
    });

    it("falls back to the stored property name and the chosen period", async () => {
      localStorage.setItem("selectedHostelName", "Local PG");
      ctrl.exportBody = exportResponse({ hostelInformation: undefined, invoiceHeader: undefined });
      mountPanel({ register: apiResponse({ hostelInformation: undefined }) });
      await prepareAndWaitForPreview();
      expect(
        screen.getByText("Pending-Collection-Sheet_Local-PG_01-03-2025_to_31-03-2025.pdf"),
      ).toBeInTheDocument();
    });

    it("shows a generating state with progress while the pages are captured", async () => {
      let finish;
      pdf.fn.mockImplementation(
        () =>
          new Promise((resolve) => {
            finish = () => resolve({ images: ["data:image/png;base64,PAGE1"] });
          }),
      );
      mountPanel();
      fireEvent.click(prepareBtn());
      expect(await screen.findByText("Generating PDF preview…")).toBeInTheDocument();
      expect(screen.getByText("Page 0 of 1")).toBeInTheDocument();
      expect(screen.getByRole("status")).toBeInTheDocument();
      await waitFor(() => expect(finish).toBeTypeOf("function"));
      await act(async () => finish());
      expect(await screen.findByAltText("Pending Collection Sheet page 1 of 1")).toBeInTheDocument();
    });

    it("hands the rendered report pages to the PDF generator", async () => {
      mountPanel();
      await prepareAndWaitForPreview();
      await waitFor(() => expect(pdf.fn).toHaveBeenCalledTimes(1));
      const [elements, options] = pdf.fn.mock.calls[0];
      expect(elements).toHaveLength(1);
      expect(options).toMatchObject({ orientation: "landscape", format: "a4" });
    });

    it("shows the first page image once ready", async () => {
      mountPanel();
      await prepareAndWaitForPreview();
      const img = await screen.findByAltText("Pending Collection Sheet page 1 of 1");
      expect(img).toHaveAttribute("src", "data:image/png;base64,PAGE1");
      expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    });
  });

  describe("failure and retry", () => {
    it("shows an error with Try again when the PDF cannot be generated", async () => {
      pdf.fn.mockRejectedValueOnce(new Error("canvas failed"));
      mountPanel();
      fireEvent.click(prepareBtn());
      expect(await screen.findByText("We couldn't generate the PDF preview.")).toBeInTheDocument();
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(screen.getByText("Try again, or go back and reduce the columns or rows.")).toBeInTheDocument();
    });

    it("Try again captures the pages again", async () => {
      pdf.fn.mockRejectedValueOnce(new Error("canvas failed"));
      mountPanel();
      fireEvent.click(prepareBtn());
      await screen.findByText("We couldn't generate the PDF preview.");
      fireEvent.click(screen.getByTestId("consolidated-export-settings-try-again-btn"));
      expect(await screen.findByAltText("Pending Collection Sheet page 1 of 1")).toBeInTheDocument();
      expect(pdf.fn).toHaveBeenCalledTimes(2);
    });
  });

  describe("toolbar", () => {
    // 30 pending tenants in one room -> two pages; the mock returns one image per page.
    const manyBeds = () => {
      const beds = Array.from({ length: 30 }, (_, i) => bed(100 + i, `B${i + 1}`, `Tenant ${i + 1}`));
      return [{ floorName: "Ground", rooms: [{ roomId: 1, roomName: "101", beds }] }];
    };

    const openTwoPagePreview = async () => {
      ctrl.exportBody = exportResponse({ floors: manyBeds() });
      mountPanel();
      await prepareAndWaitForPreview();
      await screen.findByAltText("Pending Collection Sheet page 1 of 2");
    };

    it("pages through the sheet with the buttons", async () => {
      await openTwoPagePreview();
      const prev = screen.getByTestId("consolidated-export-settings-previous-page-btn");
      const next = screen.getByTestId("consolidated-export-settings-next-page-btn");
      expect(prev).toBeDisabled();
      expect(next).toBeEnabled();
      fireEvent.click(next);
      expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
      expect(screen.getByAltText("Pending Collection Sheet page 2 of 2")).toHaveAttribute(
        "src",
        "data:image/png;base64,PAGE2",
      );
      expect(next).toBeDisabled();
      expect(prev).toBeEnabled();
      fireEvent.click(prev);
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    });

    it("pages with the arrow keys and stops at the ends", async () => {
      await openTwoPagePreview();
      fireEvent.keyDown(window, { key: "ArrowRight" });
      expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
      fireEvent.keyDown(window, { key: "ArrowRight" });
      expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
      fireEvent.keyDown(window, { key: "ArrowLeft" });
      fireEvent.keyDown(window, { key: "ArrowLeft" });
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    });

    it("zooms in and out in 25% steps within 25% - 200%", async () => {
      await openTwoPagePreview();
      const zoom = () => screen.getByTestId("preview-zoom");
      const zoomIn = screen.getByTestId("consolidated-export-settings-zoom-in-btn");
      const zoomOut = screen.getByTestId("consolidated-export-settings-zoom-out-btn");
      expect(zoom()).toHaveTextContent("100%");
      fireEvent.click(zoomIn);
      expect(zoom()).toHaveTextContent("125%");
      for (let i = 0; i < 5; i += 1) fireEvent.click(zoomIn);
      expect(zoom()).toHaveTextContent("200%");
      expect(zoomIn).toBeDisabled();
      for (let i = 0; i < 8; i += 1) fireEvent.click(zoomOut);
      expect(zoom()).toHaveTextContent("25%");
      expect(zoomOut).toBeDisabled();
    });

    it("Fit returns to the fitted size", async () => {
      await openTwoPagePreview();
      const fit = screen.getByTestId("consolidated-export-settings-fit-btn");
      expect(fit).toHaveAttribute("aria-pressed", "true");
      fireEvent.click(screen.getByTestId("consolidated-export-settings-zoom-in-btn"));
      expect(fit).toHaveAttribute("aria-pressed", "false");
      fireEvent.click(fit);
      expect(fit).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByTestId("preview-zoom")).toHaveTextContent("100%");
    });

    it("sizes the page image by the zoom", async () => {
      await openTwoPagePreview();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-zoom-in-btn"));
      const img = screen.getByAltText("Pending Collection Sheet page 1 of 2");
      expect(img).toHaveStyle({ width: `${1123 * 1.25}px`, height: `${794 * 1.25}px` });
    });

    it("hides page and zoom controls until the preview is ready", async () => {
      pdf.fn.mockImplementation(() => new Promise(() => {}));
      mountPanel();
      fireEvent.click(prepareBtn());
      await screen.findByText("Generating PDF preview…");
      expect(screen.queryByTestId("consolidated-export-settings-next-page-btn")).not.toBeInTheDocument();
      expect(screen.queryByTestId("consolidated-export-settings-zoom-in-btn")).not.toBeInTheDocument();
    });
  });

  describe("download", () => {
    it("sends the same request body to the download API", async () => {
      ctrl.pdf = "none";
      const { dispatched } = mountPanel();
      await prepareAndWaitForPreview();
      const exportRequest = exportSagas(dispatched)[0].payload.filters;
      fireEvent.click(screen.getByTestId("consolidated-export-settings-download-btn"));
      expect(pdfSagas(dispatched)[0].payload).toEqual({ hostelId: "h1", filters: exportRequest });
    });

    it("shows a downloading state while waiting", async () => {
      ctrl.pdf = "none";
      mountPanel();
      await prepareAndWaitForPreview();
      const btn = screen.getByTestId("consolidated-export-settings-download-btn");
      expect(btn).toHaveTextContent("Download PDF");
      fireEvent.click(btn);
      expect(btn).toHaveTextContent("Downloading…");
      expect(btn).toBeDisabled();
    });

    it("opens the PDF in a new tab when it is ready and clears the result", async () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      const { dispatched } = mountPanel();
      await prepareAndWaitForPreview();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-download-btn"));
      await waitFor(() => expect(open).toHaveBeenCalledWith("http://files/sheet.pdf", "_blank"));
      expect(ofType(dispatched, "REMOVE_REPORTS_CONSOLIDATED_INVOICE_PDF_REDUCER").length).toBeGreaterThan(0);
      expect(screen.getByTestId("consolidated-export-settings-download-btn")).toHaveTextContent("Download PDF");
      open.mockRestore();
    });

    it("accepts a result object with a url", async () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      ctrl.pdfResult = { url: "http://files/object.pdf" };
      mountPanel();
      await prepareAndWaitForPreview();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-download-btn"));
      await waitFor(() => expect(open).toHaveBeenCalledWith("http://files/object.pdf", "_blank"));
      open.mockRestore();
    });

    it("does not open a tab when the result has no link", async () => {
      const open = vi.spyOn(window, "open").mockImplementation(() => null);
      ctrl.pdfResult = "";
      const { dispatched } = mountPanel();
      await prepareAndWaitForPreview();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-download-btn"));
      await waitFor(() =>
        expect(ofType(dispatched, "REMOVE_REPORTS_CONSOLIDATED_INVOICE_PDF_REDUCER").length).toBeGreaterThan(0),
      );
      expect(open).not.toHaveBeenCalled();
      open.mockRestore();
    });

    it("stops showing downloading when the download fails", async () => {
      ctrl.pdf = "error";
      mountPanel();
      await prepareAndWaitForPreview();
      const btn = screen.getByTestId("consolidated-export-settings-download-btn");
      fireEvent.click(btn);
      await waitFor(() => expect(btn).toHaveTextContent("Download PDF"));
      expect(btn).toBeEnabled();
    });
  });

  describe("closing", () => {
    it("Back to settings returns to the drawer without closing it", async () => {
      const { onClose } = mountPanel();
      await prepareAndWaitForPreview();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-back-to-settings-btn"));
      await waitFor(() => expect(screen.queryByText("Preview · Pending Collection Sheet")).not.toBeInTheDocument());
      expect(screen.getByText("Export Pending Collection Sheet")).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    });

    it("closing the preview closes the drawer and tells the page to reload", async () => {
      const { onClose, onPreviewClosed } = mountPanel();
      await prepareAndWaitForPreview();
      fireEvent.click(screen.getByTestId("consolidated-export-settings-close-preview-btn"));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onPreviewClosed).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.queryByText("Preview · Pending Collection Sheet")).not.toBeInTheDocument());
    });

    it("copes with no onPreviewClosed callback", async () => {
      const { onClose } = mountPanel({ onPreviewClosed: undefined });
      await prepareAndWaitForPreview();
      expect(() => fireEvent.click(screen.getByTestId("consolidated-export-settings-close-preview-btn"))).not.toThrow();
      expect(onClose).toHaveBeenCalled();
    });
  });
});

// ================================================================ printed pages

describe("ConsolidatedExportSettings - printed report pages", () => {
  // Hold the capture so the off-screen pages stay mounted for inspection.
  const holdCapture = () => {
    pdf.fn.mockImplementation(() => new Promise(() => {}));
  };
  const openPages = async (over = {}, beforePrepare = () => {}) => {
    holdCapture();
    const utils = mountPanel(over);
    beforePrepare();
    fireEvent.click(prepareBtn());
    await screen.findByText("Generating PDF preview…");
    return utils;
  };
  const pages = () => Array.from(document.querySelectorAll("[data-pdf-page]"));
  const items = (page, type) => Array.from(page.querySelectorAll(`[data-pdf-item="${type}"]`));
  const rowText = (el) => Array.from(el.children).map((c) => c.textContent);

  it("prints the heading, property line and report details on the first page", async () => {
    await openPages();
    const first = pages()[0];
    expect(first).toHaveTextContent("Pending Collection Sheet");
    expect(first).toHaveTextContent("Invoice Register · Sunrise PG · 12 MG Road · Ph: 9000000001");
    expect(first).toHaveTextContent("Report period: 01 Mar 2025 – 31 Mar 2025");
    expect(first).toHaveTextContent("Scope: Pending tenants only");
    expect(first).toHaveTextContent("Filters: None");
    expect(first).toHaveTextContent("Generated: 05 Mar 2025, 10:30");
  });

  it("describes the applied filters and the wider scope", async () => {
    ctrl.exportBody = exportResponse({ floors: floorsData({ withPaidAndVacant: true }) });
    await openPages({
      scopeProp: scope({
        filters: { search: "asha", statuses: ["PENDING"], overdueOnly: false, floors: ["Ground"] },
        includeAllTenants: true,
      }),
    });
    const first = pages()[0];
    expect(first).toHaveTextContent("Scope: All tenants and empty beds");
    expect(first).toHaveTextContent("Filters: Status: Pending · Floors: Ground · Tenant: asha");
  });

  it("uses a compact header when the property and period are switched off", async () => {
    ctrl.exportBody = exportResponse({ includeHostelName: false });
    await openPages();
    const first = pages()[0];
    expect(first).toHaveTextContent("Generated 05 Mar 2025, 10:30");
    expect(first).not.toHaveTextContent("Report period:");
    expect(first).not.toHaveTextContent("Invoice Register ·");
  });

  it("falls back to the local time when the API sends no generated time", async () => {
    ctrl.exportBody = exportResponse({ footerInfo: undefined });
    await openPages();
    expect(pages()[0].textContent).toMatch(/Generated: \d{2} \w{3} \d{4}, \d{2}:\d{2}/);
  });

  it("prints the chosen columns as the table header, in API order", async () => {
    await openPages();
    const header = items(pages()[0], "table-header")[0];
    expect(rowText(header)).toEqual([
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
    ]);
  });

  it("leaves out columns that were unticked and adds ones that were ticked", async () => {
    await openPages({}, () => {
      fireEvent.click(box("tenant"));
      fireEvent.click(box("pendingAdvance"));
    });
    const headers = rowText(items(pages()[0], "table-header")[0]);
    expect(headers).not.toContain("Tenant Name");
    expect(headers).toContain("Pending Advance");
  });

  it("prints one row per tenant with amounts, phone and invoice count", async () => {
    await openPages();
    const rows = items(pages()[0], "row");
    expect(rows).toHaveLength(2);
    expect(rowText(rows[0])).toEqual([
      "Ground",
      "101",
      "B1",
      "Asha Rao",
      "+91 9000000011",
      "Pending",
      "₹5,000",
      "₹3,900",
      "₹100",
      "₹4,000",
      "2",
    ]);
    expect(rowText(rows[1])[0]).toBe("First");
    expect(rowText(rows[1])[3]).toBe("Meena");
  });

  it("colours the status by its meaning", async () => {
    await openPages();
    const status = items(pages()[0], "row")[0].children[5];
    expect(status).toHaveStyle({ color: "#B91C1C" });
  });

  it("prints a subtotal after each floor and a grand total", async () => {
    await openPages();
    const subtotals = items(pages()[0], "subtotal");
    expect(subtotals).toHaveLength(2);
    expect(subtotals[0].textContent).toBe("Ground subtotal₹5,000₹3,900₹100₹4,0002");
    expect(subtotals[1].textContent).toBe("First subtotal₹5,000₹2,000₹0₹2,0002");
    expect(items(pages()[0], "grand")[0].textContent).toBe("Grand Total₹10,000₹5,900₹100₹6,0004");
  });

  it("leaves out subtotals and the grand total when the API flags say so", async () => {
    ctrl.exportBody = exportResponse({ includeSubTotals: false, includeGrandTotal: false });
    await openPages();
    expect(items(pages()[0], "subtotal")).toHaveLength(0);
    expect(items(pages()[0], "grand")).toHaveLength(0);
  });

  it("draws a divider above a new floor only when there is no subtotal between them", async () => {
    const first = await openPages();
    const withSubtotal = items(pages()[0], "row")[1];
    expect(withSubtotal.style.borderTop).toBe("");

    first.unmount();
    ctrl.exportBody = exportResponse({ includeSubTotals: false });
    await openPages();
    const withoutSubtotal = items(pages()[0], "row")[1];
    expect(withoutSubtotal.style.borderTop).toContain("2px solid");
  });

  it("prints a room-by-room list without floor subtotals when grouped by room", async () => {
    ctrl.exportBody = exportResponse({ includeSubTotals: false });
    await openPages({}, () =>
      fireEvent.change(screen.getByTestId("consolidated-export-settings-group-by-select"), {
        target: { value: "ROOM_BED" },
      }),
    );
    expect(items(pages()[0], "subtotal")).toHaveLength(0);
    expect(items(pages()[0], "grand")).toHaveLength(1);
    // every row prints its floor
    items(pages()[0], "row").forEach((row) => expect(rowText(row)[0]).not.toBe(""));
  });

  it("shows a dash instead of tenant details for a vacant bed", async () => {
    ctrl.exportBody = exportResponse({ floors: floorsData({ withPaidAndVacant: true }) });
    await openPages({ scopeProp: scope({ includeAllTenants: true }) });
    const vacant = items(pages()[0], "row").find((r) => rowText(r)[2] === "B3");
    const cells = rowText(vacant);
    expect(cells[3]).toBe("—"); // tenant
    expect(cells[4]).toBe("—"); // contact
    expect(cells[6]).toBe("—"); // actual rent
    expect(cells[10]).toBe("—"); // invoices
  });

  it("shortens very long tenant names", async () => {
    const longName = "A Very Long Tenant Name That Will Not Fit In The Cell At All";
    ctrl.exportBody = exportResponse({
      floors: [{ floorName: "Ground", rooms: [{ roomId: 1, roomName: "101", beds: [bed(11, "B1", longName)] }] }],
    });
    await openPages();
    const tenantCell = rowText(items(pages()[0], "row")[0])[3];
    expect(tenantCell.endsWith("…")).toBe(true);
    expect(tenantCell.length).toBeLessThan(longName.length);
  });

  describe("pagination", () => {
    const manyBeds = (count) => [
      {
        floorName: "Ground",
        rooms: [
          {
            roomId: 1,
            roomName: "101",
            beds: Array.from({ length: count }, (_, i) => bed(100 + i, `B${i + 1}`, `Tenant ${i + 1}`)),
          },
        ],
      },
    ];

    it("keeps a short sheet on one page", async () => {
      await openPages();
      expect(pages()).toHaveLength(1);
      expect(pages()[0]).toHaveTextContent("Page 1 of 1");
    });

    it("splits a long sheet across pages without splitting a row", async () => {
      ctrl.exportBody = exportResponse({ floors: manyBeds(30) });
      await openPages();
      expect(pages()).toHaveLength(2);
      expect(items(pages()[0], "row").length + items(pages()[1], "row").length).toBe(30);
      expect(pages()[0]).toHaveTextContent("Page 1 of 2");
      expect(pages()[1]).toHaveTextContent("Page 2 of 2");
    });

    it("uses a short running header on later pages", async () => {
      ctrl.exportBody = exportResponse({ floors: manyBeds(30) });
      await openPages();
      expect(pages()[1]).toHaveTextContent("Pending Collection Sheet · Sunrise PG");
      expect(pages()[1]).toHaveTextContent("01 Mar 2025 – 31 Mar 2025");
      expect(pages()[1]).not.toHaveTextContent("Report period:");
    });

    it("repeats the table header and the floor name at the top of each page", async () => {
      ctrl.exportBody = exportResponse({ floors: manyBeds(30) });
      await openPages();
      expect(items(pages()[1], "table-header")).toHaveLength(1);
      const firstRows = (page) => items(page, "row");
      expect(rowText(firstRows(pages()[0])[0])[0]).toBe("Ground");
      expect(rowText(firstRows(pages()[0])[1])[0]).toBe(""); // same floor: blank
      expect(rowText(firstRows(pages()[1])[0])[0]).toBe("Ground"); // new page: shown again
    });

    it("keeps the subtotal and grand total with the last rows, never alone on a page", async () => {
      ctrl.exportBody = exportResponse({ floors: manyBeds(30) });
      await openPages();
      const last = pages()[1];
      expect(items(last, "row").length).toBeGreaterThan(0);
      expect(items(last, "subtotal")).toHaveLength(1);
      expect(items(last, "grand")).toHaveLength(1);
    });

    it("hands every page to the PDF generator", async () => {
      ctrl.exportBody = exportResponse({ floors: manyBeds(30) });
      await openPages();
      await waitFor(() => expect(pdf.fn).toHaveBeenCalled());
      expect(pdf.fn.mock.calls[0][0]).toHaveLength(2);
    });
  });
});
