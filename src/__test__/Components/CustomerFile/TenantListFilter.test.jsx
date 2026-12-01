/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeAll } from "vitest";
import { screen, fireEvent } from "@testing-library/react";

vi.mock("react-select", () => ({
  default: ({ options, value, onChange, placeholder, isMulti }) => (
    <select
      aria-label={placeholder}
      multiple={!!isMulti}
      value={isMulti ? (value || []).map((v) => v.value) : value?.value || ""}
      onChange={(e) => {
        const picked = Array.from(e.target.selectedOptions).map((o) => options.find((x) => x.value === o.value));
        onChange(isMulti ? picked : picked[0]);
      }}
    >
      {!isMulti && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
  components: { Option: () => null },
}));

// react-bootstrap Offcanvas reads window.matchMedia, which jsdom lacks.
beforeAll(() => {
  window.matchMedia =
    window.matchMedia ||
    (() => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
});

import TenantListFilter from "../../../Pages/CustomerFile/TenantListFilter";
import { renderWithStore } from "../../testUtils";

const filterOptions = {
  status: [
    { name: "All", type: "ALL" },
    { name: "Active", type: "ACTIVE" },
    { name: "Booked", type: "BOOKED" },
  ],
  periods: [{ name: "This Month", type: "THIS_MONTH" }],
  sharingType: [{ name: "2 Sharing", type: "2" }],
};

const setup = (props = {}, users = {}) =>
  renderWithStore(<TenantListFilter show handleClose={vi.fn()} size={10} {...props} />, {
    preloadedState: {
      login: { selectedHostel_Id: "h1" },
      createAccount: {},
      UsersList: { Users: { filterOptions }, ...users },
    },
  });

describe("TenantListFilter", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("System Filter")).not.toBeInTheDocument();
  });

  it("renders the filter fields", () => {
    setup();
    expect(screen.getByText("System Filter")).toBeInTheDocument();
    expect(screen.getByTestId("tenant-list-filter-tenant-name-input")).toBeInTheDocument();
    expect(screen.getByText("Tenant Status")).toBeInTheDocument();
    expect(screen.getByText("Sharing Type")).toBeInTheDocument();
  });

  it("closes from the close icon", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("tenant-list-filter-close-icon"));
    expect(close).toHaveBeenCalled();
  });

  it("applies the name, period and sharing filters", () => {
    const { store } = setup({ size: 20 });
    fireEvent.change(screen.getByTestId("tenant-list-filter-tenant-name-input"), { target: { value: "Ravi" } });
    fireEvent.change(screen.getByLabelText("Select"), { target: { value: "THIS_MONTH" } });
    fireEvent.change(screen.getByLabelText("Select Share Type..."), { target: { value: "2" } });
    fireEvent.click(screen.getByTestId("tenant-list-filter-apply-btn"));
    expect(store.dispatched).toContainEqual({
      type: "USERLIST",
      payload: { hostel_id: "h1", page: 1, size: 20, name: "Ravi", period: "THIS_MONTH", sharingType: "2" },
    });
    const saved = store.dispatched.find((a) => a.type === "SET_TENANT_TABLE_FILTERS");
    expect(saved.payload).toMatchObject({ search: "Ravi", period: "THIS_MONTH", periodLabel: "This Month", sharingType: "2" });
  });

  it("joins the selected statuses without ALL", () => {
    const { store } = setup();
    const select = screen.getByLabelText("Select Status");
    fireEvent.change(select, { target: { value: "ACTIVE" } });
    fireEvent.click(screen.getByTestId("tenant-list-filter-apply-btn"));
    const user = store.dispatched.find((a) => a.type === "USERLIST");
    expect(user.payload.type).toBe("ACTIVE");
  });

  it("resets the fields", () => {
    setup();
    const input = screen.getByTestId("tenant-list-filter-tenant-name-input");
    fireEvent.change(input, { target: { value: "Ravi" } });
    fireEvent.click(screen.getByTestId("tenant-list-filter-reset-btn"));
    expect(input).toHaveValue("");
  });

  it("restores saved filters when opened", () => {
    setup({}, { tenantFilters: { search: "Saved", status: ["ACTIVE"], period: "THIS_MONTH", sharingType: "2" } });
    expect(screen.getByTestId("tenant-list-filter-tenant-name-input")).toHaveValue("Saved");
  });

  it("does not dispatch without a selected hostel", () => {
    const { store } = renderWithStore(<TenantListFilter show handleClose={vi.fn()} size={10} />, {
      preloadedState: { login: {}, createAccount: {}, UsersList: { Users: { filterOptions } } },
    });
    fireEvent.click(screen.getByTestId("tenant-list-filter-apply-btn"));
    expect(store.dispatched.find((a) => a.type === "USERLIST")).toBeUndefined();
  });
});
