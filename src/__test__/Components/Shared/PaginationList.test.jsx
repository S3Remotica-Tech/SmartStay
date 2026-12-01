/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import PaginationList from "../../../Components/PaginationList";

describe("PaginationList", () => {
  it("renders nothing for 10 or fewer items", () => {
    const { container } = render(<PaginationList totalItems={10} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the range for the current page", () => {
    render(<PaginationList totalItems={45} currentPage={2} itemsPerPage={10} />);
    expect(screen.getByText("11 - 20")).toBeInTheDocument();
  });

  it("clamps the last range to total items", () => {
    render(<PaginationList totalItems={45} currentPage={5} itemsPerPage={10} />);
    expect(screen.getByText("41 - 45")).toBeInTheDocument();
    expect(screen.getByTestId("pagination-list-change-page-btn-2")).toBeDisabled();
  });

  it("navigates prev/next", () => {
    const onPageChange = vi.fn();
    render(<PaginationList totalItems={45} currentPage={2} itemsPerPage={10} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByTestId("pagination-list-change-page-btn"));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    fireEvent.click(screen.getByTestId("pagination-list-change-page-btn-2"));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it("disables previous on the first page", () => {
    render(<PaginationList totalItems={45} currentPage={1} itemsPerPage={10} />);
    expect(screen.getByTestId("pagination-list-change-page-btn")).toBeDisabled();
  });

  it("changes page size and resets to page 1", () => {
    const onPageSizeChange = vi.fn();
    const onPageChange = vi.fn();
    render(
      <PaginationList
        totalItems={100}
        currentPage={3}
        itemsPerPage={10}
        onPageSizeChange={onPageSizeChange}
        onPageChange={onPageChange}
      />,
    );
    fireEvent.change(screen.getByTestId("pagination-list-select"), { target: { value: "20" } });
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("corrects an out-of-range current page", () => {
    const onPageChange = vi.fn();
    render(<PaginationList totalItems={25} currentPage={9} itemsPerPage={10} onPageChange={onPageChange} />);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("uses larger options on wide screens", () => {
    const original = window.innerWidth;
    window.innerWidth = 1600;
    render(<PaginationList totalItems={100} itemsPerPage={20} />);
    expect(screen.getByRole("option", { name: "80 / page" })).toBeInTheDocument();
    window.innerWidth = original;
  });
});
