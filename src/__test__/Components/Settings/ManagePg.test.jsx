/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import ManagePg from "../../../Pages/Settings/ManagePG/ManagePg";

// Each tab and dialog has its own behaviour (and tests); these stand-ins show which one is mounted.
vi.mock("../../../Pages/Settings/ManagePG/Overview", () => ({
  default: () => <div data-testid="tab-overview">overview</div>,
}));
vi.mock("../../../Pages/Settings/ManagePG/Gallery", () => ({
  default: () => <div data-testid="tab-gallery">gallery</div>,
}));
vi.mock("../../../Pages/Settings/ManagedUsers", () => ({
  default: () => <div data-testid="tab-staffs">staffs</div>,
}));
vi.mock("../../../Pages/Settings/ManagePG/Documents", () => ({
  default: () => <div data-testid="tab-documents">documents</div>,
}));
vi.mock("../../../Pages/Settings/ManagePG/OtherHostel", () => ({
  default: () => <div data-testid="tab-other-hostels">other hostels</div>,
}));
vi.mock("../../../Pages/Settings/ManagePG/SwichProperty", () => ({
  default: ({ isOpen, onClose }) => (
    <div data-testid="switch-property" data-open={String(isOpen)}>
      <button type="button" data-testid="switch-property-close" onClick={onClose}>
        close
      </button>
    </div>
  ),
}));
vi.mock("../../../Pages/PayingGuestFile/AddPg", () => ({
  default: ({ show, handleClose, currentItem }) => (
    <div data-testid="add-pg" data-show={String(show)} data-current-item={JSON.stringify(currentItem)}>
      <button type="button" data-testid="add-pg-close" onClick={handleClose}>
        close
      </button>
    </div>
  ),
}));

const hostel = { name: "Sunrise PG", city: "chennai", isSubscriptionActive: true };

// Real reducer only for the one thing the page reacts to: a created PG.
const setup = ({ roleId = 1, hostelDetails = hostel, pgList = {}, usersList = {} } = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      if (action.type === "TEST_PG_CREATED") {
        return { ...state, PgList: { ...state.PgList, createPgStatusCode: 201 } };
      }
      return state;
    },
    {
      createAccount: { accountList: { roleId } },
      PgList: { ...pgList },
      UsersList: { hotelDetailsinPg: hostelDetails, ...usersList },
    },
  );
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <ManagePg />
      </MemoryRouter>
    </Provider>,
  );
  return { store, dispatched, ...utils };
};

const id = (suffix) => screen.getByTestId(`manage-pg-${suffix}`);
const ofType = (list, type) => list.filter((a) => a.type === type);
const TABS = ["Overview", "Gallery", "Staffs", "Documents", "Other Hostels"];
const PANELS = {
  Overview: "tab-overview",
  Gallery: "tab-gallery",
  Staffs: "tab-staffs",
  Documents: "tab-documents",
  "Other Hostels": "tab-other-hostels",
};

