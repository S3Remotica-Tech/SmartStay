/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, beforeAll } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";

const navigateMock = vi.fn();
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("react-toastify", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
  ToastContainer: () => null,
}));

vi.mock("react-select", () => ({
  default: ({ options = [], value, onChange, isDisabled }) => (
    <select
      disabled={isDisabled}
      value={value?.value || ""}
      onChange={(e) => onChange(options.find((o) => o.value === e.target.value))}
    >
      <option value="">-</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

const { stub } = vi.hoisted(() => ({
  stub: (name) => () => <div data-testid={`${name}-stub`} />,
}));

vi.mock("../../../Pages/CustomerFile/ChangeBedTenantWay", () => ({ default: stub("change-bed") }));
vi.mock("../../../Pages/CustomerFile/UserlistCheckout", () => ({ default: stub("checkout-tab") }));
vi.mock("../../../Pages/CustomerFile/UserlistWalkin", () => ({ default: stub("walkin-tab") }));
vi.mock("../../../Pages/CustomerFile/UserListCheckoutForm", () => ({ default: () => null }));
vi.mock("../../../Pages/CustomerFile/UserlistWalkinForm", () => ({ default: () => null }));
vi.mock("../../../Pages/CustomerFile/MoveToNoticePGAndTenant", () => ({ default: stub("move-to-notice") }));
vi.mock("../../../Pages/CustomerFile/DueCustomerConfirmCheckout", () => ({ default: stub("due-checkout") }));
vi.mock("../../../Pages/PayingGuestFile/AddCustomerPG", () => ({ default: stub("add-customer") }));
vi.mock("../../../Pages/CustomerFile/MakeAsInactive", () => ({ default: stub("make-inactive") }));
vi.mock("../../../Pages/CustomerFile/BackToCheckIn", () => ({ default: stub("back-to-checkin") }));
vi.mock("../../../Pages/CustomerFile/BookingToCheckin", () => ({ default: stub("booking-to-checkin") }));
vi.mock("../../../Pages/CustomerFile/TenantListFilter", () => ({ default: stub("tenant-filter") }));
vi.mock("../../../Pages/CustomerFile/DeleteDraftTenant", () => ({
  default: ({ deleteTenantId }) => <div data-testid="delete-draft-stub">{String(deleteTenantId)}</div>,
}));
vi.mock("../../../Pages/PayingGuestFile/AddTenant", () => ({
  default: ({ bookingOnly, alreadySaveDraftTenantDetails, onTenantCreated }) => (
    <div
      data-testid="add-tenant-stub"
      data-booking-only={String(bookingOnly)}
      data-draft-id={alreadySaveDraftTenantDetails?.apiCall?.customerId || ""}
    >
      <button data-testid="stub-tenant-created" onClick={() => onTenantCreated("c1")}>
        created
      </button>
    </div>
  ),
}));
vi.mock("../../../Components/ApiPagination", () => ({
  default: ({ onPageChange, onSizeChange, totalRecords }) => (
    <div data-testid="pagination-stub">
      <span>{totalRecords} records</span>
      <button data-testid="stub-page-2" onClick={() => onPageChange(2)}>
        p2
      </button>
      <button data-testid="stub-size-20" onClick={() => onSizeChange(20)}>
        s20
      </button>
    </div>
  ),
}));

// react-bootstrap / dnd-kit read window.matchMedia, which jsdom lacks.
beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
});

import UserList from "../../../Pages/CustomerFile/UserList";
import { renderWithStore } from "../../testUtils";

const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

const permissions = (overrides = {}) => ({
  rolesPermissionDetails: ["Customers", "Walk in", "Checkout", "Booking"].map((moduleName) => ({
    moduleName,
    ...ALL,
    ...(overrides[moduleName] || {}),
  })),
});

const columnList = [
  { fieldName: "Full Name", selected: true },
  { fieldName: "Status", selected: true },
  { fieldName: "Mobile No", selected: true },
];

const row = (name, status, mobile, customerId) => [name, status, mobile, { customerId, status }];

const usersResponse = (extra = {}) => ({
  tableHeaders: ["Full Name", "Status", "Mobile No"],
  columnList,
  tenants: [
    row("Alice Active", "Checked In", "9000000001", "c1"),
    row("Bob Booked", "Booked", "9000000002", "c2"),
    row("Carl Notice", "Notice Period", "9000000003", "c3"),
    row("Dina Settled", "Settlement Generated", "9000000004", "c4"),
    row("Eve Draft", "Draft", "9000000005", "c5"),
  ],
  currentPage: 1,
  totalPages: 3,
  totalCustomers: 47,
  tenantSummary: {
    totalTenantsCount: 111,
    checkedInCounts: 222,
    bookedCounts: 333,
    noticePeriodCounts: 444,
    settlementGenerated: 555,
    vacatedCount: 666,
  },
  filterOptions: {
    status: [
      { name: "Booked", type: "BOOKED" },
      { name: "Active", type: "CHECK_IN" },
    ],
    periods: [{ name: "This Month", type: "THIS_MONTH" }],
  },
  ...extra,
});

const setup = ({ users, perms, usersList = {}, hostel = "h1", route = "/" } = {}) =>
  renderWithStore(<UserList id="x" />, {
    route,
    preloadedState: {
      login: { selectedHostel_Id: hostel },
      AssetList: { getPermissionRoleList: perms || permissions() },
      UsersList: {
        hotelDetailsinPg: { isSubscriptionActive: true },
        Users: users === undefined ? usersResponse() : users,
        ...usersList,
      },
      InvoiceList: { ManualInvoiceNUmber: {} },
      Booking: {},
      createAccount: {},
    },
  });

const userListCalls = (store) => store.dispatched.filter((a) => a.type === "USERLIST");

const openRowMenu = (id) => fireEvent.click(screen.getByTestId(`user-list-action-3-${id}`));

beforeEach(() => {
  navigateMock.mockClear();
});

describe("UserList - mount and states", () => {
  it("requests the first page of tenants for the selected hostel on mount", () => {
    const { store } = setup();
    expect(userListCalls(store)[0].payload).toEqual({
      hostel_id: "h1",
      name: "",
      type: [],
      page: 1,
      size: 10,
      period: "",
      sharingType: "",
      sharingTypeLabel: "",
    });
    expect(store.dispatched.some((a) => a.type === "AMENITESNAMES")).toBe(true);
  });

  it("does not request tenants without a selected hostel", () => {
    const { store } = setup({ hostel: "" });
    expect(userListCalls(store)).toHaveLength(0);
  });

  it("shows a spinner while no tenant response has arrived", () => {
    const { container } = setup({ users: null });
    expect(container.querySelector(".animate-spin")).not.toBeNull();
  });

  it("shows the empty state when the response has no tenants", () => {
    const { container } = setup({ users: { tenants: [], tableHeaders: [], columnList: [] } });
    expect(screen.getByText("No Data Found !")).toBeInTheDocument();
    expect(screen.getByText("No Tenants found yet")).toBeInTheDocument();
    expect(container.querySelector(".animate-spin")).toBeNull();
    expect(screen.queryByTestId("pagination-stub")).not.toBeInTheDocument();
  });

  it("shows permission denied without Customers read access", () => {
    setup({ perms: permissions({ Customers: { canRead: false } }) });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.getByTestId("user-list-handlefilter-input")).toBeDisabled();
  });
});

describe("UserList - rows and summary", () => {
  it("renders a row per tenant using the selected columns", () => {
    setup();
    expect(screen.getByText("Alice Active", { selector: "span" })).toBeInTheDocument();
    expect(screen.getByText("9000000002")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(6); // header + 5
    expect(screen.getByRole("columnheader", { name: "Mobile No" })).toBeInTheDocument();
  });

  it("shows the summary counts from tenantSummary", () => {
    setup();
    ["111", "222", "333", "444", "555", "666"].forEach((n) => expect(screen.getByText(n)).toBeInTheDocument());
  });

  it("hides columns the user has unselected", () => {
    setup({
      users: usersResponse({
        columnList: [
          { fieldName: "Full Name", selected: true },
          { fieldName: "Status", selected: true },
          { fieldName: "Mobile No", selected: false },
        ],
      }),
    });
    expect(screen.queryByRole("columnheader", { name: "Mobile No" })).not.toBeInTheDocument();
    expect(screen.queryByText("9000000001")).not.toBeInTheDocument();
  });

  it("navigates to the tenant details when a row is clicked", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("user-list-action-2-c2"));
    expect(navigateMock).toHaveBeenCalledWith(
      "/tenant/details/c2",
      expect.objectContaining({ state: expect.objectContaining({ customerId: "c2", hostelId: "h1" }) }),
    );
    expect(store.dispatched.some((a) => a.type === "UPDATE_USERSLIST_FALSE")).toBe(true);
  });

  it("highlights the row of a newly created tenant", () => {
    setup();
    fireEvent.click(screen.getByTestId("user-list-add-tenant-btn"));
    fireEvent.click(screen.getByTestId("stub-tenant-created"));
    expect(screen.getByTestId("user-list-action-2-c1").className).toContain("z-[1]");
    expect(screen.getByTestId("user-list-action-2-c2").className).not.toContain("z-[1]");
  });
});

