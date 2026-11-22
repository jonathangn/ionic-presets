import { test, expect } from "@playwright/test";
import { openApp, preview } from "./helpers.js";

test("switches between ios and md", async ({ page }) => {
  await openApp(page);
  const frame = preview(page);
  await page.locator("[data-testid='mode-md']").click();
  await expect(page.locator("[data-testid='mode-md']")).toHaveAttribute("aria-pressed", "true");
  await expect(frame.locator("html")).toHaveClass(/md/);
  await page.locator("[data-testid='mode-ios']").click();
  await expect(frame.locator("html")).toHaveClass(/ios/);
});

test("switches between light and dark", async ({ page }) => {
  await openApp(page);
  const frame = preview(page);
  await page.locator("[data-testid='scheme-dark']").click();
  await expect(frame.locator("html")).toHaveClass(/ion-palette-dark/);
  await page.locator("[data-testid='scheme-light']").click();
  await expect(frame.locator("html")).not.toHaveClass(/ion-palette-dark/);
});

test("changes the preview width and keeps it across edits", async ({ page }) => {
  await openApp(page);
  const previewFrame = page.locator("[data-testid='preview']");
  await expect
    .poll(async () => Math.round((await previewFrame.boundingBox())?.width ?? 0))
    .toBe(390);
  await page.locator("[data-testid='viewport-tablet']").click();
  await expect
    .poll(async () => Math.round((await previewFrame.boundingBox())?.width ?? 0))
    .toBe(834);
  const tabletWidth = (await previewFrame.boundingBox())?.width ?? 0;

  const radius = page.locator("[data-testid='radius-md']");
  await radius.fill("12px");
  await radius.dispatchEvent("input");
  await page.waitForTimeout(300);
  await expect
    .poll(async () => Math.round((await previewFrame.boundingBox())?.width ?? 0))
    .toBe(Math.round(tabletWidth));
});

test("keeps the playground controls unthemed when the primary color changes", async ({ page }) => {
  await openApp(page);
  const button = page.locator("[data-testid='download-css']");
  const before = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, color: style.color, radius: style.borderRadius };
  });
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#0b1f66");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(300);
  const after = await button.evaluate((element) => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, color: style.color, radius: style.borderRadius };
  });
  expect(after).toEqual(before);
  const bodyBackground = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bodyBackground).toBe("rgb(246, 247, 251)");
});
