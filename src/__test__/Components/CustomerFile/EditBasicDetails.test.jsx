/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import EditBasicDetails from "../../../Pages/CustomerFile/EditBasicDetails";
import { renderWithStore } from "../../testUtils";

const details = {
  customerId: "c1",
  firstName: "Ravi",
  lastName: "Kumar",
  mobileNo: "9876543210",
  emailId: "ravi@x.com",
  profilePic: "pic.png",
  address: { houseNo: "1", streetName: "Main", landmark: "L", pincode: "600001", city: "Chennai", state: "TN" },
};

const setup = (props = {}, users = {}) =>
  renderWithStore(<EditBasicDetails show handleClose={vi.fn()} basicDetails={details} {...props} />, {
    preloadedState: { createAccount: {}, UsersList: users },
  });

const change = (id, value) => fireEvent.change(screen.getByTestId(id), { target: { value } });
const submit = () => fireEvent.click(screen.getByTestId("edit-basic-details-update-btn"));

describe("EditBasicDetails", () => {
  it("renders nothing when hidden", () => {
    setup({ show: false });
    expect(screen.queryByText("Edit Basic Details")).not.toBeInTheDocument();
  });

  it("prefills from basicDetails", () => {
    setup();
    expect(screen.getByTestId("edit-basic-details-first-name-input")).toHaveValue("Ravi");
    expect(screen.getByTestId("edit-basic-details-last-name-input")).toHaveValue("Kumar");
    expect(screen.getByTestId("edit-basic-details-email-input")).toHaveValue("ravi@x.com");
    expect(screen.getByTestId("edit-basic-details-mobile-number-input")).toHaveValue("9876543210");
  });

  it("closes from icon and Cancel", () => {
    const close = vi.fn();
    setup({ handleClose: close });
    fireEvent.click(screen.getByTestId("edit-basic-details-close-icon"));
    fireEvent.click(screen.getByTestId("edit-basic-details-cancel-btn"));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it("detects no changes", () => {
    const { store } = setup();
    submit();
    expect(screen.getByText("No changes detected")).toBeInTheDocument();
    expect(store.dispatched.find((a) => a.type === "EDITBASICDETAILS")).toBeUndefined();
  });

  it("requires a first name", () => {
    setup();
    change("edit-basic-details-first-name-input", "");
    submit();
    expect(screen.getByText("Please Enter First Name")).toBeInTheDocument();
  });

  it("strips special characters from names", () => {
    setup();
    change("edit-basic-details-first-name-input", "Ra@vi!");
    expect(screen.getByTestId("edit-basic-details-first-name-input")).toHaveValue("Ravi");
  });

  it("requires a mobile number", () => {
    setup();
    change("edit-basic-details-mobile-number-input", "");
    submit();
    expect(screen.getByText("Please Enter Mobile Number")).toBeInTheDocument();
  });

  it("validates the mobile number", () => {
    setup();
    change("edit-basic-details-mobile-number-input", "12345");
    expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
  });

  it("validates the email", () => {
    setup();
    change("edit-basic-details-email-input", "bad-email");
    // the source message contains a double space
    expect(
      screen.getAllByText((_, el) => el?.textContent === "Please Enter  Valid Email Id").length,
    ).toBeGreaterThan(0);
  });

  it("dispatches EDITBASICDETAILS with a capitalised name", () => {
    const { store } = setup();
    change("edit-basic-details-first-name-input", "SURESH");
    submit();
    const action = store.dispatched.find((a) => a.type === "EDITBASICDETAILS");
    expect(action.payload.customerId).toBe("c1");
    expect(action.payload.payloads).toMatchObject({
      firstName: "Suresh",
      lastName: "Kumar",
      mailId: "ravi@x.com",
      mobile: "9876543210",
      city: "Chennai",
      street: "Main",
    });
    expect(screen.getByTestId("edit-basic-details-update-btn")).toBeDisabled();
  });

  it("shows the duplicate mobile error from the store", () => {
    setup({}, { alreadyMobileBasicError: "Mobile already exists" });
    expect(screen.getByText("Mobile already exists")).toBeInTheDocument();
  });
});
