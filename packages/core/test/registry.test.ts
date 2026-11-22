import { describe, expect, it } from "vitest";
import {
  REGISTRY,
  entriesForComponent,
  registryComponents,
  supportedProperties,
  type ComponentEntry,
} from "../src/registry.js";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import { resolveReference } from "../src/generator.js";
import {
  COLOR_ROLES,
  ELEVATION_LEVELS,
  FONT_SIZE_STEPS,
  FONT_WEIGHTS,
  RADIUS_STEPS,
  SIZE_TOKENS,
  SPACE_STEPS,
} from "../src/tokens.js";

const KNOWN_STEPS: Record<string, readonly string[]> = {
  radius: RADIUS_STEPS,
  space: SPACE_STEPS,
  size: SIZE_TOKENS,
  elevation: ELEVATION_LEVELS,
  fontSize: FONT_SIZE_STEPS,
  fontWeight: FONT_WEIGHTS,
};

describe("registry format", () => {
  it("has an entry for every showcase component", () => {
    const components = registryComponents();
    for (const component of [
      "button",
      "card",
      "item",
      "input",
      "textarea",
      "select",
      "searchbar",
      "segment-button",
      "toggle",
      "checkbox",
      "radio",
      "chip",
      "toolbar",
      "avatar",
      "modal",
      "popover",
    ]) {
      expect(components).toContain(component);
    }
  });

  it("gives every entry a resolvable token source", () => {
    for (const entry of REGISTRY) {
      const steps = KNOWN_STEPS[entry.token.group];
      expect(steps, `unknown group ${entry.token.group}`).toBeDefined();
      expect(steps).toContain(entry.token.step);
      expect(resolveReference(entry.token, DEFAULT_DOCUMENT).length).toBeGreaterThan(0);
    }
  });

  it("records how each property is applied", () => {
    for (const entry of REGISTRY) {
      expect(["property", "selector", "part"]).toContain(entry.apply);
      expect(entry.component.length).toBeGreaterThan(0);
      expect(entry.property.length).toBeGreaterThan(0);
      if (entry.apply === "part") {
        expect(entry.part.length).toBeGreaterThan(0);
      }
      if (entry.apply === "property") {
        expect(entry.targets.length).toBeGreaterThan(0);
        for (const target of entry.targets) {
          expect(target.startsWith("--")).toBe(true);
        }
      }
    }
  });

  it("marks differing version support with an Ionic-version marker", () => {
    for (const entry of REGISTRY) {
      if (!entry.versions) {
        continue;
      }
      for (const [version, supported] of Object.entries(entry.versions)) {
        expect(["8", "9"]).toContain(version);
        expect(typeof supported).toBe("boolean");
      }
    }
  });

  it("exposes only properties the schema accepts", () => {
    for (const component of registryComponents()) {
      for (const property of supportedProperties(component)) {
        expect(["radius", "padding", "minHeight", "elevation"]).toContain(property);
      }
      expect(entriesForComponent(component).length).toBeGreaterThan(0);
    }
  });

  it("has no duplicate component/property pairs", () => {
    const seen = new Set<string>();
    for (const entry of REGISTRY as readonly ComponentEntry[]) {
      const key = `${entry.component}.${entry.property}`;
      expect(seen.has(key), `duplicate ${key}`).toBe(false);
      seen.add(key);
    }
  });

  it("marks every typography entry, and only those, as emit-when-changed", () => {
    for (const entry of REGISTRY as readonly ComponentEntry[]) {
      const typography = entry.token.group === "fontSize" || entry.token.group === "fontWeight";
      expect(entry.emit === "when-changed", `${entry.component}.${entry.property}`).toBe(typography);
    }
  });

  it("maps at least one component colour-free fallback", () => {
    const fallbacks = REGISTRY.filter((entry) => entry.apply !== "property");
    expect(fallbacks.length).toBeGreaterThan(0);
    void COLOR_ROLES;
  });
});
