import { describe, expect, it } from "vitest";
import { formatLength, parseLength } from "../src/length.js";

describe("parseLength", () => {
  it("accepts px and rem values", () => {
    expect(parseLength("8px")).toEqual({ value: 8, unit: "px" });
    expect(parseLength("0.5rem")).toEqual({ value: 0.5, unit: "rem" });
  });

  it("accepts unitless zero", () => {
    expect(parseLength("0")).toEqual({ value: 0, unit: "unitless" });
  });

  it("rejects a unitless non-zero value", () => {
    expect(parseLength("5")).toBeNull();
  });

  it("rejects unsupported units", () => {
    expect(parseLength("5vw")).toBeNull();
    expect(parseLength("5em")).toBeNull();
    expect(parseLength("10%")).toBeNull();
  });

  it("rejects garbage", () => {
    expect(parseLength("")).toBeNull();
    expect(parseLength("px")).toBeNull();
    expect(parseLength("8 px")).toBeNull();
  });
});

describe("formatLength", () => {
  it("keeps rem values in rem", () => {
    expect(formatLength({ value: 0.5, unit: "rem" })).toBe("0.5rem");
  });

  it("rounds to four decimals", () => {
    expect(formatLength({ value: 1.234567, unit: "px" })).toBe("1.2346px");
  });

  it("prints unitless zero without a unit", () => {
    expect(formatLength({ value: 0, unit: "unitless" })).toBe("0");
  });
});
