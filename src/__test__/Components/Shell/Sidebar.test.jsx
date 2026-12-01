/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import CryptoJS from "crypto-js";
import Cookies from "universal-cookie";
import "./matchMediaStub";
import Sidebar from "../../../Components/Sidebar";
import { captured, resetCaptured } from "./shellStubs";

// Every routed page is replaced by a stub that renders data-testid="page-<Name>" and records
// its props in `captured`, so the route table and the callbacks handed to pages can be tested.
vi.mock("../../../Pages/PayingGuestFile/PgList", () => import("./shellStubs").then((m) => m.stub("PgLists")));
vi.mock("../../../Pages/CustomerFile/UserList", () => import("./shellStubs").then((m) => m.stub("UserLists")));
vi.mock("../../../Pages/ElectrictyFile/EB_Hostel", () => import("./shellStubs").then((m) => m.stub("EbHostel")));
vi.mock("../../../Pages/Bills/Invoice", () => import("./shellStubs").then((m) => m.stub("Invoices")));
vi.mock("../../../Pages/Compliants/Compliance", () => import("./shellStubs").then((m) => m.stub("Compliances")));
vi.mock("../../../Reports/Reports", () => import("./shellStubs").then((m) => m.stub("Report")));
vi.mock("../../../Pages/AssetFile/Asset", () => import("./shellStubs").then((m) => m.stub("Assets")));
vi.mock("../../../Pages/Settings/SettingAllPages", () => import("./shellStubs").then((m) => m.stubOutlet("SettingAllPages")));
vi.mock("../../../Pages/Bills/CreateBill", () => import("./shellStubs").then((m) => m.stub("CreateBill")));
vi.mock("../../../Pages/CustomerFile/TenantOverview", () => import("./shellStubs").then((m) => m.stub("TenantOverview")));
vi.mock("../../../Pages/CustomerFile/CheckoutProfile", () => import("./shellStubs").then((m) => m.stub("CheckoutProfile")));
vi.mock("../../../Pages/SubscriptionFile/SettingSubscription", () => import("./shellStubs").then((m) => m.stub("SettingSubscription")));
vi.mock("../../../Pages/Settings/SettingIntergration", () => import("./shellStubs").then((m) => m.stub("SettingIntergration")));
vi.mock("../../../Pages/Settings/SettingInvoice", () => import("./shellStubs").then((m) => m.stub("SettingInvoice")));
vi.mock("../../../Pages/Settings/SettingExpenses", () => import("./shellStubs").then((m) => m.stub("SettingExpenses")));
vi.mock("../../../Pages/Settings/SettingCompliance", () => import("./shellStubs").then((m) => m.stub("SettingCompliance")));
vi.mock("../../../Pages/Settings/SettingAmenities", () => import("./shellStubs").then((m) => m.stub("SettingAmenities")));
vi.mock("../../../Pages/Settings/SettingUserNew", () => import("./shellStubs").then((m) => m.stub("SettingNewUser")));
vi.mock("../../../Pages/Settings/RoleFile/SettingNewRole", () => import("./shellStubs").then((m) => m.stub("SettingNewRole")));
vi.mock("../../../Pages/Settings/SettingsNotifications", () => import("./shellStubs").then((m) => m.stub("SettingsNotifications")));
vi.mock("../../../Pages/Settings/Agreement/SettingAgreement", () => import("./shellStubs").then((m) => m.stub("SettingAgreement")));
vi.mock("../../../Pages/Settings/BillingRule/BillingRule", () => import("./shellStubs").then((m) => m.stub("BillingRule")));
vi.mock("../../../Pages/Settings/SettingGeneral", () => import("./shellStubs").then((m) => m.stub("SettingGeneral")));
vi.mock("../../../Pages/Settings/SettingManage", () => import("./shellStubs").then((m) => m.stub("SettingManage")));
vi.mock("../../../Pages/Settings/ManagePG/ManagePg", () => import("./shellStubs").then((m) => m.stub("ManagePg")));
vi.mock("../../../Pages/CustomerFile/ChangeBedTenantWay", () => import("./shellStubs").then((m) => m.stub("ChangeBedTenantWay")));
vi.mock("../../../Utils/Notification", () => import("./shellStubs").then((m) => m.stub("NotificationForm")));
vi.mock("../../../Pages/SubscriptionFile/PaymentPreview", () => import("./shellStubs").then((m) => m.stub("PaymentPreview")));
vi.mock("../../../Pages/Settings/SettingSecurityPage", () => import("./shellStubs").then((m) => m.stub("SettingSecurity")));
vi.mock("../../../Pages/Bookings/Booking", () => import("./shellStubs").then((m) => m.stub("Booking")));
vi.mock("../../../Pages/Recurring/RecurringBills", () => import("./shellStubs").then((m) => m.stub("RecurringBills")));
vi.mock("../../../Pages/Bills/BillsPdfDetails", () => import("./shellStubs").then((m) => m.stub("BillsPdfDetails")));
vi.mock("../../../Pages/Receipt/ReceiptPdfDetails", () => import("./shellStubs").then((m) => m.stub("ReceiptPdfDetails")));
vi.mock("../../../Pages/Bookings/BookingsPdfDetails", () => import("./shellStubs").then((m) => m.stub("BookingsPdfDetails")));
vi.mock("../../../Pages/CustomerFile/FinalSettlement", () => import("./shellStubs").then((m) => m.stub("FinalSettlement")));
vi.mock("../../../Reports/InvoiceRegister/InvoiceRegister", () => import("./shellStubs").then((m) => m.stub("InvoiceRegister")));
vi.mock("../../../Reports/TenantsRegister/TenantsRegister", () => import("./shellStubs").then((m) => m.stub("TenantsRegister")));
vi.mock("../../../Reports/ComplaintsRegister/ComplaintsRegister", () => import("./shellStubs").then((m) => m.stub("ComplaintsRegister")));
vi.mock("../../../Reports/FianlSettlementRegister/FinalSettlementRegister", () => import("./shellStubs").then((m) => m.stub("FinalSettlementRegister")));
vi.mock("../../../Reports/RequestRegister/RequestRegister", () => import("./shellStubs").then((m) => m.stub("RequestRegister")));
vi.mock("../../../Reports/ElectricityRegister/ElectricityRegister", () => import("./shellStubs").then((m) => m.stub("ElectricityRegister")));
vi.mock("../../../Reports/VendorRegister/VendorRegister", () => import("./shellStubs").then((m) => m.stub("VendorRegister")));
vi.mock("../../../Reports/ExpenseRegister/ExpenseRegister", () => import("./shellStubs").then((m) => m.stub("ExpenseRegister")));
vi.mock("../../../Reports/OccupancyRegister/OccupancyRegister", () => import("./shellStubs").then((m) => m.stub("OccupancyRegister")));
vi.mock("../../../Reports/BankTransactionRegister/BankTransactionRegister", () => import("./shellStubs").then((m) => m.stub("BankTransactionRegister")));
vi.mock("../../../Reports/ReceiptRegister/ReceiptRegister", () => import("./shellStubs").then((m) => m.stub("ReceiptRegister")));
vi.mock("../../../Pages/CustomerFile/MoveToNoticePGAndTenant", () => import("./shellStubs").then((m) => m.stub("MoveToNoticePGAndTenant")));
vi.mock("../../../Pages/Dashboard/Dashboard", () => import("./shellStubs").then((m) => m.stub("Dashboard")));
vi.mock("../../../Reports/AnalyticalCollectedVsOutstanding.jsx/AnalyticalCollectedOutstanding", () => import("./shellStubs").then((m) => m.stub("AnalyticalCollectedOutstanding")));
vi.mock("../../../Reports/AnalyticalMonthRevenue/AnalyticalMonthRevenue", () => import("./shellStubs").then((m) => m.stub("AnalyticalMonthRevenue")));
vi.mock("../../../Reports/AnalyticalVacantOcupied/AnalyticalVacantOcupied", () => import("./shellStubs").then((m) => m.stub("AnalyticalVacantOcupied")));
vi.mock("../../../Reports/AnalyticalExpenseTrend/AnalyticalExpenseTrend", () => import("./shellStubs").then((m) => m.stub("AnalyticalExpenseTrend")));
vi.mock("../../../Reports/AnalyticalInvoiceTrend/AnalyticalInvoiceTrend", () => import("./shellStubs").then((m) => m.stub("AnalyticalInvoiceTrend")));
vi.mock("../../../Reports/AnalyticalComplaintsResolved/AnalyticalComplaintsResolved", () => import("./shellStubs").then((m) => m.stub("AnalyticalComplaintsResolved")));
vi.mock("../../../Pages/Dashboard/GraphQL", () => import("./shellStubs").then((m) => m.stub("GraphQL")));
vi.mock("../../../Pages/Settings/BillingRule/LongStay", () => import("./shellStubs").then((m) => m.stub("LongStayRecurringModal")));
vi.mock("../../../Pages/Settings/ElectricityRule/SettingsElectricityNew", () => import("./shellStubs").then((m) => m.stub("SettingsElectricityNew")));
vi.mock("../../../Pages/Settings/ElectricityRule/ElectricityRule", () => import("./shellStubs").then((m) => m.stub("ElectricityRule")));
vi.mock("../../../Pages/SubscriptionFile/AllPlans", () => import("./shellStubs").then((m) => m.stub("AllPlans")));
vi.mock("../../../Pages/VendorFIle/VendorNew", () => import("./shellStubs").then((m) => m.stub("VendorNew")));
vi.mock("../../../Pages/VendorFIle/AddVendorNew", () => import("./shellStubs").then((m) => m.stub("AddVendorNew")));
vi.mock("../../../Pages/ExpenseFile/ExpenseNew", () => import("./shellStubs").then((m) => m.stub("ExpenseNew")));
vi.mock("../../../Pages/ExpenseFile/AddExpenseNew", () => import("./shellStubs").then((m) => m.stub("AddExpenseNew")));
vi.mock("../../../Pages/Banking/BankingNew", () => import("./shellStubs").then((m) => m.stub("BankingNew")));
vi.mock("../../../Pages/Settings/Vendor/VendorCategory", () => import("./shellStubs").then((m) => m.stub("VendorCategory")));
vi.mock("../../../Pages/Receipt/ReceiptNew", () => import("./shellStubs").then((m) => m.stub("ReceiptNew")));
vi.mock("../../../Pages/Bookings/AddRetainerInvoice", () => import("./shellStubs").then((m) => m.stub("AddRetainerInvoice")));
vi.mock("../../../Pages/Request/Request", () => import("./shellStubs").then((m) => m.stub("Request")));
vi.mock("../../../Pages/Request/ChangeBedPgView", () => import("./shellStubs").then((m) => m.stub("ChangeBedPgView")));
vi.mock("../../../Pages/Settings/TenantAppControls", () => import("./shellStubs").then((m) => m.stub("TenantAppControls")));
vi.mock("../../../Pages/Settings/Agreement/AddTemplate", () => import("./shellStubs").then((m) => m.stub("AddTemplate")));
vi.mock("../../../Pages/Bills/NewInvoice", () => import("./shellStubs").then((m) => m.stub("NewInvoice")));
vi.mock("../../../Pages/Settings/BillTemplates/BillTemplates", () => import("./shellStubs").then((m) => m.stub("BillTemplates")));
vi.mock("../../../Components/Logout", () => import("./shellStubs").then((m) => m.stub("Logout")));
vi.mock("../../../Utils/CustomTooltip", () => ({ default: ({ children }) => <>{children}</> }));

