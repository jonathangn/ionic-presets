import { describe, expect, it } from "vitest";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import { parseDocument } from "../src/validation.js";

function expectInvalid(input: unknown, path: string): void {
  const result = parseDocument(input);
  expect(result.ok).toBe(false);
  if (result.ok) {
    return;
  }
  expect(result.errors.map((error) => error.path)).toContain(path);
}

function expectValid(input: unknown) {
  const result = parseDocument(input);
  if (!result.ok) {
    throw new Error(`expected valid, got ${JSON.stringify(result.errors, null, 2)}`);
  }
  return result.document;
}

describe("token document groups", () => {
  it("accepts a document with a subset of groups and fills the rest from defaults", () => {
    const document = expectValid({ version: 1, colors: { primary: "#3880ff" }, radius: { md: "10px" } });
    expect(document.colors.primary).toBe("#3880ff");
    expect(document.colors.secondary).toBe(DEFAULT_DOCUMENT.colors.secondary);
    expect(document.radius.md).toBe("10px");
    expect(document.radius.sm).toBe(DEFAULT_DOCUMENT.radius.sm);
    expect(document.space).toEqual(DEFAULT_DOCUMENT.space);
  });

  it("rejects an unknown top-level key and names it", () => {
    const result = parseDocument({ version: 1, colour: {} });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.message.includes("colour"))).toBe(true);
    }
  });

  it("resolves an empty document to the defaults", () => {
    expect(expectValid({ version: 1 })).toEqual(DEFAULT_DOCUMENT);
  });
});

describe("colors", () => {
  it("accepts a valid hex color", () => {
    expectValid({ version: 1, colors: { primary: "#3880ff" } });
  });

  it("rejects a named color at colors.primary", () => {
    expectInvalid({ version: 1, colors: { primary: "blue" } }, "colors.primary");
  });

  it("accepts uppercase and 3-digit hex and stores them in lowercase 6-digit form", () => {
    const document = expectValid({
      version: 1,
      colors: { primary: "#FFFFFF", secondary: "#38f" },
      app: { background: "#F2F2F6" },
      dark: { colors: { danger: "#C00" } },
      modes: { ios: { colors: { primary: "#ABC" } } },
    });
    expect(document.colors.primary).toBe("#ffffff");
    expect(document.colors.secondary).toBe("#3388ff");
    expect(document.app.background).toBe("#f2f2f6");
    expect(document.dark.colors?.danger).toBe("#cc0000");
    expect(document.modes.ios?.colors?.primary).toBe("#aabbcc");
  });

  it("reports a single error for a non-hex color", () => {
    const result = parseDocument({ version: 1, colors: { primary: "blue" } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.filter((error) => error.path === "colors.primary")).toHaveLength(1);
    }
  });
});

describe("length normalization", () => {
  it("normalizes non-canonical lengths instead of rejecting them", () => {
    const document = expectValid({ version: 1, radius: { md: "8.0px", lg: ".75rem" }, space: { unit: "4.50px" } });
    expect(document.radius.md).toBe("8px");
    expect(document.radius.lg).toBe("0.75rem");
    expect(document.space.unit).toBe("4.5px");
  });

  it("leaves free-text values such as shadows and font stacks untouched", () => {
    const document = expectValid({
      version: 1,
      elevation: { "1": "0 1px 3px #ABC" },
      typography: { fontFamily: "#Fff" },
    });
    expect(document.elevation["1"]).toBe("0 1px 3px #ABC");
    expect(document.typography.fontFamily).toBe("#Fff");
  });
});

describe("app colors", () => {
  it("accepts a custom background", () => {
    const document = expectValid({ version: 1, app: { background: "#f2f2f6" } });
    expect(document.app.background).toBe("#f2f2f6");
    expect(document.app.text).toBe(DEFAULT_DOCUMENT.app.text);
  });

  it("rejects a bad text color", () => {
    expectInvalid({ version: 1, app: { text: "black" } }, "app.text");
  });
});

