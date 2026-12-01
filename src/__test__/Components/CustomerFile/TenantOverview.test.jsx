/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter, Routes, Route } from "react-router-dom";

const navigateMock = vi.hoisted(() => vi.fn());
vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

// Every heavy child becomes a tiny stub carrying one test id.
const makeStub = vi.hoisted(() => (id) => async () => {
  const React = await import("react");
  return { default: () => React.createElement("div", { "data-testid": id }) };
});

vi.mock("../../../Pages/CustomerFile/UserListEb", makeStub("stub-eb"));
vi.mock("../../../Pages/CustomerFile/UserListInvoice", makeStub("stub-invoice"));
vi.mock("../../../Pages/CustomerFile/UserListAmenities", makeStub("stub-amenities"));
vi.mock("../../../Pages/CustomerFile/UserAdditionalContact", makeStub("stub-additional-contact"));
vi.mock("../../../Pages/CustomerFile/BookingToCheckin", makeStub("stub-booking-to-checkin"));
vi.mock("../../../Pages/CustomerFile/BackToCheckIn", makeStub("stub-back-to-checkin"));
vi.mock("../../../Pages/CustomerFile/DueCustomerConfirmCheckout", makeStub("stub-due-checkout"));
vi.mock("../../../Pages/CustomerFile/EditBasicDetails", makeStub("stub-edit-basic"));
vi.mock("../../../Pages/CustomerFile/EditAddressDetails", makeStub("stub-edit-address"));
vi.mock("../../../Pages/CustomerFile/EditStayDetails", makeStub("stub-edit-stay"));
vi.mock("../../../Pages/CustomerFile/StayHistory", makeStub("stub-stay-history"));
vi.mock("../../../Pages/CustomerFile/EditRentalAmount", makeStub("stub-edit-rent"));
vi.mock("../../../Pages/CustomerFile/EditAdvanceAmount", makeStub("stub-edit-advance"));
vi.mock("../../../Pages/CustomerFile/EditJoiningDate", makeStub("stub-edit-joining"));
vi.mock("../../../Pages/CustomerFile/TenantAssignAmenities", makeStub("stub-assign-amenities"));
vi.mock("../../../Pages/CustomerFile/RequestedAmenities", makeStub("stub-requested-amenities"));
vi.mock("../../../Pages/CustomerFile/TransactionHistory", makeStub("stub-transactions"));
vi.mock("../../../Pages/CustomerFile/ManualDocumentsUpload", makeStub("stub-doc-upload"));
vi.mock("../../../Pages/CustomerFile/Parents&Guardian", makeStub("stub-guardian"));
vi.mock("../../../Pages/CustomerFile/KYCDocuments", makeStub("stub-kyc-docs"));
vi.mock("../../../Pages/CustomerFile/ManualDocumentsDetails", makeStub("stub-manual-docs"));
vi.mock("../../../Pages/CustomerFile/WalletHistory", makeStub("stub-wallet"));
vi.mock("../../../Pages/CustomerFile/MoveToNoticePGAndTenant", makeStub("stub-notice"));
vi.mock("../../../Pages/CustomerFile/ChangeBedTenantWay", makeStub("stub-change-bed"));
vi.mock("../../../Pages/CustomerFile/MakeAsInactive", makeStub("stub-inactive"));
vi.mock("../../../Pages/CustomerFile/TenantActions", makeStub("stub-actions"));
vi.mock("../../../Pages/CustomerFile/KYCTenantDetails", makeStub("stub-kyc-details"));
vi.mock("../../../Pages/CustomerFile/TenantJobDetails", makeStub("stub-jobs"));
vi.mock("../../../Pages/CustomerFile/RemoveRentRevision", makeStub("stub-remove-revision"));
vi.mock("../../../Pages/CustomerFile/TenantRetainerInvoice", makeStub("stub-retainer"));
vi.mock("../../../Pages/CustomerFile/DeleteDraftTenant", makeStub("stub-delete-draft"));
vi.mock("../../../Pages/CustomerFile/DeleteProfile", makeStub("stub-delete-profile"));
vi.mock("../../../Pages/PayingGuestFile/AddTenant", makeStub("stub-add-tenant"));

