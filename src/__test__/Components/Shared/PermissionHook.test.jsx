/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithStore, permissionState } from "../../testUtils";
import { useHasPermission } from "../../../Utils/Permission";

function Probe({ module }) {
  const p = useHasPermission(module);
  return (
    <div>
      {Object.entries(p).map(([k, v]) => (
        <span key={k} data-testid={k}>
          {String(v)}
        </span>
      ))}
    </div>
  );
}

describe("useHasPermission", () => {
  it("grants everything with full permissions and active subscription", () => {
    renderWithStore(<Probe module="Banking" />, { preloadedState: permissionState("Banking") });
    for (const k of ["canWriteModule", "canReadModule", "canUpdateModule", "canDeleteModule"]) {
      expect(screen.getByTestId(k)).toHaveTextContent("true");
    }
  });

  it("denies write/update/delete when the subscription is inactive but keeps read", () => {
    renderWithStore(<Probe module="Banking" />, {
      preloadedState: permissionState("Banking", undefined, false),
    });
    expect(screen.getByTestId("canReadModule")).toHaveTextContent("true");
    expect(screen.getByTestId("canWriteModule")).toHaveTextContent("false");
    expect(screen.getByTestId("canUpdateModule")).toHaveTextContent("false");
    expect(screen.getByTestId("canDeleteModule")).toHaveTextContent("false");
  });

  it("honours individual flags", () => {
    renderWithStore(<Probe module="Banking" />, {
      preloadedState: permissionState("Banking", {
        canRead: true,
        canWrite: false,
        canUpdate: true,
        canDelete: false,
      }),
    });
    expect(screen.getByTestId("canWriteModule")).toHaveTextContent("false");
    expect(screen.getByTestId("canUpdateModule")).toHaveTextContent("true");
    expect(screen.getByTestId("canDeleteModule")).toHaveTextContent("false");
  });

  it("denies everything for an unknown module", () => {
    renderWithStore(<Probe module="Other" />, { preloadedState: permissionState("Banking") });
    expect(screen.getByTestId("canReadModule")).toHaveTextContent("false");
    expect(screen.getByTestId("canWriteModule")).toHaveTextContent("false");
  });

  it("handles missing role data", () => {
    renderWithStore(<Probe module="Banking" />, {
      preloadedState: {
        AssetList: { getPermissionRoleList: null },
        UsersList: { hotelDetailsinPg: { isSubscriptionActive: true } },
      },
    });
    expect(screen.getByTestId("canReadModule")).toHaveTextContent("false");
    expect(screen.getByTestId("canWriteModule")).toHaveTextContent("false");
  });
});
