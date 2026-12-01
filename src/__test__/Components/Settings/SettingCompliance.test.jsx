/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { toast } from "react-toastify";
import SettingCompliance from "../../../Pages/Settings/SettingCompliance";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("react-toastify", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const types = [
  { complaintTypeId: 1, complaintTypeName: "Plumbing" },
  { complaintTypeId: 2, complaintTypeName: "Electrical" },
];

const setup = ({ perms, hostel = "h1", settings = { getcomplainttypeStatuscode: 200, Complainttypelist: types } } = {}) =>
  renderWithStore(<SettingCompliance />, {
    preloadedState: {
      ...permissionState("Complaints", perms),
      login: { selectedHostel_Id: hostel },
      Settings: settings,
      createAccount: {},
    },
  });

const input = () => screen.getByTestId("setting-compliance-complaint-type-input");
const submit = () => screen.getByTestId("setting-compliance-add-complaint-type-btn");

beforeEach(() => vi.clearAllMocks());

describe("SettingCompliance", () => {
  it("requests complaint types for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "COMPLAINT-TYPE-LIST", payload: { hostel_id: "h1" } });
  });

  it("renders the complaint types", () => {
    setup();
    expect(screen.getByText("Complaint Type")).toBeInTheDocument();
    expect(screen.getAllByText("Plumbing").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Electrical").length).toBeGreaterThan(0);
  });

  it("shows the empty state when there are no types", () => {
    setup({ settings: { getcomplainttypeStatuscode: 200, Complainttypelist: [] } });
    expect(screen.queryByText("Plumbing")).not.toBeInTheDocument();
  });

  it("shows permission denied without read access", () => {
    setup({ perms: { canRead: false, canWrite: true, canUpdate: true, canDelete: true } });
    expect(screen.queryByText("Plumbing")).not.toBeInTheDocument();
  });

  it("disables + Complaint Type without write permission", () => {
    setup({ perms: { canRead: true, canWrite: false, canUpdate: true, canDelete: true } });
    expect(screen.getByTestId("setting-compliance-complaint-type-btn")).toBeDisabled();
  });

  it("warns when adding without a hostel", () => {
    setup({ hostel: "" });
    fireEvent.click(screen.getByTestId("setting-compliance-complaint-type-btn"));
    expect(toast.error).toHaveBeenCalled();
    expect(screen.queryByText("Add Complaint Type")).not.toBeInTheDocument();
  });

  it("opens the add form, validates and closes", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-compliance-complaint-type-btn"));
    expect(screen.getByText("Add Complaint Type")).toBeInTheDocument();
    fireEvent.click(submit());
    expect(screen.getByText("Please Enter Complaint Type")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setting-compliance-close-icon"));
    expect(screen.queryByText("Add Complaint Type")).not.toBeInTheDocument();
  });

  it("only accepts letters and spaces in the name", () => {
    setup();
    fireEvent.click(screen.getByTestId("setting-compliance-complaint-type-btn"));
    fireEvent.change(input(), { target: { value: "Leak" } });
    fireEvent.change(input(), { target: { value: "Leak 12" } });
    expect(input()).toHaveValue("Leak");
  });

  it("dispatches COMPLAINT-TYPE-ADD and shows Saving", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-compliance-complaint-type-btn"));
    fireEvent.change(input(), { target: { value: "Pest Control " } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "COMPLAINT-TYPE-ADD",
      payload: { complaintTypeName: "Pest Control", hostelId: "h1" },
    });
    expect(screen.getByText("Saving...")).toBeInTheDocument();
    expect(submit()).toBeDisabled();
  });

  it("edits a type: rejects no change, then dispatches COMPLAINT-TYPE-EDIT", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-compliance-show-dots-btn-1"));
    fireEvent.click(screen.getByTestId("setting-compliance-edit-action-1"));
    expect(screen.getByText(/Edit\s+Complaint Type/)).toBeInTheDocument();
    expect(input()).toHaveValue("Electrical");
    fireEvent.click(submit());
    expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    fireEvent.change(input(), { target: { value: "Wiring" } });
    fireEvent.click(submit());
    expect(store.dispatched).toContainEqual({
      type: "COMPLAINT-TYPE-EDIT",
      payload: { id: 2, complaintTypeName: "Wiring", isActive: true, hostelId: "h1" },
    });
  });

  it("confirms delete and dispatches DELETE-COMPLAINT-TYPE", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-compliance-show-dots-btn-0"));
    fireEvent.click(screen.getByTestId("setting-compliance-delete-action-0"));
    expect(screen.getByText("Delete ComplaintType?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("setting-compliance-confirm-delete-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETE-COMPLAINT-TYPE", payload: { id: 1 } });
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("cancels the delete dialog", async () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("setting-compliance-show-dots-btn-0"));
    fireEvent.click(screen.getByTestId("setting-compliance-delete-action-0"));
    fireEvent.click(screen.getByTestId("setting-compliance-cancel-btn"));
    await waitFor(() => expect(screen.queryByText("Delete ComplaintType?")).not.toBeInTheDocument());
    expect(store.dispatched).toContainEqual({ type: "REMOVE_ALREADY_ASSIGNCOMPLAINTTYPE_ERROR" });
  });

  it("does not edit or delete without permission", () => {
    setup({ perms: { canRead: true, canWrite: true, canUpdate: false, canDelete: false } });
    fireEvent.click(screen.getByTestId("setting-compliance-show-dots-btn-0"));
    fireEvent.click(screen.getByTestId("setting-compliance-edit-action-0"));
    fireEvent.click(screen.getByTestId("setting-compliance-delete-action-0"));
    expect(screen.queryByText(/Edit\s+Complaint Type/)).not.toBeInTheDocument();
    expect(screen.queryByText("Delete ComplaintType?")).not.toBeInTheDocument();
  });

  it("shows the duplicate type error in the form", () => {
    setup({
      settings: { getcomplainttypeStatuscode: 200, Complainttypelist: types, alreadytypeerror: "Type already exists" },
    });
    fireEvent.click(screen.getByTestId("setting-compliance-complaint-type-btn"));
    expect(screen.getByText("Type already exists")).toBeInTheDocument();
  });

  it("shows the assigned complaint error in the delete dialog", () => {
    setup({
      settings: { getcomplainttypeStatuscode: 200, Complainttypelist: types, alreadyAssignComplainterror: "Type in use" },
    });
    fireEvent.click(screen.getByTestId("setting-compliance-show-dots-btn-0"));
    fireEvent.click(screen.getByTestId("setting-compliance-delete-action-0"));
    expect(screen.getByText("Type in use")).toBeInTheDocument();
  });

  it("refreshes the list after a successful add", () => {
    const { store } = setup({
      settings: { getcomplainttypeStatuscode: 200, Complainttypelist: types, addComplaintSuccessStatusCode: 201 },
    });
    const calls = store.dispatched.filter((a) => a.type === "COMPLAINT-TYPE-LIST");
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });
});