import TenantOverview from "../../../Pages/CustomerFile/TenantOverview";

const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };
const NONE = { canRead: true, canWrite: false, canUpdate: false, canDelete: false };

const permissions = (flags = {}) => ({
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: ["Customers", "Checkout", "Booking", "Amenities"].map((moduleName) => ({
        moduleName,
        ...(flags[moduleName] || ALL),
      })),
    },
  },
});

const baseDetails = {
  customerId: "c1",
  firstName: "Asha",
  lastName: "Rao",
  fullName: "Asha Rao",
  emailId: "asha@example.com",
  mobileNo: "9876543210",
  countryCode: "91",
  customerCurrentStatus: "CHECK_IN",
  hostelInfo: {
    currentStatus: "CHECK_IN",
    floorName: "Floor 2",
    roomName: "R-201",
    bedName: "B1",
    monthlyRent: 7000,
    maintenance: null,
  },
  createdByName: "Admin One",
  createdAt: "01/01/2026",
  createdByInitials: "AO",
  address: {},
  files: {},
  additionalContacts: [],
};

const BOOKED = { customerCurrentStatus: "BOOKED", hostelInfo: { currentStatus: "BOOKED" } };

// Static state tree; the reducer ignores actions and only records them.
function renderOverview({ details = {}, flags, extraUsers = {}, locationState, props = {} } = {}) {
  const dispatched = [];
  const state = {
    ...permissions(flags),
    UsersList: {
      customerdetails: { ...baseDetails, ...details },
      Users: { listCustomers: [] },
      hotelDetailsinPg: { isSubscriptionActive: true },
      ...extraUsers,
    },
    Booking: {},
    InvoiceList: {},
    login: { selectedHostel_Id: "h1" },
    createAccount: {},
  };
  const store = createStore((s, action) => {
    if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
    return s;
  }, state);
  store.dispatched = dispatched;
  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[{ pathname: "/tenant-overview/t9", state: locationState }]}>
        <Routes>
          <Route path="/tenant-overview/:tenantId" element={<TenantOverview id="u1" {...props} />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...result };
}

const tid = (name) => screen.getByTestId(`tenant-overview-${name}-c1`);
const maybe = (name) => screen.queryByTestId(`tenant-overview-${name}-c1`);
const openMenu = () => fireEvent.click(tid("open-menu-btn"));

beforeEach(() => {
  navigateMock.mockClear();
});

describe("TenantOverview - mount", () => {
  it("fetches details for the route tenant, plus all-details, contacts and hostel", () => {
    const { store } = renderOverview();
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "t9" } });
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERALLDETAILS", payload: { user_id: "u1" } });
    expect(store.dispatched).toContainEqual({ type: "CONTACTALLDETAILS", payload: { user_id: "u1" } });
    expect(store.dispatched).toContainEqual({ type: "HOSTELDETAILLIST", payload: { hostel_Id: "h1" } });
  });

  it("prefers the customerId passed through location state over the route param", () => {
    const { store } = renderOverview({ locationState: { customerId: "from-state" } });
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "from-state" } });
    expect(store.dispatched).not.toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "t9" } });
  });

  it("does not request contact details without an id prop", () => {
    const { store } = renderOverview({ props: { id: undefined } });
    expect(store.dispatched.some((a) => a.type === "CONTACTALLDETAILS")).toBe(false);
  });
});

