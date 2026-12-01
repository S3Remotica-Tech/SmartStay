/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { renderWithStore } from "../../testUtils";

// antd's real DatePicker (rc-picker) registers customParseFormat globally; antd is
// mocked here, so register it ourselves to parse saved "DD-MM-YYYY" dates like the app.
dayjs.extend(customParseFormat);

const pickerProps = vi.hoisted(() => ({}));

// react-select -> a native <select>; values compared as strings.
vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, placeholder }) => (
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
  ),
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

import VendorExpenseFilter, {
  EMPTY_VENDOR_EXPENSE_FILTERS,
} from "../../../Pages/VendorFIle/VendorExpenseFilter";

const filterOptions = {
  category: [
    { name: "Groceries", type: 11 },
    { name: "Repairs", type: 12 },
  ],
  status: [
    { name: "Paid", type: "PAID" },
    { name: "Unpaid", type: "UNPAID" },
  ],
};

const buildState = ({ filters, options = filterOptions } = {}) => ({
  ComplianceList: {
    vendorOverviewExpenseList: options ? { filterOptions: options } : {},
    vendorExpenseFilters: filters,
  },
});

const setup = (props = {}, stateOpts = {}) => {
  const handleClose = vi.fn();
  const utils = renderWithStore(
    <VendorExpenseFilter show handleClose={handleClose} size={10} selectedVendorId={42} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

// Lets a test toggle `show` the way VendorExpenseHistory does.
function Harness({ initialShow = false, handleClose }) {
  const [show, setShow] = useState(initialShow);
  return (
    <>
      <button data-testid="harness-toggle" onClick={() => setShow((s) => !s)} />
      <VendorExpenseFilter show={show} handleClose={handleClose} size={10} selectedVendorId={42} />
    </>
  );
}

const sel = (name) => screen.getByTestId(`vendor-expense-filter-${name}-select`).querySelector("select");
const pick = (name, value) => fireEvent.change(sel(name), { target: { value } });
const optionLabels = (name) => Array.from(sel(name).options).map((o) => o.textContent);
const type = (testId, value) => fireEvent.change(screen.getByTestId(testId), { target: { value } });
const apply = () => fireEvent.click(screen.getByTestId("vendor-expense-filter-apply-btn"));
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);
const drawer = () => screen.getByTestId("vendor-expense-filter-apply-btn").closest(".fixed");
const FROM = "vendor-expense-filter-from-date";
const TO = "vendor-expense-filter-to-date";
const MIN = "vendor-expense-filter-amount-range-input";
const MAX = "vendor-expense-filter-amount-range-input-2";
const SEARCH = "vendor-expense-filter-search-input";

const emptySaved = { ...EMPTY_VENDOR_EXPENSE_FILTERS };
const emptySaga = { vendorId: 42, ...EMPTY_VENDOR_EXPENSE_FILTERS, page: 1, size: 10 };

beforeEach(() => {
  vi.useFakeTimers();
  // validate() logs every run (VendorExpenseFilter.jsx:164); keep the output quiet.
  vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  act(() => vi.runOnlyPendingTimers());
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("VendorExpenseFilter - open / close", () => {
  it("shows the backdrop and slides in when open", () => {
    setup();
    expect(screen.getByTestId("vendor-expense-filter-close-click-action")).toBeInTheDocument();
    expect(drawer().className).toContain("translate-x-0");
    expect(screen.getByText("Filter by")).toBeInTheDocument();
  });

  it("keeps the drawer mounted off-screen without a backdrop when hidden", () => {
    setup({ show: false });
    expect(screen.queryByTestId("vendor-expense-filter-close-click-action")).not.toBeInTheDocument();
    expect(drawer().className).toContain("translate-x-full");
  });

  it("the close icon applies the filters and closes", () => {
    const { store, handleClose } = setup();
    type(SEARCH, "fan");
    fireEvent.click(screen.getByTestId("vendor-expense-filter-close-click-icon"));
    // The X icon is wired to handleCloseClick -> handleApply (VendorExpenseFilter.jsx:233-234),
    // so closing always re-fetches with the current edits.
    expect(ofType(store, "VENDOR_OVERVIEW_EXPENSE_SAGA")).toHaveLength(1);
    expect(ofType(store, "VENDOR_OVERVIEW_EXPENSE_SAGA")[0].payload.search).toBe("fan");
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("clicking the backdrop applies the filters and closes", () => {
    const { store, handleClose } = setup();
    fireEvent.click(screen.getByTestId("vendor-expense-filter-close-click-action"));
    expect(ofType(store, "VENDOR_OVERVIEW_EXPENSE_SAGA")).toHaveLength(1);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("neither the backdrop nor the close icon can close while validation fails", () => {
    const { store, handleClose } = setup();
    type(MIN, "0");
    // handleCloseClick only closes via a successful handleApply (VendorExpenseFilter.jsx:209-213),
    // so an invalid form traps the user until they fix it or Reset.
    fireEvent.click(screen.getByTestId("vendor-expense-filter-close-click-action"));
    fireEvent.click(screen.getByTestId("vendor-expense-filter-close-click-icon"));
    expect(handleClose).not.toHaveBeenCalled();
    expect(store.dispatched).toHaveLength(0);
    expect(screen.getByText("Enter valid amount")).toBeInTheDocument();
  });
});

describe("VendorExpenseFilter - options", () => {
  it("builds the selects from ComplianceList.vendorOverviewExpenseList.filterOptions with a leading All", () => {
    setup();
    expect(optionLabels("payment-status")).toEqual(["--", "All", "Paid", "Unpaid"]);
    expect(optionLabels("expense-category")).toEqual(["--", "All", "Groceries", "Repairs"]);
  });

  it("offers only All when there are no filter options", () => {
    setup({}, { options: null });
    expect(optionLabels("payment-status")).toEqual(["--", "All"]);
    expect(optionLabels("expense-category")).toEqual(["--", "All"]);
  });
});

describe("VendorExpenseFilter - apply", () => {
  it("applies with nothing selected", () => {
    const { store, handleClose } = setup();
    apply();
    expect(store.dispatched).toEqual([
      { type: "SET_VENDOR_EXPENSE_FILTERS", payload: emptySaved },
      { type: "VENDOR_OVERVIEW_EXPENSE_SAGA", payload: emptySaga },
    ]);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("sends every selected filter; the saga payload adds vendorId, page and size", () => {
    const { store } = setup({ size: 25, selectedVendorId: "v-7" });
    type(SEARCH, "  fan repair ");
    type(FROM, "2026-11-05");
    type(TO, "2026-11-20");
    pick("payment-status", "UNPAID");
    pick("expense-category", "12");
    type(MIN, "100");
    type(MAX, "500");
    apply();
    const saved = {
      search: "fan repair",
      startDate: "05-11-2026",
      endDate: "20-11-2026",
      paymentStatus: "UNPAID",
      paymentStatusLabel: "Unpaid",
      categoryId: 12,
      categoryName: "Repairs",
      minAmount: 100,
      maxAmount: 500,
    };
    expect(store.dispatched).toEqual([
      { type: "SET_VENDOR_EXPENSE_FILTERS", payload: saved },
      { type: "VENDOR_OVERVIEW_EXPENSE_SAGA", payload: { vendorId: "v-7", ...saved, page: 1, size: 25 } },
    ]);
  });

  it("the All options send empty status / category", () => {
    const { store } = setup();
    pick("payment-status", "ALL");
    pick("expense-category", "ALL");
    apply();
    expect(ofType(store, "VENDOR_OVERVIEW_EXPENSE_SAGA")[0].payload).toEqual(emptySaga);
  });

  it("has no hostel check, loading overlay or network-error handling", () => {
    const { store, container } = setup();
    apply();
    // Unlike the other filter drawers there is no formLoading / createAccount.networkError
    // handling: it closes synchronously after dispatching.
    expect(container.querySelector(".animate-spin")).toBeNull();
    act(() => vi.advanceTimersByTime(3000));
    expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
  });
});

describe("VendorExpenseFilter - date range", () => {
  it("requires the end date when only the start date is set", () => {
    const { store, handleClose } = setup();
    type(FROM, "2026-11-05");
    apply();
    expect(screen.getByText("Please select end date")).toBeInTheDocument();
    expect(store.dispatched).toHaveLength(0);
    expect(handleClose).not.toHaveBeenCalled();
    type(TO, "2026-11-20");
    expect(screen.queryByText("Please select end date")).not.toBeInTheDocument();
  });

  it("requires the start date when only the end date is set; picking it clears the error", () => {
    const { store } = setup();
    type(TO, "2026-11-20");
    apply();
    expect(screen.getByText("Please select start date")).toBeInTheDocument();
    expect(store.dispatched).toHaveLength(0);
    type(FROM, "2026-11-05");
    expect(screen.queryByText("Please select start date")).not.toBeInTheDocument();
  });

  it("changing the start date clears the end date", () => {
    setup();
    type(FROM, "2026-11-05");
    type(TO, "2026-11-20");
    type(FROM, "2026-11-06");
    expect(screen.getByTestId(TO)).toHaveValue("");
  });

  it("disables future dates and end dates before the start date", () => {
    setup();
    type(FROM, "2026-11-05");
    const future = dayjs().add(2, "day");
    expect(pickerProps[FROM].disabledDate(future)).toBe(true);
    expect(pickerProps[FROM].disabledDate(dayjs("2026-01-01"))).toBe(false);
    const end = pickerProps[TO].disabledDate;
    expect(end(dayjs("2026-11-04T12:00:00"))).toBe(true);
    expect(end(dayjs("2026-11-05T12:00:00"))).toBe(false);
    expect(end(future)).toBe(true);
    expect(pickerProps[FROM].format).toBe("DD-MM-YYYY");
  });

  it("the pickers mount their popup in the parent element", () => {
    setup();
    const node = screen.getByTestId(FROM);
    expect(pickerProps[FROM].getPopupContainer(node)).toBe(node.parentElement);
    expect(pickerProps[TO].getPopupContainer(node)).toBe(node.parentElement);
  });
});

describe("VendorExpenseFilter - amount range", () => {
  it("rejects zero / negative min and max amounts", () => {
    const { store } = setup();
    type(MIN, "0");
    type(MAX, "-5");
    apply();
    expect(screen.getAllByText("Enter valid amount")).toHaveLength(2);
    expect(store.dispatched).toHaveLength(0);
  });

  it("rejects a max below the min", () => {
    const { store } = setup();
    type(MIN, "500");
    type(MAX, "100");
    apply();
    expect(screen.getByText("Max must be greater than min")).toBeInTheDocument();
    expect(screen.queryByText("Enter valid amount")).not.toBeInTheDocument();
    expect(store.dispatched).toHaveLength(0);
  });

  it("typing clears that field's error", () => {
    setup();
    type(MIN, "0");
    type(MAX, "0");
    apply();
    expect(screen.getAllByText("Enter valid amount")).toHaveLength(2);
    type(MIN, "10");
    expect(screen.getAllByText("Enter valid amount")).toHaveLength(1);
    type(MAX, "20");
    expect(screen.queryByText("Enter valid amount")).not.toBeInTheDocument();
  });

  it("accepts an equal min and max and sends numbers", () => {
    const { store } = setup();
    type(MIN, "200");
    type(MAX, "200");
    apply();
    expect(ofType(store, "VENDOR_OVERVIEW_EXPENSE_SAGA")[0].payload).toMatchObject({ minAmount: 200, maxAmount: 200 });
  });

  it("uses the min amount as the max input's min attribute", () => {
    setup();
    expect(screen.getByTestId(MAX)).toHaveAttribute("min", "0");
    type(MIN, "150");
    expect(screen.getByTestId(MAX)).toHaveAttribute("min", "150");
  });
});

describe("VendorExpenseFilter - reset", () => {
  it("clears every control and error and saves the empty filters (no fetch, no close)", () => {
    const { store, handleClose } = setup();
    type(SEARCH, "fan");
    type(FROM, "2026-11-05");
    pick("payment-status", "PAID");
    pick("expense-category", "11");
    type(MIN, "0");
    apply();
    expect(screen.getByText("Enter valid amount")).toBeInTheDocument();
    expect(screen.getByText("Please select end date")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("vendor-expense-filter-reset-all-btn"));
    expect(screen.getByTestId(SEARCH)).toHaveValue("");
    expect(screen.getByTestId(FROM)).toHaveValue("");
    expect(screen.getByTestId(TO)).toHaveValue("");
    expect(sel("payment-status")).toHaveValue("");
    expect(sel("expense-category")).toHaveValue("");
    expect(screen.getByTestId(MIN)).toHaveValue(null);
    expect(screen.queryByText("Enter valid amount")).not.toBeInTheDocument();
    expect(screen.queryByText("Please select end date")).not.toBeInTheDocument();
    // Reset clears the saved filters but does not refetch the list, so the list keeps
    // showing filtered rows until Apply/close (VendorExpenseFilter.jsx:140-144).
    expect(store.dispatched).toEqual([{ type: "SET_VENDOR_EXPENSE_FILTERS", payload: emptySaved }]);
    expect(handleClose).not.toHaveBeenCalled();
  });
});

describe("VendorExpenseFilter - prefill from saved filters", () => {
  const saved = {
    search: "fan",
    startDate: "05-11-2026",
    endDate: "20-11-2026",
    paymentStatus: "PAID",
    paymentStatusLabel: "Paid",
    categoryId: "12",
    categoryName: "Repairs",
    minAmount: 100,
    maxAmount: 500,
  };

  it("restores every control from ComplianceList.vendorExpenseFilters", () => {
    setup({}, { filters: saved });
    expect(screen.getByTestId(SEARCH)).toHaveValue("fan");
    expect(screen.getByTestId(FROM)).toHaveValue("2026-11-05");
    expect(screen.getByTestId(TO)).toHaveValue("2026-11-20");
    expect(sel("payment-status")).toHaveValue("PAID");
    // categoryId is matched as a string against numeric option values.
    expect(sel("expense-category")).toHaveValue("12");
    expect(screen.getByTestId(MIN)).toHaveValue(100);
    expect(screen.getByTestId(MAX)).toHaveValue(500);
  });

  it("re-applying restored filters sends them back (category id from the option)", () => {
    const { store } = setup({}, { filters: saved });
    apply();
    expect(ofType(store, "SET_VENDOR_EXPENSE_FILTERS")[0].payload).toEqual({ ...saved, categoryId: 12 });
  });

  it("drops a saved status / category that is not in the options", () => {
    const { store } = setup({}, { filters: { ...saved, paymentStatus: "OLD", categoryId: 99 } });
    expect(sel("payment-status")).toHaveValue("");
    expect(sel("expense-category")).toHaveValue("");
    apply();
    expect(ofType(store, "VENDOR_OVERVIEW_EXPENSE_SAGA")[0].payload).toMatchObject({
      paymentStatus: "",
      paymentStatusLabel: "",
      categoryId: "",
      categoryName: "",
    });
  });

  it("falls back to the empty filters when none are saved", () => {
    const { store } = setup({}, { filters: undefined });
    apply();
    expect(ofType(store, "SET_VENDOR_EXPENSE_FILTERS")[0].payload).toEqual(emptySaved);
  });

  it("does not prefill while hidden", () => {
    setup({ show: false }, { filters: saved });
    expect(screen.getByTestId(SEARCH)).toHaveValue("");
    expect(sel("payment-status")).toHaveValue("");
  });

  it("re-prefills (discarding unapplied edits and errors) each time it opens", () => {
    const handleClose = vi.fn();
    renderWithStore(<Harness handleClose={handleClose} />, {
      preloadedState: buildState({ filters: saved }),
    });
    expect(screen.getByTestId(SEARCH)).toHaveValue("");
    fireEvent.click(screen.getByTestId("harness-toggle"));
    expect(screen.getByTestId(SEARCH)).toHaveValue("fan");
    type(SEARCH, "edited");
    type(MIN, "0");
    apply();
    expect(screen.getByText("Enter valid amount")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("harness-toggle"));
    fireEvent.click(screen.getByTestId("harness-toggle"));
    expect(screen.getByTestId(SEARCH)).toHaveValue("fan");
    expect(screen.getByTestId(MIN)).toHaveValue(100);
    expect(screen.queryByText("Enter valid amount")).not.toBeInTheDocument();
  });
});
