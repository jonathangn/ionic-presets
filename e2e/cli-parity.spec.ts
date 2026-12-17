import { test, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openApp } from "./helpers.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..");
const cliPath = join(repoRoot, "packages", "cli", "dist", "cli.js");

/** Always rebuilds, so the test never compares against an outdated bundle. */
function buildCli(): void {
  execFileSync("pnpm", ["--filter", "@ionic-presets/cli", "build"], {
    cwd: repoRoot,
    stdio: "ignore",
  });
}

async function downloadText(page: Page, testId: string): Promise<string> {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator(`[data-testid='${testId}']`).click(),
  ]);
  const path = await download.path();
  return readFileSync(path, "utf8");
}

test("build on a playground preset matches the exported theme.css byte for byte", async ({ page }) => {
  buildCli();
  await openApp(page);

  await page.locator("[data-testid='seed']").fill("#d81b60");
  await page.locator("[data-testid='seed']").dispatchEvent("input");
  await page.locator("[data-testid='seed-apply']").click();
  await page.getByLabel("Dark strategy").selectOption("system");
  await page.waitForTimeout(400);

  const shownCss = await page.locator("[data-testid='css-view']").inputValue();
  expect(shownCss).toContain("@media (prefers-color-scheme: dark)");
  const exportedCss = await downloadText(page, "download-css");
  const preset = await downloadText(page, "download-preset");
  expect(exportedCss).toBe(shownCss);

  const workDir = mkdtempSync(join(tmpdir(), "ionic-presets-parity-"));
  try {
    const presetPath = join(workDir, "theme.preset.json");
    const outPath = join(workDir, "theme.css");
    writeFileSync(presetPath, preset);

    execFileSync(process.execPath, [cliPath, "build", presetPath, "--out", outPath, "--dark-mode", "system"], {
      cwd: workDir,
      stdio: "ignore",
    });

    expect(readFileSync(outPath, "utf8")).toBe(exportedCss);
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
});