describe("TenantOverview - header and profile", () => {
  it("shows name, contact, rent, room chips and status badge", () => {
    renderOverview();
    expect(screen.getByText("Tenant Profile")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Asha Rao" })).toBeInTheDocument();
    expect(screen.getAllByText("Floor 2").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/R-201/).length).toBeGreaterThan(0);
    expect(screen.getByText("Checked In")).toBeInTheDocument();
    expect(screen.getAllByText(/9876543210/).length).toBeGreaterThan(0);
  });

  it("falls back to the raw status text for unmapped statuses", () => {
    renderOverview({ details: { customerCurrentStatus: "SOME_STATE" } });
    expect(screen.getByText("SOME STATE")).toBeInTheDocument();
  });

  it("renders initials when there is no profile image", () => {
    renderOverview({ details: { initials: "AR" } });
    expect(screen.getByText("AR")).toBeInTheDocument();
  });

  it("shows the KYC info link only for verified KYC and opens the KYC modal", () => {
    renderOverview({ details: { kycInfo: { status: "VERIFIED" } } });
    expect(screen.queryByTestId("stub-kyc-details")).not.toBeInTheDocument();
    fireEvent.click(tid("kyc-info-action"));
    expect(screen.getByTestId("stub-kyc-details")).toBeInTheDocument();
  });

  it("hides the KYC info link when KYC is not verified", () => {
    renderOverview({ details: { kycInfo: { status: "PENDING" } } });
    expect(maybe("kyc-info-action")).not.toBeInTheDocument();
  });

  it("toggles the created-by popup from the info icon", () => {
    renderOverview();
    expect(screen.queryByText("Created by")).not.toBeInTheDocument();
    fireEvent.click(tid("is-popup-open-img"));
    expect(screen.getByText("Created by")).toBeInTheDocument();
    expect(screen.getByText("Admin One")).toBeInTheDocument();
    fireEvent.click(tid("is-popup-open-img"));
    expect(screen.queryByText("Created by")).not.toBeInTheDocument();
  });

  it("copies the mobile number to the clipboard", async () => {
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderOverview();
    fireEvent.click(tid("copy-mobile-btn"));
    expect(writeText).toHaveBeenCalledWith("9876543210");
    expect(await screen.findByText("Copied!")).toBeInTheDocument();
  });
});

describe("TenantOverview - back navigation", () => {
  const back = () => fireEvent.click(tid("navigate-tenant-icon"));

  it("defaults to the tenant list", () => {
    renderOverview();
    back();
    expect(navigateMock).toHaveBeenCalledWith("/tenant/h1");
  });

  it.each([
    [{ isPgWay: true }, "/paying-guest/h1"],
    [{ isDashboardWay: true }, "/dashboard/h1"],
    [{ isBillWay: true }, "/invoice/h1"],
    [{ isReceiptWay: true }, "/receipts/h1"],
    [{ isBookingWay: true }, "/retainer-invoice/h1"],
  ])("returns to the origin screen for %j", (locationState, path) => {
    renderOverview({ locationState });
    back();
    expect(navigateMock).toHaveBeenCalledWith(path);
  });
});

