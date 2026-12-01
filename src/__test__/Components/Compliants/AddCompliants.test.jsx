/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent, within } from "@testing-library/react";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import AddCompliants from "../../../Pages/Compliants/AddCompliants";
import { renderWithStore } from "../../testUtils";

// The app extends dayjs with this plugin in other modules at runtime.
dayjs.extend(customParseFormat);

vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = React.forwardRef(({ options = [], value, onChange, isDisabled }, ref) => (
    <select
      ref={ref}
      disabled={isDisabled}
      value={value?.value ?? ""}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value) || null)}
    >
      <option value="">--</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ));
  Select.displayName = "Select";
  return { default: Select };
});

vi.mock("antd", () => ({
  DatePicker: ({ onChange, value, "data-testid": testId }) => (
    <input
      data-testid={testId}
      value={value ? value.format("DD-MM-YYYY") : ""}
      onChange={(e) => onChange(e.target.value ? dayjs(e.target.value, "DD-MM-YYYY") : null)}
    />
  ),
}));

const baseState = (overrides = {}) => ({
  login: { selectedHostel_Id: "h1" },
  createAccount: {},
  Settings: {
    Complainttypelist: [
      { complaintTypeId: 1, complaintTypeName: "Plumbing" },
      { complaintTypeId: 2, complaintTypeName: "Electrical" },
    ],
  },
  UsersList: {
    TenantList: [{ customerId: "t1", fullName: "Asha" }],
    customerdetails: {
      hostelInfo: {
        floorId: 10,
        floorName: "Ground",
        roomId: 20,
        roomName: "G01",
        bedId: 30,
        bedName: "B1",
        joiningDate: "01/01/2020",
      },
    },
  },
  ComplianceList: {},
  ...overrides,
});

const setup = (props = {}, state = baseState()) =>
  renderWithStore(
    <AddCompliants show handleClose={vi.fn()} edit={false} ComplaintData={undefined} {...props} />,
    { preloadedState: state },
  );

const pick = (testId, value) =>
  fireEvent.change(within(screen.getByTestId(testId)).getByRole("combobox"), { target: { value } });

describe("AddCompliants", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Add an complaint")).not.toBeInTheDocument();
  });

  it("renders the add form and closes from the icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    expect(screen.getByText("Add an complaint")).toBeInTheDocument();
    expect(screen.getByTestId("add-compliants-addcomplaint-btn")).toHaveTextContent("Add complaint");
    fireEvent.click(screen.getByTestId("add-compliants-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("warns when no complaint types exist", () => {
    setup({}, baseState({ Settings: { Complainttypelist: [] } }));
    expect(screen.getByText(/Please Create Complaint Type in Settings/)).toBeInTheDocument();
  });

  it("shows required errors when submitting empty", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("add-compliants-addcomplaint-btn"));
    expect(screen.getByText("Please Select Tenant")).toBeInTheDocument();
    expect(screen.getByText("Please Select Complaint Type")).toBeInTheDocument();
    expect(screen.getByText("Please Select date")).toBeInTheDocument();
    expect(store.dispatched.some((a) => a.type === "COMPLIANCE-ADD")).toBe(false);
  });

  it("selecting a tenant loads details and fills floor, room and bed", () => {
    const { store } = setup();
    pick("add-compliants-tenant-select", "t1");
    expect(store.dispatched).toContainEqual({
      type: "CUSTOMERDETAILS",
      payload: { customerId: "t1" },
    });
    expect(screen.getByTestId("add-compliants-floor-input")).toHaveValue("Ground");
    expect(screen.getByTestId("add-compliants-room-input")).toHaveValue("G01");
    expect(screen.getByTestId("add-compliants-bed-input")).toHaveValue("B1");
  });

  it("submits a new complaint with the selected values", () => {
    const { store } = setup();
    pick("add-compliants-tenant-select", "t1");
    pick("add-compliants-complaint-type-select", "2");
    fireEvent.change(screen.getByTestId("add-compliants-complaint-date"), {
      target: { value: "15-03-2024" },
    });
    fireEvent.change(screen.getByTestId("add-compliants-description-input"), {
      target: { value: "Fan is noisy" },
    });
    fireEvent.click(screen.getByTestId("add-compliants-addcomplaint-btn"));
    expect(store.dispatched).toContainEqual({
      type: "COMPLIANCE-ADD",
      payload: {
        customerId: "t1",
        complaintTypeId: 2,
        floorId: 10,
        roomId: 20,
        bedId: 30,
        complaintDate: "15-03-2024",
        description: "Fan is noisy",
        hostelId: "h1",
      },
    });
    expect(screen.getByTestId("add-compliants-addcomplaint-btn")).toBeDisabled();
  });

  describe("edit mode", () => {
    const ComplaintData = {
      complaintId: 77,
      customerId: "t1",
      complaintTypeId: 1,
      description: "Leak",
      complaintDate: "10/02/2024",
      bedId: 30,
      bedName: "B1",
      Floor_id: 10,
      Room: 20,
    };

    it("shows Edit title, prefilled values and locked selects", () => {
      setup({ edit: true, ComplaintData });
      expect(screen.getByText("Edit Compliant")).toBeInTheDocument();
      expect(screen.getByTestId("add-compliants-addcomplaint-btn")).toHaveTextContent("Save complaint");
      expect(screen.getByTestId("add-compliants-description-input")).toHaveValue("Leak");
      expect(screen.getByTestId("add-compliants-complaint-date")).toHaveValue("10-02-2024");
      expect(within(screen.getByTestId("add-compliants-tenant-select")).getByRole("combobox")).toBeDisabled();
    });

    it("shows 'No changes detected' and does not submit when nothing was edited", () => {
      const { store } = setup({ edit: true, ComplaintData });
      fireEvent.click(screen.getByTestId("add-compliants-addcomplaint-btn"));
      expect(screen.getByText("No changes detected")).toBeInTheDocument();
      expect(store.dispatched.some((a) => a.type === "EDIT_COMPLAINT")).toBe(false);
    });

    it("dispatches EDIT_COMPLAINT with the complaint id", () => {
      const { store } = setup({ edit: true, ComplaintData });
      fireEvent.change(screen.getByTestId("add-compliants-description-input"), {
        target: { value: "Leak worse" },
      });
      fireEvent.click(screen.getByTestId("add-compliants-addcomplaint-btn"));
      expect(store.dispatched).toContainEqual({
        type: "EDIT_COMPLAINT",
        payload: { complaintId: 77, complaintDate: "10-02-2024", description: "Leak worse" },
      });
    });
  });
});
