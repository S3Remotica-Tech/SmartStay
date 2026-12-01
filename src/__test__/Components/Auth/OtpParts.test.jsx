/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, renderHook } from "@testing-library/react";
import {
  OTP_LENGTH,
  useCountdown,
  maskContact,
  SentToText,
  OtpInput,
  OtpStatusLine,
  OtpVerifyPanel,
  PASSWORD_SYMBOLS,
  passwordChecks,
  isPasswordValid,
  passwordRuleErrors,
  PasswordRequirement,
} from "../../../Components/NewAuth/OtpParts";

describe("maskContact", () => {
  it("masks an email keeping 3 chars and the domain", () => {
    expect(maskContact("sriram@gmail.com")).toEqual({ strong: "sri", rest: "***@gmail.com" });
  });
  it("uses at least two stars for short usernames", () => {
    expect(maskContact("ab@x.com")).toEqual({ strong: "ab", rest: "**@x.com" });
    expect(maskContact("abcd@x.com")).toEqual({ strong: "abc", rest: "**@x.com" });
  });
  it("masks a phone number to the last 4 digits", () => {
    expect(maskContact("9876543210")).toEqual({ strong: "", rest: "+91 ******3210" });
  });
  it("handles the empty default", () => {
    expect(maskContact()).toEqual({ strong: "", rest: "+91 ******" });
  });
});

describe("SentToText", () => {
  it("renders the sentence with a bold prefix and masked remainder", () => {
    const { container } = render(<p><SentToText contact="sriram@gmail.com" /></p>);
    expect(container.textContent).toContain("We've sent a 6-digit verification code to");
    expect(container.querySelector("strong").textContent).toBe("sri");
    expect(container.textContent).toContain("***@gmail.com");
  });
});

const tick = (n) => { for (let i = 0; i < n; i++) act(() => { vi.advanceTimersByTime(1000); }); };

describe("useCountdown", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("counts down each second and stops at zero", () => {
    const { result } = renderHook(() => useCountdown(3, 0));
    expect(result.current).toBe(3);
    tick(1);
    expect(result.current).toBe(2);
    tick(2);
    expect(result.current).toBe(0);
    tick(5);
    expect(result.current).toBe(0);
  });

  it("restarts when resetKey changes", () => {
    const { result, rerender } = renderHook(({ k }) => useCountdown(3, k), {
      initialProps: { k: 0 },
    });
    tick(3);
    expect(result.current).toBe(0);
    rerender({ k: 1 });
    expect(result.current).toBe(3);
  });
});

function Controlled({ initial = "", onChangeSpy, ...rest }) {
  const [v, setV] = useState(initial);
  return (
    <OtpInput
      id="o"
      value={v}
      onChange={(n) => {
        onChangeSpy?.(n);
        setV(n);
      }}
      {...rest}
    />
  );
}
const box = (i) => screen.getByTestId(`otp-parts-change-input-${i}`);
const type = (i, v) => fireEvent.change(box(i), { target: { value: v } });