describe("UserList - tabs", () => {
  it("switches to the walk-in and check-out tabs", () => {
    setup();
    fireEvent.click(screen.getByTestId("user-list-change-btn-4"));
    expect(screen.getByTestId("walkin-tab-stub")).toBeInTheDocument();
    expect(screen.getByTestId("user-list-walk-in-btn")).toBeInTheDocument();
    expect(screen.queryByTestId("user-list-handlefilter-input")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("user-list-change-btn-3"));
    expect(screen.getByTestId("checkout-tab-stub")).toBeInTheDocument();
    expect(screen.queryByTestId("walkin-tab-stub")).not.toBeInTheDocument();
  });

  it("reloads tenants when returning to the Tenants tab", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("user-list-change-btn-3"));
    const before = userListCalls(store).length;
    fireEvent.click(screen.getByTestId("user-list-change-btn-1"));
    expect(userListCalls(store).length).toBeGreaterThan(before);
    expect(screen.getByTestId("user-list-handlefilter-input")).toBeInTheDocument();
  });

  it("opens on the walk-in tab when navigated with isTenantForm", () => {
    // location.state is read from the router; MemoryRouter entries accept objects
    renderWithStore(<UserList id="x" />, {
      route: { pathname: "/", state: { isTenantForm: true } },
      preloadedState: {
        login: { selectedHostel_Id: "h1" },
        AssetList: { getPermissionRoleList: permissions() },
        UsersList: { hotelDetailsinPg: { isSubscriptionActive: true }, Users: usersResponse() },
        InvoiceList: { ManualInvoiceNUmber: {} },
        Booking: {},
        createAccount: {},
      },
    });
    expect(screen.getByTestId("walkin-tab-stub")).toBeInTheDocument();
    expect(screen.getByTestId("add-customer-stub")).toBeInTheDocument();
  });
});

