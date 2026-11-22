import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { openApp } from "./helpers.js";

test("copy places the shown CSS on the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openApp(page);
  const shown = await page.locator("[data-testid='css-view']").inputValue();
  await page.locator("[data-testid='copy-css']").click();
  await expect(page.locator("[data-testid='toast']")).toContainText("copied");
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toBe(shown);
});

test("an invalid document shows errors instead of allowing export", async ({ page }) => {
  await openApp(page);
  const sm = page.locator("[data-testid='radius-sm']");
  await sm.fill("80px");
  await sm.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-error-item']").first()).toBeVisible();
  await expect(page.locator("[data-testid='download-css']")).toBeDisabled();
});

test("downloaded theme.css equals the CSS view", async ({ page }) => {
  await openApp(page);
  const shown = await page.locator("[data-testid='css-view']").inputValue();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-testid='download-css']").click(),
  ]);
  expect(download.suggestedFilename()).toBe("theme.css");
  const path = await download.path();
  expect(readFileSync(path, "utf8")).toBe(shown);
});

test("changing the dark strategy changes the CSS view and the export", async ({ page }) => {
  await openApp(page);
  const darkBackground = page.locator("[data-testid='dark-background']");
  await darkBackground.fill("#000000");
  await darkBackground.dispatchEvent("input");
  await page.waitForTimeout(300);

  const select = page.locator(".export-options select").first();
  await select.selectOption("system");
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/prefers-color-scheme: dark/);

  await select.selectOption("class");
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/\.ion-palette-dark \{/);

  const classInput = page.locator("[data-testid='dark-class']");
  await classInput.fill("night");
  await classInput.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/\.night \{/);
});

test("legacy alias toggle changes the CSS view", async ({ page }) => {
  await openApp(page);
  const view = page.locator("[data-testid='css-view']");
  await expect(view).not.toHaveValue(/--ion-color-step-/);
  await page.locator("[data-testid='legacy-aliases']").check();
  await page.waitForTimeout(400);
  await expect(view).toHaveValue(/--ion-color-step-400/);
});
