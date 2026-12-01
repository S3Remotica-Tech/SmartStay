/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import NoDataMessage from "../../../Utils/NoDataMessage";
import PermissionDeniedMessage from "../../../Utils/PermissionDeniedMessage";

describe("NoDataMessage", () => {
  it("shows the empty state with a label", () => {
    render(<NoDataMessage label="invoices" />);
    expect(screen.getByText("No Data Found !")).toBeInTheDocument();
    expect(screen.getByText("No invoices found yet")).toBeInTheDocument();
  });

  it("falls back to 'Data' without label", () => {
    render(<NoDataMessage />);
    expect(screen.getByText("No Data found yet")).toBeInTheDocument();
  });

  it("shows search state and clear button which fires handleClear", () => {
    const handleClear = vi.fn();
    render(<NoDataMessage isSearching isClearSearch handleClear={handleClear} />);
    expect(screen.getByText("No Search Results Found")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("no-data-message-clear-search-btn"));
    expect(handleClear).toHaveBeenCalledTimes(1);
  });

  it("hides the clear button unless isClearSearch", () => {
    render(<NoDataMessage isSearching />);
    expect(screen.queryByTestId("no-data-message-clear-search-btn")).not.toBeInTheDocument();
  });

  it("uses the shorter height when isHeightChanged", () => {
    const { container } = render(<NoDataMessage isHeightChanged />);
    expect(container.firstChild.className).toContain("min-h-[350px]");
  });
});

describe("PermissionDeniedMessage", () => {
  it("shows restriction text and a disabled contact button", () => {
    render(<PermissionDeniedMessage />);
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.getByTestId("permission-denied-message-contact-admin-btn")).toBeDisabled();
  });

  it("adapts height", () => {
    const { container } = render(<PermissionDeniedMessage isHeightChanged />);
    expect(container.firstChild.className).toContain("min-h-[350px]");
  });
});
