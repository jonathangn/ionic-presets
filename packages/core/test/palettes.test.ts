import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Hct, SchemeTonalSpot, argbFromHex, differenceDegrees } from "@material/material-color-utilities";
import { describe, expect, it } from "vitest";
import { parseHex, relativeLuminance } from "../src/color.js";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import {
  MAX_STATUS_HUE_SHIFT,
  SEED_VARIANTS,
  applySeedPalette,
  seedPalette,
  type SeedPalette,
} from "../src/palettes.js";
import type { TokenDocument } from "../src/schema.js";
import { COLOR_ROLES } from "../src/tokens.js";
import { validateDocument } from "../src/validation.js";

const here = dirname(fileURLToPath(import.meta.url));
const HEX = /^#[0-9a-f]{6}$/;

/** Red, green, blue, purple and gray seeds. */
const SEEDS = ["#d32f2f", "#2e7d32", "#0054e9", "#6a1b9a", "#808080"];

function palette(seed: string, variant?: string): SeedPalette {
  const result = seedPalette(seed, variant === undefined ? {} : { variant });
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.palette;
}

const hue = (hex: string): number => Hct.fromInt(argbFromHex(hex)).hue;
const luminance = (hex: string): number => relativeLuminance(parseHex(hex)!);

describe("material-color-utilities dependency", () => {
  it("builds a tonal spot scheme from the default primary", () => {
    const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex("#0054e9")), false, 0);
    expect(typeof scheme.primary).toBe("number");
  });
});

describe("seedPalette", () => {
  it("returns every theme, app and dark color as lowercase 6-digit hex", () => {
    const result = palette("#0054e9");
    for (const set of [result, result.dark]) {
      expect(Object.keys(set.colors).sort()).toEqual([...COLOR_ROLES].sort());
      expect(Object.keys(set.app).sort()).toEqual(["background", "text"]);
      for (const color of [...Object.values(set.colors), ...Object.values(set.app)]) {
        expect(color).toMatch(HEX);
      }
    }
  });

  it("treats a shorthand seed like its 6-digit form", () => {
    expect(palette("#38F")).toEqual(palette("#3388ff"));
    expect(palette("#38F").colors.primary).toBe("#3388ff");
  });

  it("rejects an invalid seed with an error naming it", () => {
    const result = seedPalette("blue");
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain('"blue"');
  });

  it("rejects an unknown variant with an error listing the supported ones", () => {
    const result = seedPalette("#0054e9", { variant: "neon" });
    expect(result.ok).toBe(false);
    for (const name of ["neon", ...SEED_VARIANTS]) {
      expect(!result.ok && result.error).toContain(name);
    }
  });

  it("defaults to the brand variant", () => {
    expect(palette("#0054e9")).toEqual(palette("#0054e9", "brand"));
  });

  it("keeps the seed as the light primary with the brand variant", () => {
    expect(palette("#d81b60", "brand").colors.primary).toBe("#d81b60");
  });

  it("gives different secondaries for tonal-spot and vibrant", () => {
    for (const seed of SEEDS) {
      expect(palette(seed, "tonal-spot").colors.secondary, seed).not.toBe(
        palette(seed, "vibrant").colors.secondary,
      );
    }
  });

  it("is deterministic", () => {
    for (const variant of SEED_VARIANTS) {
      expect(palette("#6a1b9a", variant)).toEqual(palette("#6a1b9a", variant));
    }
  });
});

describe("status colors and dark roles", () => {
  const successHue = hue(DEFAULT_DOCUMENT.colors.success);
  const warningHue = hue(DEFAULT_DOCUMENT.colors.warning);

  for (const variant of SEED_VARIANTS) {
    for (const seed of SEEDS) {
      it(`keeps success and warning recognizable for ${seed} (${variant})`, () => {
        const { colors } = palette(seed, variant);
        expect(differenceDegrees(hue(colors.success), successHue)).toBeLessThanOrEqual(MAX_STATUS_HUE_SHIFT);
        expect(differenceDegrees(hue(colors.warning), warningHue)).toBeLessThanOrEqual(MAX_STATUS_HUE_SHIFT);
      });

      it(`swaps the neutrals and darkens the app in the dark palette for ${seed} (${variant})`, () => {
        const { dark, colors } = palette(seed, variant);
        expect(luminance(dark.colors.light)).toBeLessThan(luminance(dark.colors.dark));
        expect(luminance(dark.app.background)).toBeLessThan(luminance(dark.app.text));
        expect(luminance(colors.light)).toBeGreaterThan(luminance(colors.dark));
        expect(luminance(colors.light)).toBeGreaterThan(luminance(dark.colors.light));
      });
    }
  }

  it("takes danger from the scheme's error color", () => {
    const { colors, dark } = palette("#0054e9", "tonal-spot");
    const scheme = new SchemeTonalSpot(Hct.fromInt(argbFromHex("#0054e9")), false, 0);
    expect(colors.danger).toBe(`#${(scheme.error & 0xffffff).toString(16).padStart(6, "0")}`);
    expect(dark.colors.danger).not.toBe(colors.danger);
  });
});

describe("applySeedPalette", () => {
  function customized(): TokenDocument {
    const document = structuredClone(DEFAULT_DOCUMENT);
    document.radius = { none: "0", sm: "6px", md: "12px", lg: "20px", full: "999px" };
    document.space = { unit: "5px", steps: { xs: 1, sm: 2, md: 3, lg: 5, xl: 7 } };
    document.modes = { ios: { colors: { primary: "#007aff" } } };
    document.components = { button: { radius: { ref: "radius.lg" } } };
    document.dark = { colors: { primary: "#4d8dff" } };
    return document;
  }

  it("replaces the colors and keeps every other group", () => {
    const before = customized();
    const generated = palette("#d81b60");
    const after = applySeedPalette(before, generated);

    expect(after.colors).toEqual(generated.colors);
    expect(after.app).toEqual(generated.app);
    expect(after.dark).toEqual({ colors: generated.dark.colors, app: generated.dark.app });
    expect(after.radius).toEqual(before.radius);
    expect(after.space).toEqual(before.space);
    expect(after.typography).toEqual(before.typography);
    expect(after.modes).toEqual({ ios: { colors: { primary: "#007aff" } } });
    expect(after.components).toEqual(before.components);
    expect(validateDocument(after).ok).toBe(true);
  });

  it("does not modify the input document", () => {
    const before = customized();
    const snapshot = structuredClone(before);
    applySeedPalette(before, palette("#d81b60"));
    expect(before).toEqual(snapshot);
  });

  it("gives a valid document for every variant", () => {
    for (const variant of SEED_VARIANTS) {
      for (const seed of SEEDS) {
        expect(validateDocument(applySeedPalette(DEFAULT_DOCUMENT, palette(seed, variant))).ok).toBe(true);
      }
    }
  });
});

describe("golden palettes", () => {
  const golden = JSON.parse(readFileSync(join(here, "fixtures", "seed-palettes.json"), "utf8")) as Record<
    string,
    Record<string, SeedPalette>
  >;

  it("covers two seeds per variant", () => {
    expect(Object.keys(golden).sort()).toEqual([...SEED_VARIANTS].sort());
    for (const variant of SEED_VARIANTS) {
      expect(Object.keys(golden[variant]!)).toHaveLength(2);
    }
  });

  for (const variant of SEED_VARIANTS) {
    it(`matches the golden ${variant} palettes`, () => {
      for (const [seed, expected] of Object.entries(golden[variant]!)) {
        expect(palette(seed, variant), seed).toEqual(expected);
      }
    });
  }
});
