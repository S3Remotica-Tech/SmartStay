/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import SwichProperty from "../../../Pages/Settings/ManagePG/SwichProperty";
import { renderWithStore } from "../../testUtils";

const hostels = [
  { hostelId: "a", name: "Sunrise PG", city: "Chennai", mainImage: "http://img/a.png" },
  { hostelId: "b", name: "Moon PG", city: "Madurai", initials: "MP" },
];

const setup = (props = {}, usersList = { hostelList: hostels }) =>
  renderWithStore(<SwichProperty isOpen onClose={vi.fn()} {...props} />, {
    preloadedState: { UsersList: usersList },
  });

describe("SwichProperty", () => {
  it("renders nothing when closed but still loads the list", () => {
    const { store } = setup({ isOpen: false });
    expect(screen.queryByText("Switch Property")).not.toBeInTheDocument();
    expect(store.dispatched).toContainEqual({ type: "HOSTELLIST" });
  });

  it("requests the hostel list on mount", () => {
    const { store } = setup();
    expect(store.dispatched).toContainEqual({ type: "HOSTELLIST" });
  });

  it("lists hostels with image or initials", () => {
    setup();
    expect(screen.getByText("Switch Property")).toBeInTheDocument();
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByAltText("Sunrise PG")).toHaveAttribute("src", "http://img/a.png");
    expect(screen.getByText("MP")).toBeInTheDocument();
  });

  it("shows the empty state with no hostels", () => {
    setup({}, { hostelList: [] });
    expect(screen.queryByText("Sunrise PG")).not.toBeInTheDocument();
  });

  it("closes from the close button", () => {
    const close = vi.fn();
    setup({ onClose: close });
    fireEvent.click(screen.getByTestId("swich-property-close-btn"));
    expect(close).toHaveBeenCalled();
  });

  it("switching dispatches the selection and requests hostel details", () => {
    const { store } = setup();
    fireEvent.click(screen.getByTestId("swich-property-switch-hostel-btn-b"));
    expect(store.dispatched).toContainEqual({ type: "STORE_HOSTEL_DATA", payload: "b" });
    expect(store.dispatched).toContainEqual({ type: "PARTICULAR_HOSTEL_DETAILS", payload: { hostel_id: "b" } });
    const btn = screen.getByTestId("swich-property-switch-hostel-btn-b");
    expect(btn).toBeDisabled();
    expect(btn).toHaveTextContent("Switching...");
  });

  it("closes once the hostel details are loaded", () => {
    const close = vi.fn();
    setup({ onClose: close }, { hostelList: hostels, statuscodeForhotelDetailsinPg: 200 });
    expect(close).toHaveBeenCalled();
  });
});
