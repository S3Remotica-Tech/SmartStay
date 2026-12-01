/* eslint-env vitest */
import { describe, it, expect } from "vitest";
import {
  fieldClass,
  fieldGroupClass,
  fieldInnerInputClass,
  datePickerClass,
  datePickerInputClass,
  fieldSelectStyles,
  fieldLabelClass,
  fieldRequiredClass,
  fieldHelperClass,
} from "../../../Utils/FieldStyles";

describe("FieldStyles", () => {
  it("fieldClass switches border colour on error", () => {
    expect(fieldClass()).toContain("!border-field-border");
    expect(fieldClass(true)).toContain("!border-field-error");
    expect(fieldClass()).toContain("!h-[44px]");
  });

  it("fieldGroupClass supports the secondary variant", () => {
    expect(fieldGroupClass()).toContain("h-[44px]");
    expect(fieldGroupClass(false, "secondary")).toContain("h-[48px]");
    expect(fieldGroupClass(true)).toContain("!border-field-error");
  });

  it("inner input class and date picker classes", () => {
    expect(fieldInnerInputClass).toContain("bg-transparent");
    expect(datePickerClass()).toContain("ant-picker-focused");
    expect(datePickerClass(true)).toContain("!border-field-error");
    expect(datePickerInputClass()).toContain("!pr-[40px]");
  });

  it("label/required/helper spacing never use m-0", () => {
    for (const c of [fieldLabelClass, fieldRequiredClass, fieldHelperClass]) {
      expect(c.split(" ")).not.toContain("m-0");
    }
    expect(fieldLabelClass).toContain("!mb-[10px]");
  });

  it("fieldSelectStyles builds control styles for states", () => {
    const base = { a: 1 };
    const normal = fieldSelectStyles(false).control(base, { isFocused: false, isDisabled: false });
    expect(normal.border).toBe("1px solid #DEDEE0");
    expect(normal.boxShadow).toBe("none");
    const err = fieldSelectStyles(true).control(base, { isFocused: true, isDisabled: true });
    expect(err.border).toBe("1px solid #FF383C");
    expect(err.boxShadow).toContain("#0485F7");
    expect(err.opacity).toBe(0.5);
    expect(fieldSelectStyles().indicatorSeparator()).toEqual({ display: "none" });
  });
});
