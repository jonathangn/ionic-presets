import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import { minimalDocument } from "../src/minimal.js";
import { BUILT_IN_PRESETS } from "../src/presets.js";
import { parseDocument } from "../src/validation.js";
import type { TokenDocument } from "../src/schema.js";

function roundTrip(document: TokenDocument): TokenDocument {
  const parsed = parseDocument(minimalDocument(document));
  if (!parsed.ok) {
    throw new Error(parsed.errors.map((error) => `${error.path}: ${error.message}`).join("\n"));
  }
  return parsed.document;
}

describe("minimalDocument", () => {
  it("reduces the default document to just the version", () => {
    expect(minimalDocument(DEFAULT_DOCUMENT)).toEqual({ version: DEFAULT_DOCUMENT.version });
  });

  it("round-trips every built-in preset through parseDocument", () => {
    for (const preset of BUILT_IN_PRESETS) {
      const document = preset.apply();
      expect(roundTrip(document), preset.id).toEqual(document);
    }
  });

  it("round-trips edited documents exactly", () => {
    const edited: TokenDocument = structuredClone(DEFAULT_DOCUMENT);
    edited.colors.primary = "#123456";
    edited.app.background = "#fafafa";
    edited.radius.sm = "6px";
    edited.space.steps.md = 5;
    edited.typography.fontFamily = "Inter, sans-serif";
    edited.size.button = "40px";
    edited.elevation["1"] = "0 2px 4px rgba(0, 0, 0, 0.2)";
    expect(roundTrip(edited)).toEqual(edited);
  });

  it("keeps modes, dark and components whole", () => {
    const document: TokenDocument = structuredClone(DEFAULT_DOCUMENT);
    document.modes = { ios: { colors: { primary: "#007aff" } } };
    document.dark = { colors: { primary: "#4d8dff" }, app: { background: "#000000" } };
    document.components = { button: { radius: { ref: "radius.lg" } } };

    const minimal = minimalDocument(document);
    expect(minimal.modes).toEqual(document.modes);
    expect(minimal.dark).toEqual(document.dark);
    expect(minimal.components).toEqual(document.components);
    expect(roundTrip(document)).toEqual(document);
  });

  it("omits groups that match the defaults and keeps only changed leaves", () => {
    const document: TokenDocument = structuredClone(DEFAULT_DOCUMENT);
    document.colors.primary = "#abcdef";

    const minimal = minimalDocument(document);
    expect(minimal.colors).toEqual({ primary: "#abcdef" });
    expect(minimal.radius).toBeUndefined();
    expect(minimal.typography).toBeUndefined();
    expect(minimal.app).toBeUndefined();
  });

  it("round-trips a paletted document derived from a seed", () => {
    const document: TokenDocument = structuredClone(DEFAULT_DOCUMENT);
    document.colors = {
      ...document.colors,
      primary: "#d81b60",
      secondary: "#8a4b63",
      tertiary: "#5c6bc0",
    };
    document.dark = { colors: { ...document.colors }, app: { background: "#1c1b1f", text: "#e6e1e5" } };
    expect(roundTrip(document)).toEqual(document);
  });
});
