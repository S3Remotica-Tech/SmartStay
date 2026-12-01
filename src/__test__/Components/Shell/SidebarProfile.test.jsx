/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen, fireEvent } from "@testing-library/react";
import SidebarProfile from "../../../Components/SidebarProfile";
import "./matchMediaStub";
import { renderWithStore } from "../../testUtils";

const baseAccount = {
  initial: "JD",
  firstName: "John",
  lastName: "Doe",
  roleName: "Admin",
  mailId: "john@x.com",
  mobileNo: "9876543210",
};

const setup = ({ account = baseAccount, hostels = [], ...props } = {}) => {
  const handlers = {
    setShowProfileCard: vi.fn(),
    handleShowLogout: vi.fn(),
    handleShowsettingsGenaral: vi.fn(),
  };
  const utils = renderWithStore(
    <SidebarProfile
      profiles={null}
      stateData={{ accountList: account }}
      profilename="Fallback"
      payingGuestName="Sunrise PG"
      showProfileCard
      {...handlers}
      {...props}
    />,
    { preloadedState: { UsersList: { hostelList: hostels } } },
  );
  return { ...utils, ...handlers };
};

describe("SidebarProfile", () => {
  it("renders nothing when the card is closed", () => {
    setup({ showProfileCard: false });
    expect(screen.queryByTestId("sidebar-profile-logout-action")).not.toBeInTheDocument();
  });

  it("shows the account details, role and build version", () => {
    setup();
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("john@x.com")).toBeInTheDocument();
    expect(screen.getByText("9876543210")).toBeInTheDocument();
    expect(screen.getByText("Sunrise PG")).toBeInTheDocument();
    expect(screen.getByText("View Profile")).toBeInTheDocument();
    expect(screen.getByText(/^v\s/)).toBeInTheDocument();
  });

  it("shows initials when there is no profile picture", () => {
    setup();
    expect(screen.getByText("JD")).toBeInTheDocument();
    expect(screen.queryByAltText("profile")).not.toBeInTheDocument();
  });

  it("shows the profile picture when provided", () => {
    setup({ profiles: "http://img/p.png" });
    expect(screen.getByAltText("profile")).toHaveAttribute("src", "http://img/p.png");
    expect(screen.queryByText("JD")).not.toBeInTheDocument();
  });

  it("falls back to an empty initial block when no initial exists", () => {
    setup({ account: { ...baseAccount, initial: undefined } });
    expect(screen.queryByText("JD")).not.toBeInTheDocument();
  });

  it("uses profilename when firstName is missing", () => {
    setup({ account: { roleName: "Admin" } });
    expect(screen.getByText("Fallback")).toBeInTheDocument();
  });

  it("hides optional rows when data is missing", () => {
    setup({ account: { firstName: "A" }, payingGuestName: "" });
    expect(screen.queryByText("john@x.com")).not.toBeInTheDocument();
    expect(screen.queryByText("9876543210")).not.toBeInTheDocument();
    expect(screen.queryByText("Sunrise PG")).not.toBeInTheDocument();
  });

  it("tolerates a missing accountList", () => {
    setup({ stateData: {}, payingGuestName: "" });
    expect(screen.getByText("View Profile")).toBeInTheDocument();
  });

  it("shows a +N more hint when there are more than two hostels", () => {
    setup({ hostels: [{}, {}, {}, {}] });
    expect(screen.getByText("+2 more")).toBeInTheDocument();
  });

  it("shows no more-hint with two hostels or fewer", () => {
    setup({ hostels: [{}, {}] });
    expect(screen.queryByText(/more/)).not.toBeInTheDocument();
  });

  it("closes the card from the close icon", () => {
    const { setShowProfileCard } = setup();
    fireEvent.click(screen.getByTestId("sidebar-profile-show-profile-card-action"));
    expect(setShowProfileCard).toHaveBeenCalledWith(false);
  });

  it("opens settings from View Profile", () => {
    const { handleShowsettingsGenaral } = setup();
    fireEvent.click(screen.getByTestId("sidebar-profile-view-profile-manage-your-action"));
    expect(handleShowsettingsGenaral).toHaveBeenCalledTimes(1);
  });

  it("closes the card and requests logout", () => {
    const { setShowProfileCard, handleShowLogout } = setup();
    fireEvent.click(screen.getByTestId("sidebar-profile-logout-action"));
    expect(setShowProfileCard).toHaveBeenCalledWith(false);
    expect(handleShowLogout).toHaveBeenCalledTimes(1);
  });

  it("closes when the offcanvas backdrop is clicked", () => {
    const { setShowProfileCard } = setup();
    fireEvent.click(document.querySelector(".offcanvas-backdrop"));
    expect(setShowProfileCard).toHaveBeenCalledWith(false);
  });
});
