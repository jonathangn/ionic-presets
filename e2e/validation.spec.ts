import { test, expect } from "@playwright/test";
import { openApp } from "./helpers.js";

test("a non-ascending radius shows errors and keeps the typed values", async ({ page }) => {
  await openApp(page);
  const sm = page.locator("[data-testid='radius-sm']");
  await sm.fill("40px");
  await sm.dispatchEvent("input");
  await page.waitForTimeout(400);

  await expect(sm).toHaveValue("40px");
  await expect(page.locator("[data-testid='invalid-banner']")).toBeVisible();
  const errors = page.locator("[data-testid='css-error-item']");
  await expect(errors.first()).toContainText("radius.");
  await expect(page.locator("[data-testid='download-css']")).toBeDisabled();
});

test("invalid edits keep the last valid CSS in the view", async ({ page }) => {
  await openApp(page);
  const view = page.locator("[data-testid='css-view']");
  const before = await view.inputValue();
  const sm = page.locator("[data-testid='radius-sm']");
  await sm.fill("99px");
  await sm.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(view).toHaveValue(before);
});

test("a low-contrast pair shows the ratio and does not block export", async ({ page }) => {
  await openApp(page);
  const background = page.locator("[data-testid='app-background']");
  await background.fill("#ffffff");
  await background.dispatchEvent("input");
  const text = page.locator("[data-testid='app-text']");
  await text.fill("#8a8a8a");
  await text.dispatchEvent("input");
  await page.waitForTimeout(400);

  const panel = page.locator("[data-testid='contrast-panel']");
  await expect(panel).toContainText(":1");
  await expect(panel).toContainText("below 4.5:1");
  await expect(page.locator("[data-testid='download-css']")).toBeEnabled();
});

test("undo restores the previous color in controls and preview", async ({ page }) => {
  await openApp(page);
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#0b1f66");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);
  await page.locator("[data-testid='undo']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0054e9/);
  await expect(hex).toHaveValue("#0054e9");
});

test("reset all asks for confirmation and returns to the defaults", async ({ page }) => {
  await openApp(page);
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#0b1f66");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(300);

  let dialogShown = false;
  page.on("dialog", async (dialog) => {
    dialogShown = true;
    await dialog.dismiss();
  });
  await page.locator("[data-testid='reset-all']").click();
  await page.waitForTimeout(300);
  expect(dialogShown).toBe(true);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0b1f66/);

  page.removeAllListeners("dialog");
  page.on("dialog", (dialog) => void dialog.accept());
  await page.locator("[data-testid='reset-all']").click();
  await page.waitForTimeout(500);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0054e9/);
});
