import { DEFAULT_DOCUMENT, generateCss, toPresetFile } from "@ionic-presets/core";
import { describe, expect, it } from "vitest";
import { run } from "../src/run.js";
import { createIo } from "./harness.js";

function presetFile(name = "Brand"): string {
  return `${JSON.stringify(toPresetFile(DEFAULT_DOCUMENT, name), null, 2)}\n`;
}

describe("build", () => {
  it("writes CSS to --out and exits 0", () => {
    const harness = createIo({ "brand.preset.json": presetFile() });
    const code = run(["build", "brand.preset.json", "--out", "theme.css"], harness.io);
    expect(code).toBe(0);
    const expected = generateCss(DEFAULT_DOCUMENT);
    expect(expected.ok).toBe(true);
    expect(harness.files.get("theme.css")).toBe(expected.ok ? expected.css : "");
    expect(harness.stdout()).toBe("");
  });

  it("writes CSS to standard output when --out is absent", () => {
    const harness = createIo({ "brand.preset.json": presetFile() });
    const code = run(["build", "brand.preset.json"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain("--ion-color-primary: #0054e9;");
    expect(harness.files.has("theme.css")).toBe(false);
  });

  it("accepts a bare token document", () => {
    const harness = createIo({ "doc.json": JSON.stringify(DEFAULT_DOCUMENT) });
    const code = run(["build", "doc.json"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain("--ion-color-primary: #0054e9;");
  });

  it("reads from standard input when the input is -", () => {
    const harness = createIo({}, presetFile());
    const code = run(["build", "-"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain("--ion-color-primary: #0054e9;");
  });

  it("emits a prefers-color-scheme block for --dark-mode system", () => {
    const document = { ...DEFAULT_DOCUMENT, dark: { colors: { primary: "#4d8dff" } } };
    const harness = createIo({ "doc.json": JSON.stringify(document) });
    const code = run(["build", "doc.json", "--dark-mode", "system"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain("@media (prefers-color-scheme: dark)");
  });

  it("uses the custom dark class", () => {
    const document = { ...DEFAULT_DOCUMENT, dark: { colors: { primary: "#4d8dff" } } };
    const harness = createIo({ "doc.json": JSON.stringify(document) });
    const code = run(["build", "doc.json", "--dark-mode", "class", "--dark-class", "night"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain(".night {");
  });

  it("emits legacy step aliases with --legacy-step-aliases", () => {
    const harness = createIo({ "doc.json": JSON.stringify(DEFAULT_DOCUMENT) });
    const code = run(["build", "doc.json", "--legacy-step-aliases"], harness.io);
    expect(code).toBe(0);
    expect(harness.stdout()).toContain("--ion-color-step-400");
  });

  it("rejects an unknown dark mode with exit 2 and lists the allowed values", () => {
    const harness = createIo({ "doc.json": JSON.stringify(DEFAULT_DOCUMENT) });
    const code = run(["build", "doc.json", "--dark-mode", "sometimes"], harness.io);
    expect(code).toBe(2);
    expect(harness.stderr()).toContain("none, system, class, always");
    expect(harness.stdout()).toBe("");
  });

  it("exits 1 with errors on standard error and writes no CSS for an invalid document", () => {
    const invalid = { ...DEFAULT_DOCUMENT, radius: { ...DEFAULT_DOCUMENT.radius, sm: "80px" } };
    const harness = createIo({ "doc.json": JSON.stringify(invalid) });
    const code = run(["build", "doc.json", "--out", "theme.css"], harness.io);
    expect(code).toBe(1);
    expect(harness.files.has("theme.css")).toBe(false);
    expect(harness.stdout()).toBe("");
    expect(harness.stderr()).toContain("radius");
  });

  it("exits 1 when the input file is missing", () => {
    const harness = createIo();
    const code = run(["build", "missing.json"], harness.io);
    expect(code).toBe(1);
    expect(harness.stderr()).toContain("cannot read missing.json");
  });

  it("exits 1 when the input is not JSON", () => {
    const harness = createIo({ "doc.json": "not json" });
    const code = run(["build", "doc.json"], harness.io);
    expect(code).toBe(1);
    expect(harness.stderr()).toContain("not valid JSON");
  });

  it("exits 2 when no input is given", () => {
    const harness = createIo();
    expect(run(["build"], harness.io)).toBe(2);
    expect(harness.stderr()).toContain("exactly one input file");
  });
});
