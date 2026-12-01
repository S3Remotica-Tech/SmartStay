/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";
import NoDataFormat from "../../../Utils/NoData";

const withPerm = (ui, canWrite = true) =>
  renderWithStore(ui, {
    preloadedState: permissionState("Paying Guests", {
      canRead: true,
      canWrite,
      canUpdate: true,
      canDelete: true,
    }),
  });

describe("NoData (NoDataFormat)", () => {
  it("shows label and subLabel", () => {
    withPerm(<NoDataFormat label="No floors" subLabel="Add one" />);
    expect(screen.getByText("No floors")).toBeInTheDocument();
    expect(screen.getByText("Add one")).toBeInTheDocument();
  });

  it("shows search state with clear button", () => {
    const handleClear = vi.fn();
    withPerm(<NoDataFormat isSearching isClearSearch handleClear={handleClear} />);
    expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("no-data-clear-search-btn"));
    expect(handleClear).toHaveBeenCalled();
  });

  it("Floor mode shows Add Floor (enabled with permission) and disabled Watch Demo", () => {
    const handleAddFloor = vi.fn();
    withPerm(<NoDataFormat label="L" subLabel="S" isWay="Floor" handleAddFloor={handleAddFloor} />);
    fireEvent.click(screen.getByTestId("no-data-add-floor-btn"));
    expect(handleAddFloor).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("no-data-watch-demo-btn")).toBeDisabled();
  });

  it("disables Add Floor without write permission", () => {
    withPerm(<NoDataFormat label="L" subLabel="S" isWay="Floor" />, false);
    expect(screen.getByTestId("no-data-add-floor-btn")).toBeDisabled();
  });

  it("Room mode shows Add Room and fires handler", () => {
    const handleAddRoom = vi.fn();
    withPerm(<NoDataFormat label="L" subLabel="S" isWay="Room" handleAddRoom={handleAddRoom} />);
    fireEvent.click(screen.getByTestId("no-data-add-room-btn"));
    expect(handleAddRoom).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("no-data-add-floor-btn")).not.toBeInTheDocument();
  });

  it("disables Add Room without write permission", () => {
    withPerm(<NoDataFormat label="L" subLabel="S" isWay="Room" />, false);
    expect(screen.getByTestId("no-data-add-room-btn")).toBeDisabled();
  });
});
