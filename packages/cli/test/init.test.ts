import {
  DEFAULT_DOCUMENT,
  parseDocument,
  presetById,
  seedPalette,
  type PresetFile,
} from "@ionic-presets/core";
import { describe, expect, it } from "vitest";
import { run } from "../src/run.js";
import { createIo } from "./harness.js";

function written(harness: { files: Map<string, string> }, file = "theme.preset.json"): PresetFile {
  const raw = harness.files.get(file);
  expect(raw).toBeDefined();
  return JSON.parse(raw!) as PresetFile;
}

describe("init", () => {
  it("writes theme.preset.json with the default document and exits 0", () => {
    const harness = createIo();
    const code = run(["init"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain("Wrote theme.preset.json.");
    const file = written(harness);
    expect(file.version).toBe(DEFAULT_DOCUMENT.version);
    expect(file.name).toBe("theme");
    expect(file.document.colors).toEqual(DEFAULT_DOCUMENT.colors);
    expect(harness.files.get("theme.preset.json")!.endsWith("}\n")).toBe(true);
  });

  it("writes to a given file and derives the name from it", () => {
    const harness = createIo();
    const code = run(["init", "acme.preset.json"], harness.io);
    expect(code).toBe(0);
    expect(written(harness, "acme.preset.json").name).toBe("acme");
  });

  it("uses --name when given", () => {
    const harness = createIo();
    expect(run(["init", "--name", "Acme Brand"], harness.io)).toBe(0);
    expect(written(harness).name).toBe("Acme Brand");
  });

  it("starts from a built-in preset with --preset", () => {
    const harness = createIo();
    expect(run(["init", "--preset", "large-radii"], harness.io)).toBe(0);
    expect(written(harness).document.radius).toEqual(presetById("large-radii")!.apply().radius);
  });

  it("rejects an unknown preset with exit 2 and lists the ids", () => {
    const harness = createIo();
    expect(run(["init", "--preset", "neon"], harness.io)).toBe(2);
    expect(harness.stderr()).toContain("large-radii");
    expect(harness.files.has("theme.preset.json")).toBe(false);
  });

  it("writes a palette from --seed with the seed as primary and a dark palette", () => {
    const harness = createIo();
    const code = run(["init", "--seed", "#d81b60"], harness.io);
    expect(code).toBe(0);
    const file = written(harness);
    expect(file.document.colors.primary).toBe("#d81b60");
    expect(Object.keys(file.document.dark.colors ?? {}).length).toBeGreaterThan(0);
  });

  it("applies the seed palette on top of a preset", () => {
    const harness = createIo();
    expect(run(["init", "--preset", "large-radii", "--seed", "#d81b60"], harness.io)).toBe(0);
    const file = written(harness);
    expect(file.document.colors.primary).toBe("#d81b60");
    expect(file.document.radius).toEqual(presetById("large-radii")!.apply().radius);
  });

  it("passes the variant to the generator", () => {
    const harness = createIo();
    expect(run(["init", "--seed", "#d81b60", "--variant", "tonal-spot"], harness.io)).toBe(0);
    const result = seedPalette("#d81b60", { variant: "tonal-spot" });
    expect(result.ok).toBe(true);
    expect(written(harness).document.colors.secondary).toBe(
      result.ok ? result.palette.colors.secondary : "",
    );
  });

  it("rejects an unknown variant with exit 2, lists the variants and writes nothing", () => {
    const harness = createIo();
    expect(run(["init", "--seed", "#d81b60", "--variant", "neon"], harness.io)).toBe(2);
    for (const name of ["neon", "brand", "tonal-spot", "vibrant"]) {
      expect(harness.stderr()).toContain(name);
    }
    expect(harness.stdout()).toBe("");
    expect(harness.files.has("theme.preset.json")).toBe(false);
  });

  it("rejects an invalid seed with exit 1 and writes nothing", () => {
    const harness = createIo();
    expect(run(["init", "--seed", "blue"], harness.io)).toBe(1);
    expect(harness.stderr()).toContain('"blue"');
    expect(harness.files.has("theme.preset.json")).toBe(false);
  });

  it("refuses to overwrite an existing file without --force", () => {
    const harness = createIo({ "theme.preset.json": "existing" });
    expect(run(["init"], harness.io)).toBe(1);
    expect(harness.files.get("theme.preset.json")).toBe("existing");
    expect(harness.stderr()).toContain("--force");
  });

  it("overwrites an existing file with --force", () => {
    const harness = createIo({ "theme.preset.json": "existing" });
    expect(run(["init", "--force"], harness.io)).toBe(0);
    expect(written(harness).document.colors.primary).toBe(DEFAULT_DOCUMENT.colors.primary);
  });

  it("writes a file that parseDocument accepts", () => {
    const harness = createIo();
    expect(run(["init", "--seed", "#2e7d32"], harness.io)).toBe(0);
    const parsed = parseDocument(written(harness).document);
    expect(parsed.ok).toBe(true);
  });
});
