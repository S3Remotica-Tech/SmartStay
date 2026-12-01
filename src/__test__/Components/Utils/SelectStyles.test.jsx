/* eslint-env vitest */
import { describe, it, expect } from "vitest";
import { CustomStyles } from "../../../Utils/SelectStyles";

const st = (flags = {}, value) => ({
  getValue: () => (value === undefined ? [] : [value]),
  hasValue: value !== undefined,
  isFocused: false,
  isSelected: false,
  ...flags,
});

describe("SelectStyles control", () => {
  it("idle", () => {
    const s = CustomStyles.control({ a: 1 }, st());
    expect(s.a).toBe(1);
    expect(s.border).toBe("1px solid #E5E5E5");
    expect(s.backgroundColor).toBe("#F7F7F7");
    expect(s.height).toBe("32px");
    expect(s["&:hover"]).toEqual({ borderColor: "#D1D5DB", backgroundColor: "#F0F0F0" });
  });
  it("focused", () => {
    const s = CustomStyles.control({}, st({ isFocused: true }));
    expect(s.border).toBe("1px solid #5865F2");
    expect(s.backgroundColor).toBe("#FFFFFF");
    expect(s["&:hover"]).toEqual({ borderColor: "#5865F2", backgroundColor: "#FFFFFF" });
  });
  it("actual selection", () => {
    const s = CustomStyles.control({}, st({}, { value: "X" }));
    expect(s.border).toBe("1px solid #5865F2");
    expect(s.backgroundColor).toBe("#1E45E1");
    expect(s["&:hover"]).toEqual({ borderColor: "#5865F2", backgroundColor: "#5865F2" });
  });
  it("ALL selection counts as not selected", () => {
    const s = CustomStyles.control({}, st({}, { value: "ALL" }));
    expect(s.backgroundColor).toBe("#F7F7F7");
    expect(s.border).toBe("1px solid #E5E5E5");
  });
  it("hasValue false with a value is not selected", () => {
    const s = CustomStyles.control({}, { ...st({}, { value: "X" }), hasValue: false });
    expect(s.backgroundColor).toBe("#F7F7F7");
  });
  it("selected and focused prefers focus border, selected background", () => {
    const s = CustomStyles.control({}, st({ isFocused: true }, { value: "X" }));
    expect(s.backgroundColor).toBe("#1E45E1");
    expect(s["&:hover"].borderColor).toBe("#5865F2");
  });
});

describe("SelectStyles other parts", () => {
  it("singleValue", () => {
    expect(CustomStyles.singleValue({}, st()).color).toBe("#6B7280");
    expect(CustomStyles.singleValue({}, st({}, { value: "ALL" })).color).toBe("#6B7280");
    expect(CustomStyles.singleValue({}, st({}, { value: "A" })).color).toBe("#FFFFFF");
  });
  it("option states", () => {
    const sel = CustomStyles.option({}, st({ isSelected: true }));
    expect(sel.backgroundColor).toBe("#EEF2FF");
    expect(sel.paddingLeft).toBe("9px");
    expect(sel.borderLeft).toBe("3px solid #5865F2");
    expect(sel.fontWeight).toBe(500);
    const foc = CustomStyles.option({}, st({ isFocused: true }));
    expect(foc.backgroundColor).toBe("#F3F4F6");
    expect(foc.paddingLeft).toBe("12px");
    expect(foc.borderLeft).toBeUndefined();
    const idle = CustomStyles.option({}, st());
    expect(idle.backgroundColor).toBe("#FFFFFF");
    expect(idle["&:hover"].backgroundColor).toBe("#F3F4F6");
  });
  it("menu, menuList, containers, separator", () => {
    expect(CustomStyles.menu({ k: 1 })).toMatchObject({ k: 1, zIndex: 9999, minWidth: "100%" });
    expect(CustomStyles.menuList({}).maxHeight).toBe("100px");
    expect(CustomStyles.valueContainer({}).padding).toBe("0 8px");
    expect(CustomStyles.indicatorsContainer({}).height).toBe("32px");
    expect(CustomStyles.indicatorSeparator()).toEqual({ display: "none" });
  });
  it("dropdownIndicator", () => {
    const sel = CustomStyles.dropdownIndicator({}, st({}, { value: "A" }));
    expect(sel.color).toBe("#FFFFFF");
    expect(sel["&:hover"].color).toBe("#FFFFFF");
    const foc = CustomStyles.dropdownIndicator({}, st({ isFocused: true }));
    expect(foc.color).toBe("#5865F2");
    const idle = CustomStyles.dropdownIndicator({}, st());
    expect(idle.color).toBe("#6B7280");
    expect(idle["&:hover"].color).toBe("#5865F2");
  });
});
