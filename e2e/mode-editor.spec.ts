import { test, expect, type Page } from "@playwright/test";
import { hostVariable, openApp, preview } from "./helpers.js";

async function setModeOverride(page: Page, mode: "ios" | "md", group: string, path: string, value: string) {
  await page.locator("[data-testid='mode-editor-mode']").selectOption(mode);
  await page.locator("[data-testid='mode-editor-group']").selectOption(group);
  await page.locator("[data-testid='mode-editor-token']").selectOption(path);
  await page.locator("[data-testid='mode-editor-value']").fill(value);
  await page.locator("[data-testid='mode-editor-set']").click();
  await page.waitForTimeout(400);
}

async function previewMode(page: Page, mode: "ios" | "md") {
  await page.locator(`[data-testid='mode-${mode}']`).click();
  await page.waitForTimeout(400);
}

const rootVariable = (page: Page, name: string) =>
  preview(page)
    .locator("html")
    .evaluate((element, variable) => getComputedStyle(element).getPropertyValue(variable as string).trim(), name);

const cardRadius = (page: Page) =>
  preview(page)
    .locator("[data-testid='card']")
    .evaluate((element) => getComputedStyle(element).borderRadius);

test("an iOS-only primary color changes the ios preview only", async ({ page }) => {
  await openApp(page);
  await setModeOverride(page, "ios", "colors", "colors.primary", "#ff0000");

  await previewMode(page, "ios");
  expect(await rootVariable(page, "--ion-color-primary")).toBe("#ff0000");
  await previewMode(page, "md");
  expect(await rootVariable(page, "--ion-color-primary")).toBe("#0054e9");
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/:root\.ios \{[^}]*--ion-color-primary: #ff0000/);
});

test("an iOS-only radius override applies to the ios mode only", async ({ page }) => {
  await openApp(page);
  expect(await cardRadius(page)).toBe("8px");
  await setModeOverride(page, "ios", "radius", "radius.md", "10px");

  await previewMode(page, "ios");
  expect(await cardRadius(page)).toBe("10px");
  await previewMode(page, "md");
  expect(await cardRadius(page)).toBe("8px");
});

test("an md-only spacing unit changes md spacing only", async ({ page }) => {
  await openApp(page);
  await setModeOverride(page, "md", "space", "space.unit", "8px");

  await previewMode(page, "md");
  expect(await hostVariable(page, "[data-testid='item']", "--padding-start")).toBe("32px");
  await previewMode(page, "ios");
  expect(await hostVariable(page, "[data-testid='item']", "--padding-start")).toBe("16px");
});

test("lists a mode's overrides and clears one of them", async ({ page }) => {
  await openApp(page);
  await setModeOverride(page, "ios", "colors", "colors.primary", "#ff0000");
  await setModeOverride(page, "ios", "radius", "radius.md", "10px");

  const items = page.locator("[data-testid='mode-override-item']");
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText("colors.primary: #ff0000");
  await expect(items.nth(1)).toContainText("radius.md: 10px");

  await page.locator("[data-testid='mode-override-clear-radius.md']").click();
  await page.waitForTimeout(400);
  await expect(items).toHaveCount(1);
  await previewMode(page, "ios");
  expect(await cardRadius(page)).toBe("8px");

  // The md list is separate and empty.
  await page.locator("[data-testid='mode-editor-mode']").selectOption("md");
  await expect(items).toHaveCount(0);
});

test("clearing the last override removes the mode from the document", async ({ page }) => {
  await openApp(page);
  await setModeOverride(page, "ios", "radius", "radius.md", "10px");
  await page.locator("[data-testid='mode-editor-clear']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='mode-override-item']")).toHaveCount(0);
  await expect(page.locator("[data-testid='css-view']")).not.toHaveValue(/:root\.ios/);
});

test("an invalid mode override shows the error next to the value and keeps the text", async ({ page }) => {
  await openApp(page);
  await setModeOverride(page, "ios", "radius", "radius.sm", "20px");

  const value = page.locator("[data-testid='mode-editor-value']");
  await expect(value).toHaveValue("20px");
  const error = page.locator("[data-testid='mode-editor'] .error");
  await expect(error).toBeVisible();
  await expect(error).toContainText("radius.sm");
  await expect(page.locator("[data-testid='download-css']")).toBeDisabled();
});
