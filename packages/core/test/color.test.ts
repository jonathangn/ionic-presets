import { describe, expect, it } from "vitest";
import {
  colorFamily,
  contrastColor,
  contrastRatio,
  mix,
  parseHex,
  relativeLuminance,
  STEP_VALUES,
  steppedScales,
  toHex,
  toRgbTriplet,
} from "../src/color.js";

describe("parseHex", () => {
  it("parses 6-digit hex with and without a leading hash", () => {
    expect(parseHex("#0b1f66")).toEqual({ r: 11, g: 31, b: 102 });
    expect(parseHex("0b1f66")).toEqual({ r: 11, g: 31, b: 102 });
  });

  it("expands 3-digit hex", () => {
    expect(parseHex("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex("#08f")).toEqual({ r: 0, g: 136, b: 255 });
  });

  it("rejects non-hex input", () => {
    expect(parseHex("blue")).toBeNull();
    expect(parseHex("#12345")).toBeNull();
    expect(parseHex("")).toBeNull();
  });
});

describe("toHex and toRgbTriplet", () => {
  it("round-trips a color", () => {
    expect(toHex({ r: 11, g: 31, b: 102 })).toBe("#0b1f66");
  });

  it("formats the rgb triplet without spaces", () => {
    expect(toRgbTriplet({ r: 11, g: 31, b: 102 })).toBe("11,31,102");
  });

  it("clamps channels into range", () => {
    expect(toHex({ r: -10, g: 300, b: 128 })).toBe("#00ff80");
  });
});

describe("mix", () => {
  it("returns the endpoints at 0 and 1", () => {
    expect(mix({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }, 0)).toEqual({ r: 0, g: 0, b: 0 });
    expect(mix({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }, 1)).toEqual({
      r: 255,
      g: 255,
      b: 255,
    });
  });

  it("interpolates linearly", () => {
    expect(mix({ r: 0, g: 0, b: 0 }, { r: 100, g: 100, b: 100 }, 0.5)).toEqual({
      r: 50,
      g: 50,
      b: 50,
    });
  });
});

describe("relative luminance and contrast", () => {
  it("computes known luminances", () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBeCloseTo(0, 5);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 5);
  });

  it("computes the black/white contrast ratio", () => {
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBeCloseTo(21, 5);
  });

  it("matches the WCAG reference ratio for #767676 on white", () => {
    const ratio = contrastRatio({ r: 0x76, g: 0x76, b: 0x76 }, { r: 255, g: 255, b: 255 });
    expect(ratio).toBeCloseTo(4.54, 1);
  });
});

describe("contrastColor", () => {
  it("chooses white on a dark base", () => {
    expect(toHex(contrastColor(parseHex("#0b1f66")!))).toBe("#ffffff");
  });

  it("chooses black on a light base", () => {
    expect(toHex(contrastColor(parseHex("#ffc409")!))).toBe("#000000");
  });
});

describe("colorFamily", () => {
  it("reproduces Ionic's published family for the default primary", () => {
    const family = colorFamily(parseHex("#0054e9")!);
    expect(family).toEqual({
      base: "#0054e9",
      rgb: "0,84,233",
      contrast: "#ffffff",
      contrastRgb: "255,255,255",
      shade: "#004acd",
      tint: "#1a65eb",
    });
  });

  it("reproduces Ionic's published family for warning", () => {
    const family = colorFamily(parseHex("#ffc409")!);
    expect(family.contrast).toBe("#000000");
    expect(family.shade).toBe("#e0ac08");
    expect(family.tint).toBe("#ffca22");
  });

  it("makes the shade darker and the tint lighter than any base", () => {
    for (const hex of ["#0b1f66", "#ffc409", "#2dd55b", "#636469"]) {
      const base = parseHex(hex)!;
      const family = colorFamily(base);
      expect(relativeLuminance(parseHex(family.shade)!)).toBeLessThan(relativeLuminance(base));
      expect(relativeLuminance(parseHex(family.tint)!)).toBeGreaterThan(relativeLuminance(base));
    }
  });
});

describe("stepped scales", () => {
  it("emits nineteen steps", () => {
    expect(STEP_VALUES).toHaveLength(19);
    expect(STEP_VALUES[0]).toBe(50);
    expect(STEP_VALUES[18]).toBe(950);
  });

  it("reproduces Ionic's default steps for a white background", () => {
    const scales = steppedScales({ r: 255, g: 255, b: 255 }, { r: 0, g: 0, b: 0 });
    expect(scales.background[0]).toBe("#f2f2f2");
    expect(scales.background[9]).toBe("#808080");
    expect(scales.background[18]).toBe("#0d0d0d");
    expect(scales.text[0]).toBe("#0d0d0d");
    expect(scales.text[18]).toBe("#f2f2f2");
  });

  it("orders the background steps from lighter to darker for a light background", () => {
    const scales = steppedScales({ r: 255, g: 255, b: 255 }, { r: 0, g: 0, b: 0 });
    const luminance = scales.background.map((step) => relativeLuminance(parseHex(step)!));
    for (let index = 1; index < luminance.length; index += 1) {
      expect(luminance[index]!).toBeLessThan(luminance[index - 1]!);
    }
  });

  it("orders the text steps from darker to lighter for a dark background", () => {
    const scales = steppedScales({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 });
    const luminance = scales.text.map((step) => relativeLuminance(parseHex(step)!));
    for (let index = 1; index < luminance.length; index += 1) {
      expect(luminance[index]!).toBeLessThan(luminance[index - 1]!);
    }
  });
});
