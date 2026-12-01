/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render } from "@testing-library/react";
import PaymentPreview from "../../../Pages/SubscriptionFile/PaymentPreview";

const clearStorage = () => {
  try {
    window.sessionStorage.removeItem("payment_html");
  } catch {
    /* storage unavailable */
  }
};

describe("PaymentPreview", () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);

  it("renders the stored payment HTML", () => {
    window.sessionStorage.setItem(
      "payment_html",
      '<form id="pay-form" action="https://pay.example/checkout"><input name="amount" value="499" /></form><p>Redirecting…</p>',
    );
    const { container } = render(<PaymentPreview />);
    const form = container.querySelector("#pay-form");
    expect(form).toBeInTheDocument();
    expect(form).toHaveAttribute("action", "https://pay.example/checkout");
    expect(container.querySelector('input[name="amount"]')).toHaveValue("499");
    expect(container).toHaveTextContent("Redirecting…");
  });

  it("does not execute inline scripts in the stored HTML (innerHTML)", () => {
    // Pinned: PaymentPreview.jsx:6 injects via dangerouslySetInnerHTML, so a gateway page
    // relying on an inline <script> (e.g. auto-submit) will not run.
    window.__paymentScriptRan = false;
    window.sessionStorage.setItem("payment_html", "<script>window.__paymentScriptRan = true;</script><span>x</span>");
    const { container } = render(<PaymentPreview />);
    expect(container.querySelector("script")).toBeInTheDocument();
    expect(window.__paymentScriptRan).toBe(false);
    delete window.__paymentScriptRan;
  });

  it("renders an empty div when nothing is stored", () => {
    const { container } = render(<PaymentPreview />);
    expect(container.firstChild.tagName).toBe("DIV");
    expect(container.firstChild).toBeEmptyDOMElement();
  });

  it("reads the value at render time", () => {
    const first = render(<PaymentPreview />);
    expect(first.container.firstChild).toBeEmptyDOMElement();
    first.unmount();
    window.sessionStorage.setItem("payment_html", "<b>Pay now</b>");
    const { container } = render(<PaymentPreview />);
    expect(container.querySelector("b")).toHaveTextContent("Pay now");
  });
});