describe("UserList - filters and search", () => {
  it("stores the search text and requests filtered tenants after the debounce", async () => {
    const { store } = setup();
    fireEvent.change(screen.getByTestId("user-list-handlefilter-input"), { target: { value: "ali" } });
    expect(
      store.dispatched.some((a) => a.type === "SET_TENANT_TABLE_FILTERS" && a.payload.search === "ali"),
    ).toBe(true);
    await waitFor(() => expect(userListCalls(store).some((a) => a.payload.name === "ali")).toBe(true), {
      timeout: 2000,
    });
  });

  it("filters by status from the status dropdown", () => {
    const { store } = setup();
    const select = within(screen.getByTestId("user-list-statusselect-select")).getByRole("combobox");
    fireEvent.change(select, { target: { value: "BOOKED" } });
    expect(
      store.dispatched.some(
        (a) => a.type === "SET_TENANT_TABLE_FILTERS" && a.payload.status === "BOOKED" && a.payload.tenantStatusLabel === "Booked",
      ),
    ).toBe(true);
    expect(userListCalls(store).some((a) => a.payload.type[0] === "BOOKED")).toBe(true);
  });

  it("filters by status from a summary card filter icon", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("user-list-status-filter-icon-1"));
    expect(userListCalls(store).some((a) => JSON.stringify(a.payload.type) === '["CHECK_IN"]')).toBe(true);
  });

  it("filters by period from the month dropdown", () => {
    const { store } = setup();
    const select = within(screen.getByTestId("user-list-month-change-select")).getByRole("combobox");
    fireEvent.change(select, { target: { value: "THIS_MONTH" } });
    expect(
      store.dispatched.some((a) => a.type === "SET_TENANT_TABLE_FILTERS" && a.payload.period === "THIS_MONTH"),
    ).toBe(true);
    expect(userListCalls(store).some((a) => a.payload.period === "THIS_MONTH")).toBe(true);
  });

  it("opens the advanced filter drawer from the filter icon", () => {
    setup();
    expect(screen.queryByTestId("tenant-filter-stub")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("user-list-icon"));
    expect(screen.getByTestId("tenant-filter-stub")).toBeInTheDocument();
  });

  it("shows active filter chips and resets them", () => {
    const { store } = setup({
      usersList: { tenantFilters: { search: "zed", status: [], period: "", sharingType: "" } },
    });
    expect(screen.getByText("zed")).toBeInTheDocument();
    // initial request carries the stored search term
    expect(userListCalls(store)[0].payload.name).toBe("zed");
    const before = store.dispatched.length;
    fireEvent.click(screen.getByTestId("user-list-reset-action"));
    const after = store.dispatched.slice(before);
    expect(after.some((a) => a.type === "SET_TENANT_TABLE_FILTERS" && a.payload.search === "")).toBe(true);
    expect(after.some((a) => a.type === "USERLIST")).toBe(true);
  });

  it("shows the no-results state with a clear-search action when filters match nothing", () => {
    const { store } = setup({
      users: { tenants: [], tableHeaders: [], columnList: [] },
      usersList: { tenantFilters: { search: "nobody" } },
    });
    expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    const before = store.dispatched.length;
    fireEvent.click(screen.getByTestId("no-data-message-clear-search-btn"));
    expect(store.dispatched.slice(before).some((a) => a.type === "USERLIST")).toBe(true);
  });
});

