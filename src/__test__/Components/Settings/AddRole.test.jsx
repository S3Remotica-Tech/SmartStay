/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within, act } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import AddRole from "../../../Pages/Settings/RoleFile/AddRole";

const modules = [
  { id: 1, moduleName: "Paying Guests" },
  { id: 2, moduleName: "Role" },
  { id: 3, moduleName: "Expenses" },
];

// Edit mode: the API lists every module with its flags.
const editDetails = (over = {}) => ({
  id: 9,
  name: " Manager ",
  description: "Runs the PG",
  rolesPermissionDetails: [
    { moduleId: 1, canWrite: 1, canRead: 1, canUpdate: 0, canDelete: 0 },
    { moduleId: 2, canWrite: 0, canRead: 1, canUpdate: 0, canDelete: 0 },
    { moduleId: 3, canWrite: 0, canRead: 0, canUpdate: 0, canDelete: 0 },
  ],
  ...over,
});

const setClose = vi.fn();

// A small reducer lets a test raise the server's answers after a click.
const setup = ({
  editRoleDetails = null,
  addRole = true,
  showRole = true,
  moduleList = modules,
  hostel = "h1",
  settings = {},
} = {}) => {
  const dispatched = [];
  const store = createStore(
    (state, action) => {
      if (action?.type && !String(action.type).startsWith("@@redux")) dispatched.push(action);
      switch (action.type) {
        case "TEST_ROLE_ERROR":
          return { ...state, Settings: { ...state.Settings, roleError: action.payload } };
        case "TEST_ROLE_EDIT_ERROR":
          return { ...state, Settings: { ...state.Settings, roleEditError: action.payload } };
        case "TEST_NETWORK_ERROR":
          return { ...state, createAccount: { networkError: true } };
        case "TEST_SET_MODULES":
          return { ...state, Settings: { ...state.Settings, getModules: action.payload } };
        default:
          return state;
      }
    },
    {
      login: { selectedHostel_Id: hostel },
      Settings: { getModules: moduleList, ...settings },
      createAccount: {},
    },
  );
  const utils = render(
    <Provider store={store}>
      <MemoryRouter>
        <AddRole showRole={showRole} setShowRole={setClose} editRoleDetails={editRoleDetails} addRole={addRole} />
      </MemoryRouter>
    </Provider>,
  );
  return { store, dispatched, ...utils };
};

const id = (suffix) => screen.getByTestId(`add-role-${suffix}`);
const ofType = (list, type) => list.filter((a) => a.type === type);
const nameInput = () => id("role-name-input");
const submit = () => id("submit-btn");
const row = (label) => screen.getByText(label, { selector: "td" }).closest("tr");
const box = (label, index) => within(row(label)).getAllByRole("checkbox")[index];
const ADD = 0;
const READ = 1;
const EDIT = 2;
const DELETE = 3;
const flags = (label) => within(row(label)).getAllByRole("checkbox").map((c) => c.checked);