const cookies = new Cookies();

const HOSTELS = [
  { id: 1, hostelId: "h1", name: "Sunrise PG", city: "Chennai", initials: "SP", mainImage: "" },
  { id: 2, hostelId: "h2", name: "Moon Stay", city: "Madurai", initials: "MS", mainImage: "http://img/h2.png" },
];

const nav = { current: null };
function Probe() {
  const location = useLocation();
  nav.current = useNavigate();
  return (
    <div data-testid="probe" data-state={JSON.stringify(location.state)}>
      {location.pathname}
    </div>
  );
}

const baseState = (hostels) => ({
  login: { isLoggedIn: false, selectedHostel_Id: "", logoutAdminStatusCode: 0 },
  PgList: {},
  UsersList: {
    hostelList: hostels,
    hosteListStatusCode: hostels.length ? 200 : 0,
    hotelDetailsinPg: {},
  },
  createAccount: { accountList: {}, statusCodeForAccountList: 0 },
});

function createTestStore(initial) {
  const dispatched = [];
  const store = createStore((state = initial, action) => {
    if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
    if (action.type === "TEST_PATCH") {
      return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
    }
    // Mirrors the real login reducer so hostel selection feeds back into the Sidebar.
    if (action.type === "STORE_HOSTEL_DATA" && state.login.selectedHostel_Id !== action.payload) {
      return { ...state, login: { ...state.login, selectedHostel_Id: action.payload } };
    }
    return state;
  }, initial);
  store.dispatched = dispatched;
  return store;
}

// `slices` overrides whole fields inside each slice (shallow merge per slice).
// `loggedIn` mounts a logged-in session (first-login redirect to the dashboard fires once) and then
// moves to `route`, which avoids the logged-out effect that forces navigation back to the stored last page.
const setup = ({ route = "/dashboard", hostels = HOSTELS, slices = {}, lastPage = route, loggedIn = false } = {}) => {
  resetCaptured();
  if (loggedIn) {
    slices = { ...slices, login: { isLoggedIn: true, selectedHostel_Id: "h1", ...(slices.login || {}) } };
  }
  if (lastPage) localStorage.setItem("lastPage", lastPage);
  const base = baseState(hostels);
  const initial = {};
  Object.keys(base).forEach((k) => {
    initial[k] = { ...base[k], ...(slices[k] || {}) };
  });
  const store = createTestStore(initial);
  const utils = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <Sidebar />
        <Probe />
      </MemoryRouter>
    </Provider>,
  );
  if (loggedIn) act(() => nav.current(route));
  const patch = (slice, p) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: p });
    });
  return { store, patch, ...utils };
};

const of = (store, type) => store.dispatched.filter((a) => a.type === type);
const probe = () => screen.getByTestId("probe").textContent;
const isActive = (testId) => screen.getByTestId(testId).className.includes("bg-[#1E45E1]");
const leftAside = () => document.querySelector("aside");
const goto = (path) => act(() => nav.current(path));