describe("radius scale", () => {
  it("accepts an ascending scale", () => {
    expectValid({ version: 1, radius: { none: "0", sm: "4px", md: "8px", lg: "16px" } });
  });

  it("rejects a descending scale and names both steps", () => {
    const result = parseDocument({ version: 1, radius: { sm: "12px", md: "8px" } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((error) => error.path);
      expect(paths).toContain("radius.sm");
      expect(paths).toContain("radius.md");
    }
  });

  it("rejects a negative radius", () => {
    expectInvalid({ version: 1, radius: { sm: "-2px" } }, "radius.sm");
  });

  it("rejects an unsupported unit", () => {
    expectInvalid({ version: 1, radius: { sm: "5vw" } }, "radius.sm");
  });

  it("preserves rem values", () => {
    const document = expectValid({ version: 1, radius: { sm: "0.5rem" } });
    expect(document.radius.sm).toBe("0.5rem");
  });
});

describe("spacing scale", () => {
  it("accepts ascending multipliers", () => {
    const document = expectValid({ version: 1, space: { unit: "4px" } });
    expect(document.space.steps.md).toBe(4);
  });

  it("rejects non-ascending multipliers and names the offending steps", () => {
    const result = parseDocument({
      version: 1,
      space: { unit: "4px", steps: { xs: 2, sm: 6, md: 4, lg: 8, xl: 10 } },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((error) => error.path);
      expect(paths.some((path) => path === "space.steps.sm" || path === "space.steps.md")).toBe(true);
    }
  });

  it("rejects a non-positive multiplier", () => {
    expectInvalid({ version: 1, space: { unit: "4px", steps: { xs: 0 } } }, "space.steps.xs");
  });

  it("rejects a zero unit", () => {
    expectInvalid({ version: 1, space: { unit: "0" } }, "space.unit");
  });
});

describe("typography", () => {
  it("accepts a valid group", () => {
    expectValid({
      version: 1,
      typography: { fontFamily: "Inter, system-ui, sans-serif", baseSize: "16px", weights: { bold: 700 } },
    });
  });

  it("rejects an out-of-range weight", () => {
    expectInvalid({ version: 1, typography: { weights: { bold: 1000 } } }, "typography.weights.bold");
  });

  it("rejects a non-multiple-of-100 weight", () => {
    expectInvalid({ version: 1, typography: { weights: { medium: 450 } } }, "typography.weights.medium");
  });
});

describe("elevation and size", () => {
  it("accepts the four elevation levels", () => {
    expectValid({ version: 1, elevation: { "0": "none", "1": "0 1px 2px #000" } });
  });

  it("rejects a zero button height", () => {
    expectInvalid({ version: 1, size: { button: "0" } }, "size.button");
  });
});

describe("mode and dark overrides", () => {
  it("keeps an ios-only radius override separate from md", () => {
    const document = expectValid({ version: 1, modes: { ios: { radius: { md: "10px" } } } });
    expect(document.modes.ios?.radius?.md).toBe("10px");
    expect(document.modes.md).toBeUndefined();
    expect(document.radius.md).toBe(DEFAULT_DOCUMENT.radius.md);
  });

  it("rejects an unknown override key", () => {
    expectInvalid({ version: 1, modes: { ios: { colour: {} } } }, "modes.ios");
  });

  it("accepts dark color and app overrides", () => {
    const document = expectValid({
      version: 1,
      dark: { colors: { primary: "#4d8dff" }, app: { background: "#000000" } },
    });
    expect(document.dark.colors?.primary).toBe("#4d8dff");
  });
});

describe("component overrides", () => {
  it("accepts a reference to a scale step", () => {
    const document = expectValid({
      version: 1,
      components: { button: { radius: { ref: "radius.full" } } },
    });
    expect(document.components.button?.radius).toEqual({ ref: "radius.full" });
  });

  it("rejects an unsupported component", () => {
    const result = parseDocument({ version: 1, components: { "ion-does-not-exist": { radius: "4px" } } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.message.includes("ion-does-not-exist"))).toBe(true);
    }
  });

  it("rejects a dangling reference", () => {
    expectInvalid(
      { version: 1, components: { button: { radius: { ref: "radius.huge" } } } },
      "components.button.radius.ref",
    );
  });

  it("rejects a reference to the wrong token group", () => {
    expectInvalid(
      { version: 1, components: { button: { radius: { ref: "space.md" } } } },
      "components.button.radius.ref",
    );
  });

  it("rejects an unsupported property for a component", () => {
    const result = parseDocument({ version: 1, components: { avatar: { padding: "4px" } } });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((error) => error.path === "components.avatar")).toBe(true);
    }
  });
});

describe("validation reports", () => {
  it("returns every error with its own path", () => {
    const result = parseDocument({
      version: 1,
      colors: { primary: "nope" },
      radius: { sm: "-4px" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((error) => error.path);
      expect(paths).toContain("colors.primary");
      expect(paths).toContain("radius.sm");
      expect(result.errors.length).toBeGreaterThanOrEqual(2);
      for (const error of result.errors) {
        expect(error.message.length).toBeGreaterThan(0);
      }
    }
  });

  it("reports schema errors and reference errors together", () => {
    const result = parseDocument({
      version: 1,
      colors: { primary: "blue" },
      components: { button: { radius: { ref: "radius.huge" } } },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.errors.map((error) => error.path);
      expect(paths).toContain("colors.primary");
      expect(paths).toContain("components.button.radius.ref");
    }
  });
});

describe("full radius", () => {
  it("rejects a full radius smaller than lg", () => {
    expectInvalid({ version: 1, radius: { lg: "16px", full: "8px" } }, "radius.full");
  });
});
