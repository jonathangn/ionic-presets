import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import { BUILT_IN_PRESETS, presetById } from "../src/presets.js";
import { validateDocument } from "../src/validation.js";

describe("built-in presets", () => {
  it("includes the four required presets", () => {
    expect(BUILT_IN_PRESETS.map((preset) => preset.id)).toEqual([
      "default",
      "large-radii",
      "square-corners",
      "tight-spacing",
    ]);
  });

  it("returns a complete, valid document that starts from the defaults", () => {
    for (const preset of BUILT_IN_PRESETS) {
      const document = preset.apply();
      expect(validateDocument(document).ok, preset.id).toBe(true);
      expect(document.colors).toEqual(DEFAULT_DOCUMENT.colors);
      expect(document.modes).toEqual({});
      expect(document.components).toEqual({});
    }
  });

  it("does not share state with the defaults or between calls", () => {
    const first = presetById("square-corners")!.apply();
    first.colors.primary = "#123456";
    expect(presetById("square-corners")!.apply().colors.primary).toBe(DEFAULT_DOCUMENT.colors.primary);
    expect(DEFAULT_DOCUMENT.colors.primary).not.toBe("#123456");
  });

  it("resolves every non-full radius to zero for square corners", () => {
    const { radius } = presetById("square-corners")!.apply();
    expect([radius.none, radius.sm, radius.md, radius.lg]).toEqual(["0", "0", "0", "0"]);
    expect(radius.full).toBe(DEFAULT_DOCUMENT.radius.full);
  });

  it("equals the default document for the default preset", () => {
    expect(presetById("default")!.apply()).toEqual(DEFAULT_DOCUMENT);
  });
});
