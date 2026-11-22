import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import { generateCss } from "../src/generator.js";
import { parseDocument } from "../src/validation.js";
import type { TokenDocument } from "../src/schema.js";
import { STEP_NAMES } from "../src/generator.js";

function css(document: TokenDocument = DEFAULT_DOCUMENT, options = {}): string {
  const result = generateCss(document, options);
  if (!result.ok) {
    throw new Error(`generation failed: ${JSON.stringify(result.errors)}`);
  }
  return result.css;
}

function withDocument(patch: Partial<TokenDocument>): TokenDocument {
  return { ...structuredClone(DEFAULT_DOCUMENT), ...patch };
}

function value(cssText: string, property: string): string | undefined {
  const match = new RegExp(`${property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: ([^;]+);`).exec(cssText);
  return match?.[1];
}

describe("deterministic generation", () => {
  it("produces identical output for the same input", () => {
    expect(css()).toBe(css());
  });

  it("produces identical output for reordered keys", () => {
    const ordered = css();
    const reordered: Record<string, unknown> = {};
    const source = DEFAULT_DOCUMENT as unknown as Record<string, unknown>;
    for (const key of Object.keys(source).reverse()) {
      reordered[key] = source[key];
    }
    const parsed = parseDocument(reordered);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(css(parsed.document)).toBe(ordered);
    }
  });
});

describe("refuse invalid input", () => {
  it("returns errors and no CSS for an invalid document", () => {
    const broken = structuredClone(DEFAULT_DOCUMENT);
    broken.colors.primary = "blue";
    const result = generateCss(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.path)).toContain("colors.primary");
      expect("css" in result).toBe(false);
    }
  });
});

describe("theme color families", () => {
  it("emits all six variables for each of the nine colors", () => {
    const output = css();
    for (const role of [
      "primary",
      "secondary",
      "tertiary",
      "success",
      "warning",
      "danger",
      "light",
      "medium",
      "dark",
    ]) {
      for (const suffix of ["", "-rgb", "-contrast", "-contrast-rgb", "-shade", "-tint"]) {
        expect(output).toContain(`--ion-color-${role}${suffix}:`);
      }
    }
  });

  it("uses white contrast for a dark base", () => {
    const document = withDocument({ colors: { ...DEFAULT_DOCUMENT.colors, primary: "#0b1f66" } });
    const output = css(document);
    expect(value(output, "--ion-color-primary-contrast")).toBe("#ffffff");
    expect(value(output, "--ion-color-primary-rgb")).toBe("11,31,102");
  });

  it("uses black contrast for a light base", () => {
    const document = withDocument({ colors: { ...DEFAULT_DOCUMENT.colors, warning: "#ffc409" } });
    expect(value(css(document), "--ion-color-warning-contrast")).toBe("#000000");
  });
});

describe("app colors and stepped scales", () => {
  it("emits nineteen background steps and nineteen text steps", () => {
    const output = css();
    const backgroundSteps = output.match(/--ion-background-color-step-\d+:/g) ?? [];
    const textSteps = output.match(/--ion-text-color-step-\d+:/g) ?? [];
    expect(backgroundSteps).toHaveLength(STEP_NAMES.length);
    expect(textSteps).toHaveLength(STEP_NAMES.length);
    expect(STEP_NAMES).toHaveLength(19);
  });

  it("reproduces Ionic's default step values", () => {
    const output = css();
    expect(value(output, "--ion-background-color-step-50")).toBe("#f2f2f2");
    expect(value(output, "--ion-background-color-step-500")).toBe("#808080");
    expect(value(output, "--ion-background-color-step-950")).toBe("#0d0d0d");
  });

  it("darkens the background steps for a light background", () => {
    const output = css();
    const first = value(output, "--ion-background-color-step-50")!;
    const last = value(output, "--ion-background-color-step-950")!;
    const luminance = (hex: string) => parseInt(hex.slice(1, 3), 16);
    expect(luminance(last)).toBeLessThan(luminance(first));
  });
});

