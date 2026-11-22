import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openApp } from "./helpers.js";

async function exportPreset(page: import("@playwright/test").Page, name: string) {
  const nameInput = page.locator("[data-testid='preset-name']");
  await nameInput.fill(name);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-testid='download-preset']").click(),
  ]);
  const path = await download.path();
  return { path, text: readFileSync(path, "utf8") };
}

async function importFile(page: import("@playwright/test").Page, name: string, content: string) {
  await page.locator("[data-testid='import-file']").setInputFiles({
    name,
    mimeType: "application/json",
    buffer: Buffer.from(content, "utf8"),
  });
  await page.waitForTimeout(500);
}

test("exports a named presets file with version, name and document", async ({ page }) => {
  await openApp(page);
  const { text } = await exportPreset(page, "Brand A");
  const parsed = JSON.parse(text) as { version: number; name: string; document: { colors: { primary: string } } };
  expect(parsed.version).toBe(1);
  expect(parsed.name).toBe("Brand A");
  expect(parsed.document.colors.primary).toBe("#0054e9");
});

test("imports a valid preset and updates controls, preview and css", async ({ page }) => {
  await openApp(page);
  const exported = await exportPreset(page, "Round trip");
  const document = JSON.parse(exported.text) as {
    document: { colors: { primary: string } };
  };
  document.document.colors.primary = "#123456";
  await importFile(page, "preset.json", JSON.stringify(document));
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#123456");
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #123456/);
  await expect(page.locator("[data-testid='toast']")).toContainText("Imported");
});

test("an invalid preset leaves the document unchanged and shows the errors", async ({ page }) => {
  await openApp(page);
  await importFile(
    page,
    "bad.json",
    JSON.stringify({
      version: 1,
      document: { version: 1, colors: { primary: "blue" }, radius: { md: "-4px" } },
    }),
  );
  await expect(page.locator("[data-testid='toast']")).toContainText("invalid");
  const items = page.locator("[data-testid='import-error-item']");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("colors.primary");
  await expect(items.nth(1)).toContainText("radius.md");
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

test("presets replace the working document instead of merging into it", async ({ page }) => {
  await openApp(page);
  await importFile(
    page,
    "brand.json",
    JSON.stringify({ version: 1, document: { version: 1, colors: { primary: "#123456" } } }),
  );
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#123456");
  await page.locator("[data-testid='preset-square-corners']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ip-radius-md: 0;/);
});

test("a non-JSON file shows a parse error and changes nothing", async ({ page }) => {
  await openApp(page);
  await importFile(page, "bad.json", "{not json");
  await expect(page.locator("[data-testid='toast']")).toContainText("not valid JSON");
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

// Version 1 is the only schema version, so no real migration exists yet. The migration
// path itself is covered by packages/core/test/versioning.test.ts with a stub migration.
// Here we check that an older version with no registered migration is rejected clearly.
test("an older version without a registered migration is rejected with a clear error", async ({ page }) => {
  await openApp(page);
  await importFile(
    page,
    "old.json",
    JSON.stringify({ version: 0, name: "Old", document: { version: 0 } }),
  );
  await expect(page.locator("[data-testid='toast']")).toContainText("invalid");
  await expect(page.locator("[data-testid='import-error-item']").first()).toContainText(
    "No migration registered from version 0",
  );
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

test("import is a single undoable step", async ({ page }) => {
  await openApp(page);
  const exported = await exportPreset(page, "Imported");
  const parsed = JSON.parse(exported.text) as { document: { colors: { primary: string } } };
  parsed.document.colors.primary = "#abcdef";
  await importFile(page, "preset.json", JSON.stringify(parsed));
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#abcdef");
  await page.locator("[data-testid='undo']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

test("the default preset equals the default document", async ({ page }) => {
  await openApp(page);
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#0b1f66");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(300);
  await page.locator("[data-testid='preset-default']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0054e9/);
});

test("the square preset resolves every non-full radius to zero", async ({ page }) => {
  await openApp(page);
  await page.locator("[data-testid='preset-square-corners']").click();
  await page.waitForTimeout(400);
  const view = await page.locator("[data-testid='css-view']").inputValue();
  for (const step of ["none", "sm", "md", "lg"]) {
    expect(view).toContain(`--ip-radius-${step}: 0;`);
  }
  expect(view).toContain("--ip-radius-full: 999px;");
});

test("large radii and tight spacing presets apply", async ({ page }) => {
  await openApp(page);
  await page.locator("[data-testid='preset-large-radii']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ip-radius-md: 16px/);
  await page.locator("[data-testid='preset-tight-spacing']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ip-space-md: 8px/);
});

test("drag and drop imports a preset", async ({ page }) => {
  await openApp(page);
  const payload = JSON.stringify({
    version: 1,
    name: "Dropped",
    document: { version: 1, colors: { primary: "#00ff00" } },
  });
  await page.locator("[data-testid='drop-zone']").evaluate((element, content) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(new File([content as string], "dropped.json", { type: "application/json" }));
    element.dispatchEvent(new DragEvent("drop", { dataTransfer, bubbles: true }));
  }, payload);
  await page.waitForTimeout(600);
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#00ff00");
});

test("round trip export and import produce identical CSS", async ({ page }) => {
  await openApp(page);
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#334455");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);
  const before = await page.locator("[data-testid='css-view']").inputValue();
  const exported = await exportPreset(page, "Round trip");
  await page.locator("[data-testid='preset-default']").click();
  await page.waitForTimeout(400);
  await importFile(page, "preset.json", exported.text);
  const after = await page.locator("[data-testid='css-view']").inputValue();
  expect(after).toBe(before);
});