beforeEach(() => {
  localStorage.clear();
  cookies.remove("selected_hostelId", { path: "/" });
  window.innerWidth = 1024;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("Sidebar - mount and document effects", () => {
  it("adds the app-density class while mounted and removes it on unmount", () => {
    const { unmount } = setup();
    expect(document.documentElement.classList.contains("app-density")).toBe(true);
    unmount();
    expect(document.documentElement.classList.contains("app-density")).toBe(false);
  });

  it("requests the account and hostel list once on mount", () => {
    const { store } = setup();
    expect(of(store, "ACCOUNTDETAILS")).toHaveLength(1);
    expect(of(store, "HOSTELLIST")).toHaveLength(1);
  });

  it("persists manageOpen to localStorage on mount", () => {
    setup({ route: "/dashboard" });
    expect(localStorage.getItem("manageOpen")).toBe("false");
  });

  it("does not request particular hostel details without a hostel or a created PG", () => {
    const { store } = setup({ hostels: [] });
    expect(of(store, "PARTICULAR_HOSTEL_DETAILS")).toHaveLength(0);
  });

  it("requests particular hostel details for the selected hostel", () => {
    const { store } = setup();
    expect(of(store, "PARTICULAR_HOSTEL_DETAILS")).toContainEqual({
      type: "PARTICULAR_HOSTEL_DETAILS",
      payload: { hostel_id: "h1" },
    });
  });

  it("requests particular hostel details after a PG is created (201) even without a hostel", () => {
    const { store, patch } = setup({ hostels: [] });
    patch("PgList", { createPgStatusCode: 201 });
    expect(of(store, "PARTICULAR_HOSTEL_DETAILS")).toContainEqual({
      type: "PARTICULAR_HOSTEL_DETAILS",
      payload: { hostel_id: "" },
    });
  });

  it("loads the role permissions when the account has a role id", () => {
    const { store } = setup({ slices: { createAccount: { accountList: { roleId: 7 } } } });
    expect(of(store, "PERMISSIONROLELIST")).toEqual([{ type: "PERMISSIONROLELIST", payload: 7 }]);
  });

  it("does not load role permissions without a role id", () => {
    const { store } = setup();
    expect(of(store, "PERMISSIONROLELIST")).toHaveLength(0);
  });
});

describe("Sidebar - initial navigation", () => {
  it("logged out with a stored last page, returns to that page", () => {
    setup({ route: "/", lastPage: "/tenant/h1" });
    expect(probe()).toBe("/tenant/h1");
    expect(screen.getByTestId("page-UserLists")).toBeInTheDocument();
  });

  it("logged out without a stored last page, goes to /dashboard", () => {
    setup({ route: "/somewhere", lastPage: null });
    expect(probe()).toBe("/dashboard");
    expect(screen.getByTestId("page-Dashboard")).toBeInTheDocument();
  });

  it("logged in with a hostel, redirects to its dashboard once", () => {
    setup({
      route: "/tenant/h1",
      hostels: [],
      lastPage: null,
      slices: { login: { isLoggedIn: true, selectedHostel_Id: "h1" } },
    });
    expect(probe()).toBe("/dashboard/h1");
    goto("/tenant/h1");
    expect(probe()).toBe("/tenant/h1");
  });

  it("logged in without a hostel falls back to the stored last page", () => {
    setup({
      route: "/",
      hostels: [],
      lastPage: "/asset/h9",
      slices: { login: { isLoggedIn: true, selectedHostel_Id: "" } },
    });
    expect(probe()).toBe("/asset/h9");
  });

  it("logging in resets the current page to the dashboard (collapsing the groups)", () => {
    const { patch } = setup({ route: "/tenant/h1" });
    expect(screen.getByTestId("sidebar-manage-btn")).toHaveAttribute("aria-expanded", "true");
    patch("login", { isLoggedIn: true });
    expect(screen.getByTestId("sidebar-manage-btn")).toHaveAttribute("aria-expanded", "true");
    // manageOpen is only ever opened by the page effect, so the group stays open; currentPage is dashboard
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "false");
  });

  it("clears hostel data when logged out", () => {
    const { store } = setup();
    expect(of(store, "CLEAR_HOSTEL_LIST")).toHaveLength(1);
    expect(of(store, "CLEAR_DASHBOARD")).toHaveLength(1);
    expect(of(store, "CLEAR_HOSTEL_DATA")).toHaveLength(1);
    expect(store.dispatched).toContainEqual({ type: "STORE_HOSTEL_DATA", payload: "" });
  });

  it("does not clear hostel data while logged in", () => {
    const { store } = setup({ slices: { login: { isLoggedIn: true, selectedHostel_Id: "h1" } } });
    expect(of(store, "CLEAR_HOSTEL_LIST")).toHaveLength(0);
  });
});

describe("Sidebar - route table (main area)", () => {
  it.each([
    ["/payment-preview", "PaymentPreview"],
    ["/graph", "GraphQL"],
    ["/dashboard", "Dashboard"],
    ["/dashboard/h1", "Dashboard"],
    ["/paying-guest", "PgLists"],
    ["/paying-guest/h1", "PgLists"],
    ["/tenant", "UserLists"],
    ["/tenant/h1", "UserLists"],
    ["/tenant/final-settlement/t1", "FinalSettlement"],
    ["/tenant/details/t1", "TenantOverview"],
    ["/tenant/checkout/details/t1", "CheckoutProfile"],
    ["/invoice", "Invoices"],
    ["/invoice/h1", "Invoices"],
    ["/invoice/details/i1", "BillsPdfDetails"],
    ["/retainer-invoice", "Booking"],
    ["/retainer-invoice/h1", "Booking"],
    ["/retainer-invoice/details/i1", "BookingsPdfDetails"],
    ["/recurring/h1", "RecurringBills"],
    ["/receipts/h1", "ReceiptNew"],
    ["/receipts/details/r1", "ReceiptPdfDetails"],
    ["/vendor/h1", "VendorNew"],
    ["/add-expense/h1", "AddExpenseNew"],
    ["/add-vendor/h1", "AddVendorNew"],
    ["/add-retainer/h1", "AddRetainerInvoice"],
    ["/banking/h1", "BankingNew"],
    ["/compliance/h1", "Compliances"],
    ["/asset/h1", "Assets"],
    ["/reports/h1", "Report"],
    ["/electricity/h1", "EbHostel"],
    ["/expense/h1", "ExpenseNew"],
    ["/create-bill", "CreateBill"],
    ["/create-invoice", "NewInvoice"],
    ["/reports/invoice-register/h1", "InvoiceRegister"],
    ["/reports/tenant-register/h1", "TenantsRegister"],
    ["/reports/receipt-register/h1", "ReceiptRegister"],
    ["/reports/expense-register/h1", "ExpenseRegister"],
    ["/reports/month-revenue/h1", "AnalyticalMonthRevenue"],
    ["/reports/collected-outstanding/h1", "AnalyticalCollectedOutstanding"],
    ["/reports/vacant-occupied/h1", "AnalyticalVacantOcupied"],
    ["/reports/expense-trend/h1", "AnalyticalExpenseTrend"],
    ["/reports/overdue-invoice-trend/h1", "AnalyticalInvoiceTrend"],
    ["/reports/complaints-resolved/h1", "AnalyticalComplaintsResolved"],
  ])("%s renders %s", (path, name) => {
    setup({ route: path });
    expect(screen.getByTestId(`page-${name}`)).toBeInTheDocument();
    expect(probe()).toBe(path);
  });

  it("renders nothing for an unknown path (no catch-all route)", () => {
    setup({ route: "/nope" });
    expect(document.querySelector("main").children).toHaveLength(0);
    // pageMap also lists /invoice/new/:hostelId but no route exists for it
    expect(screen.queryByTestId("page-Invoices")).not.toBeInTheDocument();
  });

  it("has no route for /invoice/new/:hostelId even though pageMap knows it", () => {
    setup({ route: "/invoice/new/h1" });
    expect(document.querySelector("main").children).toHaveLength(0);
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "true");
  });

  it("does not render dev-only routes outside development", () => {
    setup({ route: "/requests/h1" });
    expect(screen.queryByTestId("page-Request")).not.toBeInTheDocument();
    goto("/change-bed/h1");
    expect(screen.queryByTestId("page-ChangeBedPgView")).not.toBeInTheDocument();
  });

  it("renders the requests and change-bed routes in development", () => {
    vi.stubEnv("MODE", "development");
    setup({ route: "/requests/h1" });
    expect(screen.getByTestId("page-Request")).toBeInTheDocument();
    goto("/change-bed/h1");
    expect(screen.getByTestId("page-ChangeBedPgView")).toBeInTheDocument();
  });

  it.each([
    ["bank-transaction-register", "BankTransactionRegister"],
    ["occupancy-register", "OccupancyRegister"],
    ["vendor-register", "VendorRegister"],
    ["electricity-billing-register", "ElectricityRegister"],
    ["request-register", "RequestRegister"],
    ["final-settlement-register", "FinalSettlementRegister"],
    ["complaint-register", "ComplaintsRegister"],
  ])("register route %s is only mounted in qa mode", (slug, name) => {
    vi.stubEnv("MODE", "qa");
    const { unmount } = setup({ route: `/reports/${slug}/h1` });
    expect(screen.getByTestId(`page-${name}`)).toBeInTheDocument();
    unmount();
    vi.stubEnv("MODE", "production");
    setup({ route: `/reports/${slug}/h1` });
    expect(screen.queryByTestId(`page-${name}`)).not.toBeInTheDocument();
  });

  it("register routes are missing in development (operator-precedence bug in the route guard)", () => {
    // `MODE === "development" || (MODE === "qa" && <routes/>)` evaluates to `true` in development,
    // so these routes are NOT mounted there; pinned as current behaviour.
    vi.stubEnv("MODE", "development");
    setup({ route: "/reports/occupancy-register/h1" });
    expect(screen.queryByTestId("page-OccupancyRegister")).not.toBeInTheDocument();
  });

  it("hands the hostel id state to pages that need it", () => {
    setup({ route: "/tenant/h1" });
    expect(captured.UserLists.allPageHostel_Id).toBe("h1");
    act(() => captured.UserLists.setAllPageHostel_Id("h2"));
    expect(captured.UserLists.allPageHostel_Id).toBe("h2");
  });

  it("passes the hostel id to the other hostel-aware pages", () => {
    setup({ route: "/asset/h1" });
    expect(captured.Assets.allPageHostel_Id).toBe("h1");
    goto("/invoice/h1");
    expect(captured.Invoices.allPageHostel_Id).toBe("h1");
    goto("/compliance/h1");
    expect(captured.Compliances.allPageHostel_Id).toBe("h1");
    goto("/reports/h1");
    expect(captured.Report.allPageHostel_Id).toBe("h1");
    goto("/electricity/h1");
    expect(captured.EbHostel.allPageHostel_Id).toBe("h1");
  });

  it("Paying Guest page can switch to the settings layout", () => {
    setup({ route: "/paying-guest/h1" });
    act(() => captured.PgLists.displaysettings());
    expect(localStorage.getItem("currentPage")).toBe("settingNewDesign");
    expect(screen.queryByTestId("page-PgLists")).not.toBeInTheDocument();
    expect(screen.queryByTestId("sidebar-home-link")).not.toBeInTheDocument();
  });

  it("keeps the last matched path in localStorage", () => {
    setup({ route: "/tenant/h1", lastPage: null });
    goto("/asset/h1");
    expect(localStorage.getItem("lastPage")).toBe("/asset/h1");
    goto("/graph");
    // unmapped paths never overwrite lastPage
    expect(localStorage.getItem("lastPage")).toBe("/asset/h1");
  });
});

