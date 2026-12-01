/* eslint-env vitest */
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import {
  LoginPromoCard,
  ForgotPromoCard,
  SignupPromoCard,
} from "../../../Components/NewAuth/AuthPromoCards";

const setReducedMotion = (matches) => {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
};

const tick = (ms) => act(() => { vi.advanceTimersByTime(ms); });

// The active slide is the one that is not aria-hidden.
const visible = (container) =>
  [...container.querySelectorAll('[aria-roledescription="slide"], [aria-hidden]')]
    .filter((el) => el.getAttribute("aria-hidden") === "false");

beforeEach(() => {
  vi.useFakeTimers();
  setReducedMotion(false);
});
afterEach(() => {
  vi.useRealTimers();
  delete window.matchMedia;
});

describe("LoginPromoCard", () => {
  const titles = [
    "An A-Z PG Software, unlike any other..!",
    "Hassle free Rent Collection, from your pocket..!",
    "Every bed, every room, one clear view..!",
    "Check-ins in minutes, not in hours..!",
  ];

  it("renders a labelled carousel with all four slides and four dots", () => {
    render(<LoginPromoCard />);
    expect(screen.getByLabelText("Why Smartstay")).toHaveAttribute("aria-roledescription", "carousel");
    titles.forEach((t) => expect(screen.getByText(t, { selector: "h2" })).toBeInTheDocument());
    expect(screen.getByText(/See which beds are free, booked or due today/)).toBeInTheDocument();
    expect(screen.getByText(/Add tenants, collect KYC and deposits/)).toBeInTheDocument();
    expect(screen.getAllByText(/Discover How Smartstay can streamline your Hostel/)).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: /Show \d of 4/ })).toHaveLength(4);
  });

  it("starts on slide 1 (only it is aria-visible, first dot current)", () => {
    const { container } = render(<LoginPromoCard />);
    const slides = container.querySelectorAll('[aria-roledescription="slide"]');
    expect(slides).toHaveLength(4);
    expect(slides[0]).toHaveAttribute("aria-hidden", "false");
    expect(slides[1]).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("auth-promo-cards-select-btn-0")).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("auth-promo-cards-select-btn-1")).not.toHaveAttribute("aria-current");
  });

  it("auto-advances every 5s and wraps around", () => {
    const { container } = render(<LoginPromoCard />);
    const slides = () => container.querySelectorAll('[aria-roledescription="slide"]');
    tick(5000);
    expect(slides()[1]).toHaveAttribute("aria-hidden", "false");
    tick(5000);
    expect(slides()[2]).toHaveAttribute("aria-hidden", "false");
    tick(5000);
    expect(slides()[3]).toHaveAttribute("aria-hidden", "false");
    tick(5000);
    expect(slides()[0]).toHaveAttribute("aria-hidden", "false");
  });

  it("does not advance before 5s", () => {
    const { container } = render(<LoginPromoCard />);
    tick(4900);
    expect(container.querySelectorAll('[aria-roledescription="slide"]')[0]).toHaveAttribute("aria-hidden", "false");
  });

  it("clicking a dot selects that slide and the timer restarts from there", () => {
    const { container } = render(<LoginPromoCard />);
    const slides = () => container.querySelectorAll('[aria-roledescription="slide"]');
    fireEvent.click(screen.getByTestId("auth-promo-cards-select-btn-2"));
    expect(slides()[2]).toHaveAttribute("aria-hidden", "false");
    expect(screen.getByTestId("auth-promo-cards-select-btn-2")).toHaveAttribute("aria-current", "true");
    tick(5000);
    expect(slides()[3]).toHaveAttribute("aria-hidden", "false");
  });

  it("pauses on mouse enter and resumes on mouse leave", () => {
    const { container } = render(<LoginPromoCard />);
    const aside = screen.getByLabelText("Why Smartstay");
    const slides = () => container.querySelectorAll('[aria-roledescription="slide"]');
    fireEvent.mouseEnter(aside);
    tick(20000);
    expect(slides()[0]).toHaveAttribute("aria-hidden", "false");
    fireEvent.mouseLeave(aside);
    tick(5000);
    expect(slides()[1]).toHaveAttribute("aria-hidden", "false");
  });

  it("pauses on focus and resumes on blur", () => {
    const { container } = render(<LoginPromoCard />);
    const aside = screen.getByLabelText("Why Smartstay");
    const slides = () => container.querySelectorAll('[aria-roledescription="slide"]');
    fireEvent.focus(aside);
    tick(20000);
    expect(slides()[0]).toHaveAttribute("aria-hidden", "false");
    fireEvent.blur(aside);
    tick(5000);
    expect(slides()[1]).toHaveAttribute("aria-hidden", "false");
  });

  it("never auto-advances when the user prefers reduced motion", () => {
    setReducedMotion(true);
    const { container } = render(<LoginPromoCard />);
    tick(30000);
    expect(container.querySelectorAll('[aria-roledescription="slide"]')[0]).toHaveAttribute("aria-hidden", "false");
    // manual pick still works
    fireEvent.click(screen.getByTestId("auth-promo-cards-select-btn-3"));
    expect(container.querySelectorAll('[aria-roledescription="slide"]')[3]).toHaveAttribute("aria-hidden", "false");
  });

  it("still advances when matchMedia is unavailable", () => {
    delete window.matchMedia;
    const { container } = render(<LoginPromoCard />);
    tick(5000);
    expect(container.querySelectorAll('[aria-roledescription="slide"]')[1]).toHaveAttribute("aria-hidden", "false");
  });

  it("recolours the mesh blobs per slide", () => {
    const { container } = render(<LoginPromoCard />);
    const blobColors = () =>
      Array.from(
        container.querySelector('[aria-hidden="true"] span')?.parentElement?.querySelectorAll("span[style]") ?? [],
      ).map((s) => s.style.backgroundColor);
    const first = blobColors().join();
    expect(blobColors()).toHaveLength(4);
    tick(5000);
    expect(blobColors().join()).not.toBe(first);
  });

  it("clears its timer on unmount (no state update afterwards)", () => {
    const { unmount } = render(<LoginPromoCard />);
    unmount();
    expect(() => tick(10000)).not.toThrow();
  });
});

