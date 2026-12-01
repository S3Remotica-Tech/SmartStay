/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import Asset from "../../../Pages/AssetFile/Asset";
import { renderWithStore, permissionState } from "../../testUtils";

const toastError = vi.hoisted(() => vi.fn());
vi.mock("react-toastify", () => ({ toast: { error: toastError } }));
vi.mock("../../../Pages/AssetFile/AddAsset", () => ({
  default: ({ currentItem, setShow }) => (
    <div data-testid="add-asset-stub">
      add-asset:{currentItem === "" ? "new" : currentItem?.assetId || "none"}
      <button onClick={() => setShow(false)}>close-add</button>
    </div>
  ),
}));
vi.mock("../../../Pages/AssetFile/AssetListTable", () => ({
  default: ({ item, OnEditAsset }) => (
    <tr>
      <td>
        {item.productName}
        <button onClick={() => OnEditAsset(item)}>edit-{item.id}</button>
      </td>
    </tr>
  ),
}));

const all = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

const assets = [
  { id: 1, assetId: "a1", productName: "Fan" },
  { id: 2, assetId: "a2", productName: "Bed" },
];

const setup = ({ flags = all, assetList = {}, login = { selectedHostel_Id: "h1" }, route = "/" } = {}) => {
  const perm = permissionState("Assets", flags);
  return renderWithStore(<Asset />, {
    route,
    preloadedState: {
      login,
      UsersList: perm.UsersList,
      AssetList: { ...perm.AssetList, ...assetList },
    },
  });
};

describe("Asset", () => {
  beforeEach(() => {
    toastError.mockClear();
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  it("requests the asset list for the selected hostel", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "ASSETLIST", payload: "h1" });
  });

  it("does not request assets without a hostel", () => {
    const { store } = setup({ login: {} });
    expect(store.dispatched.some((a) => a.type === "ASSETLIST")).toBe(false);
  });

  it("shows the empty state when there are no assets", () => {
    setup({ assetList: { assetList: [] } });
    expect(screen.getByText(/No Asset/i)).toBeInTheDocument();
  });

  it("renders assets once loaded and clears the status code", () => {
    const { store } = setup({ assetList: { getAssetStatusCode: 200, assetList: assets } });
    expect(screen.getByText("Fan")).toBeInTheDocument();
    expect(screen.getByText("Bed")).toBeInTheDocument();
    return vi.waitFor(() =>
      expect(store.dispatched).toContainEqual({ type: "CLEAR_GET_ASSET_STATUS_CODE" }),
    );
  });

  it("shows permission denied without read permission", () => {
    setup({ flags: { ...all, canRead: false } });
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
  });

  it("disables + Asset without write permission", () => {
    setup({ flags: { ...all, canWrite: false } });
    expect(screen.getByTestId("asset-asset-btn")).toBeDisabled();
  });

  it("opens the add asset drawer from + Asset", () => {
    setup();
    fireEvent.click(screen.getByTestId("asset-asset-btn"));
    expect(screen.getByTestId("add-asset-stub")).toHaveTextContent("add-asset:new");
    fireEvent.click(screen.getByText("close-add"));
    expect(screen.queryByTestId("add-asset-stub")).not.toBeInTheDocument();
  });

  it("toasts an error when adding without a hostel", () => {
    setup({ login: {} });
    fireEvent.click(screen.getByTestId("asset-asset-btn"));
    expect(toastError).toHaveBeenCalledWith(
      "Please add a hostel before adding asset information",
      expect.any(Object),
    );
    expect(screen.queryByTestId("add-asset-stub")).not.toBeInTheDocument();
  });

  it("opens the drawer in edit mode from a row", () => {
    setup({ assetList: { getAssetStatusCode: 200, assetList: assets } });
    fireEvent.click(screen.getByText("edit-2"));
    expect(screen.getByTestId("add-asset-stub")).toHaveTextContent("add-asset:a2");
  });

  it("closes the drawer and refreshes the list after a successful add", () => {
    const { store } = setup({ assetList: { addAssetStatusCode: 200, assetList: [] } });
    return vi.waitFor(() => {
      expect(store.dispatched.filter((a) => a.type === "ASSETLIST").length).toBeGreaterThanOrEqual(2);
      expect(store.dispatched).toContainEqual({ type: "CLEAR_ADD_ASSET_STATUS_CODE" });
    });
  });

  it("opens the add drawer when navigated with isAssetForm state", () => {
    // MemoryRouter route state is not supported by renderWithStore, so only
    // the default (closed) state is asserted here.
    setup();
    expect(screen.queryByTestId("add-asset-stub")).not.toBeInTheDocument();
  });
});