describe("OtpInput", () => {
  it("renders six boxes with aria labels and first-box one-time-code autocomplete", () => {
    render(<Controlled />);
    expect(OTP_LENGTH).toBe(6);
    for (let i = 0; i < 6; i++) {
      expect(box(i)).toHaveAttribute("aria-label", `Digit ${i + 1} of 6`);
      expect(box(i)).toHaveAttribute("id", `o-${i}`);
    }
    expect(box(0)).toHaveAttribute("autocomplete", "one-time-code");
    expect(box(1)).toHaveAttribute("autocomplete", "off");
    expect(screen.getByRole("group", { name: "One-time code" })).toBeInTheDocument();
  });

  it("shows the digits of the value prop", () => {
    render(<OtpInput id="o" value="123" onChange={() => {}} />);
    expect(box(0).value).toBe("1");
    expect(box(2).value).toBe("3");
    expect(box(3).value).toBe("");
  });

  it("renders a 3-3 dash separator only for md size", () => {
    const { container, rerender } = render(<OtpInput id="o" value="" onChange={() => {}} size="md" />);
    expect(container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(1);
    rerender(<OtpInput id="o" value="" onChange={() => {}} size="lg" />);
    expect(container.querySelectorAll("span[aria-hidden='true']")).toHaveLength(0);
  });

  it("autofocuses box 0 when autoFocus is set", () => {
    render(<Controlled autoFocus />);
    expect(document.activeElement).toBe(box(0));
  });

  it("types digits left to right and advances focus", () => {
    const spy = vi.fn();
    render(<Controlled onChangeSpy={spy} />);
    type(0, "4");
    expect(spy).toHaveBeenLastCalledWith("4");
    expect(document.activeElement).toBe(box(1));
    type(1, "2");
    expect(spy).toHaveBeenLastCalledWith("42");
    expect(document.activeElement).toBe(box(2));
  });

  it("ignores non-digit input", () => {
    const spy = vi.fn();
    render(<Controlled onChangeSpy={spy} />);
    type(0, "a");
    expect(spy).not.toHaveBeenCalled();
  });

  it("replaces a digit when typing over a filled box (keeps the new char)", () => {
    const spy = vi.fn();
    render(<Controlled initial="123" onChangeSpy={spy} />);
    // existing "2" typed over with "9" -> "29" or "92"
    type(1, "29");
    expect(spy).toHaveBeenLastCalledWith("193");
    // now cur[1] is 9: typed "92" starts with the existing char so the new one (2) wins
    type(1, "92");
    expect(spy).toHaveBeenLastCalledWith("123");
    type(1, "99");
    // typed[0] === cur[i]? cur is now 193 so cur[1]=9, typed[0]=9 -> typed[1]=9
    expect(spy).toHaveBeenLastCalledWith("193");
  });

  it("replaces a single char in the middle of the code", () => {
    const spy = vi.fn();
    render(<Controlled initial="123" onChangeSpy={spy} />);
    type(1, "7");
    expect(spy).toHaveBeenLastCalledWith("173");
  });

  it("multi-digit input (SMS autofill) fills from that box and caps at six", () => {
    const spy = vi.fn();
    render(<Controlled onChangeSpy={spy} />);
    type(0, "1234567890");
    expect(spy).toHaveBeenLastCalledWith("123456");
    expect(box(5).value).toBe("6");
    expect(document.activeElement).toBe(box(5));
  });

  it("paste fills from the focused box with digits only", () => {
    const spy = vi.fn();
    render(<Controlled onChangeSpy={spy} />);
    fireEvent.paste(box(0), { clipboardData: { getData: () => "12 34-56" } });
    expect(spy).toHaveBeenLastCalledWith("123456");
  });

  it("paste with no digits does nothing", () => {
    const spy = vi.fn();
    render(<Controlled onChangeSpy={spy} />);
    fireEvent.paste(box(0), { clipboardData: { getData: () => "abc" } });
    expect(spy).not.toHaveBeenCalled();
  });

  it("Backspace on a filled box removes that digit", () => {
    const spy = vi.fn();
    render(<Controlled initial="123" onChangeSpy={spy} />);
    fireEvent.keyDown(box(1), { key: "Backspace" });
    expect(spy).toHaveBeenLastCalledWith("13");
  });

  it("Backspace on an empty box removes the previous digit and moves back", () => {
    const spy = vi.fn();
    render(<Controlled initial="12" onChangeSpy={spy} />);
    fireEvent.keyDown(box(2), { key: "Backspace" });
    expect(spy).toHaveBeenLastCalledWith("1");
    expect(document.activeElement).toBe(box(1));
  });

  it("Backspace on the empty first box does nothing", () => {
    const spy = vi.fn();
    render(<Controlled onChangeSpy={spy} />);
    fireEvent.keyDown(box(0), { key: "Backspace" });
    expect(spy).not.toHaveBeenCalled();
  });

  it("arrow keys move focus (right is capped at the first empty box)", () => {
    render(<Controlled initial="12" />);
    box(1).focus();
    fireEvent.keyDown(box(1), { key: "ArrowRight" });
    expect(document.activeElement).toBe(box(2));
    fireEvent.keyDown(box(2), { key: "ArrowRight" });
    expect(document.activeElement).toBe(box(2));
    fireEvent.keyDown(box(2), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(box(1));
    fireEvent.keyDown(box(0), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(box(0));
  });

  it("other keys are left alone", () => {
    const spy = vi.fn();
    render(<Controlled onChangeSpy={spy} />);
    fireEvent.keyDown(box(0), { key: "a" });
    expect(spy).not.toHaveBeenCalled();
  });

  it("focusing a box beyond the next empty one bounces back to it", () => {
    render(<Controlled initial="12" />);
    box(5).focus();
    expect(document.activeElement).toBe(box(2));
  });

  it("focusing within the filled range selects and highlights it; blur clears the highlight", () => {
    render(<Controlled initial="12" />);
    fireEvent.focus(box(1));
    expect(box(1).className).toContain("border-primary-500");
    fireEvent.blur(box(1));
    expect(box(1).className).not.toContain("border-primary-500");
    expect(box(1).className).toContain("border-[#9CA3AF]");
  });

  it("applies status styling and aria", () => {
    const { rerender } = render(<OtpInput id="o" value="1" onChange={() => {}} status="error" describedBy="d" />);
    expect(box(0).className).toContain("border-[#EF4444]");
    expect(box(0)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("group")).toHaveAttribute("aria-describedby", "d");
    rerender(<OtpInput id="o" value="1" onChange={() => {}} status="success" />);
    expect(box(0).className).toContain("border-[#16A34A]");
    expect(box(0)).not.toHaveAttribute("aria-invalid");
    rerender(<OtpInput id="o" value="" onChange={() => {}} />);
    expect(box(0).className).toContain("border-[#D1D5DB]");
  });

  it("disables every box when disabled", () => {
    render(<OtpInput id="o" value="" onChange={() => {}} disabled />);
    for (let i = 0; i < 6; i++) expect(box(i)).toBeDisabled();
  });

  it("uses a custom test id prefix", () => {
    render(<OtpInput id="o" value="" onChange={() => {}} data-testid="xx" />);
    expect(screen.getByTestId("xx-3")).toBeInTheDocument();
  });
});

describe("OtpStatusLine", () => {
  it("error uses role=alert and red text", () => {
    render(<OtpStatusLine id="s" status="error" message="Wrong code" />);
    const el = screen.getByRole("alert");
    expect(el).toHaveTextContent("Wrong code");
    expect(el.className).toContain("text-[#DC2626]");
  });
  it("success uses role=status and green text", () => {
    render(<OtpStatusLine id="s" status="success" message="Verified" />);
    const el = screen.getByRole("status");
    expect(el).toHaveTextContent("Verified");
    expect(el.className).toContain("text-[#15803D]");
  });
});

describe("OtpVerifyPanel", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = (over = {}) => {
    const props = {
      id: "p",
      label: "Enter code",
      submitText: "Verify",
      loadingText: "Verifying...",
      onSubmit: vi.fn(),
      onResend: vi.fn(),
      onChangeContact: vi.fn(),
      onEdit: vi.fn(),
      ...over,
    };
    const utils = render(<OtpVerifyPanel {...props} />);
    return { props, ...utils };
  };
  const pbox = (i) => screen.getByTestId(`otp-parts-code-input-${i}`);
  const fill = (code) => fireEvent.paste(pbox(0), { clipboardData: { getData: () => code } });

  it("renders label, timer, submit button and change-contact link", () => {
    setup();
    expect(screen.getByText("Enter code")).toBeInTheDocument();
    expect(screen.getByText("Resend code in 00:30")).toBeInTheDocument();
    expect(screen.getByTestId("otp-verify-btn")).toHaveTextContent("Verify");
    expect(screen.getByText("Wrong email?")).toBeInTheDocument();
    expect(screen.getByTestId("otp-parts-change-contact-btn")).toHaveTextContent("Change email address");
  });

  it("autofocuses the first box", () => {
    setup();
    expect(document.activeElement).toBe(pbox(0));
  });

  it("renders the hint, custom wrongText and changeText", () => {
    setup({ hint: <div>HINT</div>, wrongText: "Wrong mobile?", changeText: "Change mobile" });
    expect(screen.getByText("HINT")).toBeInTheDocument();
    expect(screen.getByText("Wrong mobile?")).toBeInTheDocument();
    expect(screen.getByText("Change mobile")).toBeInTheDocument();
  });

  it("does not submit an incomplete code", () => {
    const { props } = setup();
    fill("123");
    fireEvent.click(screen.getByTestId("otp-verify-btn"));
    expect(props.onSubmit).not.toHaveBeenCalled();
    expect(screen.getByTestId("otp-verify-btn").className).toContain("opacity-40");
  });

  it("submits the full code and calls onEdit while typing", () => {
    const { props } = setup();
    fill("123456");
    expect(props.onEdit).toHaveBeenCalled();
    expect(screen.getByTestId("otp-verify-btn").className).not.toContain("opacity-40");
    fireEvent.click(screen.getByTestId("otp-verify-btn"));
    expect(props.onSubmit).toHaveBeenCalledWith("123456");
  });

  it("works without an onEdit callback", () => {
    setup({ onEdit: undefined });
    expect(() => fill("123")).not.toThrow();
  });

  it("while loading: boxes disabled, no submit, loading text, resend/change disabled", () => {
    const { props } = setup({ loading: true });
    for (let i = 0; i < 6; i++) expect(pbox(i)).toBeDisabled();
    expect(screen.getByTestId("otp-verify-btn")).toHaveTextContent("Verifying...");
    expect(screen.getByTestId("otp-parts-change-contact-btn")).toBeDisabled();
    fireEvent.submit(screen.getByTestId("otp-parts-resend-code-in-00-form"));
    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("hides Resend OTP until the 30s timer ends and then enables it", () => {
    const { props } = setup();
    expect(screen.queryByTestId("otp-parts-resend-otp-btn")).toBeNull();
    tick(29);
    expect(screen.getByText("Resend code in 00:01")).toBeInTheDocument();
    expect(screen.queryByTestId("otp-parts-resend-otp-btn")).toBeNull();
    tick(1);
    expect(screen.getByText("Resend code in 00:00")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("otp-parts-resend-otp-btn"));
    expect(props.onResend).toHaveBeenCalledTimes(1);
  });

  it("disables Resend while resendBusy", () => {
    setup({ resendBusy: true });
    tick(30);
    expect(screen.getByTestId("otp-parts-resend-otp-btn")).toBeDisabled();
  });

  it("change contact link fires onChangeContact", () => {
    const { props } = setup();
    fireEvent.click(screen.getByTestId("otp-parts-change-contact-btn"));
    expect(props.onChangeContact).toHaveBeenCalled();
  });

  it("clears the code and restarts the timer when resetKey changes", () => {
    const props = {
      id: "p", label: "L", submitText: "V", onSubmit: vi.fn(), onResend: vi.fn(), onChangeContact: vi.fn(),
    };
    const { rerender } = render(<OtpVerifyPanel {...props} resetKey={0} />);
    fill("123456");
    expect(pbox(0).value).toBe("1");
    tick(30);
    expect(screen.getByTestId("otp-parts-resend-otp-btn")).toBeInTheDocument();
    rerender(<OtpVerifyPanel {...props} resetKey={1} />);
    expect(pbox(0).value).toBe("");
    expect(screen.getByText("Resend code in 00:30")).toBeInTheDocument();
    expect(screen.queryByTestId("otp-parts-resend-otp-btn")).toBeNull();
  });

  it("shows the status line only for non-default status with a message", () => {
    const { rerender, props } = setup({ status: "error", message: "Bad code" });
    expect(screen.getByRole("alert")).toHaveTextContent("Bad code");
    expect(screen.getByRole("group")).toHaveAttribute("aria-describedby", "p-status");
    rerender(<OtpVerifyPanel {...props} status="success" message="Good" />);
    expect(screen.getByRole("status")).toHaveTextContent("Good");
    rerender(<OtpVerifyPanel {...props} status="default" message="ignored" />);
    expect(screen.queryByText("ignored")).toBeNull();
    rerender(<OtpVerifyPanel {...props} status="error" message="" />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("group")).not.toHaveAttribute("aria-describedby");
  });
});

describe("password helpers", () => {
  it("exposes the allowed symbols", () => {
    expect(PASSWORD_SYMBOLS).toBe("@$!%*?&");
  });

  it("passwordChecks evaluates each rule", () => {
    expect(passwordChecks("Abcdef1@")).toEqual({
      noSpaces: true, length: true, upperLower: true, numberSymbol: true,
    });
    expect(passwordChecks("abc d")).toEqual({
      noSpaces: false, length: false, upperLower: false, numberSymbol: false,
    });
    expect(passwordChecks("abcdefgh1").upperLower).toBe(false);
    expect(passwordChecks("ABCDEFGH1").upperLower).toBe(false);
    expect(passwordChecks("Abcdefgh1").numberSymbol).toBe(false);
    expect(passwordChecks("Abcdefgh@").numberSymbol).toBe(false);
    expect(passwordChecks("Abcdefg#1").numberSymbol).toBe(false);
  });

  it("passwordChecks defaults to an empty string", () => {
    expect(passwordChecks().length).toBe(false);
    expect(passwordChecks().noSpaces).toBe(true);
  });

  it("isPasswordValid needs every rule", () => {
    expect(isPasswordValid("Abcdef1@")).toBe(true);
    expect(isPasswordValid("Abcdef1@ ")).toBe(false);
    expect(isPasswordValid("Abc1@")).toBe(false);
    expect(isPasswordValid("abcdef1@")).toBe(false);
    expect(isPasswordValid("Abcdefgh")).toBe(false);
    expect(isPasswordValid("")).toBe(false);
  });

  it("passwordRuleErrors lists the unmet rules in order", () => {
    expect(passwordRuleErrors("Abcdef1@")).toEqual([]);
    expect(passwordRuleErrors("")).toEqual([
      "8 characters minimum",
      "One uppercase and lowercase",
      "Numeric and Special symbols",
    ]);
    expect(passwordRuleErrors("a b")).toEqual([
      "Password cannot contain spaces.",
      "8 characters minimum",
      "One uppercase and lowercase",
      "Numeric and Special symbols",
    ]);
    expect(passwordRuleErrors("Abcdefgh")).toEqual(["Numeric and Special symbols"]);
  });
});

describe("PasswordRequirement", () => {
  it("marks met rows as done", () => {
    const { container } = render(<ul><PasswordRequirement met>At least 8</PasswordRequirement></ul>);
    expect(screen.getByText("At least 8")).toBeInTheDocument();
    expect(container.textContent).toContain("(done)");
    expect(container.querySelector("img").className).not.toContain("grayscale");
  });
  it("marks unmet rows as not yet and greys the tick", () => {
    const { container } = render(<ul><PasswordRequirement met={false}>At least 8</PasswordRequirement></ul>);
    expect(container.textContent).toContain("(not yet)");
    expect(container.querySelector("img").className).toContain("grayscale");
  });
});