describe("ForgotPromoCard", () => {
  const t = [
    "Locked out? We’ve got the key..!",
    "Check your inbox, it’s on the way..!",
    "Make it strong, make it yours..!",
  ];

  it("shows all three step messages, only step 0 visible by default", () => {
    const { container } = render(<ForgotPromoCard />);
    expect(screen.getByLabelText("Reset your password")).toBeInTheDocument();
    t.forEach((x) => expect(screen.getByText(x)).toBeInTheDocument());
    const hidden = [...container.querySelectorAll("h2")].map((h) => h.parentElement.getAttribute("aria-hidden"));
    expect(hidden).toEqual(["false", "true", "true"]);
  });

  it.each([
    [1, ["true", "false", "true"]],
    [2, ["true", "true", "false"]],
  ])("step %i highlights the matching message", (step, expected) => {
    const { container } = render(<ForgotPromoCard step={step} />);
    const hidden = [...container.querySelectorAll("h2")].map((h) => h.parentElement.getAttribute("aria-hidden"));
    expect(hidden).toEqual(expected);
  });

  it("clamps a step beyond the last one to the last message", () => {
    const { container } = render(<ForgotPromoCard step={9} />);
    const hidden = [...container.querySelectorAll("h2")].map((h) => h.parentElement.getAttribute("aria-hidden"));
    expect(hidden).toEqual(["true", "true", "false"]);
  });

  it("describes each step in its body text", () => {
    render(<ForgotPromoCard />);
    expect(screen.getByText(/Enter your registered email and we’ll send you a 6-digit code/)).toBeInTheDocument();
    expect(screen.getByText(/Type the 6-digit code we just sent/)).toBeInTheDocument();
    expect(screen.getByText(/Mix upper and lower case letters/)).toBeInTheDocument();
  });
});