describe("Sidebar - settings layout and nested routes", () => {
  const SETTINGS = [
    ["general", "SettingGeneral"],
    ["manage-pg", "SettingManage"],
    ["manage-pg-new", "ManagePg"],
    ["security", "SettingSecurity"],
    ["subscription", "SettingSubscription"],
    ["allplans", "AllPlans"],
    ["integration", "SettingIntergration"],
    ["electricity", "SettingsElectricityNew"],
    ["electricity-rule", "ElectricityRule"],
    ["billing-rule", "BillingRule"],
    ["long-stay-recurring", "LongStayRecurringModal"],
    ["notifications", "SettingsNotifications"],
    ["invoice", "SettingInvoice"],
    ["bill-templates", "BillTemplates"],
    ["expenses", "SettingExpenses"],
    ["vendor-category", "VendorCategory"],
    ["complaints", "SettingCompliance"],
    ["amenities", "SettingAmenities"],
    ["user", "SettingNewUser"],
    ["role", "SettingNewRole"],
    ["agreement", "SettingAgreement"],
    ["add-template", "AddTemplate"],
    ["tenant-app-controls", "TenantAppControls"],
  ];

  it("/settings/:hostelId swaps the shell for the settings layout and redirects to general", () => {
    setup({ route: "/settings/h1", loggedIn: true });
    expect(screen.getByTestId("page-SettingAllPages")).toBeInTheDocument();
    expect(probe()).toBe("/settings/h1/general");
    expect(screen.getByTestId("page-SettingGeneral")).toBeInTheDocument();
    expect(screen.queryByTestId("sidebar-home-link")).not.toBeInTheDocument();
  });

  it.each(SETTINGS)("/settings/h1/%s renders %s", (slug, name) => {
    setup({ route: "/settings/h1", loggedIn: true });
    goto(`/settings/h1/${slug}`);
    expect(screen.getByTestId(`page-${name}`)).toBeInTheDocument();
  });

  it("settings routes work without a hostel segment once the settings layout is active", () => {
    setup({ route: "/settings/h1", loggedIn: true });
    goto("/settings/role");
    expect(screen.getByTestId("page-SettingNewRole")).toBeInTheDocument();
  });

  it("deep-linking straight to a nested settings url does not enter the settings layout", () => {
    // pageMap only knows /settings/:hostelId, so currentPage stays "dashboard" here.
    setup({ route: "/settings/h1/general" });
    expect(screen.queryByTestId("page-SettingAllPages")).not.toBeInTheDocument();
    expect(screen.getByTestId("sidebar-home-link")).toBeInTheDocument();
  });

  it("passes the shell state to the settings page", () => {
    setup({ route: "/settings/h1", loggedIn: true });
    expect(captured.SettingAllPages.allPageHostel_Id).toBe("h1");
    expect(captured.SettingAllPages.payingGuestName).toBe("Sunrise PG");
    expect(captured.SettingAllPages.settignspgshow).toBe(false);
    expect(captured.SettingAllPages.isVisibleSidebar).toBe(false);
  });

  it("setAllPageHostel_Id from settings updates the shell and the store", () => {
    const { store } = setup({ route: "/settings/h1", loggedIn: true });
    act(() => captured.SettingAllPages.setAllPageHostel_Id("h2"));
    expect(captured.SettingAllPages.allPageHostel_Id).toBe("h2");
    expect(store.dispatched).toContainEqual({ type: "STORE_HOSTEL_DATA", payload: "h2" });
  });

  it("the invoice settings page can toggle isVisibleSidebar through handleFormPage", () => {
    setup({ route: "/settings/h1", loggedIn: true });
    goto("/settings/h1/invoice");
    act(() => captured.SettingInvoice.handleFormPage(true));
    expect(captured.SettingAllPages.isVisibleSidebar).toBe(true);
    act(() => captured.SettingInvoice.handleFormPage(false));
    expect(captured.SettingAllPages.isVisibleSidebar).toBe(false);
  });

  it("onhandleShowsettingsPG navigates to settings, shows PG settings and dispatches MANAGE_PG", () => {
    const { store } = setup({ route: "/settings/h1", loggedIn: true });
    goto("/settings/h1/role");
    act(() => captured.SettingAllPages.onhandleShowsettingsPG("manage-pg"));
    // navigates to /settings/h1, then the index route redirects to general
    expect(probe()).toBe("/settings/h1/general");
    expect(captured.SettingAllPages.settignspgshow).toBe(true);
    expect(localStorage.getItem("currentPage")).toBe("settingNewDesign");
    expect(of(store, "MANAGE_PG")).toHaveLength(1);
  });

  it("onhandleShowsettingsPG navigates to plain /settings when no hostel is selected", () => {
    setup({ route: "/dashboard", hostels: [] });
    fireEvent.click(screen.getByTestId("sidebar-settings-link"));
    goto("/settings/role");
    act(() => captured.SettingAllPages.onhandleShowsettingsPG());
    expect(probe()).toBe("/settings/general");
  });
});

describe("Sidebar - menu entries and active highlighting", () => {
  it("links every entry under the selected hostel", () => {
    setup();
    expect(screen.getByTestId("sidebar-home-link")).toHaveAttribute("href", "/dashboard/h1");
    expect(screen.getByTestId("sidebar-banking-link")).toHaveAttribute("href", "/banking/h1");
    expect(screen.getByTestId("sidebar-electricity-link")).toHaveAttribute("href", "/electricity/h1");
    expect(screen.getByTestId("sidebar-expenses-link")).toHaveAttribute("href", "/expense/h1");
    expect(screen.getByTestId("sidebar-reports-link")).toHaveAttribute("href", "/reports/h1");
    expect(screen.getByTestId("sidebar-settings-link")).toHaveAttribute("href", "/settings/h1");
    expect(screen.getByTestId("sidebar-page-click-setting-new-design-link")).toHaveAttribute("href", "/settings/h1");
  });

  it("links without a hostel suffix when no hostel exists", () => {
    setup({ hostels: [] });
    expect(screen.getByTestId("sidebar-home-link")).toHaveAttribute("href", "/dashboard");
    expect(screen.getByTestId("sidebar-banking-link")).toHaveAttribute("href", "/banking");
    expect(screen.getByTestId("sidebar-settings-link")).toHaveAttribute("href", "/settings");
  });

  it("shows all group headers and top-level items", () => {
    setup();
    ["Home", "Manage", "Banking", "Billing & Payments", "Electricity", "Service Desk", "Expenses", "Reports", "Settings"].forEach(
      (t) => expect(screen.getByText(t)).toBeInTheDocument(),
    );
  });

  it("highlights the active top-level entry", () => {
    setup({ route: "/banking/h1" });
    expect(isActive("sidebar-banking-link")).toBe(true);
    expect(isActive("sidebar-home-link")).toBe(false);
    expect(isActive("sidebar-reports-link")).toBe(false);
  });

  it("highlights Home on the dashboard", () => {
    setup({ route: "/dashboard/h1" });
    expect(isActive("sidebar-home-link")).toBe(true);
  });

  it("highlights only the entry that matches the url", () => {
    setup({ route: "/electricity/h1" });
    expect(isActive("sidebar-electricity-link")).toBe(true);
    expect(isActive("sidebar-banking-link")).toBe(false);
  });

  it.each([
    ["/paying-guest/h1", "manage", "sidebar-paying-guest-link"],
    ["/tenant/h1", "manage", "sidebar-tenant-link"],
    ["/asset/h1", "manage", "sidebar-assets-link"],
    ["/vendor/h1", "manage", "sidebar-vendor-link"],
    ["/invoice/h1", "billing", "sidebar-bills-link"],
    ["/retainer-invoice/h1", "billing", "sidebar-retainer-invoice-link"],
    ["/recurring/h1", "billing", "sidebar-recurring-bills-link"],
    ["/receipts/h1", "billing", "sidebar-receipts-link"],
  ])("%s opens the %s group with %s highlighted", (route, group, link) => {
    setup({ route });
    const btn = screen.getByTestId(group === "manage" ? "sidebar-manage-btn" : "sidebar-billing-payments-btn");
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(isActive(link)).toBe(true);
  });

  it("opens manage on tenant checkout details but does not highlight Tenant", () => {
    setup({ route: "/tenant/checkout/details/t1" });
    expect(screen.getByTestId("sidebar-manage-btn")).toHaveAttribute("aria-expanded", "true");
    expect(isActive("sidebar-tenant-link")).toBe(false);
  });

  it("opens the manage group in localStorage when the page is a manage page", () => {
    setup({ route: "/vendor/h1" });
    expect(localStorage.getItem("manageOpen")).toBe("true");
  });

  it("keeps the groups closed on the dashboard", () => {
    setup({ route: "/dashboard/h1" });
    expect(screen.getByTestId("sidebar-manage-btn")).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("sidebar-service-desk-btn")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("sidebar-tenant-link")).not.toBeInTheDocument();
  });

  it("closes the manage group on tenant details (tenant-details is not in the open list) but highlights Tenant when reopened", () => {
    setup({ route: "/tenant/details/t1" });
    const manage = screen.getByTestId("sidebar-manage-btn");
    expect(manage).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(manage);
    expect(isActive("sidebar-tenant-link")).toBe(true);
  });

  it("closes billing on invoice details (invoice-details is not a billing page)", () => {
    setup({ route: "/invoice/details/i1" });
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "false");
  });

  it("billing highlights Retainer Invoice for the legacy /booking page", () => {
    // /booking/:hostelId maps to currentPage "booking" which keeps billing open and lights the retainer link,
    // yet no /booking route exists.
    setup({ route: "/booking/h1" });
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "true");
    expect(isActive("sidebar-retainer-invoice-link")).toBe(true);
    expect(document.querySelector("main").children).toHaveLength(0);
  });

  it("the highlighting also works while the manage group is closed for other pages", () => {
    setup({ route: "/receipts/details/r1" });
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "true");
    expect(isActive("sidebar-receipts-link")).toBe(true);
  });
});