describe("legacy step aliases", () => {
  it("emits --ion-color-step-* when enabled", () => {
    const output = css(DEFAULT_DOCUMENT, { legacyStepAliases: true });
    expect(value(output, "--ion-color-step-400")).toBe(
      value(output, "--ion-background-color-step-400"),
    );
  });

  it("omits them when disabled", () => {
    const output = css(DEFAULT_DOCUMENT, { legacyStepAliases: false });
    expect(output).not.toContain("--ion-color-step-");
  });

  it("omits them when unset", () => {
    const output = css(DEFAULT_DOCUMENT, {});
    expect(output).not.toContain("--ion-color-step-");
  });
});

describe("token variables", () => {
  it("exposes the radius tokens", () => {
    const document = withDocument({ radius: { ...DEFAULT_DOCUMENT.radius, md: "8px" } });
    expect(value(css(document), "--ip-radius-md")).toBe("8px");
  });

  it("exposes space, size, elevation and typography tokens", () => {
    const output = css();
    expect(output).toContain("--ip-space-lg:");
    expect(output).toContain("--ip-size-toolbar:");
    expect(output).toContain("--ip-elevation-1:");
    expect(output).toContain("--ip-font-weight-bold:");
    expect(value(output, "--ip-space-md")).toBe("16px");
  });
});

describe("global shape and space mapping", () => {
  it("maps a radius change onto every component that uses it", () => {
    const base = css();
    const square = css(
      withDocument({ radius: { none: "0", sm: "0", md: "0", lg: "0", full: "999px" } }),
    );
    expect(base).not.toBe(square);
    expect(square).toContain("--border-radius: 0");
    expect(square).toContain("border-radius: 0");
  });

  it("maps a space unit change onto item and toolbar padding", () => {
    const doubled = css(
      withDocument({
        space: { unit: "8px", steps: DEFAULT_DOCUMENT.space.steps },
      }),
    );
    expect(value(doubled, "--ip-space-md")).toBe("32px");
    expect(doubled).toContain("--padding-start: 32px");
  });

  it("changes every mapped rule when radius.md changes", () => {
    const entries = css(
      withDocument({ radius: { none: "0", sm: "4px", md: "12px", lg: "16px", full: "999px" } }),
    );
    expect(entries).not.toContain("--ip-radius-md: 8px");
    expect(entries).toContain("--ip-radius-md: 12px");
    expect(entries).toContain("--border-radius: 12px");
  });
});

describe("fallback selectors", () => {
  it("emits a ::part() rule in the fallback section", () => {
    const output = css();
    expect(output).toContain("ion-popover::part(content)");
    const fallbacksIndex = output.indexOf("/* Fallbacks */");
    expect(fallbacksIndex).toBeGreaterThan(-1);
    expect(output.indexOf("ion-popover::part(content)")).toBeGreaterThan(fallbacksIndex);
  });
});

describe("typography and elevation output", () => {
  it("sets --ion-font-family from the token", () => {
    const document = withDocument({
      typography: { ...DEFAULT_DOCUMENT.typography, fontFamily: "Inter, system-ui, sans-serif" },
    });
    expect(value(css(document), "--ion-font-family")).toBe("Inter, system-ui, sans-serif");
  });

  it("applies elevation to cards", () => {
    const document = withDocument({
      elevation: { ...DEFAULT_DOCUMENT.elevation, "1": "0 1px 3px #000" },
    });
    expect(css(document)).toContain("box-shadow: 0 1px 3px #000");
  });

  it("applies the size scale and weights to titles, card titles and buttons", () => {
    const document = withDocument({
      typography: {
        ...DEFAULT_DOCUMENT.typography,
        sizes: { ...DEFAULT_DOCUMENT.typography.sizes, lg: "1.5rem", sm: "0.8rem" },
        weights: { ...DEFAULT_DOCUMENT.typography.weights, medium: 600 },
      },
    });
    const output = css(document);
    const title = /:root ion-title:not\(\.title-large\):not\(\.title-small\) \{([^}]*)\}/.exec(output)?.[1];
    expect(title).toContain("font-size: 1.5rem");
    expect(title).toContain("font-weight: 600");
    expect(/:root ion-card-title \{([^}]*)\}/.exec(output)?.[1]).toContain("font-size: 1.5rem");
    expect(/:root ion-card-subtitle \{([^}]*)\}/.exec(output)?.[1]).toContain("font-size: 0.8rem");
    // ion-button has a custom-property rule and a fallback rule; the weight is in the fallback.
    const buttonRules = [...output.matchAll(/:root ion-button \{([^}]*)\}/g)].map((match) => match[1]).join("");
    expect(buttonRules).toContain("font-weight: 600");
  });

});

