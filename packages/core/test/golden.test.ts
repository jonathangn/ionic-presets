import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import { generateCss } from "../src/generator.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string): string => readFileSync(join(here, "fixtures", name), "utf8");

function generate(options: Record<string, unknown>): string {
  const result = generateCss(DEFAULT_DOCUMENT, options);
  if (!result.ok) {
    throw new Error(JSON.stringify(result.errors));
  }
  return result.css;
}

describe("golden files", () => {
  it("matches the default theme fixture with aliases on", () => {
    expect(generate({ legacyStepAliases: true })).toBe(fixture("default-theme.css"));
  });

  it("matches the default theme fixture with aliases off", () => {
    expect(generate({ legacyStepAliases: false })).toBe(fixture("default-theme-no-aliases.css"));
  });
});

describe("README example", () => {
  it("shows a documented excerpt that matches the generated output", () => {
    const readme = readFileSync(join(here, "..", "README.md"), "utf8");
    const output = generate({ legacyStepAliases: false });
    const documented = [
      "--ion-color-primary: #0054e9;",
      "--ion-color-primary-rgb: 0,84,233;",
      "--ion-background-color: #ffffff;",
      "--ion-background-color-step-50: #f2f2f2;",
      "--ip-radius-none: 0;",
      "--ip-radius-sm: 4px;",
      "--ip-radius-md: 8px;",
      "--border-radius: 4px;",
    ];
    for (const line of documented) {
      expect(readme).toContain(line);
      expect(output).toContain(line);
    }
    expect(readme).toContain("ion-popover::part(content) {");
    expect(output).toContain("ion-popover::part(content) {");
  });
});
