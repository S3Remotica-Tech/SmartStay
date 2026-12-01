/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("react-select", () => ({
  default: ({ options, value, onChange }) => (
    <select
      data-testid="mock-select"
      value={value?.value}
      onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value))}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

import ApiPagination from "../../../Components/ApiPagination";

const base = { totalPages: 5, totalRecords: 45, size: 10 };

describe("ApiPagination", () => {
  it("shows the range using 0-based pages by default", () => {
    render(<ApiPagination {...base} currentPage={1} onPageChange={() => {}} />);
    expect(screen.getByText("11 - 20")).toBeInTheDocument();
  });

  it("shows the range using 1-based pages for tenant pagination", () => {
    render(<ApiPagination {...base} currentPage={5} isTenantPagination onPageChange={() => {}} />);
    expect(screen.getByText("41 - 45")).toBeInTheDocument();
  });

  it("shows 0 - 0 when there are no records", () => {
    render(<ApiPagination totalPages={0} totalRecords={0} currentPage={0} size={10} onPageChange={() => {}} />);
    expect(screen.getByText("0 - 0")).toBeInTheDocument();
    expect(screen.getByTestId("api-pagination-change-page-btn-2")).toBeDisabled();
  });

  it("emits 0-based pages on navigation", () => {
    const onPageChange = vi.fn();
    render(<ApiPagination {...base} currentPage={2} onPageChange={onPageChange} />);
    fireEvent.click(screen.getByTestId("api-pagination-change-page-btn"));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    fireEvent.click(screen.getByTestId("api-pagination-change-page-btn-2"));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it("emits 1-based pages for tenant pagination", () => {
    const onPageChange = vi.fn();
    render(<ApiPagination {...base} currentPage={2} isTenantPagination onPageChange={onPageChange} />);
    fireEvent.click(screen.getByTestId("api-pagination-change-page-btn-2"));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });

  it("disables previous on first page and next on last page", () => {
    const { rerender } = render(<ApiPagination {...base} currentPage={0} onPageChange={() => {}} />);
    expect(screen.getByTestId("api-pagination-change-page-btn")).toBeDisabled();
    rerender(<ApiPagination {...base} currentPage={4} onPageChange={() => {}} />);
    expect(screen.getByTestId("api-pagination-change-page-btn-2")).toBeDisabled();
  });

  it("changing page size calls onSizeChange and resets the page", () => {
    const onSizeChange = vi.fn();
    const onPageChange = vi.fn();
    render(<ApiPagination {...base} currentPage={2} onSizeChange={onSizeChange} onPageChange={onPageChange} />);
    fireEvent.change(screen.getByTestId("mock-select"), { target: { value: "50" } });
    expect(onSizeChange).toHaveBeenCalledWith(50);
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
