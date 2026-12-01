/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import SettingAmenities from "../../../Pages/Settings/SettingAmenities";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("../../../Pages/AmenitiesFile/AddAmenities", () => ({
  default: ({ handleClose, editDetails }) => (
    <div data-testid="mock-add-amenities">
      {editDetails ? `edit ${editDetails.amenityName}` : "add"}
      <button onClick={handleClose}>close-amenities</button>
    </div>
  ),
}));
vi.mock("../../../Pages/AmenitiesFile/RecurringEnable", () => ({ default: () => <div /> }));
vi.mock("../../../Pages/AmenitiesFile/AssignAmenities", () => ({
  default: ({ handleClose, assignAmenitiesDetails }) => (
    <div data-testid="mock-assign">
      assign {assignAmenitiesDetails.amenityName}
      <button onClick={handleClose}>close-assign</button>
    </div>
  ),
}));

const amenities = [
  {
    amenityId: "a1",
    amenityName: "WiFi",
    description: "Fast internet",
    proRate: false,
    plans: [
      { planId: "p1", planName: "Basic", amount: 500, billingUnit: "MONTHLY" },
      { planId: "p2", planName: "Pro", amount: 1500, billingUnit: "WEEKLY" },
    ],
  },
  { amenityId: "a2", amenityName: "Laundry", proRate: true, amenityAmount: 200, isActive: false },
  { amenityId: "a3", amenityName: "Gym", amenityAmount: 0 },
];

const setup = ({ perms, hostel = "h1", invoice } = {}) =>
  renderWithStore(<SettingAmenities />, {
    preloadedState: {
      ...permissionState("Amenities", perms),
      login: { selectedHostel_Id: hostel },
      InvoiceList: invoice ?? { StatusCodeAmenitiesGet: 200, AmenitiesList: { amenities } },
      Settings: {},
      createAccount: {},
    },
  });

afterEach(() => vi.unstubAllEnvs());

// The delete modal is slow to mount on a busy machine.
vi.setConfig({ testTimeout: 30000 });

