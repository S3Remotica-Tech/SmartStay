/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("react-router-dom", async (orig) => ({
  ...(await orig()),
  useNavigate: () => navigate,
}));

import {
  useAuthLaptopDensity,
  AuthLayout,
  AuthLogo,
  AuthField,
  PasswordToggle,
  AuthSubmitButton,
  GoogleAuthButton,
  StoreBadges,
} from "../../../Components/NewAuth/AuthParts";

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(() => {
  navigate.mockClear();
  document.documentElement.className = "";
});

describe("useAuthLaptopDensity", () => {
  const Probe = () => {
    useAuthLaptopDensity();
    return <span>probe</span>;
  };
  it("adds app-density on mount and removes it on unmount", () => {
    const { unmount } = render(<Probe />);
    expect(document.documentElement.classList.contains("app-density")).toBe(true);
    unmount();
    expect(document.documentElement.classList.contains("app-density")).toBe(false);
  });
});

describe("AuthLayout", () => {
  it("renders card, header, children, footer and the copyright line", () => {
    wrap(
      <AuthLayout
        card={<div data-testid="card">CARD</div>}
        header={<div data-testid="hdr">HEADER</div>}
        footer={<div data-testid="ftr">FOOTER</div>}
      >
        <div data-testid="kid">KID</div>
      </AuthLayout>,
    );
    expect(screen.getByTestId("card")).toBeInTheDocument();
    expect(screen.getByTestId("hdr")).toBeInTheDocument();
    expect(screen.getByTestId("kid")).toBeInTheDocument();
    expect(screen.getByTestId("ftr")).toBeInTheDocument();
    expect(screen.getByText(/© 2026, S3 Remotica Technologies/)).toBeInTheDocument();
  });

  it("omits header and footer wrappers when not provided", () => {
    const { container } = wrap(<AuthLayout card={null}>x</AuthLayout>);
    expect(container.querySelector("main").children).toHaveLength(1);
    // Only the pinned (below-lg) Book Demo link exists without a header
    expect(screen.getAllByTestId("auth-parts-book-demo-btn")).toHaveLength(1);
  });

  it("renders two Book Demo buttons with a header (mobile pinned + desktop) that go to /demo", () => {
    wrap(<AuthLayout header={<span>h</span>}>x</AuthLayout>);
    const buttons = screen.getAllByTestId("auth-parts-book-demo-btn");
    expect(buttons).toHaveLength(2);
    expect(screen.getAllByText(/New to Smartstay\?/)).toHaveLength(2);
    fireEvent.click(buttons[1]);
    expect(navigate).toHaveBeenCalledWith("/demo");
    fireEvent.click(buttons[0]);
    expect(navigate).toHaveBeenCalledTimes(2);
  });
});

