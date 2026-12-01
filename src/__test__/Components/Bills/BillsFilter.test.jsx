/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { renderWithStore } from "../../testUtils";

// antd's real DatePicker (rc-picker) registers customParseFormat globally; antd is
// mocked here, so register it ourselves to parse saved "DD/MM/YYYY" dates like the app.
dayjs.extend(customParseFormat);

const pickerProps = vi.hoisted(() => ({}));

// react-select -> a native <select>; values compared as strings. Multi selects become
// <select multiple>; toggling one option calls onChange(newValue, actionMeta) the way
// react-select does (select-option / deselect-option), honouring isOptionSelected.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, placeholder, isMulti, isOptionSelected }) => {
    if (!isMulti) {
      return (
        <select
          aria-label={placeholder}
          value={value?.value ?? ""}
          onChange={(e) =>
            onChange(options.find((o) => String(o.value) === e.target.value) || null)
          }
        >
          <option value="">--</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    }
    const selectValue = value || [];
    const current = options.filter((o) =>
      isOptionSelected
        ? isOptionSelected(o, selectValue)
        : selectValue.some((v) => String(v.value) === String(o.value)),
    );
    return (
      <select
        multiple
        aria-label={placeholder}
        value={current.map((o) => String(o.value))}
        onChange={(e) => {
          const picked = Array.from(e.target.selectedOptions).map((el) => el.value);
          const added = options.find(
            (o) => picked.includes(String(o.value)) && !current.includes(o),
          );
          const removed = current.find((o) => !picked.includes(String(o.value)));
          if (added) {
            onChange([...selectValue, added], { action: "select-option", option: added });
          } else if (removed) {
            onChange(
              selectValue.filter((v) => String(v.value) !== String(removed.value)),
              { action: "deselect-option", option: removed },
            );
          }
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  },
  components: { Option: ({ children }) => <div>{children}</div> },
}));

// antd DatePicker -> a text input taking/showing YYYY-MM-DD.
vi.mock("antd", () => ({
  DatePicker: (props) => {
    const { onChange, value, "data-testid": testId } = props;
    pickerProps[testId] = props;
    return (
      <input
        data-testid={testId}
        value={value ? (value.isValid() ? value.format("YYYY-MM-DD") : "invalid") : ""}
        onChange={(e) => onChange(e.target.value ? dayjs(`${e.target.value}T12:00:00`) : null)}
      />
    );
  },
}));

import BillsFilter from "../../../Pages/Bills/BillsFilter";

// react-bootstrap Offcanvas reads window.matchMedia, which jsdom lacks.
beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
});

const filterOptions = {
  paymentStatus: [
    { name: "Paid", type: "PAID" },
    { name: "Unpaid", type: "UNPAID" },
    { name: "Partial", type: "PARTIAL" },
  ],
  invoiceTypes: [
    { name: "Rent", type: "RENT" },
    { name: "Advance", type: "ADVANCE" },
  ],
  invoiceModes: [
    { name: "Cash", mode: "CASH" },
    { name: "UPI", mode: "UPI" },
  ],
  createdBy: [
    { name: "Admin", userId: 7 },
    { name: "Staff", userId: 8 },
  ],
};

