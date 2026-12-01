/* eslint-env vitest */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import ParentsGuardian from "../../../Pages/CustomerFile/Parents&Guardian";
import { renderWithStore, permissionState } from "../../testUtils";

const contacts = [
  { contactId: "k1", fullName: "Anand", country: "91", mobile: "9000000001", occupation: "Teacher", relationship: "Father" },
  { contactId: "k2", fullName: "Meena", country: "91", mobile: "9000000002", occupation: "Nurse", relationship: "Mother" },
];

const setup = (list = contacts) =>
  renderWithStore(<ParentsGuardian additionalContact={list} />, {
    preloadedState: permissionState("Customers"),
  });

describe("ParentsGuardian", () => {
  it("renders nothing for no contacts", () => {
    setup([]);
    expect(screen.queryByText(/Contact 1/)).not.toBeInTheDocument();
  });

  it("lists the contacts with numbering and phone", () => {
    setup();
    expect(screen.getByText("Contact 1")).toBeInTheDocument();
    expect(screen.getByText("Contact 2")).toBeInTheDocument();
    expect(screen.getByText(/\+91\s+9000000001/)).toBeInTheDocument();
  });

  it("keeps details collapsed until a row is clicked, then toggles", () => {
    setup();
    expect(screen.queryByText("Guardian Occupation")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("parents-guardian-contact-action-k1"));
    expect(screen.getByText("Guardian Occupation")).toBeInTheDocument();
    expect(screen.getByText("Relationship to Tenant")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("parents-guardian-contact-action-k2"));
    expect(screen.getAllByText("Guardian Occupation")).toHaveLength(1);
    fireEvent.click(screen.getByTestId("parents-guardian-contact-action-k2"));
    expect(screen.queryByText("Guardian Occupation")).not.toBeInTheDocument();
  });

  it("keeps the edit button disabled", () => {
    setup();
    expect(screen.getByTestId("parents-guardian-btn-k1")).toBeDisabled();
  });
});
