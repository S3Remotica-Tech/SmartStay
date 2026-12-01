/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, within, act } from "@testing-library/react";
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

import ExpenseFilter from "../../../Pages/ExpenseFile/ExpenseFilter";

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
  category: [
    { name: "Food", type: "c1" },
    { name: "Rent", type: "c2" },
  ],
  subCategory: [{ name: "Snacks", type: "s1" }],
  vendor: [{ name: "Ravi Traders", type: "v1" }],
  paymentMode: [
    { accountName: "Main", paymentMode: "UPI", bankId: "b1" },
    { accountName: null, paymentMode: "Cash", bankId: "b2" },
  ],
  createdBy: [{ name: "Admin", type: "u1" }],
  status: [{ name: "Paid", type: "PAID" }],
  period: [{ name: "This Month", type: "THIS_MONTH" }],
};

const buildState = ({ filters, hostel = "h1", createAccount = {} } = {}) => ({
  login: { selectedHostel_Id: hostel },
  ExpenseList: { expenseList: { filterOptions }, expenseFilters: filters },
  createAccount,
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
    <ExpenseFilter show handleClose={handleClose} size={10} {...props} />,
    { preloadedState: buildState(stateOpts) },
  );
  return { ...utils, handleClose };
};

const combo = (name) => within(screen.getByTestId(`expense-filter-${name}-select`)).getByRole("combobox");
const pick = (name, value) => fireEvent.change(combo(name), { target: { value } });
const type = (testId, value) => fireEvent.change(screen.getByTestId(testId), { target: { value } });
const apply = () => fireEvent.click(screen.getByTestId("expense-filter-apply-btn"));
const ofType = (store, t) => store.dispatched.filter((a) => a.type === t);

