import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(here, "..", "schema", "theme-preset.schema.json");

interface JsonSchema {
  type: string;
  properties: Record<string, { type?: string; pattern?: string }>;
  required?: string[];
  additionalProperties?: boolean;
}

const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as JsonSchema;

describe("published JSON Schema", () => {
  it("is a strict object schema", () => {
    expect(schema.type).toBe("object");
    expect(schema.additionalProperties).toBe(false);
  });

  it("lists every token group", () => {
    for (const group of [
      "version",
      "colors",
      "app",
      "radius",
      "space",
      "typography",
      "elevation",
      "size",
      "modes",
      "dark",
      "components",
    ]) {
      expect(Object.keys(schema.properties)).toContain(group);
    }
  });

  it("only requires the version", () => {
    expect(schema.required).toEqual(["version"]);
  });

  it("documents the hex color pattern, accepting 3- and 6-digit hex in any case", () => {
    const colors = schema.properties["colors"] as unknown as {
      properties: Record<string, { pattern?: string }>;
    };
    const pattern = new RegExp(colors.properties["primary"]?.pattern ?? "^$");
    for (const ok of ["#3880ff", "#38F", "#ABCDEF"]) {
      expect(pattern.test(ok), ok).toBe(true);
    }
    for (const bad of ["blue", "#38", "#3880ffaa"]) {
      expect(pattern.test(bad), bad).toBe(false);
    }
  });

  it("validates the defaults document against the patterns", () => {
    const pattern = new RegExp(
      (schema.properties["colors"] as unknown as { properties: Record<string, { pattern: string }> }).properties[
        "primary"
      ]!.pattern,
    );
    expect(pattern.test(DEFAULT_DOCUMENT.colors.primary)).toBe(true);
    expect(pattern.test("blue")).toBe(false);
  });

  it("rejects unknown top-level keys by schema", () => {
    const allowed = Object.keys(schema.properties);
    expect(allowed).not.toContain("colour");
    expect(schema.additionalProperties).toBe(false);
  });
});
