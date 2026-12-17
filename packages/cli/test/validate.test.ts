import { DEFAULT_DOCUMENT, toPresetFile } from "@ionic-presets/core";
import { describe, expect, it } from "vitest";
import { run } from "../src/run.js";
import { createIo } from "./harness.js";

function presetFile(): string {
  return `${JSON.stringify(toPresetFile(DEFAULT_DOCUMENT, "Theme"), null, 2)}\n`;
}

describe("validate", () => {
  it("prints one valid line per file and exits 0", () => {
    const harness = createIo({
      "a.preset.json": presetFile(),
      "b.preset.json": presetFile(),
      "c.preset.json": JSON.stringify(DEFAULT_DOCUMENT),
    });
    const code = run(["validate", "a.preset.json", "b.preset.json", "c.preset.json"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain("a.preset.json is valid.");
    expect(harness.stdout()).toContain("b.preset.json is valid.");
    expect(harness.stdout()).toContain("c.preset.json is valid.");
  });

  it("lists both errors with paths for an invalid file and exits 1", () => {
    const invalid = {
      ...DEFAULT_DOCUMENT,
      colors: { ...DEFAULT_DOCUMENT.colors, primary: "blue" },
      radius: { ...DEFAULT_DOCUMENT.radius, sm: "-4px" },
    };
    const harness = createIo({
      "ok.preset.json": presetFile(),
      "bad.preset.json": JSON.stringify(invalid),
      "also-ok.preset.json": presetFile(),
    });
    const code = run(["validate", "ok.preset.json", "bad.preset.json", "also-ok.preset.json"], harness.io);
    expect(code).toBe(1);
    expect(harness.stderr()).toContain("bad.preset.json is not valid:");
    expect(harness.stderr()).toContain("colors.primary");
    expect(harness.stderr()).toContain("radius.sm");
    expect(harness.stdout()).toContain("ok.preset.json is valid.");
    expect(harness.stdout()).toContain("also-ok.preset.json is valid.");
  });

  it("reports a parse error for a non-JSON file and exits 1", () => {
    const harness = createIo({ "bad.json": "{ not json" });
    const code = run(["validate", "bad.json"], harness.io);
    expect(code).toBe(1);
    expect(harness.stderr()).toContain("bad.json is not valid JSON");
  });

  it("reports a missing file and exits 1", () => {
    const harness = createIo();
    const code = run(["validate", "missing.json"], harness.io);
    expect(code).toBe(1);
    expect(harness.stderr()).toContain("cannot read missing.json");
  });

  it("exits 2 when no files are given", () => {
    const harness = createIo();
    expect(run(["validate"], harness.io)).toBe(2);
    expect(harness.stderr()).toContain("at least one file");
  });
});