// The reducer's initialState always defines invoiceFilters; it must be a stable object
// (BillsFilter.jsx:42 falls back to a fresh `{}` per render, which is an effect dependency).
const buildState = ({ filters = {}, hostel = "h1", options = filterOptions, statusCode = 0 } = {}) => ({
  login: { selectedHostel_Id: hostel },
  InvoiceList: {
    billsList: options ? { filterOptions: options } : {},
    invoiceFilters: filters,
    billsListStatusCode: statusCode,
  },
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (props = {}, stateOpts = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <BillsFilter show handleClose={handleClose} size={10} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const sel = (name) => screen.getByTestId(`bills-filter-${name}-select`).querySelector("select");
const toggle = (name, value) => {
  const select = sel(name);
  const opt = Array.from(select.options).find((o) => o.value === String(value));
  opt.selected = !opt.selected;
  fireEvent.change(select);
};
const picked = (name) => Array.from(sel(name).selectedOptions).map((o) => o.value);
const optionLabels = (name) => Array.from(sel(name).options).map((o) => o.textContent);
const type = (testId, value) => fireEvent.change(screen.getByTestId(testId), { target: { value } });
const apply = () => fireEvent.click(screen.getByTestId("bills-filter-apply-btn"));
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const spinner = () => document.querySelector('[style*="spin 1s linear infinite"]');
const customPeriod = () => fireEvent.change(sel("period"), { target: { value: "CUSTOM" } });

const emptyFilters = {
  startDate: undefined,
  endDate: undefined,
  type: undefined,
  typeLabel: undefined,
  createdBy: undefined,
  createdByLabels: undefined,
  modes: undefined,
  modesLabel: undefined,
  paymentStatus: undefined,
  paymentStatusLabel: [],
  search: undefined,
  size: 10,
  page: 1,
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  act(() => vi.runOnlyPendingTimers());
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("BillsFilter - open / close", () => {
  it("renders the drawer when open", () => {
    setup();
    expect(screen.getByText("Filter")).toBeInTheDocument();
    expect(screen.getByText("System Filter")).toBeInTheDocument();
    for (const label of ["Tenant", "Bill Status", "Type", "Mode", "Created By", "Period"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("System Filter")).not.toBeInTheDocument();
    expect(screen.queryByTestId("bills-filter-apply-btn")).not.toBeInTheDocument();
  });

  it("closes from the close icon without applying", () => {
    const { store, handleClose } = setup();
    type("bills-filter-tenant-name-input", "Ravi");
    fireEvent.click(screen.getByTestId("bills-filter-close-icon"));
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(store.dispatched).toHaveLength(0);
  });

  it("clicking the backdrop applies the filters and closes", () => {
    const { store, handleClose } = setup();
    type("bills-filter-tenant-name-input", "Ravi");
    fireEvent.click(document.querySelector(".offcanvas-backdrop"));
    expect(ofType(store, "INVOICESLISTFILTER")).toHaveLength(1);
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters.search).toBe("Ravi");
    // onHide = handleFilterClose runs handleFilterBills (which already calls handleClose)
    // and then calls handleClose again (BillsFilter.jsx:339-342).
    expect(handleClose).toHaveBeenCalledTimes(2);
  });

  it("Escape also applies and closes", () => {
    const { store, handleClose } = setup();
    fireEvent.keyDown(document, { key: "Escape", keyCode: 27 });
    expect(ofType(store, "INVOICESLISTFILTER")).toHaveLength(1);
    expect(handleClose).toHaveBeenCalled();
  });

  it("the backdrop still closes when date validation fails (nothing dispatched)", () => {
    const { store, handleClose } = setup();
    customPeriod();
    type("bills-filter-end-date", "2026-11-20");
    fireEvent.click(document.querySelector(".offcanvas-backdrop"));
    expect(store.dispatched).toHaveLength(0);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});

describe("BillsFilter - options", () => {
  it("builds every select's options from InvoiceList.billsList.filterOptions", () => {
    setup();
    expect(optionLabels("status")).toEqual(["All", "Paid", "Unpaid", "Partial"]);
    expect(optionLabels("type")).toEqual(["Rent", "Advance"]);
    expect(optionLabels("mode")).toEqual(["Cash", "UPI"]);
    expect(optionLabels("user")).toEqual(["Admin", "Staff"]);
    // Period only offers Custom.
    expect(optionLabels("period")).toEqual(["--", "Custom"]);
  });

  it("falls back to only the All status when there are no filter options", () => {
    setup({}, { options: null });
    expect(optionLabels("status")).toEqual(["All"]);
    expect(optionLabels("type")).toEqual([]);
    expect(optionLabels("mode")).toEqual([]);
    expect(optionLabels("user")).toEqual([]);
    // With no statuses, isOptionSelected treats "All" as selected because
    // billStatus.length (0) === billStatusOptions.length - 1 (0) (BillsFilter.jsx:429).
    expect(picked("status")).toEqual(["ALL"]);
  });
});

describe("BillsFilter - controls", () => {
  it("selects and deselects invoice types, modes and creators", () => {
    setup();
    toggle("type", "RENT");
    toggle("type", "ADVANCE");
    toggle("mode", "UPI");
    toggle("user", 8);
    expect(picked("type")).toEqual(["RENT", "ADVANCE"]);
    expect(picked("mode")).toEqual(["UPI"]);
    expect(picked("user")).toEqual(["8"]);
    toggle("type", "RENT");
    toggle("user", 8);
    expect(picked("type")).toEqual(["ADVANCE"]);
    expect(picked("user")).toEqual([]);
  });

  it("selecting All selects every status; deselecting All clears them", () => {
    setup();
    toggle("status", "ALL");
    expect(picked("status")).toEqual(["ALL", "PAID", "UNPAID", "PARTIAL"]);
    toggle("status", "ALL");
    expect(picked("status")).toEqual([]);
  });

  it("selecting every status one by one marks All as selected", () => {
    setup();
    toggle("status", "PAID");
    expect(picked("status")).toEqual(["PAID"]);
    toggle("status", "UNPAID");
    toggle("status", "PARTIAL");
    expect(picked("status")).toEqual(["ALL", "PAID", "UNPAID", "PARTIAL"]);
  });

  it("deselecting one status after All keeps the others and unmarks All", () => {
    setup();
    toggle("status", "ALL");
    toggle("status", "PAID");
    expect(picked("status")).toEqual(["UNPAID", "PARTIAL"]);
  });
});

describe("BillsFilter - apply", () => {
  it("applies with nothing selected (size/page alone count as filters)", () => {
    const { store, handleClose } = setup();
    apply();
    // hasFilters is always true because `size` and `page: 1` are in the object, so the
    // "no filters" early return is dead code (BillsFilter.jsx:271-280).
    expect(store.dispatched).toEqual([
      { type: "SET_INVOICE_FILTERS", payload: emptyFilters },
      { type: "INVOICESLISTFILTER", payload: { hostelId: "h1", filters: emptyFilters } },
    ]);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("still dispatches when size is undefined (page alone)", () => {
    const { store } = setup({ size: undefined });
    apply();
    expect(ofType(store, "INVOICESLISTFILTER")).toHaveLength(1);
  });

  it("without a selected hostel it saves the filters but does not fetch or close", () => {
    const { store, handleClose } = setup({}, { hostel: "" });
    apply();
    // SET_INVOICE_FILTERS is dispatched before the hostel check (BillsFilter.jsx:264-269).
    expect(store.dispatched).toEqual([{ type: "SET_INVOICE_FILTERS", payload: emptyFilters }]);
    expect(handleClose).not.toHaveBeenCalled();
  });

  it("sends every selected filter in both actions", () => {
    const { store } = setup({ size: 25 });
    type("bills-filter-tenant-name-input", "  Ravi ");
    toggle("status", "PAID");
    toggle("status", "PARTIAL");
    toggle("type", "ADVANCE");
    toggle("mode", "CASH");
    toggle("mode", "UPI");
    toggle("user", 7);
    customPeriod();
    type("bills-filter-start-date", "2026-11-05");
    type("bills-filter-end-date", "2026-11-20");
    apply();

    const expected = {
      startDate: "05/11/2026",
      endDate: "20/11/2026",
      type: ["ADVANCE"],
      typeLabel: ["Advance"],
      createdBy: [7],
      createdByLabels: ["Admin"],
      modes: ["CASH", "UPI"],
      modesLabel: ["Cash", "UPI"],
      paymentStatus: ["PAID", "PARTIAL"],
      paymentStatusLabel: ["Paid", "Partial"],
      // The search is checked with trim() but sent untrimmed (BillsFilter.jsx:260).
      search: "  Ravi ",
      size: 25,
      page: 1,
    };
    expect(store.dispatched).toEqual([
      { type: "SET_INVOICE_FILTERS", payload: expected },
      { type: "INVOICESLISTFILTER", payload: { hostelId: "h1", filters: expected } },
    ]);
  });

  it("a whitespace-only tenant name is not sent", () => {
    const { store } = setup();
    type("bills-filter-tenant-name-input", "   ");
    apply();
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters.search).toBeUndefined();
  });

  it("All statuses are sent as the full list (not omitted)", () => {
    const { store } = setup();
    toggle("status", "ALL");
    apply();
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters).toMatchObject({
      paymentStatus: ["PAID", "UNPAID", "PARTIAL"],
      paymentStatusLabel: ["Paid", "Unpaid", "Partial"],
    });
  });

  it("shows the loading overlay after applying until billsListStatusCode becomes 200", () => {
    const { store } = setup();
    expect(spinner()).toBeNull();
    apply();
    expect(spinner()).not.toBeNull();
    updateState(store, buildState({ statusCode: 200 }));
    expect(spinner()).toBeNull();
  });

  it("keeps the overlay when the status code was already 200 before applying", () => {
    setup({}, { statusCode: 200 });
    apply();
    // The effect only reacts to a change of billsListStatusCode (BillsFilter.jsx:294-298),
    // and there is no network-error handling, so the overlay stays until the parent unmounts it.
    expect(spinner()).not.toBeNull();
  });
});

describe("BillsFilter - custom period", () => {
  it("shows the date pickers only for the Custom period", () => {
    setup();
    expect(screen.queryByTestId("bills-filter-start-date")).not.toBeInTheDocument();
    customPeriod();
    expect(screen.getByTestId("bills-filter-start-date")).toBeInTheDocument();
    expect(screen.getByTestId("bills-filter-end-date")).toBeInTheDocument();
  });

  it("requires the start date when only the end date is set", () => {
    const { store, handleClose } = setup();
    customPeriod();
    type("bills-filter-end-date", "2026-11-20");
    apply();
    expect(screen.getByText("Please Select Start Date")).toBeInTheDocument();
    // Only the start picker gets the error border; the end picker never does.
    expect(pickerProps["bills-filter-start-date"].className).toContain("border-field-error");
    expect(pickerProps["bills-filter-end-date"].className).not.toContain("border-field-error");
    expect(store.dispatched).toHaveLength(0);
    expect(handleClose).not.toHaveBeenCalled();
  });

  it("picking a start date clears the error and the end date", () => {
    setup();
    customPeriod();
    type("bills-filter-end-date", "2026-11-20");
    apply();
    type("bills-filter-start-date", "2026-11-05");
    expect(screen.queryByText("Please Select Start Date")).not.toBeInTheDocument();
    expect(screen.getByTestId("bills-filter-end-date")).toHaveValue("");
  });

  it("a start date alone is accepted", () => {
    const { store } = setup();
    customPeriod();
    type("bills-filter-start-date", "2026-11-05");
    apply();
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters).toMatchObject({
      startDate: "05/11/2026",
      endDate: undefined,
    });
  });

  it("disables future dates and end dates before the start date", () => {
    setup();
    customPeriod();
    type("bills-filter-start-date", "2026-11-05");
    const future = dayjs().add(2, "day");
    expect(pickerProps["bills-filter-start-date"].disabledDate(future)).toBe(true);
    expect(pickerProps["bills-filter-start-date"].disabledDate(dayjs("2026-01-01"))).toBe(false);
    const end = pickerProps["bills-filter-end-date"].disabledDate;
    expect(end(dayjs("2026-11-04T12:00:00"))).toBe(true);
    expect(end(dayjs("2026-11-05T12:00:00"))).toBe(false);
    expect(end(future)).toBe(true);
  });

  it("the start picker reads its popup container from the wrapper", () => {
    setup();
    customPeriod();
    const node = screen.getByTestId("bills-filter-start-date");
    expect(pickerProps["bills-filter-start-date"].getPopupContainer(node)).toBe(
      node.closest(".datepicker-wrapper"),
    );
  });
});

describe("BillsFilter - reset", () => {
  it("clears the tenant, statuses, types, modes, creators and dates without dispatching", () => {
    const { store } = setup();
    type("bills-filter-tenant-name-input", "Ravi");
    toggle("status", "PAID");
    toggle("type", "RENT");
    toggle("mode", "CASH");
    toggle("user", 7);
    customPeriod();
    type("bills-filter-start-date", "2026-11-05");
    type("bills-filter-end-date", "2026-11-20");

    fireEvent.click(screen.getByTestId("bills-filter-reset-btn"));
    expect(screen.getByTestId("bills-filter-tenant-name-input")).toHaveValue("");
    for (const name of ["status", "type", "mode", "user"]) expect(picked(name)).toEqual([]);
    expect(screen.getByTestId("bills-filter-start-date")).toHaveValue("");
    expect(screen.getByTestId("bills-filter-end-date")).toHaveValue("");
    // Reset leaves the period on Custom (BillsFilter.jsx:666-675).
    expect(sel("period")).toHaveValue("CUSTOM");
    expect(store.dispatched).toHaveLength(0);
  });

  it("does not clear the date error", () => {
    setup();
    customPeriod();
    type("bills-filter-end-date", "2026-11-20");
    apply();
    fireEvent.click(screen.getByTestId("bills-filter-reset-btn"));
    // setDateError("") is missing from Reset (BillsFilter.jsx:666-675).
    expect(screen.getByText("Please Select Start Date")).toBeInTheDocument();
  });

  it("applying after Reset still sends the stale labels", () => {
    const { store } = setup();
    toggle("status", "PAID");
    toggle("type", "RENT");
    toggle("mode", "CASH");
    fireEvent.click(screen.getByTestId("bills-filter-reset-btn"));
    apply();
    // Reset does not clear invoiceTypeLabels / invoiceModeLabel / billStatusLabels
    // (BillsFilter.jsx:666-675), so the labels outlive their values.
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters).toEqual({
      ...emptyFilters,
      typeLabel: ["Rent"],
      modesLabel: ["Cash"],
      paymentStatusLabel: ["Paid"],
    });
  });
});

describe("BillsFilter - prefill from saved filters", () => {
  const saved = {
    search: "Ravi",
    paymentStatus: ["PAID"],
    paymentStatusLabel: ["Paid"],
    type: ["RENT"],
    typeLabel: ["Rent"],
    modes: ["CASH"],
    modesLabel: ["Cash"],
    createdBy: [7],
    createdByLabels: ["Admin"],
    startDate: "05/11/2026",
    endDate: "20/11/2026",
  };

  it("restores every control from InvoiceList.invoiceFilters", () => {
    setup({}, { filters: saved });
    expect(screen.getByTestId("bills-filter-tenant-name-input")).toHaveValue("Ravi");
    expect(picked("status")).toEqual(["PAID"]);
    expect(picked("type")).toEqual(["RENT"]);
    expect(picked("mode")).toEqual(["CASH"]);
    expect(picked("user")).toEqual(["7"]);
    expect(sel("period")).toHaveValue("CUSTOM");
    expect(screen.getByTestId("bills-filter-start-date")).toHaveValue("2026-11-05");
    expect(screen.getByTestId("bills-filter-end-date")).toHaveValue("2026-11-20");
  });

  it("leaves the period empty when no dates were saved", () => {
    setup({}, { filters: { search: "Ravi" } });
    expect(sel("period")).toHaveValue("");
    expect(screen.queryByTestId("bills-filter-start-date")).not.toBeInTheDocument();
  });

  it("re-applying restored filters drops the type / mode / status labels", () => {
    const { store } = setup({}, { filters: saved });
    apply();
    // The prefill restores values but not invoiceTypeLabels / invoiceModeLabel /
    // billStatusLabels (BillsFilter.jsx:307-312), and the reducer merges the payload,
    // so these undefined/[] labels overwrite the saved ones.
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters).toEqual({
      ...emptyFilters,
      startDate: "05/11/2026",
      endDate: "20/11/2026",
      type: ["RENT"],
      typeLabel: undefined,
      createdBy: [7],
      createdByLabels: ["Admin"],
      modes: ["CASH"],
      modesLabel: undefined,
      paymentStatus: ["PAID"],
      paymentStatusLabel: [],
      search: "Ravi",
    });
  });

  it("drops saved creators that are not in the options", () => {
    const { store } = setup({}, { filters: { createdBy: [99] } });
    expect(picked("user")).toEqual([]);
    apply();
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters.createdBy).toBeUndefined();
  });

  it("a saved ALL status sends no payment status", () => {
    const { store } = setup({}, { filters: { paymentStatus: ["ALL"] } });
    apply();
    expect(ofType(store, "INVOICESLISTFILTER")[0].payload.filters.paymentStatus).toBeUndefined();
  });

  it("re-prefills (discarding edits) when the saved filters object changes", () => {
    const { store } = setup({}, { filters: saved });
    type("bills-filter-tenant-name-input", "Edited");
    updateState(store, buildState({ filters: { ...saved, search: "Fresh" } }));
    expect(screen.getByTestId("bills-filter-tenant-name-input")).toHaveValue("Fresh");
  });
});
