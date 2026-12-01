/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const { useQuery, gql } = vi.hoisted(() => ({
  useQuery: vi.fn(),
  gql: vi.fn((strings) => ({ kind: "Document", source: strings.join("") })),
}));

vi.mock("@apollo/client", () => ({ gql }));
vi.mock("@apollo/client/react", () => ({ useQuery }));

import GraphQL from "../../../Pages/Dashboard/GraphQL";

describe("GraphQL", () => {
  beforeEach(() => {
    useQuery.mockReset();
  });

  it("queries the countries list", () => {
    useQuery.mockReturnValue({ loading: false, error: undefined, data: {} });
    render(<GraphQL />);
    expect(useQuery).toHaveBeenCalledTimes(1);
    const doc = useQuery.mock.calls[0][0];
    expect(doc.kind).toBe("Document");
    expect(doc.source).toMatch(/countries\s*{\s*code\s+name\s+emoji\s+capital/);
  });

  it("shows a loading message", () => {
    useQuery.mockReturnValue({ loading: true });
    render(<GraphQL />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByText("GraphQL")).not.toBeInTheDocument();
  });

  it("shows the error message", () => {
    useQuery.mockReturnValue({ loading: false, error: new Error("boom") });
    render(<GraphQL />);
    expect(screen.getByText("Error: boom")).toBeInTheDocument();
  });

  it("loading wins over error", () => {
    useQuery.mockReturnValue({ loading: true, error: new Error("boom") });
    render(<GraphQL />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("renders a placeholder once data is loaded, ignoring the data itself", () => {
    useQuery.mockReturnValue({ loading: false, data: { countries: [{ code: "IN", name: "India" }] } });
    render(<GraphQL />);
    expect(screen.getByText("GraphQL")).toBeInTheDocument();
    expect(screen.queryByText("India")).not.toBeInTheDocument();
  });
});
