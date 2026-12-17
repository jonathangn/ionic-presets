import { DEFAULT_DOCUMENT, toPresetFile } from "@ionic-presets/core";
import { describe, expect, it } from "vitest";
import {
  SHARE_PREFIX,
  decodeShareFragment,
  encodeShareFragment,
  themeFragmentFrom,
} from "../src/share.js";

describe("share link encoding", () => {
  it("round-trips the default document and options", async () => {
    const fragment = await encodeShareFragment(DEFAULT_DOCUMENT);
    const decoded = await decodeShareFragment(fragment);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.document).toEqual(DEFAULT_DOCUMENT);
      expect(decoded.options.darkMode).toBe("none");
      expect(decoded.options.legacyStepAliases).toBe(false);
    }
  });

  it("round-trips an edited document and non-default options", async () => {
    const document = structuredClone(DEFAULT_DOCUMENT);
    document.colors.primary = "#d81b60";
    document.radius.sm = "6px";
    document.dark = { colors: { primary: "#4d8dff" } };

    const fragment = await encodeShareFragment(document, {
      darkMode: "class",
      darkClass: "night",
      legacyStepAliases: true,
    });
    const decoded = await decodeShareFragment(fragment);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.document).toEqual(document);
      expect(decoded.options).toMatchObject({
        darkMode: "class",
        darkClass: ".night",
        legacyStepAliases: true,
      });
    }
  });

  it("keeps the default document fragment under 100 characters", async () => {
    const fragment = await encodeShareFragment(DEFAULT_DOCUMENT);
    expect(fragment.length).toBeLessThan(100);
  });

  it("reports a corrupted payload", async () => {
    const decoded = await decodeShareFragment("1.not-valid-base64!!");
    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.error).toContain("could not be read");
    }
  });

  it("reports a newer format version", async () => {
    const decoded = await decodeShareFragment("2.abc");
    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.error).toContain("newer version");
    }
  });

  it("reports an unknown older format version", async () => {
    const decoded = await decodeShareFragment("0.abc");
    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.error).toContain("unsupported format");
    }
  });

  it("reports a fragment with no version prefix", async () => {
    const decoded = await decodeShareFragment("garbage");
    expect(decoded.ok).toBe(false);
  });

  it("reports an invalid document inside a valid payload", async () => {
    const options = { darkMode: "none" } as const;
    const bad = await encodeShareFragment(
      { ...DEFAULT_DOCUMENT, colors: { ...DEFAULT_DOCUMENT.colors, primary: "blue" } } as never,
      options,
    );
    // encodeShareFragment serialises whatever it is given; decode must reject it.
    const decoded = await decodeShareFragment(bad);
    expect(decoded.ok).toBe(false);
    if (!decoded.ok) {
      expect(decoded.errors?.some((error) => error.path === "colors.primary")).toBe(true);
    }
  });
});

describe("themeFragmentFrom", () => {
  it("returns the fragment after #theme=", () => {
    expect(themeFragmentFrom({ hash: `${SHARE_PREFIX}1.abc` })).toBe("1.abc");
  });

  it("returns null when there is no theme fragment", () => {
    expect(themeFragmentFrom({ hash: "" })).toBeNull();
    expect(themeFragmentFrom({ hash: "#section" })).toBeNull();
  });
});

describe("preset wrapper compatibility", () => {
  it("encodes the document from a preset file", async () => {
    const preset = toPresetFile(DEFAULT_DOCUMENT, "Brand");
    const fragment = await encodeShareFragment(preset.document);
    const decoded = await decodeShareFragment(fragment);
    expect(decoded.ok).toBe(true);
  });
});
