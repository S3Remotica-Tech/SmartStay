/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import ErrorBoundary from "../../../Hoc/ErrorBountry";
import withErrorBoundary from "../../../Hoc/WithErrorBountry";

function Boom() {
  throw new Error("boom");
}
// eslint-disable-next-line react/prop-types
function Fine({ text }) {
  return <p>{text}</p>;
}

describe("ErrorBoundary / withErrorBoundary", () => {
  let spy;
  beforeEach(() => {
    spy = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => spy.mockRestore());

  it("renders children when nothing throws", () => {
    render(
      <ErrorBoundary>
        <Fine text="hello" />
      </ErrorBoundary>,
    );
    expect(screen.getByText("hello")).toBeInTheDocument();
  });

  it("shows the fallback alert when a child throws", () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByText("Please try again later")).toBeInTheDocument();
  });

  it("withErrorBoundary passes props and sets displayName", () => {
    const Wrapped = withErrorBoundary(Fine);
    expect(Wrapped.displayName).toBe("withErrorBoundary(Fine)");
    render(<Wrapped text="props ok" />);
    expect(screen.getByText("props ok")).toBeInTheDocument();
  });

  it("withErrorBoundary catches errors from the wrapped component", () => {
    const Wrapped = withErrorBoundary(Boom);
    render(<Wrapped />);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });
});
