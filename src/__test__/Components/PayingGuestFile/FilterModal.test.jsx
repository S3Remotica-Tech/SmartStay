/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import FilterPanel from "../../../Pages/PayingGuestFile/FilterModal";

const chip = (label, idx = 0) => screen.getAllByTestId(`filter-modal-filter-change-btn-${label}`)[idx];
const isSelected = (el) => el.className.includes("bg-[#F0F4FF]");

describe("FilterModal", () => {
  it("renders nothing when closed", () => {
    render(<FilterPanel isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByText("Filters")).not.toBeInTheDocument();
  });

  it("renders the four sections with All selected", () => {
    render(<FilterPanel isOpen onClose={vi.fn()} />);
    expect(screen.getByText("Bed Status")).toBeInTheDocument();
    expect(screen.getByText("Room Type")).toBeInTheDocument();
    expect(screen.getByText("Tenant Status")).toBeInTheDocument();
    expect(screen.getByText("Payment Status")).toBeInTheDocument();
    screen.getAllByTestId("filter-modal-filter-change-btn-All").forEach((b) => expect(isSelected(b)).toBe(true));
  });

  it("selecting an option unselects All; unselecting the last reverts to All", () => {
    render(<FilterPanel isOpen onClose={vi.fn()} />);
    fireEvent.click(chip("Available"));
    expect(isSelected(chip("Available"))).toBe(true);
    expect(isSelected(chip("All", 0))).toBe(false);
    fireEvent.click(chip("Available"));
    expect(isSelected(chip("Available"))).toBe(false);
    expect(isSelected(chip("All", 0))).toBe(true);
  });

  it("choosing All clears other selections in the section", () => {
    render(<FilterPanel isOpen onClose={vi.fn()} />);
    fireEvent.click(chip("Available"));
    fireEvent.click(chip("Occupied"));
    fireEvent.click(chip("All", 0));
    expect(isSelected(chip("Available"))).toBe(false);
    expect(isSelected(chip("Occupied"))).toBe(false);
  });

  it("Clear All resets every section", () => {
    render(<FilterPanel isOpen onClose={vi.fn()} />);
    fireEvent.click(chip("Available"));
    fireEvent.click(chip("2 Sharing"));
    fireEvent.click(screen.getByTestId("filter-modal-clear-all-btn"));
    expect(isSelected(chip("Available"))).toBe(false);
    expect(isSelected(chip("2 Sharing"))).toBe(false);
  });

  it("calls onClose from the close button", () => {
    const onClose = vi.fn();
    render(<FilterPanel isOpen onClose={onClose} />);
    fireEvent.click(screen.getByTestId("filter-modal-close-btn"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