describe("Sidebar - group toggles", () => {
  it("toggles Manage and writes localStorage", () => {
    setup();
    const btn = screen.getByTestId("sidebar-manage-btn");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(localStorage.getItem("manageOpen")).toBe("true");
    expect(screen.getByTestId("sidebar-paying-guest-link")).toBeInTheDocument();
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(localStorage.getItem("manageOpen")).toBe("false");
    expect(screen.queryByTestId("sidebar-paying-guest-link")).not.toBeInTheDocument();
  });

  it("opening Billing closes Manage and vice versa", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-manage-btn"));
    fireEvent.click(screen.getByTestId("sidebar-billing-payments-btn"));
    expect(screen.getByTestId("sidebar-manage-btn")).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("sidebar-bills-link")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("sidebar-manage-btn"));
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "false");
  });

  it("toggling Billing off collapses it", () => {
    setup({ route: "/invoice/h1" });
    fireEvent.click(screen.getByTestId("sidebar-billing-payments-btn"));
    expect(screen.queryByTestId("sidebar-bills-link")).not.toBeInTheDocument();
  });

  it("Service Desk opens its menu and closes Manage but not Billing", () => {
    setup({ route: "/tenant/h1" });
    fireEvent.click(screen.getByTestId("sidebar-service-desk-btn"));
    expect(screen.getByTestId("sidebar-service-desk-btn")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("sidebar-compliants-link")).toHaveAttribute("href", "/compliance/h1");
    expect(screen.getByTestId("sidebar-manage-btn")).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByTestId("sidebar-service-desk-btn"));
    expect(screen.queryByTestId("sidebar-compliants-link")).not.toBeInTheDocument();
  });

  it("Service Desk leaves an open Billing group alone", () => {
    setup({ route: "/invoice/h1" });
    fireEvent.click(screen.getByTestId("sidebar-service-desk-btn"));
    expect(screen.getByTestId("sidebar-billing-payments-btn")).toHaveAttribute("aria-expanded", "true");
  });

  it("hides the Requests entry outside development", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-service-desk-btn"));
    expect(screen.queryByTestId("sidebar-requests-link")).not.toBeInTheDocument();
  });

  it("shows the Requests entry in development and highlights it", () => {
    vi.stubEnv("MODE", "development");
    setup({ route: "/requests/h1" });
    fireEvent.click(screen.getByTestId("sidebar-service-desk-btn"));
    expect(screen.getByTestId("sidebar-requests-link")).toHaveAttribute("href", "/requests/h1");
    expect(isActive("sidebar-requests-link")).toBe(true);
  });

  it("the tablet rail widens while a group is expanded and collapses after navigating", () => {
    setup();
    expect(leftAside().className).toContain("md:w-20");
    fireEvent.click(screen.getByTestId("sidebar-manage-btn"));
    expect(leftAside().className).toContain("md:w-64");
    fireEvent.click(screen.getByTestId("sidebar-tenant-link"));
    expect(leftAside().className).toContain("md:w-20");
  });

  it("the Billing toggle also widens the rail", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-billing-payments-btn"));
    expect(leftAside().className).toContain("md:w-64");
    fireEvent.click(screen.getByTestId("sidebar-billing-payments-btn"));
    expect(leftAside().className).toContain("md:w-20");
  });
});

describe("Sidebar - menu clicks", () => {
  const openers = {
    manage: "sidebar-manage-btn",
    billing: "sidebar-billing-payments-btn",
    desk: "sidebar-service-desk-btn",
  };

  it.each([
    [null, "sidebar-home-link", "/dashboard/h1", "dashboard"],
    [null, "sidebar-banking-link", "/banking/h1", "banking"],
    [null, "sidebar-electricity-link", "/electricity/h1", "eb"],
    [null, "sidebar-expenses-link", "/expense/h1", "expenses"],
    [null, "sidebar-reports-link", "/reports/h1", "reports"],
    ["manage", "sidebar-paying-guest-link", "/paying-guest/h1", "pg-list"],
    ["manage", "sidebar-tenant-link", "/tenant/h1", "user-list"],
    ["manage", "sidebar-assets-link", "/asset/h1", "asset"],
    ["manage", "sidebar-vendor-link", "/vendor/h1", "vendor"],
    ["billing", "sidebar-bills-link", "/invoice/h1", "invoice"],
    ["billing", "sidebar-retainer-invoice-link", "/retainer-invoice/h1", "retainer-invoice"],
    ["billing", "sidebar-recurring-bills-link", "/recurring/h1", "recurring"],
    ["billing", "sidebar-receipts-link", "/receipts/h1", "receipts"],
    ["desk", "sidebar-compliants-link", "/compliance/h1", "compliance"],
  ])("opener %s then %s navigates to %s", (group, link, path, page) => {
    const { store } = setup({ route: "/graph", lastPage: "/graph" });
    if (group) fireEvent.click(screen.getByTestId(openers[group]));
    fireEvent.click(screen.getByTestId(link));
    expect(probe()).toBe(path);
    expect(localStorage.getItem("currentPage")).toBe(page);
    expect(store.dispatched).toContainEqual({ type: "SET_CHECKOUT_PROFILE", payload: true });
  });

  it("clicking a menu entry in development Requests navigates", () => {
    vi.stubEnv("MODE", "development");
    setup({ route: "/graph" });
    fireEvent.click(screen.getByTestId("sidebar-service-desk-btn"));
    fireEvent.click(screen.getByTestId("sidebar-requests-link"));
    expect(probe()).toBe("/requests/h1");
    expect(screen.getByTestId("page-Request")).toBeInTheDocument();
    expect(localStorage.getItem("currentPage")).toBe("requests");
  });

  it("both logos go to the dashboard", () => {
    const { store } = setup({ route: "/tenant/h1" });
    fireEvent.click(screen.getByTestId("sidebar-smartstay-img-2"));
    expect(localStorage.getItem("currentPage")).toBe("dashboard");
    fireEvent.click(screen.getByTestId("sidebar-smartstay-img"));
    expect(of(store, "SET_CHECKOUT_PROFILE")).toHaveLength(2);
    expect(screen.getByTestId("sidebar-manage-btn")).toBeInTheDocument();
  });
});

