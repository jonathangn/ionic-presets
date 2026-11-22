import { test, expect } from "@playwright/test";
import { openApp, preview, setText } from "./helpers.js";

test.describe("preview", () => {
  test("renders every showcase component and the nine color buttons", async ({ page }) => {
    await openApp(page);
    const frame = preview(page);
    for (const role of ["primary", "secondary", "tertiary", "success", "warning", "danger", "light", "medium", "dark"]) {
      await expect(frame.locator(`ion-button[color='${role}']`)).toHaveCount(1);
    }
    for (const testId of [
      "card",
      "list",
      "item",
      "input-default",
      "input-outline",
      "input-solid",
      "textarea",
      "select",
      "searchbar",
      "segment",
      "toggle",
      "checkbox",
      "radio",
      "chip",
      "toolbar",
      "title",
      "card-title",
      "card-subtitle",
      "tab-bar",
      "avatar",
    ]) {
      await expect(frame.locator(`[data-testid='${testId}']`)).toBeVisible();
    }
    for (const testId of ["open-modal", "open-popover", "open-alert", "open-action-sheet"]) {
      await expect(frame.locator(`[data-testid='${testId}']`)).toBeVisible();
    }
  });

  test("opens a real themed modal", async ({ page }) => {
    await openApp(page);
    const frame = preview(page);
    await frame.locator("[data-testid='open-modal']").click();
    await expect(frame.locator("ion-modal")).toBeVisible({ timeout: 10000 });
    await expect(frame.locator("[data-testid='modal-content']")).toBeVisible();
  });

  test("opens a popover with themed content", async ({ page }) => {
    await openApp(page);
    const frame = preview(page);
    await frame.locator("[data-testid='open-popover']").click();
    await expect(frame.locator("ion-popover")).toBeVisible({ timeout: 10000 });
    await expect(frame.locator("[data-testid='popover-content']")).toBeVisible();
  });

  test("opens an alert and an action sheet", async ({ page }) => {
    await openApp(page);
    const frame = preview(page);
    await frame.locator("[data-testid='open-alert']").click();
    await expect(frame.locator("ion-alert")).toBeVisible({ timeout: 10000 });
    await frame.locator("ion-alert").evaluate(async (element) => {
      await (element as unknown as { dismiss: () => Promise<boolean> }).dismiss();
    });
    await expect(frame.locator("ion-alert")).toHaveCount(0, { timeout: 10000 });
    await frame.locator("[data-testid='open-action-sheet']").click();
    await expect(frame.locator("ion-action-sheet")).toBeVisible({ timeout: 10000 });
  });
});
