import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import {
  MODE_GROUPS,
  TOKEN_PATHS,
  getModeOverride,
  getTokenValue,
  listModeOverrides,
  setModeOverride,
} from "../src/overrides.js";
import { validateDocument } from "../src/validation.js";

const base = () => structuredClone(DEFAULT_DOCUMENT);

describe("TOKEN_PATHS", () => {
  it("covers every mode group", () => {
    const groups = new Set(TOKEN_PATHS.map((entry) => entry.group));
    expect([...groups].sort()).toEqual([...MODE_GROUPS].sort());
  });

  it("lists 40 tokens with unique paths", () => {
    expect(TOKEN_PATHS).toHaveLength(40);
    expect(new Set(TOKEN_PATHS.map((entry) => entry.path)).size).toBe(40);
  });

  it("resolves every path on the default document with a value of the right type", () => {
    for (const { path, kind } of TOKEN_PATHS) {
      const value = getTokenValue(DEFAULT_DOCUMENT, path);
      expect(value, path).toBeDefined();
      expect(typeof value, path).toBe(kind === "multiplier" || kind === "weight" ? "number" : "string");
    }
  });
});

describe("setModeOverride", () => {
  it("sets a nested value without touching the other mode", () => {
    const document = setModeOverride(base(), "ios", "colors.primary", "#007aff");
    expect(document.modes.ios?.colors?.primary).toBe("#007aff");
    expect(document.modes.md).toBeUndefined();
    expect(validateDocument(document).ok).toBe(true);
  });

  it("replaces an existing value and keeps siblings", () => {
    let document = setModeOverride(base(), "md", "space.steps.md", 5);
    document = setModeOverride(document, "md", "space.unit", "6px");
    document = setModeOverride(document, "md", "space.steps.md", 3);
    expect(document.modes.md?.space).toEqual({ unit: "6px", steps: { md: 3 } });
    expect(validateDocument(document).ok).toBe(true);
  });

  it("clears a value and prunes empty groups and the empty mode", () => {
    let document = setModeOverride(base(), "ios", "typography.sizes.lg", "1.5rem");
    document = setModeOverride(document, "ios", "radius.md", "10px");
    document = setModeOverride(document, "ios", "typography.sizes.lg", null);
    expect(document.modes.ios).toEqual({ radius: { md: "10px" } });
    document = setModeOverride(document, "ios", "radius.md", null);
    expect(document.modes).toEqual({});
    expect(validateDocument(document).ok).toBe(true);
  });

  it("does not mutate the input document", () => {
    const input = base();
    setModeOverride(input, "ios", "colors.primary", "#007aff");
    expect(input.modes).toEqual({});
  });

  it("ignores clearing a value that is not set", () => {
    const input = base();
    expect(setModeOverride(input, "ios", "radius.md", null).modes).toEqual({});
  });

  it("rejects an unknown path", () => {
    expect(() => setModeOverride(base(), "ios", "components.button.radius", "0")).toThrow(/not a token/);
  });
});

describe("validation of the resolved mode scale", () => {
  it("rejects a mode radius step above the base step that follows it", () => {
    const result = validateDocument(setModeOverride(base(), "ios", "radius.sm", "20px"));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.path)).toEqual(["modes.ios.radius.sm"]);
      expect(result.errors[0]?.message).toContain("radius.md (8px)");
    }
  });

  it("rejects a mode space multiplier that breaks the base order", () => {
    const result = validateDocument(setModeOverride(base(), "md", "space.steps.xs", 5));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.path)).toEqual(["modes.md.space.steps.xs"]);
    }
  });

  it("accepts a mode override that keeps the order", () => {
    expect(validateDocument(setModeOverride(base(), "ios", "radius.md", "10px")).ok).toBe(true);
    expect(validateDocument(setModeOverride(base(), "ios", "space.steps.md", 5)).ok).toBe(true);
  });
});

describe("reading overrides", () => {
  it("reads one override and lists them in display order", () => {
    let document = setModeOverride(base(), "ios", "size.button", "40px");
    document = setModeOverride(document, "ios", "colors.primary", "#007aff");
    expect(getModeOverride(document, "ios", "size.button")).toBe("40px");
    expect(getModeOverride(document, "md", "size.button")).toBeUndefined();
    expect(listModeOverrides(document, "ios")).toEqual([
      { path: "colors.primary", value: "#007aff" },
      { path: "size.button", value: "40px" },
    ]);
  });
});