describe("SettingAmenities", () => {
  it("requests the amenities for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "AMENITIESLIST", payload: "h1" });
  });

  it("renders amenity cards with plans and status", () => {
    setup();
    expect(screen.getByText("WiFi")).toBeInTheDocument();
    expect(screen.getByText("Fast internet")).toBeInTheDocument();
    expect(screen.getByText("2 Plans")).toBeInTheDocument();
    expect(screen.getByText("Basic")).toBeInTheDocument();
    expect(screen.getByText("₹500/month")).toBeInTheDocument();
    expect(screen.getByText("₹1,500/week")).toBeInTheDocument();
    expect(screen.getByText("Disabled")).toBeInTheDocument();
    expect(screen.getAllByText("Active")).toHaveLength(2);
    expect(screen.getByText("Base price")).toBeInTheDocument();
    expect(screen.getByText("No pricing plans")).toBeInTheDocument();
  });

  it("collapses and expands plan details", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-amenities-toggle-plans-btn-0"));
    expect(screen.queryByText("Basic")).not.toBeInTheDocument();
    expect(screen.getByText("View Details")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setting-amenities-toggle-plans-btn-0"));
    expect(screen.getByText("Basic")).toBeInTheDocument();
  });

  it("shows the empty state", () => {
    setup({ invoice: { StatusCodeAmenitiesGet: 200, AmenitiesList: { amenities: [] } } });
    expect(screen.queryByText("WiFi")).not.toBeInTheDocument();
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("WiFi")).not.toBeInTheDocument();
  });

  it("disables + Amenities without write permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: true, canDelete: true } });
    expect(screen.getByTestId("setting-amenities-amenities-btn")).toBeDisabled();
  });

  it("opens and closes the add form", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-amenities-amenities-btn"));
    expect(screen.getByTestId("mock-add-amenities")).toHaveTextContent("add");
    fireEvent.click(screen.getByText("close-amenities"));
    expect(screen.queryByTestId("mock-add-amenities")).not.toBeInTheDocument();
  });

  it("shows a message when adding without a hostel", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("setting-amenities-amenities-btn"));
    expect(screen.getByText("Please add a hostel before adding Amenities information.")).toBeInTheDocument();
    expect(screen.queryByTestId("mock-add-amenities")).not.toBeInTheDocument();
  });

  it("edits an amenity from the menu", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-amenities-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-amenities-edit-action-0"));
    expect(screen.getByTestId("mock-add-amenities")).toHaveTextContent("edit WiFi");
  });

  it("opens the assign amenities panel", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-amenities-link2-img-1"));
    expect(screen.getByTestId("mock-assign")).toHaveTextContent("assign Laundry");
    fireEvent.click(screen.getByText("close-assign"));
    expect(screen.queryByTestId("mock-assign")).not.toBeInTheDocument();
  });

  it("confirms delete and dispatches DELETEAMENITIES", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-amenities-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-amenities-delete-action-0"));
    expect(screen.getByText("Delete Amenities?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setting-amenities-delete-amenities-confirm-btn"));
    expect(store.dispatched).toContainEqual({
      type: "DELETEAMENITIES",
      payload: { amenityId: "a1", hostelId: "h1" },
    });
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("cancels the delete dialog", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-amenities-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-amenities-delete-action-0"));
    fireEvent.click(screen.getByTestId("setting-amenities-cancel-btn"));
    expect(screen.queryByText("Delete Amenities?")).not.toBeInTheDocument();
  });

  it("does not edit or delete without permission", () => {
    setup({ perms: { canRead: true, canWrite: true, canUpdate: false, canDelete: false } });
    fireEvent.click(screen.getByTestId("setting-amenities-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-amenities-edit-action-0"));
    // The menu sits inside the dots element, so the click also toggles the menu closed.
    fireEvent.click(screen.getByTestId("setting-amenities-dots-click-action-0"));
    fireEvent.click(screen.getByTestId("setting-amenities-delete-action-0"));
    expect(screen.queryByTestId("mock-add-amenities")).not.toBeInTheDocument();
    expect(screen.queryByText("Delete Amenities?")).not.toBeInTheDocument();
  });

  it("toggling pro-rate dispatches AMENITIESUPDATE keeping description and plans", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-amenities-check-0"));
    const action = store.dispatched.find((a) => a.type === "AMENITIESUPDATE");
    expect(action.payload.hostelId).toBe("h1");
    expect(action.payload.amenityId).toBe("a1");
    expect(action.payload.data).toEqual({
      amenityName: "WiFi",
      amount: 500,
      proRate: true,
      description: "Fast internet",
      plans: [
        { planId: "p1", planName: "Basic", amount: 500, billingUnit: "MONTHLY" },
        { planId: "p2", planName: "Pro", amount: 1500, billingUnit: "WEEKLY" },
      ],
    });
  });

  it("reflects the saved pro-rate state in the switches", () => {
    setup();
    expect(screen.getByTestId("setting-amenities-check-0")).not.toBeChecked();
    expect(screen.getByTestId("setting-amenities-check-1")).toBeChecked();
  });

  it("offers Duplicate only in development", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-amenities-dots-click-action-0"));
    expect(screen.queryByTestId("setting-amenities-duplicate-action-0")).not.toBeInTheDocument();
  });

  it("duplicates an amenity with a Copy suffix in development", () => {
    vi.stubEnv("MODE", "development");
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-amenities-dots-click-action-1"));
    fireEvent.click(screen.getByTestId("setting-amenities-duplicate-action-1"));
    const action = store.dispatched.find((a) => a.type === "ADD_AMENITIY");
    expect(action.payload.hostelId).toBe("h1");
    expect(action.payload.data.amenityName).toBe("Laundry Copy");
    expect(action.payload.data.proRate).toBe(true);
    // Legacy amenities (no plans) keep their price in `amount`.
    expect(action.payload.data.amount).toBe(200);
    expect(action.payload.data.plans).toEqual([]);
  });

  it("refreshes the list after a delete succeeds", () => {
    const { store } = setup({
      invoice: { StatusCodeAmenitiesGet: 200, AmenitiesList: { amenities }, deleteAmenitiesSuccessStatusCode: 200 },
    });
    const calls = store.dispatched.filter((a) => a.type === "AMENITIESLIST");
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });
});
