/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import AssetListTable from "../../../Pages/AssetFile/AssetListTable";
import { renderWithStore, permissionState } from "../../testUtils";

vi.mock("../../../Pages/AssetFile/AssignAsset", () => ({
  default: ({ handleClose, currentItem }) => (
    <div data-testid="assign-asset-stub">
      assign:{currentItem.assetId}
      <button onClick={handleClose}>close-assign</button>
    </div>
  ),
}));

const item = {
  id: 1,
  assetId: "a1",
  productName: "Fan",
  serialNumber: "SN1",
  brandName: "Usha",
  assetName: "Ceiling Fan",
  paymentMode: "Cash",
  price: 12345,
  purchaseDate: "2025-01-02",
  hostelName: "Block A",
  assignmentStatus: "Assigned",
};

const all = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

const setup = (itemOverride = {}, flags = all, assetList = {}, props = {}) =>
  renderWithStore(
    <table>
      <tbody>
        <AssetListTable item={{ ...item, ...itemOverride }} OnEditAsset={vi.fn()} {...props} />
      </tbody>
    </table>,
    {
      preloadedState: {
        ...permissionState("Assets", flags),
        AssetList: { ...permissionState("Assets", flags).AssetList, ...assetList },
      },
    },
  );

const openMenu = () => fireEvent.click(screen.getByTestId("asset-list-table-show-dots-action-1"));

describe("AssetListTable", () => {
  it("renders row values", () => {
    setup();
    expect(screen.getByText("Fan")).toBeInTheDocument();
    expect(screen.getByText("SN1")).toBeInTheDocument();
    expect(screen.getByText("Usha")).toBeInTheDocument();
    expect(screen.getByText("Ceiling Fan")).toBeInTheDocument();
    expect(screen.getByText("Cash")).toBeInTheDocument();
    expect(screen.getByText("₹12,345")).toBeInTheDocument();
    expect(screen.getByText("Block A")).toBeInTheDocument();
  });

  it("shows fallbacks for empty values and unassigned hostel", () => {
    setup({ productName: "", serialNumber: "", brandName: "", assetName: "", paymentMode: "", price: 0, assignmentStatus: "Unassigned" });
    expect(screen.getAllByText("-").length).toBeGreaterThanOrEqual(6);
    expect(screen.getByText("₹0")).toBeInTheDocument();
  });

  it("opens the action menu with Reassign for assigned assets", () => {
    setup();
    openMenu();
    expect(screen.getByText("Reassign asset")).toBeInTheDocument();
    expect(screen.getByText("Edit")).toBeInTheDocument();
  });

  it("shows Assign asset for unassigned assets", () => {
    setup({ assignmentStatus: "Unassigned" });
    openMenu();
    expect(screen.getByText("Assign asset")).toBeInTheDocument();
  });

  it("calls OnEditAsset when the user can update", () => {
    const onEdit = vi.fn();
    setup({}, all, {}, { OnEditAsset: onEdit });
    openMenu();
    fireEvent.click(screen.getByTestId("asset-list-table-edit-action-1"));
    expect(onEdit).toHaveBeenCalledWith(expect.objectContaining({ assetId: "a1" }));
  });

  it("does not edit or assign without permission", () => {
    const onEdit = vi.fn();
    setup({}, { canRead: true, canWrite: false, canUpdate: false, canDelete: false }, {}, { OnEditAsset: onEdit });
    openMenu();
    fireEvent.click(screen.getByTestId("asset-list-table-edit-action-1"));
    // clicks inside the menu bubble to the dots button and toggle it closed
    openMenu();
    fireEvent.click(screen.getByTestId("asset-list-table-action-1"));
    expect(onEdit).not.toHaveBeenCalled();
    expect(screen.queryByTestId("assign-asset-stub")).not.toBeInTheDocument();
  });

  it("opens the assign modal", () => {
    setup();
    openMenu();
    fireEvent.click(screen.getByTestId("asset-list-table-action-1"));
    expect(screen.getByTestId("assign-asset-stub")).toHaveTextContent("assign:a1");
    fireEvent.click(screen.getByText("close-assign"));
    expect(screen.queryByTestId("assign-asset-stub")).not.toBeInTheDocument();
  });

  it("cannot delete an assigned asset", () => {
    setup();
    openMenu();
    fireEvent.click(screen.getByTestId("asset-list-table-delete-action-1"));
    expect(screen.queryByText("Delete asset?")).not.toBeInTheDocument();
  });

  it("confirms and dispatches delete for an unassigned asset", () => {
    const { store } = setup({ assignmentStatus: "Unassigned" });
    openMenu();
    fireEvent.click(screen.getByTestId("asset-list-table-delete-action-1"));
    expect(screen.getByText("Delete asset?")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("asset-list-table-delete-btn"));
    expect(store.dispatched).toContainEqual({ type: "DELETEASSET", payload: { assetId: "a1" } });
    expect(screen.getByText("Deleting...")).toBeInTheDocument();
  });

  it("cancels the delete dialog", () => {
    setup({ assignmentStatus: "Unassigned" });
    openMenu();
    fireEvent.click(screen.getByTestId("asset-list-table-delete-action-1"));
    fireEvent.click(screen.getByTestId("asset-list-table-cancel-btn"));
    return vi.waitFor(() =>
      expect(screen.queryByText("Are you sure you want to delete this asset?")).not.toBeInTheDocument(),
    );
  });

  it("clears the delete status code after a successful delete", () => {
    const { store } = setup({}, all, { deleteAssetStatusCode: 200 });
    return vi.waitFor(() =>
      expect(store.dispatched).toContainEqual({ type: "CLEAR_DELETE_ASSET_STATUS_CODE" }),
    );
  });
});