describe("ManagePg", () => {
  describe("property card", () => {
    it("renders the page title and the current property's name and city", () => {
      setup();
      expect(screen.getByText("Manage PG")).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Sunrise PG" })).toBeInTheDocument();
      expect(screen.getByText("chennai")).toBeInTheDocument();
      expect(screen.getByText("PG Boys")).toBeInTheDocument();
      expect(screen.getByText("You're currently managing this property.")).toBeInTheDocument();
    });

    it("shows an Active badge for an active subscription", () => {
      setup();
      const badge = screen.getByText("Active");
      expect(badge.className).toContain("bg-[#038C46]");
      expect(screen.queryByText("Inactive")).not.toBeInTheDocument();
    });

    it("shows an Inactive badge for an inactive subscription", () => {
      setup({ hostelDetails: { ...hostel, isSubscriptionActive: false } });
      const badge = screen.getByText("Inactive");
      expect(badge.className).toContain("bg-[#DC3545]");
      expect(screen.queryByText("Active")).not.toBeInTheDocument();
    });

    it("renders without property details, showing Inactive", () => {
      setup({ hostelDetails: null });
      expect(screen.getByText("Manage PG")).toBeInTheDocument();
      expect(screen.getByText("Inactive")).toBeInTheDocument();
    });

    it("shows the property photo and the homestay logo", () => {
      setup();
      expect(screen.getByAltText("Homestay")).toBeInTheDocument();
    });

    it("has a More button that does nothing yet", () => {
      const { dispatched } = setup();
      const before = dispatched.length;
      expect(() => fireEvent.click(id("more-btn"))).not.toThrow();
      expect(dispatched).toHaveLength(before);
    });
  });

  describe("Add New PG", () => {
    it.each([[1], [2]])("is enabled for role %i", (roleId) => {
      setup({ roleId });
      expect(id("add-new-pg-btn")).toBeEnabled();
      expect(id("add-new-pg-btn").className).toContain("bg-[#1E45E1]");
    });

    it.each([[3], [4], [null]])("is disabled for role %s", (roleId) => {
      setup({ roleId });
      expect(id("add-new-pg-btn")).toBeDisabled();
      expect(id("add-new-pg-btn").className).toContain("cursor-not-allowed");
    });

    it("does not open the dialog when disabled", () => {
      setup({ roleId: 3 });
      fireEvent.click(id("add-new-pg-btn"));
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
    });

    it("opens the Add PG dialog for a new property and closes it again", () => {
      setup();
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
      fireEvent.click(id("add-new-pg-btn"));
      const dialog = screen.getByTestId("add-pg");
      expect(dialog).toHaveAttribute("data-show", "true");
      expect(dialog).toHaveAttribute("data-current-item", '""');
      fireEvent.click(screen.getByTestId("add-pg-close"));
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
    });
  });

  describe("Switch Property", () => {
    it("opens the switch dialog and closes it again", () => {
      setup();
      expect(screen.queryByTestId("switch-property")).not.toBeInTheDocument();
      fireEvent.click(id("switch-property-btn"));
      expect(screen.getByTestId("switch-property")).toHaveAttribute("data-open", "true");
      fireEvent.click(screen.getByTestId("switch-property-close"));
      expect(screen.queryByTestId("switch-property")).not.toBeInTheDocument();
    });

    it("is available to every role", () => {
      setup({ roleId: 3 });
      expect(id("switch-property-btn")).toBeEnabled();
    });
  });

  describe("tabs", () => {
    it("lists the five tabs in order", () => {
      setup();
      TABS.forEach((label) => expect(id(`tab-click-btn-${label}`)).toHaveTextContent(label));
      expect(screen.getAllByRole("button").filter((b) => b.dataset.testid?.startsWith("manage-pg-tab-click-btn-"))).toHaveLength(5);
    });

    it("opens on Overview", () => {
      setup();
      expect(screen.getByTestId("tab-overview")).toBeInTheDocument();
      expect(id("tab-click-btn-Overview").className).toContain("text-[#1E45E1]");
      expect(id("tab-click-btn-Gallery").className).toContain("text-[#5E6673]");
    });

    it.each(TABS)("%s shows only its own panel", (label) => {
      setup();
      fireEvent.click(id(`tab-click-btn-${label}`));
      Object.entries(PANELS).forEach(([name, testId]) => {
        if (name === label) expect(screen.getByTestId(testId)).toBeInTheDocument();
        else expect(screen.queryByTestId(testId)).not.toBeInTheDocument();
      });
    });

    it("highlights the selected tab and draws its underline", () => {
      const { container } = setup();
      fireEvent.click(id("tab-click-btn-Documents"));
      expect(id("tab-click-btn-Documents").className).toContain("text-[#1E45E1]");
      expect(id("tab-click-btn-Overview").className).toContain("text-[#5E6673]");
      // one underline, inside the active tab
      expect(container.querySelectorAll("span.absolute.bottom-0")).toHaveLength(1);
      expect(id("tab-click-btn-Documents").querySelector("span.absolute.bottom-0")).toBeInTheDocument();
    });

    it("can go back to an earlier tab", () => {
      setup();
      fireEvent.click(id("tab-click-btn-Staffs"));
      fireEvent.click(id("tab-click-btn-Overview"));
      expect(screen.getByTestId("tab-overview")).toBeInTheDocument();
      expect(screen.queryByTestId("tab-staffs")).not.toBeInTheDocument();
    });

    it("keeps the selected tab when a dialog is opened and closed", () => {
      setup();
      fireEvent.click(id("tab-click-btn-Gallery"));
      fireEvent.click(id("switch-property-btn"));
      fireEvent.click(screen.getByTestId("switch-property-close"));
      expect(screen.getByTestId("tab-gallery")).toBeInTheDocument();
    });
  });

  describe("loading the property list", () => {
    it("asks for the property list once when the page opens", () => {
      const { dispatched } = setup();
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
    });

    it("does not ask again when the page re-renders", () => {
      const { dispatched } = setup();
      fireEvent.click(id("tab-click-btn-Gallery"));
      fireEvent.click(id("tab-click-btn-Overview"));
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
    });

    it("refreshes the list, closes Add PG and clears the status when a PG is created", () => {
      const { dispatched, store } = setup();
      fireEvent.click(id("add-new-pg-btn"));
      expect(screen.getByTestId("add-pg")).toBeInTheDocument();
      dispatched.length = 0;

      act(() => {
        store.dispatch({ type: "TEST_PG_CREATED" });
      });

      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1);
      expect(ofType(dispatched, "CLEAR_PG_STATUS_CODE")).toHaveLength(1);
      expect(screen.queryByTestId("add-pg")).not.toBeInTheDocument();
    });

    it("ignores other create statuses", () => {
      const { dispatched } = setup({ pgList: { createPgStatusCode: 400 } });
      expect(ofType(dispatched, "CLEAR_PG_STATUS_CODE")).toHaveLength(0);
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(1); // the initial load only
    });

    it("handles a PG that was already created before the page opened", () => {
      const { dispatched } = setup({ pgList: { createPgStatusCode: 201 } });
      expect(ofType(dispatched, "HOSTELLIST")).toHaveLength(2); // initial load + refresh
      expect(ofType(dispatched, "CLEAR_PG_STATUS_CODE")).toHaveLength(1);
    });

    it("clears the list status shortly after a successful load", async () => {
      const { dispatched } = setup({ usersList: { hosteListStatusCode: 200 } });
      expect(ofType(dispatched, "CLEAR_HOSTELLIST_STATUS_CODE")).toHaveLength(0);
      await waitFor(() => expect(ofType(dispatched, "CLEAR_HOSTELLIST_STATUS_CODE")).toHaveLength(1));
    });

    it("does not clear the list status for other codes", async () => {
      const { dispatched } = setup({ usersList: { hosteListStatusCode: 500 } });
      await new Promise((r) => setTimeout(r, 200));
      expect(ofType(dispatched, "CLEAR_HOSTELLIST_STATUS_CODE")).toHaveLength(0);
    });
  });
});