describe("AuthLogo", () => {
  it("shows the wordmark and navigates home on click", () => {
    wrap(<AuthLogo />);
    expect(screen.getByAltText("Smartstay")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Smartstay home" }));
    expect(navigate).toHaveBeenCalledWith("/");
  });
});

describe("AuthField", () => {
  it("renders label tied to the id and its children", () => {
    render(
      <AuthField id="f1" label="Email">
        <input id="f1" />
      </AuthField>,
    );
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
  });

  it("shows the required asterisk only when required", () => {
    const { container, rerender } = render(
      <AuthField id="f1" label="Name" required>
        <input id="f1" />
      </AuthField>,
    );
    expect(container.querySelector('[aria-hidden="true"]').textContent).toBe("*");
    rerender(
      <AuthField id="f1" label="Name">
        <input id="f1" />
      </AuthField>,
    );
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it("renders the action node next to the label", () => {
    render(
      <AuthField id="f1" label="Pw" action={<button>Forgot</button>}>
        <input id="f1" />
      </AuthField>,
    );
    expect(screen.getByRole("button", { name: "Forgot" })).toBeInTheDocument();
  });

  it("skips empty errors and shows the truthy ones", () => {
    render(
      <AuthField id="f1" label="x" errors={["", null, "Bad value", undefined, "Another"]}>
        <input id="f1" />
      </AuthField>,
    );
    expect(screen.getByText("Bad value")).toBeInTheDocument();
    expect(screen.getByText("Another")).toBeInTheDocument();
  });

  it("supports an array error (list of rules) as one message", () => {
    render(
      <AuthField id="f1" label="x" errors={[["8 characters minimum", "One uppercase"], ""]}>
        <input id="f1" />
      </AuthField>,
    );
    expect(screen.getByText("8 characters minimum")).toBeInTheDocument();
    expect(screen.getByText("One uppercase")).toBeInTheDocument();
  });

  it("uses the error border class only when hasError", () => {
    const { container, rerender } = render(
      <AuthField id="f1" label="x" hasError>
        <input id="f1" />
      </AuthField>,
    );
    const shell = () => container.querySelector("input").parentElement;
    expect(shell().className).toContain("border-field-error");
    rerender(
      <AuthField id="f1" label="x" heightClass="h-[44px]">
        <input id="f1" />
      </AuthField>,
    );
    expect(shell().className).toContain("border-[#D9D9D9]");
    expect(shell().className).toContain("h-[44px]");
  });
});

describe("PasswordToggle", () => {
  it("labels Show password when hidden and fires onToggle", () => {
    const onToggle = vi.fn();
    render(<PasswordToggle shown={false} onToggle={onToggle} />);
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
  it("labels Hide password when shown", () => {
    render(<PasswordToggle shown onToggle={() => {}} />);
    expect(screen.getByRole("button", { name: "Hide password" })).toBeInTheDocument();
  });
});

describe("AuthSubmitButton", () => {
  it("renders children, enabled, with default test id and submit type", () => {
    render(<AuthSubmitButton>Go</AuthSubmitButton>);
    const b = screen.getByTestId("auth-parts-btn");
    expect(b).toHaveTextContent("Go");
    expect(b).toBeEnabled();
    expect(b).toHaveAttribute("type", "submit");
    expect(b.className).toContain("hover:bg-primary-700");
  });
  it("custom test id and form attribute", () => {
    render(
      <AuthSubmitButton data-testid="mine" form="f">
        Go
      </AuthSubmitButton>,
    );
    expect(screen.getByTestId("mine")).toHaveAttribute("form", "f");
  });
  it("dimmed lowers opacity but stays enabled", () => {
    render(<AuthSubmitButton dimmed>Go</AuthSubmitButton>);
    const b = screen.getByTestId("auth-parts-btn");
    expect(b).toBeEnabled();
    expect(b.className).toContain("opacity-40");
    expect(b.className).not.toContain("cursor-not-allowed");
  });
  it("disabled is disabled with not-allowed cursor", () => {
    render(<AuthSubmitButton disabled>Go</AuthSubmitButton>);
    const b = screen.getByTestId("auth-parts-btn");
    expect(b).toBeDisabled();
    expect(b.className).toContain("cursor-not-allowed opacity-40");
  });
  it("loading disables, shows loadingText + spinner instead of children", () => {
    const { container } = render(
      <AuthSubmitButton loading loadingText="Working...">
        Go
      </AuthSubmitButton>,
    );
    const b = screen.getByTestId("auth-parts-btn");
    expect(b).toBeDisabled();
    expect(b).toHaveTextContent("Working...");
    expect(b).not.toHaveTextContent("Go");
    expect(container.querySelector(".animate-spin")).toBeInTheDocument();
    expect(b.className).toContain("opacity-70");
  });
});

describe("GoogleAuthButton", () => {
  it("is a permanently disabled coming-soon button with label", () => {
    render(<GoogleAuthButton label="Continue with Google" />);
    const b = screen.getByTestId("auth-parts-google-btn");
    expect(b).toBeDisabled();
    expect(b).toHaveAttribute("aria-disabled", "true");
    expect(b).toHaveTextContent("Continue with Google");
    expect(b.parentElement).toHaveAttribute("title", "Coming soon");
  });
  it("accepts a custom test id", () => {
    render(<GoogleAuthButton label="x" data-testid="g2" />);
    expect(screen.getByTestId("g2")).toBeInTheDocument();
  });
});

describe("StoreBadges", () => {
  it("links to the Play Store in a new tab and disables the App Store button", () => {
    render(<StoreBadges />);
    const link = screen.getByTestId("auth-parts-link");
    expect(link).toHaveAttribute("href", expect.stringContaining("play.google.com"));
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(link).getByAltText("Get it on Google Play")).toBeInTheDocument();
    const app = screen.getByTestId("auth-parts-btn-3");
    expect(app).toBeDisabled();
    expect(within(app).getByAltText("Download on the App Store")).toBeInTheDocument();
  });
});
