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

test("inline errors appear next to both out-of-order radius fields and clear when fixed", async ({ page }) => {
  await openApp(page);
  const sm = page.locator("[data-testid='radius-sm']");
  await sm.fill("40px");
  await sm.dispatchEvent("input");
  await page.waitForTimeout(400);

  for (const step of ["sm", "md"]) {
    const fieldError = page.locator(`[data-testid='radius-${step}-field'] .error`);
    await expect(fieldError, step).toBeVisible();
    await expect(fieldError, step).toContainText("radius.");
    await expect(page.locator(`[data-testid='radius-${step}']`)).toHaveAttribute("aria-invalid", "true");
  }
  await expect(sm).toHaveValue("40px");

  await sm.fill("4px");
  await sm.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='radius-editor'] .error")).toHaveCount(0);
  await expect(sm).not.toHaveAttribute("aria-invalid", "true");
});

test("an invalid color shows its error next to the color field", async ({ page }) => {
  await openApp(page);
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("blue");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);

  const fieldError = page.locator("[data-testid='colors-editor'] .error");
  await expect(fieldError).toHaveCount(1);
  await expect(fieldError).toContainText("blue");
  await expect(hex).toHaveValue("blue");

  await hex.fill("#123456");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(fieldError).toHaveCount(0);
  // The update after an invalid color must still reach the preview and the contrast panel.
  const previewPrimary = await page
    .frameLocator("[data-testid='preview']")
    .locator("html")
    .evaluate((element) => getComputedStyle(element).getPropertyValue("--ion-color-primary").trim());
  expect(previewPrimary).toBe("#123456");
});