describe("TenantOverview - tabs", () => {
  it("starts on Overview and switches through the tabs", () => {
    renderOverview();
    expect(screen.getByText("Basic Details")).toBeInTheDocument();
    expect(screen.queryByTestId("stub-eb")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "EB Reading" }));
    expect(screen.getByTestId("stub-eb")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Bill" }));
    expect(screen.getByTestId("stub-invoice")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Transactions" }));
    expect(screen.getByTestId("stub-transactions")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Retainer" }));
    expect(screen.getByTestId("stub-retainer")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
    expect(screen.getByText("Basic Details")).toBeInTheDocument();
  });

  it("opens the Bill tab when the users-list flag is 3", () => {
    renderOverview({ extraUsers: { isUsersListTrue: 3 } });
    expect(screen.getByTestId("stub-invoice")).toBeInTheDocument();
  });

  it("opens the Bill tab when navigated with totriggerBillTap", async () => {
    renderOverview({ locationState: { totriggerBillTap: true } });
    expect(await screen.findByTestId("stub-invoice")).toBeInTheDocument();
  });
});

describe("TenantOverview - action menu per status", () => {
  it("renders no menu until the options button is pressed", () => {
    renderOverview();
    expect(screen.queryByText("Change Bed")).not.toBeInTheDocument();
    openMenu();
    expect(screen.getByText("Change Bed")).toBeInTheDocument();
  });

  it("CHECK_IN: Move to Notice Period opens the notice modal and closes the menu", () => {
    renderOverview();
    openMenu();
    fireEvent.click(tid("move-to-notice-period-btn"));
    expect(screen.getByTestId("stub-notice")).toBeInTheDocument();
    expect(screen.queryByText("Move to Notice Period")).not.toBeInTheDocument();
  });

  it("CHECK_IN: Change Bed reloads the tenant and opens the change-bed modal", () => {
    const { store } = renderOverview();
    openMenu();
    fireEvent.click(tid("change-bed-btn"));
    expect(screen.getByTestId("stub-change-bed")).toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c1" } });
  });

  it("NOTICE: Generate Settlement navigates to final settlement with the tenant", () => {
    renderOverview({ details: { customerCurrentStatus: "NOTICE" }, locationState: { isPgWay: true } });
    fireEvent.click(tid("generate-settlement-btn"));
    expect(navigateMock).toHaveBeenCalledTimes(1);
    const [path, opts] = navigateMock.mock.calls[0];
    expect(path).toBe("/tenant/final-settlement/c1");
    expect(opts.state.isTenantOverview).toBe(true);
    expect(opts.state.isPgWayTrigger).toBe(true);
    expect(opts.state.data.customerId).toBe("c1");
  });

  it("NOTICE: Cancel Check-Out in the menu opens the back-to-check-in modal", () => {
    renderOverview({ details: { customerCurrentStatus: "NOTICE" } });
    openMenu();
    fireEvent.click(tid("cancel-check-out-btn"));
    expect(screen.getByTestId("stub-back-to-checkin")).toBeInTheDocument();
  });

  it("SETTLEMENT_GENERATED: Check-Out opens the due/confirm checkout modal", () => {
    renderOverview({ details: { customerCurrentStatus: "SETTLEMENT_GENERATED" } });
    fireEvent.click(tid("check-out-btn"));
    expect(screen.getByTestId("stub-due-checkout")).toBeInTheDocument();
  });

  it("BOOKED: Check-In opens the booking-to-check-in modal", () => {
    renderOverview({ details: BOOKED });
    fireEvent.click(tid("check-in-btn"));
    expect(screen.getByTestId("stub-booking-to-checkin")).toBeInTheDocument();
  });

  it("BOOKED: Make as Inactive in the menu opens the inactive modal", () => {
    renderOverview({ details: BOOKED });
    openMenu();
    fireEvent.click(tid("make-as-inactive-btn"));
    expect(screen.getByTestId("stub-inactive")).toBeInTheDocument();
  });

  it("DRAFT: Draft Continue opens the Add Tenant wizard", () => {
    renderOverview({ details: { customerCurrentStatus: "DRAFT" } });
    fireEvent.click(tid("draft-continue-btn"));
    expect(screen.getByTestId("stub-add-tenant")).toBeInTheDocument();
  });

  it("DRAFT: Delete in the menu opens the delete-draft confirmation", () => {
    renderOverview({ details: { customerCurrentStatus: "DRAFT" } });
    openMenu();
    fireEvent.click(tid("delete-btn"));
    expect(screen.getByTestId("stub-delete-draft")).toBeInTheDocument();
  });

  it("navigates back and resets the reducer once a draft delete succeeds (204)", () => {
    const { store } = renderOverview({
      details: { customerCurrentStatus: "DRAFT" },
      extraUsers: { deleteDraftTenantSuccessCode: 204 },
    });
    expect(navigateMock).toHaveBeenCalledWith("/tenant/h1");
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_DRAFT_TENANT_REDUCER" });
  });
});

describe("TenantOverview - permission gating", () => {
  it("disables menu actions without Checkout/Booking update rights and ignores clicks", () => {
    renderOverview({ flags: { Checkout: NONE, Booking: NONE } });
    openMenu();
    expect(tid("move-to-notice-period-btn")).toBeDisabled();
    expect(tid("change-bed-btn")).toBeDisabled();
    fireEvent.click(tid("change-bed-btn"));
    expect(screen.queryByTestId("stub-change-bed")).not.toBeInTheDocument();
  });

  it("disables Generate Settlement without Checkout write", () => {
    renderOverview({ details: { customerCurrentStatus: "NOTICE" }, flags: { Checkout: NONE } });
    expect(tid("generate-settlement-btn")).toBeDisabled();
    fireEvent.click(tid("generate-settlement-btn"));
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("disables Check-In and Draft Continue without Customers write", () => {
    const { unmount } = renderOverview({ details: BOOKED, flags: { Customers: NONE } });
    expect(tid("check-in-btn")).toBeDisabled();
    unmount();

    renderOverview({ details: { customerCurrentStatus: "DRAFT" }, flags: { Customers: NONE } });
    expect(tid("draft-continue-btn")).toBeDisabled();
  });

  it("disables the draft Delete option without Customers delete", () => {
    renderOverview({
      details: { customerCurrentStatus: "DRAFT" },
      flags: { Customers: { ...ALL, canDelete: false } },
    });
    openMenu();
    expect(tid("delete-btn")).toBeDisabled();
  });

  it("treats an inactive subscription as no write rights", () => {
    renderOverview({
      details: { customerCurrentStatus: "SETTLEMENT_GENERATED" },
      extraUsers: { hotelDetailsinPg: { isSubscriptionActive: false } },
    });
    expect(tid("check-out-btn")).toBeDisabled();
  });
});

describe("TenantOverview - overview card actions", () => {
  it("opens edit basic details when editing is allowed", () => {
    renderOverview();
    fireEvent.click(tid("action"));
    expect(screen.getByTestId("stub-edit-basic")).toBeInTheDocument();
  });

  it("blocks editing basic details for a DRAFT tenant", () => {
    renderOverview({ details: { customerCurrentStatus: "DRAFT" } });
    fireEvent.click(tid("action"));
    expect(screen.queryByTestId("stub-edit-basic")).not.toBeInTheDocument();
  });

  it("blocks editing basic details without update permission", () => {
    renderOverview({ flags: { Customers: NONE } });
    fireEvent.click(tid("action"));
    expect(screen.queryByTestId("stub-edit-basic")).not.toBeInTheDocument();
  });

  it("opens the address editor from the Manual Address tab", () => {
    renderOverview();
    expect(maybe("action-2")).not.toBeInTheDocument();
    fireEvent.click(tid("manual-address-action"));
    fireEvent.click(tid("action-2"));
    expect(screen.getByTestId("stub-edit-address")).toBeInTheDocument();
  });

  it("opens stay history from the timer icon", () => {
    renderOverview();
    fireEvent.click(tid("icon"));
    expect(screen.getByTestId("stub-stay-history")).toBeInTheDocument();
  });

  it("opens the rent editor from the rent pencil", () => {
    renderOverview();
    fireEvent.click(tid("update-change-btn"));
    expect(screen.getByTestId("stub-edit-rent")).toBeInTheDocument();
  });

  it("hides the rent pencil when the tenant is on notice", () => {
    renderOverview({
      details: { customerCurrentStatus: "NOTICE", hostelInfo: { ...baseDetails.hostelInfo, currentStatus: "NOTICE" } },
    });
    expect(maybe("update-change-btn")).not.toBeInTheDocument();
  });

  it("shows the joining-date pencil only when the date is editable", () => {
    const hostelInfo = { ...baseDetails.hostelInfo, joiningDate: "01/01/2026" };
    const { unmount } = renderOverview({ details: { hostelInfo, isJoiningDateEditable: false } });
    expect(maybe("edit-image-img")).not.toBeInTheDocument();
    unmount();
    renderOverview({ details: { hostelInfo, isJoiningDateEditable: true } });
    fireEvent.click(tid("edit-image-img"));
    expect(screen.getByTestId("stub-edit-joining")).toBeInTheDocument();
  });

  it("opens the KYC document upload from the KYC tab", () => {
    renderOverview({ details: { files: { kycDoc: [{ url: "k" }] } } });
    expect(screen.getByTestId("stub-kyc-docs")).toBeInTheDocument();
    fireEvent.click(tid("preview-kyc-btn"));
    expect(screen.getByTestId("stub-doc-upload")).toBeInTheDocument();
  });

  it("opens the manual document upload from the Manual Documents tab", () => {
    renderOverview({ details: { files: { otherDoc: [{ url: "m" }] } } });
    expect(maybe("preview-btn")).not.toBeInTheDocument();
    fireEvent.click(tid("manual-documents-btn"));
    expect(screen.getByTestId("stub-manual-docs")).toBeInTheDocument();
    fireEvent.click(tid("preview-btn"));
    expect(screen.getByTestId("stub-doc-upload")).toBeInTheDocument();
  });

  it("opens the additional-contact form from the empty state", () => {
    renderOverview();
    fireEvent.click(tid("add-btn"));
    expect(screen.getByTestId("stub-additional-contact")).toBeInTheDocument();
  });

  it("offers Add Pending Actions only when KYC actions are allowed", () => {
    const { unmount } = renderOverview();
    fireEvent.click(tid("add-pending-actions-btn"));
    expect(screen.getByTestId("stub-actions")).toBeInTheDocument();
    unmount();

    renderOverview({ details: { customerCurrentStatus: "VACATED" } });
    expect(maybe("add-pending-actions-btn")).not.toBeInTheDocument();
  });

  it("disables amenity assignment for a draft tenant", () => {
    renderOverview({ details: { customerCurrentStatus: "DRAFT" } });
    expect(tid("assign-btn")).toBeDisabled();
  });

  it("opens the amenities dialog when allowed", () => {
    renderOverview();
    fireEvent.click(tid("assign-btn"));
    expect(screen.getByTestId("stub-assign-amenities")).toBeInTheDocument();
  });
});

describe("TenantOverview - profile photo", () => {
  const hoverAvatar = () => {
    const img = screen.getByAltText("Asha Rao");
    fireEvent.mouseEnter(img.closest("div.relative"));
  };

  it("shows change/delete photo buttons on hover and opens the delete dialog", () => {
    renderOverview({ details: { profilePic: "https://x/p.png", canRemoveProfilePic: true } });
    expect(maybe("change-photo-btn")).not.toBeInTheDocument();
    hoverAvatar();
    expect(tid("change-photo-btn")).toBeEnabled();
    fireEvent.click(tid("delete-photo-btn"));
    expect(screen.getByTestId("stub-delete-profile")).toBeInTheDocument();
  });

  it("disables removal of an Aadhaar-derived photo", () => {
    renderOverview({ details: { kycInfo: { aadhaarImage: "https://x/a.png" }, profilePic: "https://x/a.png" } });
    hoverAvatar();
    expect(tid("aadhaar-profile-photo-can-t-be-btn")).toBeDisabled();
  });

  it("uploads a chosen photo through EDITBASICDETAILS", () => {
    const { store } = renderOverview();
    const file = new File(["x"], "me.png", { type: "image/png" });
    fireEvent.change(tid("file"), { target: { files: [file] } });
    const action = store.dispatched.find((a) => a.type === "EDITBASICDETAILS");
    expect(action.payload.customerId).toBe("c1");
    expect(action.payload.profilePic).toBe(file);
    expect(action.payload.payloads).toEqual({ firstName: "Asha", lastName: "Rao", mailId: "asha@example.com" });
  });

  it("ignores a photo upload without update permission", () => {
    const { store } = renderOverview({ flags: { Customers: NONE } });
    const file = new File(["x"], "me.png", { type: "image/png" });
    fireEvent.change(tid("file"), { target: { files: [file] } });
    expect(store.dispatched.some((a) => a.type === "EDITBASICDETAILS")).toBe(false);
  });
});

describe("TenantOverview - reactions to store status codes", () => {
  it("reloads the tenant after a successful profile picture delete", () => {
    const { store } = renderOverview({ extraUsers: { deleteProfilePicSuccess: 200 } });
    expect(store.dispatched).toContainEqual({ type: "CUSTOMERDETAILS", payload: { customerId: "c1" } });
    expect(store.dispatched).toContainEqual({ type: "REMOVE_DELETE_TENANT_PROFILE_PICTURE_REDUCER" });
  });

  it("leaves the screen after a confirmed checkout", () => {
    renderOverview({ extraUsers: { statuscodeForConformCheckout: 200 } });
    expect(navigateMock).toHaveBeenCalledWith("/tenant/h1");
  });

  it("offers the Wallet option in development mode only", () => {
    renderOverview();
    openMenu();
    const wallet = maybe("wallet-btn");
    if (import.meta.env.MODE === "development") {
      fireEvent.click(wallet);
      expect(screen.getByTestId("stub-wallet")).toBeInTheDocument();
    } else {
      expect(wallet).not.toBeInTheDocument();
    }
  });
});