describe("UserList - pagination", () => {
  it("passes the totals to the pagination and requests the chosen page", () => {
    const { store } = setup();
    expect(screen.getByText("47 records")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("stub-page-2"));
    expect(userListCalls(store).some((a) => a.payload.page === 2 && a.payload.size === 10)).toBe(true);
  });

  it("requests tenants with the new page size", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("stub-size-20"));
    expect(userListCalls(store).some((a) => a.payload.size === 20)).toBe(true);
  });
});

describe("UserList - customize tabs", () => {
  const openPanel = () => fireEvent.click(screen.getByTestId("user-list-open-icon"));

  it("lists every column and toggles selection", () => {
    setup();
    openPanel();
    expect(screen.getByText("Customize Tabs")).toBeInTheDocument();
    const boxes = screen.getAllByTestId("user-list-customize-items-checkbox");
    expect(boxes).toHaveLength(3);
    // Status can never be unselected
    expect(boxes[1]).toBeDisabled();
    expect(boxes[2]).toBeChecked();
    fireEvent.click(boxes[2]);
    expect(screen.getAllByTestId("user-list-customize-items-checkbox")[2]).not.toBeChecked();
  });

  it("filters the column list by the search text", () => {
    setup();
    openPanel();
    fireEvent.change(screen.getByTestId("user-list-search-text-input"), { target: { value: "mobile" } });
    expect(screen.getAllByTestId("user-list-customize-items-checkbox")).toHaveLength(1);
    fireEvent.change(screen.getByTestId("user-list-search-text-input"), { target: { value: "zzz" } });
    expect(screen.getByText("No results found")).toBeInTheDocument();
  });

  it("saves the column order and selection", () => {
    const { store } = setup();
    openPanel();
    fireEvent.click(screen.getAllByTestId("user-list-customize-items-checkbox")[2]);
    fireEvent.click(screen.getByTestId("user-list-save-btn"));
    const saved = store.dispatched.find((a) => a.type === "CUSTOMIZE_TENANT_COLUMNS_SAGA");
    expect(saved.payload).toEqual({
      hostelId: "h1",
      customize: [
        { fieldName: "Full Name", isSelected: true, order: 1 },
        { fieldName: "Status", isSelected: true, order: 2 },
        { fieldName: "Mobile No", isSelected: false, order: 3 },
      ],
    });
    expect(screen.getByText("Saving...")).toBeInTheDocument();
  });

  it("reset discards unsaved changes", () => {
    setup();
    openPanel();
    fireEvent.click(screen.getAllByTestId("user-list-customize-items-checkbox")[0]);
    expect(screen.getAllByTestId("user-list-customize-items-checkbox")[0]).not.toBeChecked();
    fireEvent.click(screen.getByTestId("user-list-reset-btn"));
    expect(screen.getAllByTestId("user-list-customize-items-checkbox")[0]).toBeChecked();
  });

  it("requires at least one column before saving", () => {
    const { store } = setup({
      users: usersResponse({ columnList: [{ fieldName: "Full Name", selected: true }] }),
    });
    openPanel();
    fireEvent.click(screen.getByTestId("user-list-customize-items-checkbox"));
    fireEvent.click(screen.getByTestId("user-list-save-btn"));
    expect(screen.getByText("Please select at least one column")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "CUSTOMIZE_TENANT_COLUMNS_SAGA")).toBe(false);
  });

  it("closes the panel when the backdrop is clicked", () => {
    setup();
    openPanel();
    fireEvent.click(screen.getByTestId("user-list-open-action"));
    expect(screen.queryByText("Customize Tabs")).not.toBeInTheDocument();
  });
});

