import { test, expect } from "@playwright/test";

test("restores the edited document after a reload", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#0b1f66");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForTimeout(600);
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0b1f66");
});

test("works with storage blocked and says changes will not be saved", async ({ page }) => {
  await page.addInitScript(() => {
    const blocked = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
      removeItem() {
        throw new Error("blocked");
      },
    };
    Object.defineProperty(window, "localStorage", { get: () => blocked });
  });
  await page.goto("/");
  await expect(page.locator("[data-testid='storage-notice']")).toBeVisible();
  await expect(page.locator("[data-testid='storage-notice']")).toContainText("not be saved");
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#123456");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #123456/);
});

test("starts from the defaults when the saved document is corrupt", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("ionic-presets.document.v1", "{not json");
  });
  await page.goto("/");
  await expect(page.locator("[data-testid='storage-notice']")).toContainText("corrupt");
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

test("starts from the defaults when the saved document is invalid", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "ionic-presets.document.v1",
      JSON.stringify({ version: 1, colors: { primary: "blue" } }),
    );
  });
  await page.goto("/");
  await expect(page.locator("[data-testid='storage-notice']")).toContainText("invalid");
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
  await expect(page.locator("[data-testid='invalid-banner']")).toBeHidden();
});
