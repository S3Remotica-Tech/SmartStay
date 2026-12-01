/* eslint-env vitest */
import { describe, it, expect } from "vitest";
import {
  authFieldShell,
  authFieldInput,
  authLabelText,
  authInlineLink,
  authComingSoon,
  authSelectStyles,
  authCardBase,
} from "../../../Components/NewAuth/authStyles";

describe("authStyles", () => {
  it("authFieldShell defaults to 54px, grey border, no error", () => {
    const c = authFieldShell();
    expect(c).toContain("h-[54px]");
    expect(c).toContain("border-[#D9D9D9]");
    expect(c).not.toContain("border-field-error");
  });
  it("authFieldShell switches to the error border and custom height", () => {
    const c = authFieldShell(true, "h-[40px]");
    expect(c).toContain("border-field-error");
    expect(c).not.toContain("border-[#D9D9D9]");
    expect(c).toContain("h-[40px]");
    expect(c).not.toContain("h-[54px]");
  });
  it("exposes the shared class constants", () => {
    expect(authFieldInput).toContain("font-tasa");
    expect(authLabelText).toContain("text-[14px]");
    expect(authInlineLink).toContain("underline");
    expect(authComingSoon).toBe("cursor-not-allowed opacity-50");
    expect(authCardBase).toContain("lg:block");
  });

  describe("authSelectStyles", () => {
    const s = (over) => over.focused ?? false;
    it("control: 50px, grey border, hover colours depend on focus", () => {
      const styles = authSelectStyles();
      const ctl = styles.control({}, { isFocused: false });
      expect(ctl.minHeight).toBe("50px");
      expect(ctl.height).toBe("50px");
      expect(ctl.border).toBe("1px solid #D9D9D9");
      expect(ctl["&:hover"].borderColor).toBe("#D9D9D9");
      expect(ctl["&:hover"].backgroundColor).toBe("rgba(249,249,249,0.92)");
      const focused = styles.control({}, { isFocused: true });
      expect(focused["&:hover"].backgroundColor).toBe("#FFFFFF");
      expect(s({})).toBe(false);
    });
    it("control uses the error colour when hasError", () => {
      const ctl = authSelectStyles(true).control({}, { isFocused: false });
      expect(ctl.border).toBe("1px solid #FF383C");
      expect(ctl["&:hover"].borderColor).toBe("#FF383C");
    });
    it("valueContainer left padding follows leftPad (default 16)", () => {
      expect(authSelectStyles().valueContainer({}).padding).toBe("0 8px 0 16px");
      expect(authSelectStyles(false, 47).valueContainer({}).padding).toBe("0 8px 0 47px");
      expect(authSelectStyles().valueContainer({}).minWidth).toBe(0);
    });
    it("styles placeholder, value, input, indicators, option and empty message", () => {
      const st = authSelectStyles();
      expect(st.placeholder({}).color).toBe("#9C9C9C");
      expect(st.singleValue({}).color).toBe("#222222");
      expect(st.input({})).toMatchObject({ margin: 0, padding: 0, color: "#222222" });
      expect(st.indicatorsContainer({}).height).toBe("48px");
      expect(st.option({}, { isSelected: false, isFocused: false }).fontSize).toBe("15px");
      expect(st.noOptionsMessage({}).fontSize).toBe("14px");
    });
  });
});
