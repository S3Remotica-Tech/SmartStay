/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import OtherHostel from "../../../Pages/Settings/ManagePG/OtherHostel";
import { renderWithStore, permissionState } from "../../testUtils";

const hostels = [
  { hostelId: "a", name: "Sunrise PG", city: "Chennai", mainImage: "http://img/a.png" },
  { hostelId: "b", name: "Moon PG", city: "Madurai", images: [{ image: "http://img/b.png" }] },
  { hostelId: "c", name: "Star PG", city: "Salem", initials: "SP" },
];

const setup = (hostelList = hostels, perms) => {
  const base = permissionState("Paying Guests", perms);
  return renderWithStore(<OtherHostel />, {
    preloadedState: { ...base, UsersList: { ...base.UsersList, hostelList } },
  });
};

describe("OtherHostel", () => {
  it("lists the other hostels with city and switch button", () => {
    setup();
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByText("Chennai")).toBeInTheDocument();
    expect(screen.getByTestId("other-hostel-switch-btn-b")).toBeInTheDocument();
    expect(screen.getAllByText("PG").length).toBe(3);
  });

  it("uses main image, first gallery image, then initials", () => {
    setup();
    expect(screen.getByAltText("Sunrise PG")).toHaveAttribute("src", "http://img/a.png");
    expect(screen.getByAltText("Moon PG")).toHaveAttribute("src", "http://img/b.png");
    expect(screen.getByText("SP")).toBeInTheDocument();
  });

  it("shows the empty state with no hostels", () => {
    setup([]);
    expect(screen.queryByText("Sunrise PG")).not.toBeInTheDocument();
  });

  it("shows permission denied without read access", () => {
    setup(hostels, { canRead: false, canWrite: true, canUpdate: true, canDelete: true });
    expect(screen.queryByText("Sunrise PG")).not.toBeInTheDocument();
  });
});