describe("native-until-edited typography", () => {
  const withTypography = (patch: Partial<TokenDocument["typography"]>) =>
    withDocument({ typography: { ...DEFAULT_DOCUMENT.typography, ...patch } });
  const typographyRule = /ion-(title|card-title|card-subtitle)[^{]*\{[^}]*\}/g;

  it("emits no title, card or button font rules at the defaults", () => {
    const output = css();
    expect(output.match(typographyRule)).toBeNull();
    expect(output).not.toMatch(/font-size:/);
    expect(output).not.toMatch(/font-weight:/);
  });

  it("emits only the rules for the token that changed", () => {
    const output = css(
      withTypography({ sizes: { ...DEFAULT_DOCUMENT.typography.sizes, lg: "1.5rem" } }),
    );
    expect(output).toMatch(/:root ion-title:not\(\.title-large\):not\(\.title-small\) \{\n  font-size: 1\.5rem;\n\}/);
    expect(output).toMatch(/:root ion-card-title \{\n  font-size: 1\.5rem;\n\}/);
    expect(output).not.toContain("ion-card-subtitle");
    expect(output).not.toMatch(/font-weight:/);
  });

  it("treats a value equal to the default as unchanged", () => {
    const output = css(
      withTypography({ sizes: { ...DEFAULT_DOCUMENT.typography.sizes, lg: DEFAULT_DOCUMENT.typography.sizes.lg } }),
    );
    expect(output).toBe(css());
  });

  it("emits a mode-only typography change under that mode only", () => {
    const output = css(withDocument({ modes: { ios: { typography: { sizes: { lg: "1.5rem" } } } } }));
    expect(output).toMatch(/:root\.ios ion-title:not\(\.title-large\):not\(\.title-small\) \{\n  font-size: 1\.5rem;\n\}/);
    expect(output).toMatch(/:root\.ios ion-card-title \{\n  font-size: 1\.5rem;\n\}/);
    expect(output).not.toMatch(/:root ion-title/);
    expect(output).not.toMatch(/:root\.md ion-title/);
  });
});

describe("normalized output", () => {
  it("emits canonical colors and lengths for non-canonical input", () => {
    const output = css(
      withDocument({
        colors: { ...DEFAULT_DOCUMENT.colors, primary: "#38F" },
        radius: { ...DEFAULT_DOCUMENT.radius, md: "8.0px" },
      }),
    );
    expect(value(output, "--ion-color-primary")).toBe("#3388ff");
    expect(value(output, "--ip-radius-md")).toBe("8px");
  });
});

describe("mode-specific output", () => {
  it("emits an ios-only override under :root.ios", () => {
    const document = withDocument({
      modes: { ios: { radius: { md: "10px" } } },
    });
    const output = css(document);
    expect(output).toContain(":root.ios {");
    expect(output).toContain("--ip-radius-md: 10px");
    expect(output).toContain("--ip-radius-md: 8px");
  });

  it("emits no mode block when there are no overrides", () => {
    const output = css();
    expect(output).not.toContain(":root.ios");
    expect(output).not.toContain(":root.md");
  });

  it("emits an ios-only color override as a full color family under :root.ios", () => {
    const output = css(withDocument({ modes: { ios: { colors: { primary: "#ff0000" } } } }));
    const ios = /:root\.ios \{([^}]*)\}/.exec(output)?.[1] ?? "";
    expect(ios).toContain("--ion-color-primary: #ff0000");
    expect(ios).toContain("--ion-color-primary-rgb: 255,0,0");
    expect(ios).toContain("--ion-color-primary-contrast:");
    expect(ios).toContain("--ion-color-primary-shade:");
    expect(ios).toContain("--ion-color-primary-tint:");
    expect(ios).not.toContain("--ion-color-secondary");
    expect(output).not.toContain(":root.md {");
  });

  it("emits md-only app colors with their stepped scales under :root.md", () => {
    const output = css(withDocument({ modes: { md: { app: { background: "#f9f9f9" } } } }));
    const md = /:root\.md \{([^}]*)\}/.exec(output)?.[1] ?? "";
    expect(md).toContain("--ion-background-color: #f9f9f9");
    expect(md).toContain("--ion-background-color-step-50:");
    expect(md).toContain("--ion-text-color-step-950:");
  });

  it("keeps the dark palette above mode color overrides", () => {
    const document = withDocument({
      modes: { ios: { app: { background: "#f2f2f6" } } },
      dark: { app: { background: "#000000", text: "#ffffff" } },
    });
    expect(css(document, { darkMode: "system" })).toContain(
      "@media (prefers-color-scheme: dark) {\n  :root,\n  :root.ios,\n  :root.md {",
    );
    expect(css(document, { darkMode: "always" })).toContain(":root,\n:root.ios,\n:root.md {");
    // Without mode color overrides the dark palette keeps the plain :root selector.
    expect(
      css(withDocument({ dark: { app: { background: "#000000" } } }), { darkMode: "always" }),
    ).not.toContain(":root.ios");
  });
});