describe("Sidebar - settings entries", () => {
  it("the right panel settings icon enters the settings layout", () => {
    setup({ route: "/dashboard/h1" });
    fireEvent.click(screen.getByTestId("sidebar-page-click-setting-new-design-link"));
    expect(screen.getByTestId("page-SettingAllPages")).toBeInTheDocument();
    expect(probe()).toBe("/settings/h1/general");
    expect(captured.SettingAllPages.settignspgshow).toBe(false);
    expect(localStorage.getItem("currentPage")).toBe("settingNewDesign");
  });

  it("the mobile drawer settings entry enters the settings layout", () => {
    setup({ route: "/dashboard/h1" });
    fireEvent.click(screen.getByTestId("sidebar-settings-link"));
    expect(screen.getByTestId("page-SettingAllPages")).toBeInTheDocument();
  });

  it("settings without a hostel goes to plain /settings", () => {
    setup({ route: "/dashboard", hostels: [] });
    fireEvent.click(screen.getByTestId("sidebar-settings-link"));
    expect(probe()).toBe("/settings/general");
  });
});

describe("Sidebar - hostel card and switching", () => {
  it("shows the selected hostel name, location and initials", () => {
    setup();
    expect(screen.getAllByText("Sunrise PG").length).toBeGreaterThan(0);
    expect(screen.getByText("Chennai")).toBeInTheDocument();
    expect(screen.getByText("SP")).toBeInTheDocument();
    expect(screen.queryByTestId("sidebar-add-pg-link")).not.toBeInTheDocument();
  });

  it("shows the hostel image when it has one", () => {
    setup({ hostels: [{ ...HOSTELS[1] }] });
    expect(screen.getByAltText("Selected Profile")).toHaveAttribute("src", "http://img/h2.png");
  });

  it('treats a mainImage of "0" as no image', () => {
    setup({ hostels: [{ ...HOSTELS[0], mainImage: "0" }] });
    expect(screen.queryByAltText("Selected Profile")).not.toBeInTheDocument();
    expect(screen.getByText("SP")).toBeInTheDocument();
  });

  it("selects the first hostel by default and stores it", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "STORE_HOSTEL_DATA", payload: "h1" });
  });

  it("selects the hostel matching the cookie", () => {
    cookies.set("selected_hostelId", "h2", { path: "/" });
    setup({ hostels: [HOSTELS[1], HOSTELS[0]] });
    expect(screen.getByTestId("sidebar-home-link")).toHaveAttribute("href", "/dashboard/h2");
    expect(screen.getAllByText("Moon Stay").length).toBeGreaterThan(0);
  });

  it("falls back to the first hostel when the cookie matches nothing", () => {
    cookies.set("selected_hostelId", "zzz", { path: "/" });
    setup();
    expect(screen.getByTestId("sidebar-home-link")).toHaveAttribute("href", "/dashboard/h1");
  });

  it("picks the first list entry matching either the cookie or the store (list order wins)", () => {
    cookies.set("selected_hostelId", "h2", { path: "/" });
    setup({ slices: { login: { isLoggedIn: true, selectedHostel_Id: "h1" } }, route: "/dashboard/h1" });
    expect(screen.getByTestId("sidebar-home-link")).toHaveAttribute("href", "/dashboard/h1");
  });

  it("opens the dropdown and lists hostels", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-toggle-dropdown-action"));
    expect(screen.getByTestId("sidebar-hostel-id-action-1")).toBeInTheDocument();
    expect(screen.getByTestId("sidebar-hostel-id-action-2")).toBeInTheDocument();
    expect(screen.getByAltText("MS")).toHaveAttribute("src", "http://img/h2.png");
  });

  it("toggles the dropdown closed on a second click", () => {
    setup();
    const card = screen.getByTestId("sidebar-toggle-dropdown-action");
    fireEvent.click(card);
    fireEvent.click(card);
    expect(screen.queryByTestId("sidebar-search-hostel-input")).not.toBeInTheDocument();
  });

  it("filters hostels by name and keeps the dropdown open while typing", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-toggle-dropdown-action"));
    const input = screen.getByTestId("sidebar-search-hostel-input");
    fireEvent.click(input);
    fireEvent.change(input, { target: { value: "moon" } });
    expect(screen.queryByTestId("sidebar-hostel-id-action-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("sidebar-hostel-id-action-2")).toBeInTheDocument();
  });

  it("shows an empty message when no hostel matches", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-toggle-dropdown-action"));
    fireEvent.change(screen.getByTestId("sidebar-search-hostel-input"), { target: { value: "zzz" } });
    expect(screen.getByText("No hostel found")).toBeInTheDocument();
  });

  it("switches hostel: dispatches, stores name and cookie, closes dropdown, clears search", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("sidebar-toggle-dropdown-action"));
    fireEvent.change(screen.getByTestId("sidebar-search-hostel-input"), { target: { value: "moon" } });
    fireEvent.click(screen.getByTestId("sidebar-hostel-id-action-2"));
    expect(store.dispatched).toContainEqual({ type: "SAVE_RESPONSE_HOSTEL", payload: "h2" });
    expect(store.dispatched).toContainEqual({ type: "STORE_HOSTEL_DATA", payload: "h2" });
    expect(localStorage.getItem("selectedHostelName")).toBe("Moon Stay");
    expect(cookies.get("selected_hostelId")).toBe("h2");
    expect(screen.queryByTestId("sidebar-search-hostel-input")).not.toBeInTheDocument();
    expect(screen.getByAltText("Selected Profile")).toHaveAttribute("src", "http://img/h2.png");
    expect(screen.getByTestId("sidebar-home-link")).toHaveAttribute("href", "/dashboard/h2");
    fireEvent.click(screen.getByTestId("sidebar-toggle-dropdown-action"));
    expect(screen.getByTestId("sidebar-search-hostel-input")).toHaveValue("");
  });

  it("closes the dropdown when clicking outside but not inside", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-toggle-dropdown-action"));
    fireEvent.mouseDown(screen.getByTestId("sidebar-toggle-dropdown-action"));
    expect(screen.getByTestId("sidebar-search-hostel-input")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByTestId("sidebar-search-hostel-input")).not.toBeInTheDocument();
  });

  it("clears the stale delete flag and reloads hostels after a PG is deleted", () => {
    vi.useFakeTimers();
    const { store, patch } = setup();
    const before = of(store, "HOSTELLIST").length;
    patch("PgList", { deletePgSuccessStatusCode: 200 });
    expect(of(store, "HOSTELLIST")).toHaveLength(before + 1);
    expect(of(store, "CLEAR_DELETE_PG_STATUS_CODE")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(of(store, "CLEAR_DELETE_PG_STATUS_CODE")).toHaveLength(1);
  });

  it("copies the hostel list and clears its status after 500ms", () => {
    vi.useFakeTimers();
    const { store } = setup();
    expect(screen.getByTestId("sidebar-toggle-dropdown-action")).toBeInTheDocument();
    expect(of(store, "CLEAR_HOSTELLIST_STATUS_CODE")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(500));
    expect(of(store, "CLEAR_HOSTELLIST_STATUS_CODE")).toHaveLength(1);
  });

  it("shows the hostel card once the list arrives after mount", () => {
    const { patch } = setup({ hostels: [] });
    expect(screen.queryByTestId("sidebar-toggle-dropdown-action")).not.toBeInTheDocument();
    patch("UsersList", { hostelList: HOSTELS, hosteListStatusCode: 200 });
    expect(screen.getByTestId("sidebar-toggle-dropdown-action")).toBeInTheDocument();
    expect(screen.queryByTestId("sidebar-add-pg-link")).not.toBeInTheDocument();
  });

  it("tooltip on the hostel avatar only appears on tablet widths", () => {
    window.innerWidth = 1280;
    const { unmount } = setup();
    fireEvent.mouseOver(screen.getByText("SP"));
    expect(document.querySelector(".custom-tooltip")).toBeNull();
    unmount();

    window.innerWidth = 800;
    setup();
    fireEvent.mouseOver(screen.getByText("SP"));
    expect(document.querySelector(".custom-tooltip")).toHaveTextContent("Sunrise PG Chennai");
  });

  it("recomputes the tablet flag on window resize", () => {
    window.innerWidth = 1280;
    setup();
    act(() => {
      window.innerWidth = 800;
      window.dispatchEvent(new Event("resize"));
    });
    fireEvent.mouseOver(screen.getByText("SP"));
    expect(document.querySelector(".custom-tooltip")).not.toBeNull();
  });

  it("uses the image avatar tooltip too", () => {
    window.innerWidth = 800;
    setup({ hostels: [HOSTELS[1]] });
    fireEvent.mouseOver(screen.getByAltText("Selected Profile"));
    expect(document.querySelector(".custom-tooltip")).toHaveTextContent("Moon Stay Madurai");
  });
});