beforeEach(() => {
  setClose.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("AddRole", () => {
  describe("create mode", () => {
    it("renders the title, fields and button", () => {
      setup();
      // the title and the button both say "Create Role"
      expect(screen.getAllByText("Create Role")).toHaveLength(2);
      expect(screen.getByText("Role Name")).toBeInTheDocument();
      expect(nameInput()).toHaveValue("");
      expect(nameInput()).toHaveAttribute("placeholder", "Enter Role");
      expect(id("role-description-textarea")).toHaveValue("");
      expect(id("role-description-textarea")).toHaveAttribute("placeholder", "Enter description");
      expect(submit()).toHaveTextContent("Create Role");
    });

    it("renders the permission table with a row per module and four unchecked boxes each", () => {
      setup();
      const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
      expect(headers).toEqual(["Permission", "Add", "Read", "Edit", "Delete"]);
      modules.forEach((m) => expect(flags(m.moduleName)).toEqual([false, false, false, false]));
    });

    it("renders an empty table when there are no modules", () => {
      setup({ moduleList: [] });
      expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
      expect(screen.getAllByRole("columnheader")).toHaveLength(5);
    });

    it("renders without any modules loaded", () => {
      setup({ moduleList: undefined });
      expect(screen.getAllByText("Create Role")).toHaveLength(2);
    });
  });

  describe("role name", () => {
    it("accepts letters, digits and spaces", () => {
      setup();
      fireEvent.change(nameInput(), { target: { value: "Front Desk 2" } });
      expect(nameInput()).toHaveValue("Front Desk 2");
    });

    it.each(["Role!", "a_b", "x-y", "é", "a.b", "a@b"])("ignores %s", (bad) => {
      setup();
      fireEvent.change(nameInput(), { target: { value: "Valid" } });
      fireEvent.change(nameInput(), { target: { value: bad } });
      expect(nameInput()).toHaveValue("Valid");
    });

    it("clears any server error when typing", () => {
      const { dispatched } = setup();
      dispatched.length = 0;
      fireEvent.change(nameInput(), { target: { value: "A" } });
      expect(ofType(dispatched, "CLEAR_ROLE_ERROR")).toHaveLength(1);
      expect(ofType(dispatched, "CLEAR_ROLE_EDIT_ERROR")).toHaveLength(1);
    });

    it("does not clear errors for a rejected character", () => {
      const { dispatched } = setup();
      dispatched.length = 0;
      fireEvent.change(nameInput(), { target: { value: "!" } });
      expect(dispatched).toHaveLength(0);
    });

    it("clears the 'Please Enter Role Name' warning when typing", () => {
      setup();
      fireEvent.click(submit());
      expect(screen.getByText("Please Enter Role Name")).toBeInTheDocument();
      fireEvent.change(nameInput(), { target: { value: "A" } });
      expect(screen.queryByText("Please Enter Role Name")).not.toBeInTheDocument();
    });
  });

  describe("description", () => {
    it("accepts any text", () => {
      setup();
      fireEvent.change(id("role-description-textarea"), { target: { value: "Handles check-ins & payments!" } });
      expect(id("role-description-textarea")).toHaveValue("Handles check-ins & payments!");
    });
  });

  describe("permission checkboxes", () => {
    it("ticks and unticks a box", () => {
      setup();
      fireEvent.click(box("Role", ADD));
      expect(flags("Role")).toEqual([true, false, false, false]);
      fireEvent.click(box("Role", ADD));
      expect(flags("Role")).toEqual([false, false, false, false]);
    });

    it("Edit also ticks Read", () => {
      setup();
      fireEvent.click(box("Role", EDIT));
      expect(flags("Role")).toEqual([false, true, true, false]);
    });

    it("Delete also ticks Read", () => {
      setup();
      fireEvent.click(box("Role", DELETE));
      expect(flags("Role")).toEqual([false, true, false, true]);
    });

    it("unticking Read unticks Edit and Delete", () => {
      setup();
      fireEvent.click(box("Role", EDIT));
      fireEvent.click(box("Role", DELETE));
      expect(flags("Role")).toEqual([false, true, true, true]);
      fireEvent.click(box("Role", READ));
      expect(flags("Role")).toEqual([false, false, false, false]);
    });

    it("unticking Edit leaves Read ticked", () => {
      setup();
      fireEvent.click(box("Role", EDIT));
      fireEvent.click(box("Role", EDIT));
      expect(flags("Role")).toEqual([false, true, false, false]);
    });

    it("Add is independent of Read", () => {
      setup();
      fireEvent.click(box("Role", ADD));
      expect(flags("Role")).toEqual([true, false, false, false]);
      fireEvent.click(box("Role", READ));
      fireEvent.click(box("Role", READ));
      expect(flags("Role")[ADD]).toBe(true);
    });

    it("keeps each module's boxes separate", () => {
      setup();
      fireEvent.click(box("Paying Guests", ADD));
      fireEvent.click(box("Expenses", DELETE));
      expect(flags("Paying Guests")).toEqual([true, false, false, false]);
      expect(flags("Role")).toEqual([false, false, false, false]);
      expect(flags("Expenses")).toEqual([false, true, false, true]);
    });

    it("clears the permission warning when a box is changed", () => {
      setup({ editRoleDetails: null });
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(submit());
      expect(screen.getByText("At Least One Permission Must Be Selected")).toBeInTheDocument();
      fireEvent.click(box("Role", ADD));
      expect(screen.queryByText("At Least One Permission Must Be Selected")).not.toBeInTheDocument();
    });
  });

  describe("validation", () => {
    it("asks for a role name", () => {
      const { dispatched } = setup();
      fireEvent.click(box("Role", ADD));
      fireEvent.click(submit());
      expect(screen.getByText("Please Enter Role Name")).toBeInTheDocument();
      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")).toHaveLength(0);
    });

    it("asks for at least one permission", () => {
      const { dispatched } = setup();
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(submit());
      expect(screen.getByText("At Least One Permission Must Be Selected")).toBeInTheDocument();
      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")).toHaveLength(0);
    });

    it("shows both warnings together on an empty form", () => {
      setup();
      fireEvent.click(submit());
      expect(screen.getByText("Please Enter Role Name")).toBeInTheDocument();
      expect(screen.getByText("At Least One Permission Must Be Selected")).toBeInTheDocument();
    });

    it("accepts a name of only spaces and sends it trimmed to an empty name", () => {
      const { dispatched } = setup();
      fireEvent.change(nameInput(), { target: { value: "   " } });
      fireEvent.click(box("Role", ADD));
      fireEvent.click(submit());
      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")[0].payload.roleName).toBe("");
    });

    it("asks for a permission when there are no modules at all", () => {
      setup({ moduleList: [] });
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(submit());
      expect(screen.getByText("At Least One Permission Must Be Selected")).toBeInTheDocument();
    });
  });

  describe("creating a role", () => {
    it("sends the trimmed name, description and every module's permissions", () => {
      const { dispatched } = setup();
      fireEvent.change(nameInput(), { target: { value: "  Manager " } });
      fireEvent.change(id("role-description-textarea"), { target: { value: "Runs the PG" } });
      fireEvent.click(box("Paying Guests", ADD));
      fireEvent.click(box("Paying Guests", READ));
      fireEvent.click(box("Role", DELETE));
      fireEvent.click(submit());

      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")[0].payload).toEqual({
        hostelId: "h1",
        roleName: "Manager",
        description: "Runs the PG",
        permissionList: [
          { moduleId: 1, canRead: true, canWrite: true, canUpdate: false, canDelete: false },
          { moduleId: 2, canRead: true, canWrite: false, canUpdate: false, canDelete: true },
          { moduleId: 3, canRead: false, canWrite: false, canUpdate: false, canDelete: false },
        ],
      });
    });

    it("clears old server errors before sending", () => {
      const { dispatched } = setup();
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(box("Role", ADD));
      dispatched.length = 0;
      fireEvent.click(submit());
      const types = dispatched.map((a) => a.type);
      expect(types.indexOf("CLEAR_ROLE_ERROR")).toBeLessThan(types.indexOf("SETTING_ADD_ROLE_LIST"));
      expect(types).toContain("CLEAR_ROLE_EDIT_ERROR");
    });

    it("sends an empty description when none is typed", () => {
      const { dispatched } = setup();
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(box("Role", ADD));
      fireEvent.click(submit());
      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")[0].payload.description).toBe("");
    });

    it("shows a creating state and disables the button", () => {
      setup();
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(box("Role", ADD));
      fireEvent.click(submit());
      expect(submit()).toBeDisabled();
      expect(submit()).toHaveTextContent("Creating...");
    });

    it("sends only once if clicked again while creating", () => {
      const { dispatched } = setup();
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(box("Role", ADD));
      fireEvent.click(submit());
      fireEvent.click(submit());
      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")).toHaveLength(1);
    });

    it("sends the selected hostel", () => {
      const { dispatched } = setup({ hostel: "h7" });
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(box("Role", ADD));
      fireEvent.click(submit());
      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")[0].payload.hostelId).toBe("h7");
    });
  });

  describe("server errors", () => {
    const fillAndSubmit = () => {
      fireEvent.change(nameInput(), { target: { value: "Manager" } });
      fireEvent.click(box("Role", ADD));
      fireEvent.click(submit());
    };

    it("shows a role error under the name and stops the creating state", () => {
      const { store } = setup();
      fillAndSubmit();
      expect(submit()).toHaveTextContent("Creating...");
      act(() => {
        store.dispatch({ type: "TEST_ROLE_ERROR", payload: "Role name already exists" });
      });
      expect(screen.getByText("Role name already exists")).toBeInTheDocument();
      expect(submit()).toBeEnabled();
      expect(submit()).toHaveTextContent("Create Role");
    });

    it("shows an edit error under the name", () => {
      const { store } = setup();
      fillAndSubmit();
      act(() => {
        store.dispatch({ type: "TEST_ROLE_EDIT_ERROR", payload: "Cannot edit this role" });
      });
      expect(screen.getByText("Cannot edit this role")).toBeInTheDocument();
      expect(submit()).toBeEnabled();
    });

    it("clears a shown error when the name is edited", () => {
      const { store } = setup();
      fillAndSubmit();
      act(() => {
        store.dispatch({ type: "TEST_ROLE_ERROR", payload: "Role name already exists" });
      });
      fireEvent.change(nameInput(), { target: { value: "Manager2" } });
      expect(screen.queryByText("Role name already exists")).not.toBeInTheDocument();
    });

    it("shows an error that was already in the store when it opened", () => {
      setup({ settings: { roleError: "Duplicate role" } });
      expect(screen.getByText("Duplicate role")).toBeInTheDocument();
    });

    it("stops the creating state and clears the network error after three seconds", () => {
      vi.useFakeTimers();
      const { store, dispatched } = setup();
      fillAndSubmit();
      expect(submit()).toHaveTextContent("Creating...");
      act(() => {
        store.dispatch({ type: "TEST_NETWORK_ERROR" });
      });
      expect(submit()).toBeEnabled();
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(0);
      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(ofType(dispatched, "CLEAR_NETWORK_ERROR")).toHaveLength(1);
    });
  });

  describe("edit mode", () => {
    it("shows the edit title and button", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      expect(screen.getByText("Edit Role")).toBeInTheDocument();
      expect(submit()).toHaveTextContent("Save Changes");
    });

    it("fills the name (trimmed), description and permissions from the role", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      expect(nameInput()).toHaveValue("Manager");
      expect(id("role-description-textarea")).toHaveValue("Runs the PG");
      expect(flags("Paying Guests")).toEqual([true, true, false, false]);
      expect(flags("Role")).toEqual([false, true, false, false]);
      expect(flags("Expenses")).toEqual([false, false, false, false]);
    });

    it("ignores permissions for modules that no longer exist", () => {
      setup({
        editRoleDetails: editDetails({
          rolesPermissionDetails: [
            { moduleId: 99, canWrite: 1, canRead: 1, canUpdate: 1, canDelete: 1 },
            { moduleId: 1, canWrite: 0, canRead: 1, canUpdate: 0, canDelete: 0 },
          ],
        }),
        addRole: false,
      });
      expect(flags("Paying Guests")).toEqual([false, true, false, false]);
      expect(screen.queryByText("99")).not.toBeInTheDocument();
    });

    it("copes with a role that has no name", () => {
      setup({ editRoleDetails: editDetails({ name: undefined }), addRole: false });
      expect(nameInput()).toHaveValue("");
    });

    it("says 'No Changes Detected' when nothing was changed", () => {
      const { dispatched } = setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.click(submit());
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      expect(ofType(dispatched, "EDITSETTINGROLEPERMISSION")).toHaveLength(0);
    });

    it("treats a name that only differs by outer spaces as unchanged", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.change(nameInput(), { target: { value: "  Manager  " } });
      fireEvent.click(submit());
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
    });

    it("does not count a description change as a change", () => {
      const { dispatched } = setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.change(id("role-description-textarea"), { target: { value: "Something new" } });
      fireEvent.click(submit());
      expect(screen.getByText("No Changes Detected")).toBeInTheDocument();
      expect(ofType(dispatched, "EDITSETTINGROLEPERMISSION")).toHaveLength(0);
    });

    it("clears 'No Changes Detected' when a permission is toggled", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.click(submit());
      fireEvent.click(box("Expenses", ADD));
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });

    it("clears 'No Changes Detected' when the name is edited", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.click(submit());
      fireEvent.change(nameInput(), { target: { value: "Manager2" } });
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });

    it("saves a renamed role", () => {
      const { dispatched } = setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.change(nameInput(), { target: { value: "Senior Manager" } });
      fireEvent.click(submit());
      expect(ofType(dispatched, "EDITSETTINGROLEPERMISSION")[0].payload).toEqual({
        id: 9,
        hostelId: "h1",
        roleName: "Senior Manager",
        description: "Runs the PG",
        isActive: true,
        permissionList: [
          { moduleId: 1, canRead: true, canWrite: true, canUpdate: false, canDelete: false },
          { moduleId: 2, canRead: true, canWrite: false, canUpdate: false, canDelete: false },
          { moduleId: 3, canRead: false, canWrite: false, canUpdate: false, canDelete: false },
        ],
      });
      expect(ofType(dispatched, "SETTING_ADD_ROLE_LIST")).toHaveLength(0);
    });

    it("saves a role whose permissions changed", () => {
      const { dispatched } = setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.click(box("Expenses", DELETE));
      fireEvent.click(submit());
      const permissionList = ofType(dispatched, "EDITSETTINGROLEPERMISSION")[0].payload.permissionList;
      expect(permissionList[2]).toEqual({
        moduleId: 3,
        canRead: true,
        canWrite: false,
        canUpdate: false,
        canDelete: true,
      });
    });

    it("sends the edited description along with a real change", () => {
      const { dispatched } = setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.change(id("role-description-textarea"), { target: { value: "Updated" } });
      fireEvent.click(box("Role", EDIT));
      fireEvent.click(submit());
      expect(ofType(dispatched, "EDITSETTINGROLEPERMISSION")[0].payload.description).toBe("Updated");
    });

    it("sends a null id when the role has none", () => {
      const { dispatched } = setup({ editRoleDetails: editDetails({ id: undefined }), addRole: false });
      fireEvent.change(nameInput(), { target: { value: "Other" } });
      fireEvent.click(submit());
      expect(ofType(dispatched, "EDITSETTINGROLEPERMISSION")[0].payload.id).toBeNull();
    });

    it("shows a saving state and disables the button", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.change(nameInput(), { target: { value: "Senior Manager" } });
      fireEvent.click(submit());
      expect(submit()).toBeDisabled();
      expect(submit()).toHaveTextContent("Saving...");
    });

    it("still requires a name and a permission", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.change(nameInput(), { target: { value: "" } });
      fireEvent.click(box("Paying Guests", ADD));
      fireEvent.click(box("Paying Guests", READ));
      fireEvent.click(box("Role", READ));
      fireEvent.click(submit());
      expect(screen.getByText("Please Enter Role Name")).toBeInTheDocument();
      expect(screen.getByText("At Least One Permission Must Be Selected")).toBeInTheDocument();
    });

    it("shows an edit error from the server and re-enables the button", () => {
      const { store } = setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.change(nameInput(), { target: { value: "Senior Manager" } });
      fireEvent.click(submit());
      act(() => {
        store.dispatch({ type: "TEST_ROLE_EDIT_ERROR", payload: "Role is in use" });
      });
      expect(screen.getByText("Role is in use")).toBeInTheDocument();
      expect(submit()).toBeEnabled();
      expect(submit()).toHaveTextContent("Save Changes");
    });
  });

  describe("closing", () => {
    it("closes from the icon, clearing warnings and server errors", () => {
      const { dispatched } = setup();
      fireEvent.click(submit()); // raises the two form warnings
      dispatched.length = 0;
      fireEvent.click(id("close-icon"));
      expect(setClose).toHaveBeenCalledWith(false);
      expect(ofType(dispatched, "CLEAR_ROLE_ERROR")).toHaveLength(1);
      expect(ofType(dispatched, "CLEAR_ROLE_EDIT_ERROR")).toHaveLength(1);
      expect(screen.queryByText("Please Enter Role Name")).not.toBeInTheDocument();
      expect(screen.queryByText("At Least One Permission Must Be Selected")).not.toBeInTheDocument();
    });

    it("clears a 'No Changes Detected' warning when closed", () => {
      setup({ editRoleDetails: editDetails(), addRole: false });
      fireEvent.click(submit());
      fireEvent.click(id("close-icon"));
      expect(screen.queryByText("No Changes Detected")).not.toBeInTheDocument();
    });
  });

  describe("page scrolling", () => {
    it("locks the page scroll while open", () => {
      setup({ showRole: true });
      expect(document.body.style.overflow).toBe("hidden");
    });

    it("restores the page scroll when hidden", () => {
      setup({ showRole: false });
      expect(document.body.style.overflow).toBe("auto");
    });
  });

  describe("modules arriving after it opens", () => {
    it("shows the module rows without checkboxes (the boxes are only built from the modules present at first render)", () => {
      const { store } = setup({ moduleList: [] });
      act(() => {
        store.dispatch({ type: "TEST_SET_MODULES", payload: modules });
      });
      expect(screen.getByText("Role", { selector: "td" })).toBeInTheDocument();
      expect(within(row("Role")).queryAllByRole("checkbox")).toHaveLength(0);
    });
  });
});
