import { test, expect, type Page } from "@playwright/test";
import { openApp, preview, setText } from "./helpers.js";

const SEED = "#d81b60";

const swatch = (page: Page, scheme: "light" | "dark", name: string) =>
  page.locator(`[data-testid='seed-swatch-${scheme}-${name}']`);

const previewPrimary = (page: Page) =>
  preview(page)
    .locator("html")
    .evaluate((element) => getComputedStyle(element).getPropertyValue("--ion-color-primary").trim());

async function setSeed(page: Page, value: string): Promise<void> {
  await setText(page, "seed", value);
  await page.waitForTimeout(200);
}

test.describe("seed palette editor", () => {
  test("previews light and dark swatches without changing the document", async ({ page }) => {
    await openApp(page);
    const view = page.locator("[data-testid='css-view']");
    const before = await view.inputValue();

    await setSeed(page, SEED);
    for (const scheme of ["light", "dark"] as const) {
      await expect(page.locator(`[data-testid='seed-swatches-${scheme}'] .swatch`)).toHaveCount(11);
    }
    await expect(swatch(page, "light", "primary")).toHaveAttribute("data-color", SEED);
    await expect(swatch(page, "dark", "background")).toHaveAttribute("data-color", /^#[0-9a-f]{6}$/);

    await page.waitForTimeout(300);
    await expect(view).toHaveValue(before);
    await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
    await expect(page.locator("[data-testid='undo']")).toBeDisabled();
  });

  test("changing the variant changes the preview", async ({ page }) => {
    await openApp(page);
    await setSeed(page, SEED);
    await page.locator("[data-testid='seed-variant']").selectOption("tonal-spot");
    await expect(swatch(page, "light", "primary")).not.toHaveAttribute("data-color", SEED);
  });

  test("apply updates the controls, preview and CSS and keeps other tokens", async ({ page }) => {
    await openApp(page);
    await setText(page, "radius-sm", "6px");
    await page.waitForTimeout(300);

    await setSeed(page, SEED);
    const background = await swatch(page, "light", "background").getAttribute("data-color");
    const secondary = await swatch(page, "light", "secondary").getAttribute("data-color");
    await page.locator("[data-testid='seed-apply']").click();
    await page.waitForTimeout(400);

    await expect(page.locator("[data-testid='color-primary']")).toHaveValue(SEED);
    await expect(page.locator("[data-testid='color-primary-picker']")).toHaveValue(SEED);
    await expect(page.locator("[data-testid='color-secondary']")).toHaveValue(secondary!);
    await expect(page.locator("[data-testid='app-background']")).toHaveValue(background!);
    const view = page.locator("[data-testid='css-view']");
    await expect(view).toHaveValue(new RegExp(`--ion-color-primary: ${SEED};`));
    await expect(view).toHaveValue(new RegExp(`--ion-background-color: ${background};`));
    expect(await previewPrimary(page)).toBe(SEED);

    await expect(page.locator("[data-testid='radius-sm']")).toHaveValue("6px");
    await expect(view).toHaveValue(/--ip-radius-sm: 6px;/);
  });

  test("undo after applying restores the previous colors", async ({ page }) => {
    await openApp(page);
    await setSeed(page, SEED);
    await page.locator("[data-testid='seed-apply']").click();
    await page.waitForTimeout(400);
    await expect(page.locator("[data-testid='color-primary']")).toHaveValue(SEED);

    await page.locator("[data-testid='undo']").click();
    await page.waitForTimeout(400);
    await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
    await expect(page.locator("[data-testid='app-background']")).toHaveValue("#ffffff");
    await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0054e9;/);
    expect(await previewPrimary(page)).toBe("#0054e9");
    await expect(page.locator("[data-testid='undo']")).toBeDisabled();
  });

  test("an invalid seed disables apply and shows the error", async ({ page }) => {
    await openApp(page);
    await setSeed(page, "blue");

    await expect(page.locator("[data-testid='seed-apply']")).toBeDisabled();
    const error = page.locator("[data-testid='seed-field'] .error");
    await expect(error).toBeVisible();
    await expect(error).toContainText("blue");
    await expect(page.locator("[data-testid='seed']")).toHaveAttribute("aria-invalid", "true");

    await setSeed(page, "#38F");
    await expect(page.locator("[data-testid='seed-apply']")).toBeEnabled();
    await expect(error).toHaveCount(0);
    await expect(swatch(page, "light", "primary")).toHaveAttribute("data-color", "#3388ff");
  });

  test("says the dark palette needs a dark strategy when none is chosen", async ({ page }) => {
    await openApp(page);
    const note = page.locator("[data-testid='seed-dark-note']");
    await expect(note).toBeHidden();

    await setSeed(page, SEED);
    await page.locator("[data-testid='seed-apply']").click();
    await page.waitForTimeout(300);
    await expect(note).toBeVisible();
    await expect(note).toContainText("dark mode strategy");

    await page.getByLabel("Dark strategy").selectOption("class");
    await page.waitForTimeout(300);
    await expect(note).toBeHidden();
    const darkPrimary = await swatch(page, "dark", "primary").getAttribute("data-color");
    await expect(page.locator("[data-testid='css-view']")).toHaveValue(
      new RegExp(`--ion-color-primary: ${darkPrimary};`),
    );
  });

  test("does not show the dark note when a dark strategy is already chosen", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Dark strategy").selectOption("system");
    await setSeed(page, SEED);
    await page.locator("[data-testid='seed-apply']").click();
    await page.waitForTimeout(300);
    await expect(page.locator("[data-testid='seed-dark-note']")).toBeHidden();
  });

  test("clearing both dark app fields keeps the generated dark palette", async ({ page }) => {
    await openApp(page);
    await page.getByLabel("Dark strategy").selectOption("class");
    await setSeed(page, SEED);
    await page.locator("[data-testid='seed-apply']").click();
    await page.waitForTimeout(300);

    const darkPrimary = await swatch(page, "dark", "primary").getAttribute("data-color");
    const darkBackground = await swatch(page, "dark", "background").getAttribute("data-color");
    const view = page.locator("[data-testid='css-view']");
    await expect(view).toHaveValue(new RegExp(`--ion-color-primary: ${darkPrimary};`));
    await expect(view).toHaveValue(new RegExp(`--ion-background-color: ${darkBackground};`));

    await setText(page, "dark-background", "");
    await setText(page, "dark-text", "");
    await page.waitForTimeout(300);

    await expect(view).toHaveValue(new RegExp(`--ion-color-primary: ${darkPrimary};`));
    await expect(view).not.toHaveValue(new RegExp(`--ion-background-color: ${darkBackground};`));
  });

  test("hides the dark note after undoing an applied palette", async ({ page }) => {
    await openApp(page);
    await setSeed(page, SEED);
    await page.locator("[data-testid='seed-apply']").click();
    await page.waitForTimeout(300);
    const note = page.locator("[data-testid='seed-dark-note']");
    await expect(note).toBeVisible();

    await page.locator("[data-testid='undo']").click();
    await page.waitForTimeout(400);
    await expect(note).toBeHidden();
  });
});