describe("Sidebar - Add PG link when there are no hostels", () => {
  it("is disabled for roles without access", () => {
    const { store } = setup({ hostels: [] });
    const link = screen.getByTestId("sidebar-add-pg-link");
    // to="#" resolves against the current location
    expect(link).toHaveAttribute("href", "/dashboard");
    expect(link.className).toContain("pointer-events-none");
    fireEvent.click(link);
    expect(of(store, "MANAGE_PG")).toHaveLength(0);
    expect(probe()).toBe("/dashboard");
  });

  it.each([1, 2])("is enabled for role id %i and opens PG settings", (roleId) => {
    const { store } = setup({
      hostels: [],
      slices: { createAccount: { accountList: { roleId } } },
    });
    const link = screen.getByTestId("sidebar-add-pg-link");
    expect(link).toHaveAttribute("href", "/settings");
    expect(link.className).toContain("cursor-pointer");
    fireEvent.click(link);
    expect(of(store, "MANAGE_PG")).toHaveLength(1);
    expect(localStorage.getItem("currentPage")).toBe("settingNewDesign");
    expect(screen.getByTestId("page-SettingAllPages")).toBeInTheDocument();
    expect(captured.SettingAllPages.settignspgshow).toBe(true);
  });

  it("is not enabled for other role ids", () => {
    setup({ hostels: [], slices: { createAccount: { accountList: { roleId: 3 } } } });
    expect(screen.getByTestId("sidebar-add-pg-link").className).toContain("opacity-50");
  });
});

describe("Sidebar - mobile drawer", () => {
  it("is closed initially and opens from the hamburger", () => {
    setup();
    expect(leftAside().className).toContain("-translate-x-full");
    expect(screen.getByTestId("sidebar-open-menu-btn")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByTestId("sidebar-is-sidebar-open-action")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("sidebar-open-menu-btn"));
    expect(leftAside().className).toContain("translate-x-0");
    expect(screen.getByTestId("sidebar-open-menu-btn")).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("sidebar-is-sidebar-open-action")).toBeInTheDocument();
  });

  it("closes from the backdrop", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-open-menu-btn"));
    fireEvent.click(screen.getByTestId("sidebar-is-sidebar-open-action"));
    expect(leftAside().className).toContain("-translate-x-full");
  });

  it("closes with Escape, but other keys do nothing", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-open-menu-btn"));
    fireEvent.keyDown(document, { key: "Enter" });
    expect(leftAside().className).toContain("translate-x-0");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(leftAside().className).toContain("-translate-x-full");
  });

  it("the close button closes the drawer and resets the current page to dashboard", () => {
    setup({ route: "/tenant/h1" });
    fireEvent.click(screen.getByTestId("sidebar-open-menu-btn"));
    fireEvent.click(screen.getByTestId("sidebar-close-menu-btn"));
    expect(leftAside().className).toContain("-translate-x-full");
    expect(localStorage.getItem("currentPage")).toBe("dashboard");
  });

  it("clicking a menu link closes the drawer", () => {
    setup({ route: "/dashboard/h1" });
    fireEvent.click(screen.getByTestId("sidebar-open-menu-btn"));
    fireEvent.click(screen.getByTestId("sidebar-banking-link"));
    expect(leftAside().className).toContain("-translate-x-full");
  });

  it("choosing a hostel closes the drawer", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-open-menu-btn"));
    fireEvent.click(screen.getByTestId("sidebar-toggle-dropdown-action"));
    fireEvent.click(screen.getByTestId("sidebar-hostel-id-action-2"));
    expect(leftAside().className).toContain("-translate-x-full");
  });

  it("the drawer settings link leaves the shell for the settings layout", () => {
    setup({ route: "/dashboard/h1" });
    fireEvent.click(screen.getByTestId("sidebar-open-menu-btn"));
    fireEvent.click(screen.getByTestId("sidebar-settings-link"));
    expect(screen.queryByTestId("sidebar-open-menu-btn")).not.toBeInTheDocument();
  });
});

describe("Sidebar - notifications", () => {
  it("shows no badge without unread notifications", () => {
    setup();
    expect(screen.queryByText("5")).not.toBeInTheDocument();
  });

  it("shows the unread count on both the mobile bar and the side panel", () => {
    setup({ slices: { UsersList: { hotelDetailsinPg: { unreadNotificationCount: 5 } } } });
    expect(screen.getAllByText("5")).toHaveLength(2);
  });

  it("does not show a badge for a zero count", () => {
    setup({ slices: { UsersList: { hotelDetailsinPg: { unreadNotificationCount: 0 } } } });
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it.each(["sidebar-notifications-btn", "sidebar-show-notification-action"])("%s opens the notification form and it can be closed", (id) => {
    setup();
    expect(screen.queryByTestId("page-NotificationForm")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId(id));
    expect(screen.getByTestId("page-NotificationForm")).toBeInTheDocument();
    expect(captured.NotificationForm.show).toBe(true);
    act(() => captured.NotificationForm.handleClose());
    expect(screen.queryByTestId("page-NotificationForm")).not.toBeInTheDocument();
  });

  it("change-bed from a notification closes it and opens the change bed modal", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-show-notification-action"));
    act(() => captured.NotificationForm.handleShowChangeBed());
    expect(screen.queryByTestId("page-NotificationForm")).not.toBeInTheDocument();
    expect(screen.getByTestId("page-ChangeBedTenantWay")).toBeInTheDocument();
    expect(captured.ChangeBedTenantWay.customerReassign).toBe(true);
    act(() => captured.ChangeBedTenantWay.setCustomerReAssign(false));
    expect(screen.queryByTestId("page-ChangeBedTenantWay")).not.toBeInTheDocument();
  });

  it("move-to-notice from a notification opens the checkout modal with the tenant data", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-notifications-btn"));
    const data = { id: 9, name: "Tenant" };
    act(() => captured.NotificationForm.handleMoveToNotice(data));
    expect(screen.queryByTestId("page-NotificationForm")).not.toBeInTheDocument();
    expect(captured.MoveToNoticePGAndTenant.customerCheckoutpage).toBe(true);
    expect(captured.MoveToNoticePGAndTenant.bedData).toEqual(data);
    act(() => captured.MoveToNoticePGAndTenant.setCustomerCheckoutpage(false));
    expect(screen.queryByTestId("page-MoveToNoticePGAndTenant")).not.toBeInTheDocument();
  });

  it("hovering the bell and the settings icon does not break the panel", () => {
    setup();
    const bell = screen.getByTestId("sidebar-show-notification-action");
    fireEvent.mouseEnter(bell);
    fireEvent.mouseLeave(bell);
    const settings = screen.getByTestId("sidebar-page-click-setting-new-design-link");
    fireEvent.mouseEnter(settings);
    fireEvent.mouseLeave(settings);
    expect(bell).toBeInTheDocument();
  });
});