describe("SignupPromoCard", () => {
  const reviewers = ["Sam", "Priya Raman", "Arjun Mehta", "Kavya Nair", "Rahul Verma"];

  it("renders the heading, intro and rating", () => {
    render(<SignupPromoCard />);
    expect(screen.getByText("Trusted by properties and hostel owners")).toBeInTheDocument();
    expect(screen.getByText(/Discover How Smartstay can streamline your Hostel/)).toBeInTheDocument();
    expect(screen.getByAltText("Rated 5 out of 5")).toBeInTheDocument();
    expect(screen.getByLabelText("Customer reviews")).toHaveAttribute("aria-roledescription", "carousel");
  });

  it("renders all five reviews with roles", () => {
    render(<SignupPromoCard />);
    reviewers.forEach((n) => expect(screen.getByText(n)).toBeInTheDocument());
    expect(screen.getByText("Founder @ Mige inn")).toBeInTheDocument();
    expect(screen.getByText("Owner, Sri Sai Ladies PG, Chennai")).toBeInTheDocument();
    expect(screen.getByText(/I used to track rent in a notebook/)).toBeInTheDocument();
  });

  it("shows avatar initials (first two words, upper-case)", () => {
    render(<SignupPromoCard />);
    // "Sam" -> "S", others -> two letters
    ["S", "PR", "AM", "KN", "RV"].forEach((i) =>
      expect(screen.getByText(i, { selector: "span" })).toBeInTheDocument(),
    );
  });

  it("starts at review 1 and auto-advances every 6s with wrap-around", () => {
    const { container } = render(<SignupPromoCard />);
    const flags = () =>
      [...container.querySelectorAll("blockquote")].map((b) => b.parentElement.getAttribute("aria-hidden"));
    expect(flags()).toEqual(["false", "true", "true", "true", "true"]);
    tick(5900);
    expect(flags()[0]).toBe("false");
    tick(100);
    expect(flags()).toEqual(["true", "false", "true", "true", "true"]);
    for (let i = 0; i < 4; i++) tick(6000);
    expect(flags()).toEqual(["false", "true", "true", "true", "true"]);
  });

  it("dots select a review, labelled Choose review", () => {
    const { container } = render(<SignupPromoCard />);
    const group = screen.getByRole("group", { name: "Choose review" });
    expect(within(group).getAllByRole("button")).toHaveLength(5);
    fireEvent.click(screen.getByTestId("auth-promo-cards-select-btn-3"));
    const flags = [...container.querySelectorAll("blockquote")].map((b) => b.parentElement.getAttribute("aria-hidden"));
    expect(flags).toEqual(["true", "true", "true", "false", "true"]);
    expect(screen.getByTestId("auth-promo-cards-select-btn-3")).toHaveAttribute("aria-current", "true");
  });

  it("pauses while hovered or focused", () => {
    const { container } = render(<SignupPromoCard />);
    const fig = screen.getByLabelText("Customer reviews");
    const first = () => container.querySelector("blockquote").parentElement.getAttribute("aria-hidden");
    fireEvent.mouseEnter(fig);
    tick(30000);
    expect(first()).toBe("false");
    fireEvent.mouseLeave(fig);
    tick(6000);
    expect(first()).toBe("true");
    fireEvent.focus(fig);
    tick(30000);
    expect(visible(container).length).toBeGreaterThan(0);
  });

  it("does not auto-advance with reduced motion", () => {
    setReducedMotion(true);
    const { container } = render(<SignupPromoCard />);
    tick(60000);
    expect(container.querySelector("blockquote").parentElement.getAttribute("aria-hidden")).toBe("false");
  });
});
