import { test, expect } from "@playwright/test";
import { hostVariable, openApp, preview, shadowComputed } from "./helpers.js";

async function setHex(page: import("@playwright/test").Page, testId: string, value: string) {
  const input = page.locator(`[data-testid='${testId}']`);
  await input.fill(value);
  await input.dispatchEvent("input");
}

test("editing primary color updates the document and the preview", async ({ page }) => {
  await openApp(page);
  await setHex(page, "color-primary", "#0b1f66");
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0b1f66/);
  const frame = preview(page);
  expect(await shadowComputed(page, "[data-testid='fill-solid']", ".button-native", "background-color")).toBe(
    "rgb(11, 31, 102)",
  );
});

test("editing a radius step updates the document", async ({ page }) => {
  await openApp(page);
  const input = page.locator("[data-testid='radius-md']");
  await input.fill("12px");
  await input.dispatchEvent("input");
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ip-radius-md: 12px/);
});

test("the global radius change reaches preview components", async ({ page }) => {
  await openApp(page);
  const frame = preview(page);
  const cardRadius = async () =>
    frame.locator("[data-testid='card']").evaluate((element) => getComputedStyle(element).borderRadius);

  expect(await cardRadius()).toBe("8px");
  const lg = page.locator("[data-testid='radius-lg']");
  await lg.fill("24px");
  await lg.dispatchEvent("input");
  const input = page.locator("[data-testid='radius-md']");
  await input.fill("20px");
  await input.dispatchEvent("input");
  await page.waitForTimeout(400);
  expect(await cardRadius()).toBe("20px");

  expect(await hostVariable(page, "[data-testid='fill-solid']", "--border-radius")).toBe("4px");
  const sm = page.locator("[data-testid='radius-sm']");
  await sm.fill("0");
  await sm.dispatchEvent("input");
  await page.waitForTimeout(400);
  expect(await hostVariable(page, "[data-testid='fill-solid']", "--border-radius")).toBe("0");
});

test("doubling the space unit doubles item padding", async ({ page }) => {
  await openApp(page);
  const paddingOf = async () =>
    shadowComputed(page, "[data-testid='item']", ".item-native", "padding-left");
  expect(await paddingOf()).toBe("16px");
  const unit = page.locator("[data-testid='space-unit']");
  await unit.fill("8px");
  await unit.dispatchEvent("input");
  await page.waitForTimeout(400);
  expect(await paddingOf()).toBe("32px");
});

test("changes the font family and an elevation in the preview", async ({ page }) => {
  await openApp(page);
  const frame = preview(page);
  const family = page.locator("[data-testid='font-family']");
  await family.fill("Georgia, serif");
  await family.dispatchEvent("input");
  await page.waitForTimeout(400);
  const bodyFamily = await frame
    .locator("body")
    .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(bodyFamily).toContain("Georgia");

  const elevation = page.locator("[data-testid='elevation-1']");
  await elevation.fill("rgb(1, 2, 3) 0px 0px 10px 0px");
  await elevation.dispatchEvent("input");
  await page.waitForTimeout(400);
  const shadow = await frame
    .locator("[data-testid='card']")
    .evaluate((element) => getComputedStyle(element).boxShadow);
  expect(shadow).toContain("rgb(1, 2, 3)");
});

test("component override changes only that component", async ({ page }) => {
  await openApp(page);
  const frame = preview(page);
  await page.locator("[data-testid='override-component']").selectOption("button");
  await page.locator("[data-testid='override-property']").selectOption("radius");
  const value = page.locator("[data-testid='override-value']");
  await value.fill("ref:radius.full");
  await page.locator("[data-testid='set-override']").click();
  await page.waitForTimeout(400);

  expect(await hostVariable(page, "[data-testid='fill-solid']", "--border-radius")).toBe("999px");
  expect(await hostVariable(page, "[data-testid='input-outline']", "--border-radius")).not.toBe("999px");
  await expect(page.locator("[data-testid='marked-button']")).toBeVisible();
});

test("clearing a component override restores the global radius", async ({ page }) => {
  await openApp(page);
  await page.locator("[data-testid='override-component']").selectOption("button");
  await page.locator("[data-testid='override-property']").selectOption("radius");
  await page.locator("[data-testid='override-value']").fill("ref:radius.full");
  await page.locator("[data-testid='set-override']").click();
  await page.waitForTimeout(400);
  await page.locator("[data-testid='clear-override']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='marked-button']")).toHaveCount(0);
  expect(await hostVariable(page, "[data-testid='fill-solid']", "--border-radius")).toBe("4px");
});

test("an iOS-only radius override applies to the ios mode only", async ({ page }) => {
  await openApp(page);
  const frame = preview(page);
  const cardRadius = async () =>
    frame.locator("[data-testid='card']").evaluate((element) => getComputedStyle(element).borderRadius);

  expect(await cardRadius()).toBe("8px");
  const input = page.locator("[data-testid='mode-override-ios']");
  await input.fill("10px");
  await input.dispatchEvent("input");
  await page.waitForTimeout(400);
  expect(await cardRadius()).toBe("10px");

  await page.locator("[data-testid='mode-md']").click();
  await page.waitForTimeout(400);
  expect(await cardRadius()).toBe("8px");
});
