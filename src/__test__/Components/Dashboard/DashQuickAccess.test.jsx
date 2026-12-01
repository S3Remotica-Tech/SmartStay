/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, fireEvent, act } from "@testing-library/react";
import { renderWithStore } from "../../testUtils";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

vi.mock("iconsax-react", async (orig) => ({
  ...(await orig()),
  TrendUp: () => <span data-testid="trend-up" />,
  TrendDown: () => <span data-testid="trend-down" />,
}));

vi.mock("../../../Pages/CustomerFile/BookingToCheckin", () => ({
  default: ({ show, handleClose, tenantDetails }) => (
    <div data-testid="booking-to-checkin">
      {String(show)} {JSON.stringify(tenantDetails)}
      <button data-testid="booking-to-checkin-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

vi.mock("../../../Pages/Bills/RecordPayment", () => ({
  default: ({ show, handleClose, selectedUserId, invoiceList }) => (
    <div data-testid="record-payment">
      <span data-testid="record-payment-user">{String(selectedUserId)}</span>
      <span data-testid="record-payment-invoice">{JSON.stringify(invoiceList)}</span>
      {String(show)}
      <button data-testid="record-payment-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

import DashQuickAccess from "../../../Pages/Dashboard/DashQuickAccess";

const allFlags = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

const buildState = ({
  dashboardList = {},
  hostelId = "h1",
  perms = { Customers: allFlags, Invoice: allFlags },
  subscriptionActive = true,
  UsersList = {},
  InvoiceList = {},
  PgList = {},
} = {}) => ({
  login: { selectedHostel_Id: hostelId },
  PgList: { dashboardList, ...PgList },
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: Object.entries(perms).map(([moduleName, f]) => ({
        moduleName,
        ...f,
      })),
    },
  },
  UsersList: { hotelDetailsinPg: { isSubscriptionActive: subscriptionActive }, ...UsersList },
  InvoiceList,
});

const updateState = (store, next) =>
  act(() => {
    store.replaceReducer((_state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) store.dispatched.push(action);
      return next;
    });
  });

const setup = (opts = {}) =>
  renderWithStore(<DashQuickAccess />, { preloadedState: buildState(opts) });

const ofType = (store, type) => store.dispatched.filter((a) => a.type === type);

const checkins = [
  {
    tenantId: 7,
    customerName: "Ravi",
    sharingType: "2 Sharing",
    roomName: "R101",
    bedName: "B1",
    joiningDate: "05-12-2026",
    profilePic: null,
    initials: "RV",
  },
  {
    tenantId: 8,
    customerName: "",
    sharingType: "3 Sharing",
    roomName: "R102",
    bedName: "B2",
    joiningDate: "06-12-2026",
  },
];

const overdueInvoices = [
  {
    invoiceId: 31,
    customerName: "Meena",
    invoiceNumber: "INV-031",
    status: "Overdue",
    dueAmount: 4500,
    dueDate: "01-11-2026",
    invoiceDate: "25-10-2026",
    initials: "ME",
    profilePic: "https://example.com/meena.png",
    customerId: 55,
  },
  {
    invoiceId: 32,
    customerName: null,
    invoiceNumber: "INV-032",
    status: "Pending",
    dueAmount: 1200,
    dueDate: "03-11-2026",
    invoiceDate: "28-10-2026",
    initials: "NA",
    customerId: 56,
  },
];

beforeEach(() => {
  vi.useFakeTimers();
  navigate.mockClear();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DashQuickAccess - billing summary", () => {
  it("renders zeros, empty trend and dispatches nothing on mount without data", () => {
    const { store } = setup();
    expect(screen.getByText("Quick Access & Follow-ups")).toBeInTheDocument();
    expect(screen.getByText("Billing Summary")).toBeInTheDocument();
    expect(screen.getByText("Invoices Generated").nextSibling).toHaveTextContent(/^0$/);
    expect(screen.getByText("Total Amount").nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText("Collected").nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText("Refunded").nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText(/Outstanding/).nextSibling).toHaveTextContent("₹ 0");
    expect(screen.getByText("Collection Rate").nextSibling).toHaveTextContent(/^0$/);
    // fromLastMonth missing -> " from last month"; parseFloat is NaN -> down icon.
    expect(screen.getByText(/from last month/)).toHaveTextContent(/^from last month$/);
    expect(screen.getByTestId("trend-down")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    // The billingFilter reload on period change is commented out (DashQuickAccess.jsx:109-123).
    expect(store.dispatched).toEqual([]);
  });

  it("renders billing figures verbatim (no number formatting)", () => {
    setup({
      dashboardList: {
        billingSummary: {
          totalInvoiceGenerated: 42,
          totalAmount: 250000,
          paidThisMonth: 180000,
          returnedThisMonth: 5000,
          totalPending: 65000,
          collectionRate: "72%",
          fromLastMonth: "+8%",
        },
      },
    });
    expect(screen.getByText("Invoices Generated").nextSibling).toHaveTextContent(/^42$/);
    expect(screen.getByText("Total Amount").nextSibling).toHaveTextContent("₹ 250000");
    expect(screen.getByText("Collected").nextSibling).toHaveTextContent("₹ 180000");
    expect(screen.getByText("Refunded").nextSibling).toHaveTextContent("₹ 5000");
    expect(screen.getByText(/Outstanding/).nextSibling).toHaveTextContent("₹ 65000");
    expect(screen.getByText("Collection Rate").nextSibling).toHaveTextContent("72%");
    expect(screen.getByText(/from last month/)).toHaveTextContent("+8% from last month");
    expect(screen.getByTestId("trend-up")).toBeInTheDocument();
  });

  it("shows a down trend for a negative change", () => {
    setup({ dashboardList: { billingSummary: { fromLastMonth: "-3.5%" } } });
    expect(screen.getByTestId("trend-down")).toBeInTheDocument();
    expect(screen.queryByTestId("trend-up")).not.toBeInTheDocument();
  });

  it.each([
    [45.5, "45.5%"],
    [150, "100%"],
    [-10, "0%"],
    ["n/a", "0%"],
  ])("clamps the collection-rate bar width for %s to %s", (rate, width) => {
    const { container } = setup({ dashboardList: { billingSummary: { collectionRate: rate } } });
    expect(container.querySelector(".bg-\\[\\#F54900\\]")).toHaveStyle({ width });
  });

  it("keeps the period button disabled so the filter never opens", () => {
    const { store } = setup({ dashboardList: { filters: ["This Month", "Last Month"] } });
    const btn = screen.getByTestId("dash-quick-access-open-btn");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("This Month");
    fireEvent.click(btn);
    expect(
      screen.queryByTestId("dash-quick-access-handlefilterby-dates-btn-Last Month"),
    ).not.toBeInTheDocument();
    expect(store.dispatched).toEqual([]);
  });
});

describe("DashQuickAccess - tabs and lists", () => {
  it("shows tab counts and the check-in tab by default", () => {
    setup({ dashboardList: { checkins, overdueInvoices } });
    expect(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-checkin")).toHaveTextContent(
      "Upcoming Check-ins (2)",
    );
    expect(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue")).toHaveTextContent(
      "Overdue Invoices (2)",
    );
    expect(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-checkin").className).toContain(
      "text-[#1E45E1]",
    );
    expect(screen.getByText("Ravi")).toBeInTheDocument();
    expect(screen.getByText("2 Sharing")).toBeInTheDocument();
    expect(screen.getByText("R101")).toBeInTheDocument();
    expect(screen.getByText("B1")).toBeInTheDocument();
    expect(screen.getByText("Check-in : 05-12-2026")).toBeInTheDocument();
    // Empty customerName falls back to "-".
    expect(screen.getByText("-")).toBeInTheDocument();
    expect(screen.queryByText("Meena")).not.toBeInTheDocument();
  });

  it("shows zero counts and empty states with no data", () => {
    setup();
    expect(screen.getByText("Upcoming Check-ins (0)")).toBeInTheDocument();
    expect(screen.getByText("Overdue Invoices (0)")).toBeInTheDocument();
    expect(screen.getByText("No check-in records found")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue"));
    expect(screen.getByText("No overdue records found")).toBeInTheDocument();
    expect(screen.queryByText("No check-in records found")).not.toBeInTheDocument();
  });

  it("switches to overdue invoices with picture/initials, amount and status", () => {
    setup({ dashboardList: { checkins, overdueInvoices } });
    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue"));
    expect(screen.queryByText("Ravi")).not.toBeInTheDocument();
    expect(screen.getByText("Meena")).toBeInTheDocument();
    expect(screen.getByAltText("profile")).toHaveAttribute("src", "https://example.com/meena.png");
    expect(screen.getByText("NA")).toBeInTheDocument(); // no profilePic -> initials
    expect(screen.queryByText("ME")).not.toBeInTheDocument();
    expect(screen.getByText("INV-031")).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();
    expect(screen.getByText("₹ 4500")).toBeInTheDocument();
    expect(screen.getByText("01-11-2026")).toBeInTheDocument();
    expect(screen.getByText("-")).toBeInTheDocument(); // null customerName

    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-checkin"));
    expect(screen.getByText("Ravi")).toBeInTheDocument();
  });
});

describe("DashQuickAccess - quick actions", () => {
  it("View navigates to the tenant details page with dashboard state", () => {
    setup({ dashboardList: { checkins } });
    fireEvent.click(screen.getByTestId("dash-quick-access-view-btn-7"));
    expect(navigate).toHaveBeenCalledWith("/tenant/details/7", {
      state: { customerId: 7, hostelId: "h1", isDashboardWay: true, IsOverView: true },
    });
  });

  it("View still navigates without a selected hostel (hostelId passed as null)", () => {
    setup({ dashboardList: { checkins }, hostelId: null });
    fireEvent.click(screen.getByTestId("dash-quick-access-view-btn-7"));
    expect(navigate).toHaveBeenCalledWith("/tenant/details/7", {
      state: { customerId: 7, hostelId: null, isDashboardWay: true, IsOverView: true },
    });
  });

  it("View does nothing when the check-in has no tenantId", () => {
    vi.spyOn(console, "error").mockImplementation(() => {}); // missing key warning
    setup({ dashboardList: { checkins: [{ customerName: "NoId" }] } });
    fireEvent.click(screen.getByTestId("dash-quick-access-view-btn-undefined"));
    expect(navigate).not.toHaveBeenCalled();
  });

  it("Check-in opens BookingToCheckin with the mapped row and closes via handleClose", () => {
    setup({ dashboardList: { checkins } });
    expect(screen.queryByTestId("booking-to-checkin")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("dash-quick-access-check-in-btn-7"));
    const modal = screen.getByTestId("booking-to-checkin");
    expect(modal).toHaveTextContent("true");
    expect(modal).toHaveTextContent(
      JSON.stringify({
        customerId: 7,
        name: "Ravi",
        sharing: "2 Sharing",
        room: "R101",
        bed: "B1",
        date: "05-12-2026",
        profilePic: null,
        initials: "RV",
      }),
    );
    fireEvent.click(screen.getByTestId("booking-to-checkin-close"));
    expect(screen.queryByTestId("booking-to-checkin")).not.toBeInTheDocument();
  });

  it("disables Check-in without Customers write permission", () => {
    setup({
      dashboardList: { checkins },
      perms: { Customers: { ...allFlags, canWrite: false }, Invoice: allFlags },
    });
    const btn = screen.getByTestId("dash-quick-access-check-in-btn-7");
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(screen.queryByTestId("booking-to-checkin")).not.toBeInTheDocument();
    // View is not permission gated.
    expect(screen.getByTestId("dash-quick-access-view-btn-7")).not.toBeDisabled();
  });

  it("disables Check-in and Record Payment when the subscription is inactive", () => {
    setup({ dashboardList: { checkins, overdueInvoices }, subscriptionActive: false });
    expect(screen.getByTestId("dash-quick-access-check-in-btn-7")).toBeDisabled();
    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue"));
    expect(screen.getByTestId("dash-quick-access-record-payment-btn-31")).toBeDisabled();
  });

  it("Record Payment opens RecordPayment with customer id and invoice details", () => {
    setup({ dashboardList: { overdueInvoices } });
    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue"));
    fireEvent.click(screen.getByTestId("dash-quick-access-record-payment-btn-31"));
    expect(screen.getByTestId("record-payment-user")).toHaveTextContent("55");
    expect(JSON.parse(screen.getByTestId("record-payment-invoice").textContent)).toEqual({
      balanceDue: 4500,
      invoiceId: 31,
      invoiceDate: "25-10-2026",
    });
    fireEvent.click(screen.getByTestId("record-payment-close"));
    expect(screen.queryByTestId("record-payment")).not.toBeInTheDocument();
  });

  it("disables Record Payment without Invoice write permission", () => {
    setup({
      dashboardList: { overdueInvoices },
      perms: { Customers: allFlags, Invoice: { ...allFlags, canWrite: false } },
    });
    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue"));
    const btn = screen.getByTestId("dash-quick-access-record-payment-btn-31");
    expect(btn).toBeDisabled();
    fireEvent.click(btn);
    expect(screen.queryByTestId("record-payment")).not.toBeInTheDocument();
  });

  it("disables both actions when no permission entries exist", () => {
    setup({ dashboardList: { checkins, overdueInvoices }, perms: {} });
    expect(screen.getByTestId("dash-quick-access-check-in-btn-7")).toBeDisabled();
    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue"));
    expect(screen.getByTestId("dash-quick-access-record-payment-btn-31")).toBeDisabled();
  });
});

describe("DashQuickAccess - reloads after actions", () => {
  it("booking->check-in 201 closes the modal, reloads the dashboard and clears the status", () => {
    const { store } = setup({ dashboardList: { checkins } });
    fireEvent.click(screen.getByTestId("dash-quick-access-check-in-btn-7"));
    expect(screen.getByTestId("booking-to-checkin")).toBeInTheDocument();

    updateState(
      store,
      buildState({ dashboardList: { checkins }, UsersList: { bookingToCheckinSuccessCode: 201 } }),
    );
    expect(screen.queryByTestId("booking-to-checkin")).not.toBeInTheDocument();
    expect(store.dispatched).toEqual([
      {
        type: "GET_DASHBOARD_SAGA",
        payload: { hostelId: "h1", filters: { billingFilter: "This Month" } },
      },
      { type: "REMOVE_BOOKING_TO_CHECK_IN_REDUCER" },
    ]);
  });

  it("ignores other booking->check-in status codes (only 201 handled)", () => {
    const { store } = setup();
    updateState(store, buildState({ UsersList: { bookingToCheckinSuccessCode: 200 } }));
    expect(store.dispatched).toEqual([]);
  });

  it("reloads on mount if a 201 is already in the store", () => {
    const { store } = setup({ UsersList: { bookingToCheckinSuccessCode: 201 } });
    expect(ofType(store, "GET_DASHBOARD_SAGA")).toHaveLength(1);
    expect(ofType(store, "REMOVE_BOOKING_TO_CHECK_IN_REDUCER")).toHaveLength(1);
  });

  it("dispatches the reload with hostelId null when no hostel is selected", () => {
    const { store } = setup({ hostelId: null });
    updateState(store, buildState({ hostelId: null, UsersList: { bookingToCheckinSuccessCode: 201 } }));
    // No hostel guard (DashQuickAccess.jsx:195-208).
    expect(ofType(store, "GET_DASHBOARD_SAGA")[0].payload).toEqual({
      hostelId: null,
      filters: { billingFilter: "This Month" },
    });
  });

  it("record payment 200 reloads the dashboard and clears the status after 300ms, but leaves the form open", () => {
    const { store } = setup({ dashboardList: { overdueInvoices } });
    fireEvent.click(screen.getByTestId("dash-quick-access-active-tab-dashboard-btn-overdue"));
    fireEvent.click(screen.getByTestId("dash-quick-access-record-payment-btn-31"));

    updateState(
      store,
      buildState({ dashboardList: { overdueInvoices }, InvoiceList: { RecordPaymentUpdateStatusCode: 200 } }),
    );
    expect(store.dispatched).toEqual([
      {
        type: "GET_DASHBOARD_SAGA",
        payload: { hostelId: "h1", filters: { billingFilter: "This Month" } },
      },
    ]);
    act(() => vi.advanceTimersByTime(299));
    expect(ofType(store, "CLEAR_RECORD_PAYMENT")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1));
    expect(ofType(store, "CLEAR_RECORD_PAYMENT")).toHaveLength(1);
    // showform is never reset here (DashQuickAccess.jsx:211-227); RecordPayment closes itself.
    expect(screen.getByTestId("record-payment")).toBeInTheDocument();
  });

  it("crashes when the InvoiceList slice is missing", () => {
    // DashQuickAccess.jsx:212 reads state.InvoiceList.RecordPaymentUpdateStatusCode without ?.
    vi.spyOn(console, "error").mockImplementation(() => {});
    const s = buildState();
    delete s.InvoiceList;
    expect(() => renderWithStore(<DashQuickAccess />, { preloadedState: s })).toThrow();
  });
});

describe("DashQuickAccess - dashboard status reset", () => {
  it("dispatches REMOVE_GET_DASHBOARD_REDUCER 200ms after mount when status is 200", () => {
    const { store } = setup({ PgList: { getDashboardSuccessStatus: 200 } });
    act(() => vi.advanceTimersByTime(199));
    expect(store.dispatched).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(store.dispatched).toEqual([{ type: "REMOVE_GET_DASHBOARD_REDUCER" }]);
  });

  it("does not react to a later status change (useState misused as an effect)", () => {
    // DashQuickAccess.jsx:131 - `useState(() => {...}, [deps])` runs once.
    const { store } = setup();
    updateState(store, buildState({ PgList: { getDashboardSuccessStatus: 200 } }));
    act(() => vi.advanceTimersByTime(1000));
    expect(store.dispatched).toEqual([]);
  });
});
