/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { useHasPermission } from "../../../Utils/Permission";
import PermissionDeniedMessage from "../../../Utils/PermissionDeniedMessage";
import ErrorBoundary from "../../../Hoc/ErrorBountry";
import withErrorBoundary from "../../../Hoc/WithErrorBountry";

const run = (state, module = "Banking") => {
  const store = createStore((s) => s, state);
  const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;
  return renderHook(() => useHasPermission(module), { wrapper }).result.current;
};
const state = (details, sub) => ({
  AssetList: { getPermissionRoleList: details },
  UsersList: { hotelDetailsinPg: { isSubscriptionActive: sub } },
});
const mod = (flags) => ({ rolesPermissionDetails: [{ moduleName: "Banking", ...flags }] });
const all = { canRead: true, canWrite: true, canUpdate: true, canDelete: true };

describe("useHasPermission (renderHook)", () => {
  it("full access with active subscription", () => {
    expect(run(state(mod(all), true))).toEqual({
      canWriteModule: true,
      canReadModule: true,
      canUpdateModule: true,
      canDeleteModule: true,
    });
  });

  it("inactive subscription keeps read only", () => {
    const r = run(state(mod(all), false));
    expect(r.canReadModule).toBe(true);
    expect(r.canWriteModule).toBe(false);
    expect(r.canUpdateModule).toBe(false);
    expect(r.canDeleteModule).toBe(false);
  });

  it("undefined subscription flag is falsy for write/update/delete", () => {
    const r = run(state(mod(all), undefined));
    expect(r.canReadModule).toBe(true);
    expect(r.canWriteModule).toBeFalsy();
    expect(r.canUpdateModule).toBeFalsy();
    expect(r.canDeleteModule).toBeFalsy();
  });

  it.each([
    ["canRead", "canReadModule"],
    ["canWrite", "canWriteModule"],
    ["canUpdate", "canUpdateModule"],
    ["canDelete", "canDeleteModule"],
  ])("only %s set grants only %s", (flag, key) => {
    const r = run(state(mod({ [flag]: true }), true));
    for (const k of ["canReadModule", "canWriteModule", "canUpdateModule", "canDeleteModule"]) {
      expect(r[k]).toBe(k === key);
    }
  });

  it("module present with no flags is denied", () => {
    const r = run(state(mod({}), true));
    expect(Object.values(r).every((v) => v === false)).toBe(true);
  });

  it("missing role data (null / undefined)", () => {
    expect(run(state(null, true)).canReadModule).toBe(false);
    expect(run(state(undefined, true)).canWriteModule).toBe(false);
  });

  it("rolesPermissionDetails not an array", () => {
    expect(run(state({ rolesPermissionDetails: "x" }, true)).canReadModule).toBe(false);
    expect(run(state({}, true)).canReadModule).toBe(false);
  });

  it("module missing from the list", () => {
    const r = run(state(mod(all), true), "Other");
    expect(r.canReadModule).toBe(false);
    expect(r.canWriteModule).toBe(false);
  });

  it("truthy non-boolean flags are coerced to true", () => {
    expect(run(state(mod({ canRead: 1 }), true)).canReadModule).toBe(true);
  });
});

describe("PermissionDeniedMessage", () => {
  it("renders texts, images and disabled contact button", () => {
    render(<PermissionDeniedMessage />);
    expect(screen.getByText("Permission Restricted !")).toBeInTheDocument();
    expect(screen.getByText("Your permission is restricted for this module")).toBeInTheDocument();
    expect(screen.getByAltText("Permission Restricted")).toBeInTheDocument();
    expect(screen.getByAltText("City")).toBeInTheDocument();
    expect(screen.getByTestId("permission-denied-message-contact-admin-btn")).toBeDisabled();
  });

  it("uses tall height by default and short when isHeightChanged", () => {
    const { container, rerender } = render(<PermissionDeniedMessage />);
    expect(container.firstChild.className).toContain("min-h-[600px]");
    rerender(<PermissionDeniedMessage isHeightChanged />);
    expect(container.firstChild.className).toContain("min-h-[350px]");
    expect(container.firstChild.className).not.toContain("min-h-[600px]");
  });
});

describe("ErrorBoundary extras", () => {
  const Boom = () => {
    throw new Error("x");
  };

  it("renders nothing for null children", () => {
    const { container } = render(<ErrorBoundary>{null}</ErrorBoundary>);
    expect(container).toBeEmptyDOMElement();
  });

  it("withErrorBoundary with a fallbackUI still shows the default alert (fallback prop is never used by ErrorBountry)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const Wrapped = withErrorBoundary(Boom, <p>custom fallback</p>);
    render(<Wrapped />);
    expect(screen.queryByText("custom fallback")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveAttribute("aria-live", "assertive");
    spy.mockRestore();
  });

  it("displayName uses displayName, then name, then Component", () => {
    const Named = () => null;
    Named.displayName = "Custom";
    expect(withErrorBoundary(Named).displayName).toBe("withErrorBoundary(Custom)");
    expect(withErrorBoundary(() => null).displayName).toMatch(/^withErrorBoundary\(/);
  });

  it("stays in error state after re-render (no reset mechanism)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    rerender(
      <ErrorBoundary>
        <p>ok</p>
      </ErrorBoundary>,
    );
    expect(screen.queryByText("ok")).not.toBeInTheDocument();
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    spy.mockRestore();
  });
});