describe("Sidebar - profile area", () => {
  const account = {
    initial: "JD",
    firstName: "John",
    lastName: "Doe",
    roleName: "Admin",
    mailId: "j@x.com",
    mobileNo: "98",
    userId: 4,
    two_step_verification_status: false,
    profilePic: "http://img/me.png",
  };
  const withAccount = (extra = {}) => ({ createAccount: { accountList: { ...account, ...extra } } });

  it("shows the profile picture on both bars when present", () => {
    setup({ slices: withAccount() });
    expect(screen.getAllByAltText("profile-image")).toHaveLength(2);
    expect(screen.getAllByAltText("profile-image")[0]).toHaveAttribute("src", "http://img/me.png");
  });

  it.each([null, "null", "undefined", "", 0, "0"])("falls back to initials for profilePic %p", (pic) => {
    setup({ slices: withAccount({ profilePic: pic }) });
    expect(screen.queryByAltText("profile-image")).not.toBeInTheDocument();
    expect(screen.getAllByText("JD").length).toBeGreaterThanOrEqual(2);
  });

  it("falls back to an empty initial when the account has none", () => {
    setup();
    expect(screen.queryByAltText("profile-image")).not.toBeInTheDocument();
  });

  it.each(["sidebar-show-profile-card-action", "sidebar-profile-btn"])("%s toggles the profile card", (id) => {
    setup({ slices: withAccount() });
    expect(screen.queryByTestId("sidebar-profile-logout-action")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId(id));
    expect(screen.getByText("j@x.com")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(document.querySelector(".offcanvas.show")).not.toBeNull();
    fireEvent.click(screen.getByTestId(id));
    // the toggle flips the flag back to closed (the Offcanvas then animates out)
    expect(screen.getByTestId("sidebar-profile-logout-action")).toBeInTheDocument();
  });

  it("the profile card shows the shell's hostel name and the hostel count hint", () => {
    setup({ slices: withAccount() });
    fireEvent.click(screen.getByTestId("sidebar-show-profile-card-action"));
    expect(screen.getAllByText("Sunrise PG").length).toBeGreaterThan(1);
    expect(screen.queryByText(/more/)).not.toBeInTheDocument();
  });

  it("mousedown outside does not close the profile card (stale click-outside closure)", () => {
    // handleProfileClickOutside is registered once with showProfileCard === false captured,
    // so it can never close the card; pinned as current behaviour.
    setup({ slices: withAccount() });
    fireEvent.click(screen.getByTestId("sidebar-show-profile-card-action"));
    fireEvent.mouseDown(document.body);
    expect(screen.getByTestId("sidebar-profile-logout-action")).toBeInTheDocument();
  });

  it("the card's close icon closes it", () => {
    setup({ slices: withAccount() });
    fireEvent.click(screen.getByTestId("sidebar-show-profile-card-action"));
    fireEvent.click(screen.getByTestId("sidebar-profile-show-profile-card-action"));
    expect(document.querySelector(".offcanvas.show")).toBeNull();
  });

  it("View Profile opens the settings layout for the hostel", () => {
    const { store } = setup({ slices: withAccount() });
    fireEvent.click(screen.getByTestId("sidebar-show-profile-card-action"));
    fireEvent.click(screen.getByTestId("sidebar-profile-view-profile-manage-your-action"));
    expect(store.dispatched).toContainEqual({ type: "SET_CHECKOUT_PROFILE", payload: true });
    expect(probe()).toBe("/settings/h1/general");
    expect(screen.getByTestId("page-SettingAllPages")).toBeInTheDocument();
    expect(captured.SettingAllPages.settignspgshow).toBe(false);
  });

  it("View Profile without a hostel navigates to plain /settings", () => {
    setup({ hostels: [], slices: withAccount() });
    fireEvent.click(screen.getByTestId("sidebar-show-profile-card-action"));
    fireEvent.click(screen.getByTestId("sidebar-profile-view-profile-manage-your-action"));
    expect(probe()).toBe("/settings/general");
  });

  it("Logout from the profile card opens the logout dialog, which can be closed", () => {
    setup({ slices: withAccount() });
    expect(screen.queryByTestId("page-Logout")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("sidebar-show-profile-card-action"));
    fireEvent.click(screen.getByTestId("sidebar-profile-logout-action"));
    expect(screen.getByTestId("page-Logout")).toBeInTheDocument();
    expect(captured.Logout.show).toBe(true);
    act(() => captured.Logout.handleClose());
    expect(screen.queryByTestId("page-Logout")).not.toBeInTheDocument();
  });
});

describe("Sidebar - quick actions", () => {
  it.each(["sidebar-quick-actions-btn", "sidebar-show-menu-modal-btn"])("%s opens the quick action drawer", (id) => {
    setup();
    expect(screen.queryByTestId("sidebar-quick-actions-action-0")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId(id));
    expect(screen.getByTestId("sidebar-quick-actions-action-0")).toBeInTheDocument();
  });

  it("choosing an action navigates under the hostel with the form flag and closes the drawer", () => {
    setup({ route: "/graph", loggedIn: true });
    fireEvent.click(screen.getByTestId("sidebar-show-menu-modal-btn"));
    fireEvent.click(screen.getByText("Asset"));
    expect(probe()).toBe("/asset/h1");
    expect(JSON.parse(screen.getByTestId("probe").getAttribute("data-state")).isAssetForm).toBe(true);
    expect(screen.getByTestId("page-Assets")).toBeInTheDocument();
    expect(document.querySelector(".offcanvas.show")).toBeNull();
  });

  it("the cross closes the drawer", () => {
    setup();
    fireEvent.click(screen.getByTestId("sidebar-quick-actions-btn"));
    fireEvent.click(screen.getByTestId("sidebar-quick-actions-show-menu-modal-action"));
    expect(document.querySelector(".offcanvas.show")).toBeNull();
  });
});

describe("Sidebar - account details effects", () => {
  const decrypt = (key) => CryptoJS.AES.decrypt(localStorage.getItem(key), "abcd").toString(CryptoJS.enc.Utf8);
  const account = {
    userId: 42,
    mobileNo: 9876543210,
    mailId: "a@b.com",
    two_step_verification_status: true,
    firstName: "Ann",
    profilePic: "http://img/ann.png",
  };

  it("stores encrypted login info with login=false when 2FA is enabled", () => {
    vi.useFakeTimers();
    const { store } = setup({ slices: { createAccount: { accountList: account, statusCodeForAccountList: 200 } } });
    expect(decrypt("loginId")).toBe("42");
    expect(decrypt("phoneId")).toBe("9876543210");
    expect(decrypt("emilidd")).toBe("a@b.com");
    expect(decrypt("IsEnable")).toBe("true");
    expect(JSON.parse(decrypt("login"))).toBe(false);
    expect(of(store, "CLEAR_ACCOUNT_STATUS_CODE")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(100));
    expect(of(store, "CLEAR_ACCOUNT_STATUS_CODE")).toHaveLength(1);
  });

  it("stores login=true when 2FA is disabled", () => {
    setup({ slices: { createAccount: { accountList: { ...account, two_step_verification_status: false }, statusCodeForAccountList: 200 } } });
    expect(decrypt("IsEnable")).toBe("false");
    expect(JSON.parse(decrypt("login"))).toBe(true);
  });

  it("stores nothing when the status code is not 200", () => {
    setup({ slices: { createAccount: { accountList: account, statusCodeForAccountList: 500 } } });
    expect(localStorage.getItem("loginId")).toBeNull();
  });

  it("reacts when the status code arrives later and shows the profile picture", () => {
    const { patch } = setup();
    patch("createAccount", { accountList: account, statusCodeForAccountList: 200 });
    expect(decrypt("loginId")).toBe("42");
    expect(screen.getAllByAltText("profile-image")).toHaveLength(2);
  });
});

describe("Sidebar - logout status", () => {
  it("clears local data and dispatches LOG_OUT / RESET_ALL on a successful logout", () => {
    vi.useFakeTimers();
    cookies.set("selected_hostelId", "h1", { path: "/" });
    cookies.set("token", "t", { path: "/" });
    cookies.set("v2-token", "v", { path: "/" });
    localStorage.setItem("currentPage", "x");
    const { store, patch } = setup();
    patch("login", { logoutAdminStatusCode: 200 });
    expect(of(store, "LOG_OUT")).toHaveLength(1);
    expect(of(store, "RESET_ALL")).toHaveLength(1);
    expect(JSON.parse(CryptoJS.AES.decrypt(localStorage.getItem("login"), "abcd").toString(CryptoJS.enc.Utf8))).toBe(false);
    expect(cookies.get("selected_hostelId")).toBeUndefined();
    expect(cookies.get("token")).toBeUndefined();
    expect(cookies.get("v2-token")).toBeUndefined();
    ["loginId", "phoneId", "emilidd", "selectedHostelName"].forEach((k) => expect(localStorage.getItem(k)).toBe(""));
    expect(localStorage.getItem("lastPage")).toBeNull();
    expect(localStorage.getItem("currentPage")).toBeNull();
    expect(of(store, "REMOVE_LOGOUT_ADMIN")).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1000));
    expect(of(store, "REMOVE_LOGOUT_ADMIN")).toHaveLength(1);
  });

  it("ignores other logout status codes", () => {
    const { store, patch } = setup();
    patch("login", { logoutAdminStatusCode: 500 });
    expect(of(store, "LOG_OUT")).toHaveLength(0);
  });
});