const emptyPayload = {
  hostelId: "h1",
  categoryId: "",
  categoryLabel: "",
  subCategoryId: "",
  subCategoryLabel: "",
  paymentMode: "",
  paymentModeLabel: undefined,
  createdBy: "",
  createdByLabel: "",
  period: "",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
  vendorId: "",
  vendorName: "",
  paymentStatus: "",
  page: 1,
  size: 10,
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ExpenseFilter - open / close", () => {
  it("shows the backdrop and slides in when open", () => {
    setup();
    expect(screen.getByTestId("expense-filter-filter-close-action")).toBeInTheDocument();
    const drawer = screen.getByTestId("expense-filter-apply-btn").closest(".fixed");
    expect(drawer.className).toContain("translate-x-0");
  });

  it("keeps the drawer mounted off-screen without a backdrop when hidden", () => {
    setup({ show: false });
    expect(screen.queryByTestId("expense-filter-filter-close-action")).not.toBeInTheDocument();
    const drawer = screen.getByTestId("expense-filter-apply-btn").closest(".fixed");
    expect(drawer.className).toContain("translate-x-full");
  });

  it("closes from the close icon without applying", () => {
    const { store, handleClose } = setup();
    fireEvent.click(screen.getByTestId("expense-filter-close-icon"));
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(ofType(store, "EXPENSELIST")).toHaveLength(0);
  });

  it("clicking the backdrop applies the filters and closes", () => {
    const { store, handleClose } = setup();
    pick("vendor", "v1");
    fireEvent.click(screen.getByTestId("expense-filter-filter-close-action"));
    expect(ofType(store, "EXPENSELIST")).toHaveLength(1);
    expect(ofType(store, "EXPENSELIST")[0].payload.vendorId).toBe("v1");
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("clicking the backdrop still closes when validation fails (nothing dispatched)", () => {
    const { store, handleClose } = setup();
    type("expense-filter-min-input", "0");
    fireEvent.click(screen.getByTestId("expense-filter-filter-close-action"));
    expect(ofType(store, "EXPENSELIST")).toHaveLength(0);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});

describe("ExpenseFilter - options", () => {
  it("builds every select's options from ExpenseList.expenseList.filterOptions", () => {
    setup();
    const opts = (name) =>
      within(screen.getByTestId(`expense-filter-${name}-select`))
        .getAllByRole("option")
        .map((o) => o.textContent);
    expect(opts("vendor")).toEqual(["--", "Ravi Traders"]);
    expect(opts("payment-status")).toEqual(["--", "Paid"]);
    expect(opts("category")).toEqual(["--", "Food", "Rent"]);
    expect(opts("sub-category")).toEqual(["--", "Snacks"]);
    // "Custom" is always appended after the API periods.
    expect(opts("period")).toEqual(["--", "This Month", "Custom"]);
    // Label is "<accountName> - <paymentMode>  " (two trailing spaces; missing account -> "").
    expect(opts("payment-mode")).toEqual(["--", "Main - UPI  ", " - Cash  "]);
    expect(opts("created-by")).toEqual(["--", "Admin"]);
  });

  it("falls back to only the Custom period when there are no filter options", () => {
    renderWithStore(<ExpenseFilter show handleClose={vi.fn()} size={10} />, {
      preloadedState: { login: { selectedHostel_Id: "h1" }, ExpenseList: {}, createAccount: {} },
    });
    const opts = within(screen.getByTestId("expense-filter-period-select"))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(opts).toEqual(["--", "Custom"]);
    expect(within(screen.getByTestId("expense-filter-vendor-select")).getAllByRole("option")).toHaveLength(1);
  });
});

describe("ExpenseFilter - apply", () => {
  it("does nothing without a selected hostel", () => {
    const { store } = setup({}, { hostel: "" });
    apply();
    expect(store.dispatched).toHaveLength(0);
  });

  it("applies with nothing selected", () => {
    const { store } = setup();
    apply();
    // categoryLabel starts as [] (useState([])) and `[] || ""` is truthy, so an
    // empty array is sent when no saved filters exist (ExpenseFilter.jsx:53/341).
    const expected = { ...emptyPayload, categoryLabel: [] };
    expect(store.dispatched).toEqual([
      { type: "SET_EXPENSE_FILTERS", payload: expected },
      { type: "EXPENSELIST", payload: expected },
    ]);
  });

  it("sends every selected filter in both SET_EXPENSE_FILTERS and EXPENSELIST", () => {
    const { store } = setup({ size: 25 });
    pick("vendor", "v1");
    pick("payment-status", "PAID");
    pick("category", "c1");
    pick("sub-category", "s1");
    pick("period", "THIS_MONTH");
    pick("payment-mode", "b1");
    pick("created-by", "u1");
    type("expense-filter-min-input", "100");
    type("expense-filter-max-input", "500");
    apply();

    const expected = {
      ...emptyPayload,
      categoryId: "c1",
      categoryLabel: "Food",
      subCategoryId: "s1",
      subCategoryLabel: "Snacks",
      paymentMode: "b1",
      paymentModeLabel: "Main - UPI  ",
      createdBy: "u1",
      createdByLabel: "Admin",
      period: "THIS_MONTH",
      minAmount: 100,
      maxAmount: 500,
      vendorId: "v1",
      vendorName: "Ravi Traders",
      paymentStatus: "PAID",
      size: 25,
    };
    expect(store.dispatched).toEqual([
      { type: "SET_EXPENSE_FILTERS", payload: expected },
      { type: "EXPENSELIST", payload: expected },
    ]);
  });

  it("shows the loading overlay after applying", () => {
    const { container } = setup();
    expect(container.querySelector(".animate-spin")).toBeNull();
    apply();
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("does not close the drawer itself on Apply", () => {
    const { handleClose } = setup();
    apply();
    expect(handleClose).not.toHaveBeenCalled();
  });
});

describe("ExpenseFilter - custom period", () => {
  it("shows the date pickers only for the Custom period", () => {
    setup();
    expect(screen.queryByTestId("expense-filter-start-date")).not.toBeInTheDocument();
    pick("period", "CUSTOM");
    expect(screen.getByTestId("expense-filter-start-date")).toBeInTheDocument();
    expect(screen.getByTestId("expense-filter-end-date")).toBeInTheDocument();
    pick("period", "THIS_MONTH");
    expect(screen.queryByTestId("expense-filter-start-date")).not.toBeInTheDocument();
  });

  it("requires both dates", () => {
    const { store } = setup();
    pick("period", "CUSTOM");
    apply();
    expect(screen.getByText("Please select start date")).toBeInTheDocument();
    expect(screen.getByText("Please select end date")).toBeInTheDocument();
    expect(store.dispatched).toHaveLength(0);
  });

  it("requires the end date when only the start date is set; picking clears the errors", () => {
    const { store } = setup();
    pick("period", "CUSTOM");
    apply();
    type("expense-filter-start-date", "2026-11-05");
    expect(screen.queryByText("Please select start date")).not.toBeInTheDocument();
    apply();
    expect(screen.getByText("Please select end date")).toBeInTheDocument();
    expect(store.dispatched).toHaveLength(0);
    type("expense-filter-end-date", "2026-11-20");
    expect(screen.queryByText("Please select end date")).not.toBeInTheDocument();
  });

  it("sends the range as DD-MM-YYYY with an empty period", () => {
    const { store } = setup();
    pick("period", "CUSTOM");
    type("expense-filter-start-date", "2026-11-05");
    type("expense-filter-end-date", "2026-11-20");
    apply();
    expect(ofType(store, "EXPENSELIST")[0].payload).toMatchObject({
      period: "",
      startDate: "05-11-2026",
      endDate: "20-11-2026",
    });
  });

  it("changing the start date clears the end date", () => {
    setup();
    pick("period", "CUSTOM");
    type("expense-filter-start-date", "2026-11-05");
    type("expense-filter-end-date", "2026-11-20");
    type("expense-filter-start-date", "2026-11-06");
    expect(screen.getByTestId("expense-filter-end-date")).toHaveValue("");
  });

  it("changing the period clears both dates", () => {
    setup();
    pick("period", "CUSTOM");
    type("expense-filter-start-date", "2026-11-05");
    type("expense-filter-end-date", "2026-11-20");
    pick("period", "THIS_MONTH");
    pick("period", "CUSTOM");
    expect(screen.getByTestId("expense-filter-start-date")).toHaveValue("");
    expect(screen.getByTestId("expense-filter-end-date")).toHaveValue("");
  });

  it("disables future dates and end dates before the start date", () => {
    setup();
    pick("period", "CUSTOM");
    type("expense-filter-start-date", "2026-11-05");
    const future = dayjs().add(2, "day");
    expect(pickerProps["expense-filter-start-date"].disabledDate(future)).toBe(true);
    expect(pickerProps["expense-filter-start-date"].disabledDate(dayjs("2026-01-01"))).toBe(false);
    const end = pickerProps["expense-filter-end-date"].disabledDate;
    expect(end(dayjs("2026-11-04T12:00:00"))).toBe(true);
    expect(end(dayjs("2026-11-05T12:00:00"))).toBe(false);
    expect(end(future)).toBe(true);
  });
});

describe("ExpenseFilter - amount range", () => {
  it("rejects zero / negative min and max amounts", () => {
    const { store } = setup();
    type("expense-filter-min-input", "0");
    type("expense-filter-max-input", "-5");
    apply();
    expect(screen.getAllByText("Enter valid amount")).toHaveLength(2);
    expect(store.dispatched).toHaveLength(0);
  });

  it("rejects a max below the min (error on max only)", () => {
    const { store } = setup();
    type("expense-filter-min-input", "500");
    type("expense-filter-max-input", "100");
    apply();
    expect(screen.getAllByText("Enter valid amount")).toHaveLength(1);
    expect(screen.getByTestId("expense-filter-max-input").className).toContain("border-field-error");
    expect(screen.getByTestId("expense-filter-min-input").className).not.toContain("border-field-error");
    expect(store.dispatched).toHaveLength(0);
  });

  it("typing clears the amount error", () => {
    setup();
    type("expense-filter-min-input", "0");
    apply();
    expect(screen.getByText("Enter valid amount")).toBeInTheDocument();
    type("expense-filter-min-input", "10");
    expect(screen.queryByText("Enter valid amount")).not.toBeInTheDocument();
  });

  it("accepts an equal min and max and sends numbers", () => {
    const { store } = setup();
    type("expense-filter-min-input", "200");
    type("expense-filter-max-input", "200");
    apply();
    expect(ofType(store, "EXPENSELIST")[0].payload).toMatchObject({ minAmount: 200, maxAmount: 200 });
  });

  it("uses the min amount as the max input's min attribute", () => {
    setup();
    expect(screen.getByTestId("expense-filter-max-input")).toHaveAttribute("min", "0");
    type("expense-filter-min-input", "150");
    expect(screen.getByTestId("expense-filter-max-input")).toHaveAttribute("min", "150");
  });
});

describe("ExpenseFilter - reset", () => {
  it("clears every control and error", () => {
    const { store } = setup();
    pick("vendor", "v1");
    pick("payment-status", "PAID");
    pick("category", "c1");
    pick("sub-category", "s1");
    pick("payment-mode", "b1");
    pick("created-by", "u1");
    pick("period", "CUSTOM");
    type("expense-filter-start-date", "2026-11-05");
    type("expense-filter-min-input", "0");
    apply();
    expect(screen.getByText("Enter valid amount")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("expense-filter-reset-btn"));
    for (const name of ["vendor", "payment-status", "category", "sub-category", "payment-mode", "created-by", "period"]) {
      expect(combo(name)).toHaveValue("");
    }
    expect(screen.queryByTestId("expense-filter-start-date")).not.toBeInTheDocument();
    expect(screen.getByTestId("expense-filter-min-input")).toHaveValue(null);
    expect(screen.queryByText("Enter valid amount")).not.toBeInTheDocument();
    // Reset dispatches nothing by itself.
    expect(store.dispatched).toHaveLength(0);
  });

  it("applying after Reset sends the empty filters (categoryLabel reset to [])", () => {
    const { store } = setup({}, { filters: { categoryId: "c1", categoryLabel: "Food" } });
    fireEvent.click(screen.getByTestId("expense-filter-reset-btn"));
    apply();
    // handleReset sets selectedCategory to [] (ExpenseFilter.jsx:265), which survives `|| ""`.
    expect(ofType(store, "EXPENSELIST")[0].payload).toEqual({ ...emptyPayload, categoryLabel: [] });
  });
});

describe("ExpenseFilter - prefill from saved filters", () => {
  const saved = {
    categoryId: "c2",
    categoryLabel: "Rent",
    subCategoryId: "s1",
    subCategoryLabel: "Snacks",
    paymentMode: "b1",
    createdBy: "u1",
    vendorId: "v1",
    paymentStatus: "PAID",
    period: "CUSTOM",
    startDate: "05-11-2026",
    endDate: "20-11-2026",
    minAmount: 100,
    maxAmount: 500,
  };

  it("restores every control from ExpenseList.expenseFilters", () => {
    setup({}, { filters: saved });
    expect(combo("category")).toHaveValue("c2");
    expect(combo("sub-category")).toHaveValue("s1");
    expect(combo("payment-mode")).toHaveValue("b1");
    expect(combo("created-by")).toHaveValue("u1");
    expect(combo("vendor")).toHaveValue("v1");
    expect(combo("payment-status")).toHaveValue("PAID");
    expect(combo("period")).toHaveValue("CUSTOM");
    expect(screen.getByTestId("expense-filter-start-date")).toHaveValue("2026-11-05");
    expect(screen.getByTestId("expense-filter-end-date")).toHaveValue("2026-11-20");
    expect(screen.getByTestId("expense-filter-min-input")).toHaveValue(100);
    expect(screen.getByTestId("expense-filter-max-input")).toHaveValue(500);
  });

  it("does not prefill while hidden", () => {
    setup({ show: false }, { filters: saved });
    expect(combo("category")).toHaveValue("");
    expect(screen.getByTestId("expense-filter-min-input")).toHaveValue(null);
  });

  it("re-applying restored filters drops the payment mode", () => {
    const { store } = setup({}, { filters: saved });
    apply();
    // The prefill stores the raw id string in `paymentMode` (ExpenseFilter.jsx:129), but the
    // payload reads paymentMode?.value, so the restored payment mode is sent as "".
    expect(ofType(store, "EXPENSELIST")[0].payload).toEqual({
      ...emptyPayload,
      categoryId: "c2",
      categoryLabel: "Rent",
      subCategoryId: "s1",
      subCategoryLabel: "Snacks",
      paymentMode: "",
      paymentModeLabel: undefined,
      createdBy: "u1",
      createdByLabel: "Admin",
      startDate: "05-11-2026",
      endDate: "20-11-2026",
      minAmount: 100,
      maxAmount: 500,
      vendorId: "v1",
      vendorName: "Ravi Traders",
      paymentStatus: "PAID",
    });
  });

  it("matches saved ids to options as strings", () => {
    setup({}, { filters: { period: "THIS_MONTH", vendorId: "v1", subCategoryId: "s1" } });
    expect(combo("period")).toHaveValue("THIS_MONTH");
    expect(screen.queryByTestId("expense-filter-start-date")).not.toBeInTheDocument();
  });
});

describe("ExpenseFilter - network error", () => {
  it("stops the loading overlay and clears the error after 3s", () => {
    const { store, container } = setup();
    apply();
    expect(container.querySelector(".animate-spin")).not.toBeNull();
    updateState(store, buildState({ createAccount: { networkError: "Network down" } }));
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(3000));
    expect(ofType(store, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
  });
});
