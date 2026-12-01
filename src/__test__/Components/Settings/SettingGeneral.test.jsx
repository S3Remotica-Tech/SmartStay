/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import SettingGeneral from "../../../Pages/Settings/SettingGeneral";
import { permissionState } from "../../testUtils";

// Child screens have their own behaviour (and tests); these stand-ins show which is mounted
// and expose the callbacks the page hands over.
vi.mock("../../../Components/Logout", () => ({
  default: ({ handleClose }) => (
    <div data-testid="logout">
      <button type="button" data-testid="logout-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Settings/RecentActivity", () => ({ default: () => <div data-testid="recent-activity" /> }));
vi.mock("../../../Pages/Settings/ManagedUsers", () => ({ default: () => <div data-testid="managed-users" /> }));
vi.mock("../../../Utils/ComingSoon", () => ({ default: () => <div data-testid="coming-soon" /> }));
vi.mock("../../../Pages/Settings/AdminChangePassword", () => ({
  default: ({ handleClose }) => (
    <div data-testid="admin-change-password">
      <button type="button" data-testid="admin-change-password-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Settings/AdminProfileEdit", () => ({
  default: ({ handleClose }) => (
    <div data-testid="admin-profile-edit">
      <button type="button" data-testid="admin-profile-edit-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Settings/ResetPin/ConfirmIdentity", () => ({
  default: ({ handleClose, onVerifySuccess }) => (
    <div data-testid="confirm-identity">
      <button type="button" data-testid="confirm-identity-close" onClick={handleClose}>
        close
      </button>
      <button type="button" data-testid="confirm-identity-ok" onClick={onVerifySuccess}>
        ok
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Settings/ResetPin/VerifyOtp", () => ({
  default: ({ handleClose, onConfirmSuccess }) => (
    <div data-testid="verify-otp">
      <button type="button" data-testid="verify-otp-close" onClick={handleClose}>
        close
      </button>
      <button type="button" data-testid="verify-otp-ok" onClick={onConfirmSuccess}>
        ok
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/Settings/ResetPin/ResetMpin", () => ({
  default: ({ handleClose }) => (
    <div data-testid="reset-mpin">
      <button type="button" data-testid="reset-mpin-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

// The state dropdown as a plain list of buttons.
vi.mock("react-select", async () => {
  const React = await import("react");
  const Select = ({ options = [], value, onChange }) =>
    React.createElement(
      "div",
      null,
      React.createElement("span", { "data-role": "value" }, value?.label || ""),
      options.map((o) =>
        React.createElement("button", { key: o.value, type: "button", onClick: () => onChange(o) }, o.label),
      ),
    );
  return { default: Select };
});

vi.mock("browser-image-compression", () => ({
  default: vi.fn(async (file) => ({ compressed: true, name: file.name })),
}));
import imageCompression from "browser-image-compression";

const account = {
  roleId: 1,
  firstName: "Charles",
  lastName: "Jebin",
  initial: "CJ",
  profilePic: "",
  roleName: "Owner",
  lastUpdated: "01 Mar 2025",
  countryCode: "91",
  mobileNo: "9876543210",
  mailId: "owner@example.com",
};

const masters = [
  {
    userId: 7,
    firstName: "Meena",
    lastName: "Iyer",
    initials: "MI",
    profilePic: "",
    roleName: "Manager",
    countryCode: "91",
    mobileNo: "9000000001",
    mailId: "meena@example.com",
    houseNo: "12",
    street: "MG Road",
    landmark: "Near park",
    pincode: "600001",
    city: "Chennai",
    state: "Tamil Nadu",
  },
  {
    userId: 8,
    firstName: "Ravi",
    lastName: "Kumar",
    initials: "RK",
    profilePic: "http://img/ravi.png",
    roleName: "Accountant",
    countryCode: "91",
    mobileNo: "9000000002",
    mailId: "ravi@example.com",
    houseNo: "",
    street: "",
    landmark: "",
    pincode: "600002",
    city: "Madurai",
    state: "Kerala",
  },
];

const ALL = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };
const LOADED = { StatusCodeforGetGeneral: 200, settingGetGeneralData: masters };

const setup = ({ perms = ALL, acct = account, settings = {}, createAccount = {}, usersList = {} } = {}) => {
  const dispatched = [];
  const perm = permissionState("User", perms);
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PATCH") {
        return { ...state, [action.slice]: { ...state[action.slice], ...action.patch } };
      }
      return state;
    },
    {
      ...perm,
      login: { selectedHostel_Id: "h1" },
      UsersList: { ...perm.UsersList, ...usersList },
      Settings: { ...settings },
      createAccount: { accountList: acct, ...createAccount },
    },
  );
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <SettingGeneral />
      </MemoryRouter>
    </Provider>,
  );
  const patch = (slice, values) =>
    act(() => {
      store.dispatch({ type: "TEST_PATCH", slice, patch: values });
    });
  return { store, dispatched, patch, ...utils };
};

const t = (suffix) => screen.getByTestId(`setting-general-${suffix}`);
const q = (suffix) => screen.queryByTestId(`setting-general-${suffix}`);
const ofType = (list, type) => list.filter((a) => a.type === type);
const type = (suffix, value) => fireEvent.change(t(suffix), { target: { value } });

const openMenu = () => fireEvent.click(t("open-menu-action"));
const openAdd = () => fireEvent.click(t("create-master-btn"));
const openItemMenu = (userId) => fireEvent.click(t(`handlegeneralform-action-${userId}`));
const openEdit = (userId = 7) => {
  openItemMenu(userId);
  fireEvent.click(t(`edit-action-2-${userId}`));
};

const fillValid = (over = {}) => {
  const v = {
    first: "Asha",
    last: "Rao",
    phone: "9876543210",
    email: "asha@example.com",
    password: "Abcdef1!",
    house: "12 A",
    street: "MG Road",
    landmark: "Near park",
    pincode: "600001",
    city: "Chennai",
    state: "Tamil Nadu",
    ...over,
  };
  type("first-name-input", v.first);
  type("last-name-input", v.last);
  type("mobile-number-input", v.phone);
  type("email-id-input", v.email);
  if (q("password-input")) type("password-input", v.password);
  type("flat-house-no-building-company-input", v.house);
  type("area-street-sector-village-input", v.street);
  type("landmark-input", v.landmark);
  type("pincode-input", v.pincode);
  type("town-city-input", v.city);
  fireEvent.click(within(t("state-select")).getByText(v.state));
};

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  URL.createObjectURL = vi.fn(() => "blob:preview");
  imageCompression.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("SettingGeneral", () => {
  describe("page and permissions", () => {
    it("renders the title and Create Master button", () => {
      setup();
      expect(screen.getByText("General Settings")).toBeInTheDocument();
      expect(t("create-master-btn")).toHaveTextContent("+ Create Master");
    });

    it("lets a user with write access create a master", () => {
      setup();
      expect(t("create-master-btn")).toBeEnabled();
    });

    it("disables Create Master without write access", () => {
      setup({ perms: { ...ALL, canWrite: false } });
      expect(t("create-master-btn")).toBeDisabled();
      openAdd();
      expect(screen.queryByText("Add General")).not.toBeInTheDocument();
    });

    it("shows permission denied, and nothing else, without read access", () => {
      setup({ perms: { ...ALL, canRead: false }, settings: LOADED });
      expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
      expect(screen.queryByText("Meena Iyer")).not.toBeInTheDocument();
      expect(q("active-tab-action-masters")).not.toBeInTheDocument();
    });

    it("asks for the masters once when the page opens", () => {
      const { dispatched } = setup();
      expect(ofType(dispatched, "GETALLGENERAL")).toHaveLength(1);
    });

    it("shows a spinner briefly while the masters load", async () => {
      const { container } = setup();
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
      await waitFor(() => expect(container.querySelector(".animate-spin")).not.toBeInTheDocument());
    });

    it("clears an access-restriction error shortly after it appears", async () => {
      const { dispatched } = setup({ usersList: { accessRestrictionError: "denied" } });
      expect(ofType(dispatched, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(0);
      await waitFor(() => expect(ofType(dispatched, "ACCESS_RESTRICTION_ERROR_REMOVE")).toHaveLength(1));
    });

    it("clears a network error after three seconds", () => {
      vi.useFakeTimers();
      const { dispatched } = setup({ createAccount: { networkError: true } });
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });

  describe("account card (owner)", () => {
    it("shows the owner's name, role, update time, phone and email", () => {
      setup();
      expect(screen.getByText("Charles Jebin")).toBeInTheDocument();
      expect(screen.getByText("Owner")).toBeInTheDocument();
      expect(screen.getByText("01 Mar 2025")).toBeInTheDocument();
      expect(screen.getByText(/9876543210/)).toBeInTheDocument();
      expect(screen.getByText("owner@example.com")).toBeInTheDocument();
    });

    it("shows initials without a photo and the photo when there is one", () => {
      const { unmount } = setup();
      expect(screen.getByText("CJ")).toBeInTheDocument();
      unmount();
      setup({ acct: { ...account, profilePic: "http://img/owner.png" } });
      expect(screen.getByAltText("profile")).toHaveAttribute("src", "http://img/owner.png");
    });

    it("is hidden for other roles", () => {
      setup({ acct: { ...account, roleId: 3 } });
      expect(screen.queryByText("Charles Jebin")).not.toBeInTheDocument();
      expect(q("open-menu-action")).not.toBeInTheDocument();
    });

    it("opens a menu with Edit and Change Password", () => {
      setup();
      expect(q("edit-action")).not.toBeInTheDocument();
      openMenu();
      expect(t("edit-action")).toHaveTextContent("Edit");
      expect(t("change-password-action")).toHaveTextContent("Change Password");
      expect(q("reset-m-pin-action")).not.toBeInTheDocument(); // development only
    });

    it("closes the menu on a click outside", () => {
      setup();
      openMenu();
      fireEvent.mouseDown(document.body);
      expect(q("edit-action")).not.toBeInTheDocument();
    });

    it("opens the profile editor and clears its errors when closed", () => {
      const { dispatched } = setup();
      openMenu();
      fireEvent.click(t("edit-action"));
      expect(screen.getByTestId("admin-profile-edit")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("admin-profile-edit-close"));
      expect(screen.queryByTestId("admin-profile-edit")).not.toBeInTheDocument();
      expect(ofType(dispatched, "REMOVE_UPDATE_PROFILE_ERROR")).toHaveLength(1);
      expect(ofType(dispatched, "REMOVE_UPDATE_PROFILE_PHONE_NUM_ERROR")).toHaveLength(1);
    });

    it("opens change password and clears its error when closed", () => {
      const { dispatched } = setup();
      openMenu();
      fireEvent.click(t("change-password-action"));
      expect(screen.getByTestId("admin-change-password")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("admin-change-password-close"));
      expect(screen.queryByTestId("admin-change-password")).not.toBeInTheDocument();
      expect(ofType(dispatched, "REMOVE_UPDATE_CHANGEPASSWORD_ERROR")).toHaveLength(1);
    });

    it("greys out Edit and Change Password without update access and does nothing when clicked", () => {
      setup({ perms: { ...ALL, canUpdate: false } });
      openMenu();
      expect(t("edit-action").className).toContain("cursor-not-allowed");
      fireEvent.click(t("edit-action")); // also closes the menu
      openMenu();
      fireEvent.click(t("change-password-action"));
      expect(screen.queryByTestId("admin-profile-edit")).not.toBeInTheDocument();
      expect(screen.queryByTestId("admin-change-password")).not.toBeInTheDocument();
    });

    it("logs out through the Logout dialog", () => {
      setup();
      fireEvent.click(t("logout-btn"));
      expect(screen.getByTestId("logout")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("logout-close"));
      expect(screen.queryByTestId("logout")).not.toBeInTheDocument();
    });

    describe("in development: Reset m-Pin", () => {
      beforeEach(() => vi.stubEnv("MODE", "development"));

      it("is offered in the menu", () => {
        setup();
        openMenu();
        expect(t("reset-m-pin-action")).toHaveTextContent("Reset m-Pin");
      });

      it("walks through identity, OTP and the new m-Pin", () => {
        setup();
        openMenu();
        fireEvent.click(t("reset-m-pin-action"));
        expect(screen.getByTestId("confirm-identity")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("confirm-identity-ok"));
        expect(screen.queryByTestId("confirm-identity")).not.toBeInTheDocument();
        expect(screen.getByTestId("verify-otp")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("verify-otp-ok"));
        expect(screen.queryByTestId("verify-otp")).not.toBeInTheDocument();
        expect(screen.getByTestId("reset-mpin")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("reset-mpin-close"));
        expect(screen.queryByTestId("reset-mpin")).not.toBeInTheDocument();
      });

      it.each([
        ["identity step", "confirm-identity", "confirm-identity-close", null],
        ["OTP step", "verify-otp", "verify-otp-close", "confirm-identity-ok"],
      ])("can be cancelled at the %s", (_label, stub, closeId, advance) => {
        setup();
        openMenu();
        fireEvent.click(t("reset-m-pin-action"));
        if (advance) fireEvent.click(screen.getByTestId(advance));
        fireEvent.click(screen.getByTestId(closeId));
        expect(screen.queryByTestId(stub)).not.toBeInTheDocument();
        expect(screen.queryByTestId("reset-mpin")).not.toBeInTheDocument();
      });

      it("does nothing without update access", () => {
        setup({ perms: { ...ALL, canUpdate: false } });
        openMenu();
        fireEvent.click(t("reset-m-pin-action"));
        expect(screen.queryByTestId("confirm-identity")).not.toBeInTheDocument();
      });
    });
  });

  describe("tabs", () => {
    it("opens on Masters", () => {
      setup({ settings: LOADED });
      expect(screen.getByText("Meena Iyer")).toBeInTheDocument();
      expect(screen.queryByTestId("managed-users")).not.toBeInTheDocument();
    });

    it("shows Managed Users", () => {
      setup({ settings: LOADED });
      fireEvent.click(t("active-tab-action-users"));
      expect(screen.getByTestId("managed-users")).toBeInTheDocument();
      expect(screen.queryByText("Meena Iyer")).not.toBeInTheDocument();
    });

    it("shows Coming Soon for Recent Activity outside development", () => {
      setup();
      fireEvent.click(t("active-tab-action-recent"));
      expect(screen.getByTestId("coming-soon")).toBeInTheDocument();
      expect(screen.queryByTestId("recent-activity")).not.toBeInTheDocument();
    });

    it("shows Recent Activity in development", () => {
      vi.stubEnv("MODE", "development");
      setup();
      fireEvent.click(t("active-tab-action-recent"));
      expect(screen.getByTestId("recent-activity")).toBeInTheDocument();
    });

    it("returns to the masters list", () => {
      setup({ settings: LOADED });
      fireEvent.click(t("active-tab-action-users"));
      fireEvent.click(t("active-tab-action-masters"));
      expect(screen.getByText("Meena Iyer")).toBeInTheDocument();
    });

    it("underlines the selected tab only", () => {
      setup({ settings: LOADED });
      const underline = (key) => t(`active-tab-action-${key}`).querySelector(".bg-\\[\\#1E45E1\\]");
      expect(underline("masters")).toBeInTheDocument();
      expect(underline("users")).not.toBeInTheDocument();
      fireEvent.click(t("active-tab-action-users"));
      expect(underline("users")).toBeInTheDocument();
      expect(underline("masters")).not.toBeInTheDocument();
    });
  });

  describe("masters list", () => {
    it.each([[200], [201], [204]])("shows the masters after a %i response", (code) => {
      setup({ settings: { StatusCodeforGetGeneral: code, settingGetGeneralData: masters } });
      expect(screen.getByText("Meena Iyer")).toBeInTheDocument();
      expect(screen.getByText("Ravi Kumar")).toBeInTheDocument();
    });

    it("shows each master's role, phone and email", () => {
      setup({ settings: LOADED });
      expect(screen.getByText("Manager")).toBeInTheDocument();
      expect(screen.getByText(/\+91 9000000001/)).toBeInTheDocument();
      expect(screen.getByText("meena@example.com")).toBeInTheDocument();
      expect(screen.getAllByText("Profile last updated")).toHaveLength(2);
    });

    it("shows initials without a photo and the photo when there is one", () => {
      setup({ settings: LOADED });
      expect(screen.getByText("MI")).toBeInTheDocument();
      expect(screen.getByAltText("Ravi")).toHaveAttribute("src", "http://img/ravi.png");
    });

    it("clears the loaded result from the store shortly afterwards", async () => {
      const { dispatched } = setup({ settings: LOADED });
      await waitFor(() => expect(ofType(dispatched, "CLEAR_GET_ALL_GENERAL")).toHaveLength(1), { timeout: 2500 });
    });

    it("shows the empty message when there are no masters", () => {
      setup({ settings: { StatusCodeforGetGeneral: 204, settingGetGeneralData: [] } });
      expect(screen.getByText("No Data Found !")).toBeInTheDocument();
      expect(screen.getByText("No Profile found yet")).toBeInTheDocument();
    });

    it("tolerates a response without data", () => {
      setup({ settings: { StatusCodeforGetGeneral: 200 } });
      expect(screen.getByText("No Profile found yet")).toBeInTheDocument();
    });

    it("updates when the list arrives after opening", () => {
      const { patch } = setup();
      patch("Settings", LOADED);
      expect(screen.getByText("Meena Iyer")).toBeInTheDocument();
    });
  });

  describe("master menu", () => {
    it("opens and closes from the dots button", () => {
      setup({ settings: LOADED });
      expect(q("edit-action-2-7")).not.toBeInTheDocument();
      openItemMenu(7);
      expect(t("edit-action-2-7")).toHaveTextContent("Edit");
      expect(t("delete-action-7")).toHaveTextContent("Delete");
      openItemMenu(7);
      expect(q("edit-action-2-7")).not.toBeInTheDocument();
    });

    it("shows one master's menu at a time", () => {
      setup({ settings: LOADED });
      openItemMenu(7);
      openItemMenu(8);
      expect(q("edit-action-2-7")).not.toBeInTheDocument();
      expect(t("edit-action-2-8")).toBeInTheDocument();
    });

    it("closes on a click outside", () => {
      setup({ settings: LOADED });
      openItemMenu(7);
      fireEvent.mouseDown(document.body);
      expect(q("edit-action-2-7")).not.toBeInTheDocument();
    });

    it("greys out Edit without update access", () => {
      setup({ settings: LOADED, perms: { ...ALL, canUpdate: false } });
      openItemMenu(7);
      expect(t("edit-action-2-7").className).toContain("cursor-not-allowed");
      fireEvent.click(t("edit-action-2-7"));
      expect(screen.queryByText("Edit General")).not.toBeInTheDocument();
    });

    it("greys out Delete without delete access", () => {
      setup({ settings: LOADED, perms: { ...ALL, canDelete: false } });
      openItemMenu(7);
      expect(t("delete-action-7").className).toContain("cursor-not-allowed");
      fireEvent.click(t("delete-action-7"));
      expect(screen.queryByText("Delete General?")).not.toBeInTheDocument();
    });

    it("greys out Change Password without write access", () => {
      setup({ settings: LOADED, perms: { ...ALL, canWrite: false } });
      expect(t("change-password-action-2-7").className).toContain("cursor-not-allowed");
      fireEvent.click(t("change-password-action-2-7"));
      expect(screen.queryByText("New Password")).not.toBeInTheDocument();
    });
  });

  describe("deleting a master", () => {
    const openDelete = () => {
      openItemMenu(7);
      fireEvent.click(t("delete-action-7"));
    };

    it("asks for confirmation", () => {
      setup({ settings: LOADED });
      openDelete();
      expect(screen.getByText("Delete General?")).toBeInTheDocument();
      expect(screen.getByText("Are you sure you want to delete this General?")).toBeInTheDocument();
    });

    it("cancels without deleting and clears any delete error", () => {
      const { dispatched } = setup({ settings: LOADED });
      openDelete();
      fireEvent.click(t("cancel-btn"));
      expect(ofType(dispatched, "GENERALDELETEGENERAL")).toHaveLength(0);
      expect(ofType(dispatched, "CLEAR_DELETE_GENERAL_ERROR")).toHaveLength(1);
    });

    it("deletes the chosen master and shows a deleting state", () => {
      const { dispatched } = setup({ settings: LOADED });
      openDelete();
      fireEvent.click(t("conform-delete-btn"));
      expect(ofType(dispatched, "GENERALDELETEGENERAL")[0].payload).toBe(7);
      expect(t("conform-delete-btn")).toBeDisabled();
      expect(t("conform-delete-btn")).toHaveTextContent("Deleting...");
    });

    it("shows a delete error from the server", () => {
      const { patch } = setup({ settings: LOADED });
      openDelete();
      patch("Settings", { generalDeleteError: "Master is in use" });
      expect(screen.getByText("Master is in use")).toBeInTheDocument();
    });

    it("closes, refreshes the list and clears the status after a successful delete", async () => {
      const { dispatched, patch } = setup({ settings: LOADED });
      openDelete();
      fireEvent.click(t("conform-delete-btn"));
      dispatched.length = 0;
      patch("Settings", { statusCodeForGeneralDelete: 200 });
      expect(ofType(dispatched, "GETALLGENERAL")).toHaveLength(1);
      await waitFor(() => expect(screen.queryByText("Delete General?")).not.toBeInTheDocument());
      await waitFor(() => expect(ofType(dispatched, "CLEAR_DELETE_GENERAL")).toHaveLength(1));
    });
  });

  describe("create master form", () => {
    it("opens as 'Add General' with every field empty and a password field", () => {
      setup();
      openAdd();
      // the heading and the save button both say "Add General"
      expect(screen.getAllByText("Add General")).toHaveLength(2);
      ["first-name-input", "last-name-input", "mobile-number-input", "email-id-input", "password-input", "pincode-input", "town-city-input"].forEach((id) =>
        expect(t(id)).toHaveValue(""),
      );
      expect(t("save-btn")).toHaveTextContent("Add General");
      expect(screen.getByText("Max size of image 10MB")).toBeInTheDocument();
    });

    it("shows the default avatar", () => {
      setup();
      openAdd();
      expect(document.querySelector("img.h-20.w-20").getAttribute("src")).toMatch(/profile-picture/);
    });

    it("shows +91 as the country code", () => {
      setup();
      openAdd();
      expect(t("mobile-number-select")).toHaveTextContent("+91");
    });

    it("closes from the X and starts empty when reopened", () => {
      setup();
      openAdd();
      type("first-name-input", "Asha");
      fireEvent.click(t("close-icon"));
      expect(screen.queryByText("Add General")).not.toBeInTheDocument();
      openAdd();
      expect(t("first-name-input")).toHaveValue("");
    });

    it("clears errors and the email error when closed", () => {
      const { dispatched } = setup();
      openAdd();
      fireEvent.click(t("save-btn"));
      expect(screen.getByText("Please Enter First Name")).toBeInTheDocument();
      dispatched.length = 0;
      fireEvent.click(t("close-icon"));
      expect(ofType(dispatched, "CLEAR_GENERAL_EMAIL_ERROR")).toHaveLength(1);
      openAdd();
      expect(screen.queryByText("Please Enter First Name")).not.toBeInTheDocument();
    });

    describe("typing rules", () => {
      beforeEach(() => {
        setup();
        openAdd();
      });

      it("first and last names take only letters and spaces", () => {
        type("first-name-input", "Asha Devi");
        type("first-name-input", "Asha1");
        expect(t("first-name-input")).toHaveValue("Asha Devi");
        type("last-name-input", "Rao");
        type("last-name-input", "Rao!");
        expect(t("last-name-input")).toHaveValue("Rao");
      });

      it("mobile takes up to ten digits", () => {
        type("mobile-number-input", "98765");
        type("mobile-number-input", "98765x");
        expect(t("mobile-number-input")).toHaveValue("98765");
        type("mobile-number-input", "98765432101");
        expect(t("mobile-number-input")).toHaveValue("98765");
      });

      it("flags a short mobile number and clears it once it is ten digits or emptied", () => {
        type("mobile-number-input", "98765");
        expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
        type("mobile-number-input", "9876543210");
        expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
        type("mobile-number-input", "98");
        type("mobile-number-input", "");
        expect(screen.queryByText("Please Enter Valid Mobile Number")).not.toBeInTheDocument();
      });

      it("lower-cases the email and flags an invalid one", () => {
        type("email-id-input", "ASHA@Example.COM");
        expect(t("email-id-input")).toHaveValue("asha@example.com");
        expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
        type("email-id-input", "asha@example");
        expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
        type("email-id-input", "");
        expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
      });

      it("only .com, .org, .net and .in emails are accepted", () => {
        type("email-id-input", "a@b.co");
        expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
        type("email-id-input", "a@b.in");
        expect(screen.queryByText("Please Enter Valid Email Id")).not.toBeInTheDocument();
      });

      it("address fields accept letters, digits and common punctuation", () => {
        type("flat-house-no-building-company-input", "12/A, Block #3 (West)");
        expect(t("flat-house-no-building-company-input")).toHaveValue("12/A, Block #3 (West)");
      });

      it.each([
        ["flat-house-no-building-company-input", "12$"],
        ["area-street-sector-village-input", "MG*Road"],
        ["landmark-input", "Near@park"],
      ])("%s rejects odd characters with a message", (id, bad) => {
        type(id, "ok");
        type(id, bad);
        expect(t(id)).toHaveValue("ok");
        expect(screen.getByText("Please Enter valid characters")).toBeInTheDocument();
        type(id, "ok2");
        expect(screen.queryByText("Please Enter valid characters")).not.toBeInTheDocument();
      });

      it("pincode takes up to six digits and flags a short one", () => {
        type("pincode-input", "6000");
        expect(screen.getByText("Pin Code Must Be Exactly 6 Digits")).toBeInTheDocument();
        type("pincode-input", "60000x");
        expect(t("pincode-input")).toHaveValue("6000");
        type("pincode-input", "600001");
        expect(screen.queryByText("Pin Code Must Be Exactly 6 Digits")).not.toBeInTheDocument();
        type("pincode-input", "6000011");
        expect(t("pincode-input")).toHaveValue("600001");
      });

      it("city takes only letters and spaces", () => {
        type("town-city-input", "New Delhi");
        type("town-city-input", "Delhi 2");
        expect(t("town-city-input")).toHaveValue("New Delhi");
      });

      it("lists every state and shows the chosen one", () => {
        expect(within(t("state-select")).getAllByRole("button")).toHaveLength(36);
        fireEvent.click(within(t("state-select")).getByText("Kerala"));
        expect(within(t("state-select")).getByText("Kerala", { selector: "span" })).toBeInTheDocument();
      });

      it("shows and hides the password", () => {
        type("password-input", "Abcdef1!");
        expect(t("password-input")).toHaveAttribute("type", "password");
        fireEvent.click(t("show-password-icon-3"));
        expect(t("password-input")).toHaveAttribute("type", "text");
        fireEvent.click(t("show-password-icon-3"));
        expect(t("password-input")).toHaveAttribute("type", "password");
      });

    });

    describe("validation on save", () => {
      it("flags every required field on an empty form and does not save", () => {
        const { dispatched } = setup();
        openAdd();
        fireEvent.click(t("save-btn"));
        [
          "Please Enter First Name",
          "Please Enter Email Id",
          "Please Enter Mobile Number",
          "Please Enter Password",
          "Please Enter City",
          "Please Enter Pincode",
          "Please Select State",
        ].forEach((msg) => expect(screen.getByText(msg)).toBeInTheDocument());
        expect(ofType(dispatched, "ADDGENERALSETTING")).toHaveLength(0);
      });

      it.each(["0123456789", "0000000000", "1234567"])("rejects the mobile number %s", (phone) => {
        const { dispatched } = setup();
        openAdd();
        fillValid({ phone: phone.length > 10 ? phone.slice(0, 10) : phone });
        fireEvent.click(t("save-btn"));
        expect(screen.getByText("Please Enter Valid Mobile Number")).toBeInTheDocument();
        expect(ofType(dispatched, "ADDGENERALSETTING")).toHaveLength(0);
      });

      it.each([
        ["abc", "Password must include a capital letter, a number, and a special character"],
        ["Abcdefg1", "Password must include a capital letter, a number, and a special character"],
        ["abcdefg1!", "Password must include a capital letter, a number, and a special character"],
        ["A1!aaaa", "Password must be at least 8 characters long"],
      ])("rejects the password %s", (password, message) => {
        const { dispatched } = setup();
        openAdd();
        fillValid({ password });
        fireEvent.click(t("save-btn"));
        expect(screen.getByText(message)).toBeInTheDocument();
        expect(ofType(dispatched, "ADDGENERALSETTING")).toHaveLength(0);
      });

      it.each([
        ["000000", "Pin Code cannot be all zeros"],
        ["012345", "Pin Code cannot start with 0"],
        ["123000", "Last 3 digits cannot be 000"],
      ])("rejects the pincode %s", (pincode, message) => {
        const { dispatched } = setup();
        openAdd();
        fillValid({ pincode });
        fireEvent.click(t("save-btn"));
        expect(screen.getByText(message)).toBeInTheDocument();
        expect(ofType(dispatched, "ADDGENERALSETTING")).toHaveLength(0);
      });

      it("rejects an email with an unsupported ending", () => {
        const { dispatched } = setup();
        openAdd();
        fillValid({ email: "asha@example.co" });
        fireEvent.click(t("save-btn"));
        expect(screen.getByText("Please Enter Valid Email Id")).toBeInTheDocument();
        expect(ofType(dispatched, "ADDGENERALSETTING")).toHaveLength(0);
      });

      it("clears a required-field warning when that field is typed in", () => {
        setup();
        openAdd();
        fireEvent.click(t("save-btn"));
        type("first-name-input", "A");
        expect(screen.queryByText("Please Enter First Name")).not.toBeInTheDocument();
      });
    });

    describe("saving", () => {
      it("sends the new master's details", () => {
        const { dispatched } = setup();
        openAdd();
        fillValid();
        fireEvent.click(t("save-btn"));
        expect(ofType(dispatched, "ADDGENERALSETTING")[0].payload).toEqual({
          accountInfo: {
            firstName: "Asha",
            lastName: "Rao",
            mobile: "9876543210",
            mailId: "asha@example.com",
            houseNo: "12 A",
            street: "MG Road",
            landmark: "Near park",
            city: "Chennai",
            pincode: "600001",
            state: "Tamil Nadu",
            password: "Abcdef1!",
          },
          profilePic: null,
        });
      });

      it("clears old duplicate-email and mobile errors first", () => {
        const { dispatched } = setup();
        openAdd();
        fillValid();
        dispatched.length = 0;
        fireEvent.click(t("save-btn"));
        const types = dispatched.map((a) => a.type);
        expect(types.indexOf("CLEAR_GENERAL_EMAIL_ERROR")).toBeLessThan(types.indexOf("ADDGENERALSETTING"));
        expect(types).toContain("CLEAR_MOBILE_ERROR");
      });

      it("shows a spinner and disables the button while saving", () => {
        const { container } = setup();
        openAdd();
        fillValid();
        fireEvent.click(t("save-btn"));
        expect(t("save-btn")).toBeDisabled();
        expect(container.querySelector(".animate-spin")).toBeInTheDocument();
      });

      it("attaches a chosen photo, compressing it for the preview", async () => {
        const { dispatched } = setup();
        openAdd();
        const photo = new File(["x"], "me.png", { type: "image/png" });
        fireEvent.change(t("image-input-file"), { target: { files: [photo] } });
        await waitFor(() => expect(document.querySelector("img.h-20.w-20").getAttribute("src")).toBe("blob:preview"));
        expect(imageCompression).toHaveBeenCalledWith(photo, { maxSizeMB: 1, maxWidthOrHeight: 800, useWebWorker: true });
        fillValid();
        fireEvent.click(t("save-btn"));
        expect(ofType(dispatched, "ADDGENERALSETTING")[0].payload.profilePic).toBe(photo);
      });

      it("keeps going when the photo cannot be compressed", async () => {
        imageCompression.mockRejectedValueOnce(new Error("bad image"));
        const err = vi.spyOn(console, "error").mockImplementation(() => {});
        const { dispatched } = setup();
        openAdd();
        const photo = new File(["x"], "me.png", { type: "image/png" });
        fireEvent.change(t("image-input-file"), { target: { files: [photo] } });
        await waitFor(() => expect(err).toHaveBeenCalled());
        fillValid();
        fireEvent.click(t("save-btn"));
        expect(ofType(dispatched, "ADDGENERALSETTING")[0].payload.profilePic).toBe(photo);
        err.mockRestore();
      });

      it("ignores a file picker that was cancelled", () => {
        setup();
        openAdd();
        fireEvent.change(t("image-input-file"), { target: { files: [] } });
        expect(imageCompression).not.toHaveBeenCalled();
      });
    });

    describe("server results", () => {
      it("closes the form, refreshes the list and clears the status after a successful add", async () => {
        const { dispatched, patch } = setup();
        openAdd();
        fillValid();
        fireEvent.click(t("save-btn"));
        dispatched.length = 0;
        patch("Settings", { StatusCodeForSettingGeneral: 201 });
        expect(screen.queryByText("Add General")).not.toBeInTheDocument();
        expect(ofType(dispatched, "GETALLGENERAL")).toHaveLength(1);
        await waitFor(() => expect(ofType(dispatched, "CLEAR_SETTING_GENERAL_ADD")).toHaveLength(1));
      });

      it("shows a duplicate email error and stops saving", () => {
        const { patch } = setup();
        openAdd();
        fillValid();
        fireEvent.click(t("save-btn"));
        patch("Settings", { generalEmailError: "Email already exists" });
        expect(screen.getByText("Email already exists")).toBeInTheDocument();
        expect(t("save-btn")).toBeEnabled();
      });

      it("shows a duplicate mobile error and stops saving", () => {
        const { patch } = setup();
        openAdd();
        fillValid();
        fireEvent.click(t("save-btn"));
        patch("Settings", { generalMobileError: "Mobile already exists" });
        expect(screen.getByText("Mobile already exists")).toBeInTheDocument();
        expect(t("save-btn")).toBeEnabled();
      });

      it("stops saving on a network error", () => {
        const { patch } = setup();
        openAdd();
        fillValid();
        fireEvent.click(t("save-btn"));
        patch("createAccount", { networkError: true });
        expect(t("save-btn")).toBeEnabled();
      });

      it("clears the duplicate-email and mobile errors while the user retypes", () => {
        const { dispatched } = setup({ settings: { generalEmailError: "Email already exists" } });
        openAdd();
        dispatched.length = 0;
        type("email-id-input", "a");
        type("mobile-number-input", "9");
        expect(ofType(dispatched, "CLEAR_EMAIL_ERROR")).toHaveLength(1);
        expect(ofType(dispatched, "CLEAR_GENERAL_EMAIL_ERROR")).toHaveLength(1);
        expect(ofType(dispatched, "CLEAR_MOBILE_ERROR").length).toBeGreaterThan(0);
      });
    });
  });

  describe("edit master form", () => {
    it("opens as 'Edit General' filled with the master's details and no password field", () => {
      setup({ settings: LOADED });
      openEdit(7);
      expect(screen.getByText("Edit General")).toBeInTheDocument();
      expect(t("first-name-input")).toHaveValue("Meena");
      expect(t("last-name-input")).toHaveValue("Iyer");
      expect(t("mobile-number-input")).toHaveValue("9000000001");
      expect(t("email-id-input")).toHaveValue("meena@example.com");
      expect(t("flat-house-no-building-company-input")).toHaveValue("12");
      expect(t("area-street-sector-village-input")).toHaveValue("MG Road");
      expect(t("landmark-input")).toHaveValue("Near park");
      expect(t("pincode-input")).toHaveValue("600001");
      expect(t("town-city-input")).toHaveValue("Chennai");
      expect(within(t("state-select")).getByText("Tamil Nadu", { selector: "span" })).toBeInTheDocument();
      expect(q("password-input")).not.toBeInTheDocument();
      expect(t("save-btn")).toHaveTextContent("Save changes");
    });

    it("closes the menu once the form is open", () => {
      setup({ settings: LOADED });
      openEdit(7);
      expect(screen.getByText("Edit General")).toBeInTheDocument();
    });

    it("shows the master's photo in the form when they have one", () => {
      setup({ settings: LOADED });
      openEdit(8);
      expect(document.querySelector("img.h-20.w-20").getAttribute("src")).toBe("http://img/ravi.png");
    });

    it("uses the default avatar when the saved photo is '0'", () => {
      setup({ settings: { ...LOADED, settingGetGeneralData: [{ ...masters[0], profilePic: "0" }] } });
      openEdit(7);
      expect(document.querySelector("img.h-20.w-20").getAttribute("src")).toMatch(/profile-picture/);
    });

    it("says 'No Changes Detected' when nothing was changed", () => {
      const { dispatched } = setup({ settings: LOADED });
      openEdit(7);
      fireEvent.click(t("save-btn"));
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      expect(ofType(dispatched, "EDITGENERALSETTING")).toHaveLength(0);
    });

    it("scrolls the 'No Changes Detected' message into view", async () => {
      setup({ settings: LOADED });
      openEdit(7);
      fireEvent.click(t("save-btn"));
      await waitFor(() =>
        expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" }),
      );
    });

    it("clears 'No Changes Detected' when a field is edited", () => {
      setup({ settings: LOADED });
      openEdit(7);
      fireEvent.click(t("save-btn"));
      type("first-name-input", "Meenakshi");
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });

    it("saves a changed master with the number pincode and no photo", () => {
      const { dispatched } = setup({ settings: LOADED });
      openEdit(7);
      type("first-name-input", "Meenakshi");
      type("pincode-input", "600010");
      fireEvent.click(t("save-btn"));
      expect(ofType(dispatched, "EDITGENERALSETTING")[0].payload).toEqual({
        adminId: 7,
        payload: {
          firstName: "Meenakshi",
          lastName: "Iyer",
          mobile: "9000000001",
          mailId: "meena@example.com",
          houseNo: "12",
          street: "MG Road",
          landmark: "Near park",
          city: "Chennai",
          pincode: 600010,
          state: "Tamil Nadu",
        },
        profilePic: null,
      });
    });

    it.each([
      ["last name", "last-name-input", "Nair"],
      ["mobile", "mobile-number-input", "9000000009"],
      ["email", "email-id-input", "new@example.com"],
      ["house", "flat-house-no-building-company-input", "99"],
      ["street", "area-street-sector-village-input", "Anna Salai"],
      ["landmark", "landmark-input", "Near temple"],
      ["city", "town-city-input", "Trichy"],
    ])("counts a changed %s as a change", (_label, id, value) => {
      const { dispatched } = setup({ settings: LOADED });
      openEdit(7);
      type(id, value);
      fireEvent.click(t("save-btn"));
      expect(ofType(dispatched, "EDITGENERALSETTING")).toHaveLength(1);
    });

    it("counts a changed state as a change", () => {
      const { dispatched } = setup({ settings: LOADED });
      openEdit(7);
      fireEvent.click(within(t("state-select")).getByText("Goa"));
      fireEvent.click(t("save-btn"));
      expect(ofType(dispatched, "EDITGENERALSETTING")[0].payload.payload.state).toBe("Goa");
    });

    it("counts a new photo as a change and sends it", async () => {
      const { dispatched } = setup({ settings: LOADED });
      openEdit(7);
      const photo = new File(["x"], "me.png", { type: "image/png" });
      fireEvent.change(t("image-input-file"), { target: { files: [photo] } });
      await waitFor(() => expect(imageCompression).toHaveBeenCalled());
      fireEvent.click(t("save-btn"));
      expect(ofType(dispatched, "EDITGENERALSETTING")[0].payload.profilePic).toBe(photo);
    });

    it("does not resend an unchanged photo URL", () => {
      const { dispatched } = setup({ settings: LOADED });
      openEdit(8);
      type("first-name-input", "Ravindra");
      fireEvent.click(t("save-btn"));
      expect(ofType(dispatched, "EDITGENERALSETTING")[0].payload.profilePic).toBeNull();
    });

    it("still validates required fields", () => {
      const { dispatched } = setup({ settings: LOADED });
      openEdit(7);
      type("first-name-input", "");
      type("town-city-input", "");
      fireEvent.click(t("save-btn"));
      expect(screen.getByText("Please Enter First Name")).toBeInTheDocument();
      expect(screen.getByText("Please Enter City")).toBeInTheDocument();
      expect(ofType(dispatched, "EDITGENERALSETTING")).toHaveLength(0);
    });

    it("shows a spinner while saving and closes after a successful edit", async () => {
      const { dispatched, patch, container } = setup({ settings: LOADED });
      openEdit(7);
      type("first-name-input", "Meenakshi");
      fireEvent.click(t("save-btn"));
      expect(t("save-btn")).toBeDisabled();
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
      dispatched.length = 0;
      patch("Settings", { EditStatusCodeForSettingGeneral: 200 });
      expect(screen.queryByText("Edit General")).not.toBeInTheDocument();
      expect(ofType(dispatched, "GETALLGENERAL")).toHaveLength(1);
      await waitFor(() => expect(ofType(dispatched, "CLEAR_SETTING_EDIT_GENERAL")).toHaveLength(1));
    });
  });

  describe("change a master's password", () => {
    const openChange = (userId = 7) => fireEvent.click(t(`change-password-action-2-${userId}`));

    it("opens a drawer with a password field and an Update button", () => {
      setup({ settings: LOADED });
      openChange();
      expect(screen.getByText("Change Password", { selector: "div" })).toBeInTheDocument();
      expect(t("new-password-input")).toHaveAttribute("type", "password");
      expect(t("update-btn")).toHaveTextContent("Update");
    });

    it("closes from the X and clears what was typed", () => {
      setup({ settings: LOADED });
      openChange();
      type("new-password-input", "Abc");
      fireEvent.click(t("close-changepassword-icon"));
      expect(q("new-password-input")).not.toBeInTheDocument();
      openChange();
      expect(t("new-password-input")).toHaveValue("");
      expect(screen.queryByText(/Password must include/)).not.toBeInTheDocument();
    });

    it("shows the strength rule while typing", () => {
      setup({ settings: LOADED });
      openChange();
      type("new-password-input", "abc");
      expect(screen.getByText("Password must include a capital letter, a number, and a special character.")).toBeInTheDocument();
      type("new-password-input", "Abcdef1!");
      expect(screen.queryByText(/Password must include/)).not.toBeInTheDocument();
    });

    it("clears the password error in the store while typing", () => {
      const { dispatched } = setup({ settings: LOADED });
      openChange();
      dispatched.length = 0;
      type("new-password-input", "A");
      expect(ofType(dispatched, "CLEAR_PASSWORD_ERROR")).toHaveLength(1);
    });

    it("shows and hides the password", () => {
      setup({ settings: LOADED });
      openChange();
      fireEvent.click(t("show-password-icon"));
      expect(t("new-password-input")).toHaveAttribute("type", "text");
      fireEvent.click(t("show-password-icon"));
      expect(t("new-password-input")).toHaveAttribute("type", "password");
    });

    it("asks for a password when empty", () => {
      const { dispatched } = setup({ settings: LOADED });
      openChange();
      fireEvent.click(t("update-btn"));
      expect(screen.getByText("Please Enter Password")).toBeInTheDocument();
      expect(ofType(dispatched, "CHECKPASSWORD")).toHaveLength(0);
    });

    it("asks for at least eight characters", () => {
      setup({ settings: LOADED });
      openChange();
      type("new-password-input", "Ab1!");
      fireEvent.click(t("update-btn"));
      expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
    });

    it.each(["abcdefgh1!", "Abcdefgh!", "Abcdefgh1"])("rejects %s", (pw) => {
      const { dispatched } = setup({ settings: LOADED });
      openChange();
      type("new-password-input", pw);
      fireEvent.click(t("update-btn"));
      expect(screen.getByText("Password must include a capital letter, a number, and a special character.")).toBeInTheDocument();
      expect(ofType(dispatched, "CHECKPASSWORD")).toHaveLength(0);
    });

    it("sends the chosen master's id with a valid password and shows a spinner", () => {
      const { dispatched, container } = setup({ settings: LOADED });
      openChange(8);
      type("new-password-input", "Abcdef1!");
      fireEvent.click(t("update-btn"));
      expect(ofType(dispatched, "CHECKPASSWORD")[0].payload).toEqual({ adminId: 8, password: "Abcdef1!" });
      expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    });

    it("shows a server mismatch error and stops the spinner", () => {
      const { patch, container } = setup({ settings: LOADED });
      openChange();
      type("new-password-input", "Abcdef1!");
      fireEvent.click(t("update-btn"));
      patch("Settings", { notmatchpass: "Password does not match" });
      expect(screen.getByText("Password does not match")).toBeInTheDocument();
      expect(container.querySelector(".animate-spin")).not.toBeInTheDocument();
    });

    it("closes and clears the status after the password is confirmed", async () => {
      const { dispatched, patch } = setup({ settings: LOADED });
      openChange();
      type("new-password-input", "Abcdef1!");
      fireEvent.click(t("update-btn"));
      patch("Settings", { statusCodeForCheckPassword: 200 });
      expect(q("new-password-input")).not.toBeInTheDocument();
      await waitFor(() => expect(ofType(dispatched, "CLEAR_GENERAL_PASSWORD_CHECK")).toHaveLength(1));
    });
  });
});