describe("UserList - add tenant", () => {
  it("opens the add tenant drawer in full mode", () => {
    setup();
    expect(screen.queryByTestId("add-tenant-stub")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("user-list-add-tenant-btn"));
    expect(screen.getByTestId("add-tenant-stub")).toHaveAttribute("data-booking-only", "false");
  });

  it("opens the drawer in booking-only mode from the dropdown", () => {
    setup();
    fireEvent.click(screen.getByTestId("user-list-show-dropdown-btn"));
    fireEvent.click(screen.getByTestId("user-list-booking-btn"));
    expect(screen.getByTestId("add-tenant-stub")).toHaveAttribute("data-booking-only", "true");
    expect(screen.queryByTestId("user-list-booking-btn")).not.toBeInTheDocument();
  });

  it("disables add tenant without Walk in write access", () => {
    setup({ perms: permissions({ "Walk in": { canWrite: false } }) });
    expect(screen.getByTestId("user-list-add-tenant-btn")).toBeDisabled();
    expect(screen.getByTestId("user-list-show-dropdown-btn")).toBeDisabled();
  });
});

describe("UserList - row actions", () => {
  it("Checked In rows offer notice period and change bed", () => {
    const { store } = setup();
    openRowMenu("c1");
    fireEvent.click(screen.getByTestId("user-list-move-to-notice-period-action-c1"));
    expect(screen.getByTestId("move-to-notice-stub")).toBeInTheDocument();

    openRowMenu("c1");
    fireEvent.click(screen.getByTestId("user-list-change-bed-action-c1"));
    expect(screen.getByTestId("change-bed-stub")).toBeInTheDocument();
    // The customer id is read from `user.apiCall.customerId` when the row has no top-level id.
    expect(store.dispatched).toContainEqual({
      type: "CUSTOMERDETAILS",
      payload: { customerId: "c1" },
    });
    // row menu clicks must not trigger the row navigation
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("does not run restricted actions without the permission", () => {
    setup({ perms: permissions({ Checkout: { canUpdate: false } }) });
    openRowMenu("c1");
    fireEvent.click(screen.getByTestId("user-list-move-to-notice-period-action-c1"));
    expect(screen.queryByTestId("move-to-notice-stub")).not.toBeInTheDocument();
  });

  it("Booked rows offer check-in and make as inactive", () => {
    setup();
    openRowMenu("c2");
    fireEvent.click(screen.getByTestId("user-list-check-in-action-c2"));
    expect(screen.getByTestId("booking-to-checkin-stub")).toBeInTheDocument();

    openRowMenu("c2");
    fireEvent.click(screen.getByTestId("user-list-make-as-inactive-action-c2"));
    expect(screen.getByTestId("make-inactive-stub")).toBeInTheDocument();
  });

  it("Notice Period rows can cancel check-out or generate the settlement", () => {
    setup();
    openRowMenu("c3");
    fireEvent.click(screen.getByTestId("user-list-cancel-check-out-action-c3"));
    expect(screen.getByTestId("back-to-checkin-stub")).toBeInTheDocument();

    openRowMenu("c3");
    fireEvent.click(screen.getByTestId("user-list-generate-action-c3"));
    expect(navigateMock).toHaveBeenCalledWith("/tenant/final-settlement/c3", expect.anything());
  });

  it("Settlement Generated rows confirm the check-out", () => {
    const { store } = setup();
    openRowMenu("c4");
    fireEvent.click(screen.getByTestId("user-list-check-out-action-c4"));
    expect(screen.getByTestId("due-checkout-stub")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "GETCONFIRMCHECKOUTCUSTOMER")).toBe(true);
  });

  it("Draft rows can be continued or deleted", () => {
    setup();
    openRowMenu("c5");
    fireEvent.click(screen.getByTestId("user-list-draft-continue-btn-c5"));
    expect(screen.getByTestId("add-tenant-stub")).toHaveAttribute("data-draft-id", "c5");

    openRowMenu("c5");
    fireEvent.click(screen.getByTestId("user-list-delete-btn-c5"));
    expect(screen.getByTestId("delete-draft-stub")).toHaveTextContent("c5");
  });

  it("disables draft delete without delete permission", () => {
    setup({ perms: permissions({ Customers: { canDelete: false } }) });
    openRowMenu("c5");
    expect(screen.getByTestId("user-list-delete-btn-c5")).toBeDisabled();
  });
});