describe("dark palette strategies", () => {
  const darkDocument = () =>
    withDocument({
      dark: { app: { background: "#000000", text: "#ffffff" } },
    });

  it("emits nothing for none", () => {
    expect(css(darkDocument(), { darkMode: "none" })).not.toContain("prefers-color-scheme");
  });

  it("wraps the dark values in a media query for system", () => {
    const output = css(darkDocument(), { darkMode: "system" });
    expect(output).toContain("@media (prefers-color-scheme: dark) {");
    expect(output).toContain("--ion-background-color: #000000");
  });

  it("scopes the dark values to the default class for class", () => {
    const output = css(darkDocument(), { darkMode: "class" });
    expect(output).toContain(".ion-palette-dark {");
  });

  it("honours a configured dark class", () => {
    const output = css(darkDocument(), { darkMode: "class", darkClass: "night" });
    expect(output).toContain(".night {");
    expect(output).not.toContain(".ion-palette-dark");
  });

  it("applies the dark values under :root for always", () => {
    const output = css(darkDocument(), { darkMode: "always" });
    expect(output).toContain("/* Dark palette */");
    expect(output).toContain("--ion-background-color: #000000");
  });
});

describe("component overrides", () => {
  it("applies a button radius override with precedence", () => {
    const document = withDocument({
      components: { button: { radius: { ref: "radius.full" } } },
    });
    const output = css(document);
    const overrideIndex = output.indexOf("/* Component overrides */");
    expect(overrideIndex).toBeGreaterThan(-1);
    const overrideSection = output.slice(overrideIndex);
    expect(overrideSection).toContain("--border-radius: 999px");
    expect(value(output, "--ip-radius-md")).toBe("8px");
  });

  it("omits the component overrides section when there are none", () => {
    expect(css()).not.toContain("/* Component overrides */");
  });

  it("applies a literal override", () => {
    const document = withDocument({ components: { item: { radius: "2px" } } });
    const output = css(document);
    const overrideIndex = output.indexOf("/* Component overrides */");
    expect(output.slice(overrideIndex)).toContain("--border-radius: 2px");
  });
});

describe("output structure", () => {
  it("starts with a banner naming the schema version", () => {
    const lines = css().split("\n");
    expect(lines[0]).toBe("/**");
    expect(lines.join("\n")).toContain("Token schema version: 1.");
  });

  it("orders the sections", () => {
    const document = withDocument({ components: { button: { radius: { ref: "radius.full" } } } });
    const output = css(document);
    const order = [
      "/* Theme colors */",
      "/* App colors and steps */",
      "/* Tokens */",
      "/* Component mapping */",
      "/* Component overrides */",
      "/* Fallbacks */",
    ];
    let cursor = -1;
    for (const marker of order) {
      const index = output.indexOf(marker);
      expect(index).toBeGreaterThan(cursor);
      cursor = index;
    }
  });

  it("is plain CSS with no @import", () => {
    expect(css()).not.toContain("@import");
  });
});
