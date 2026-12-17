import { test, expect, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { DEFAULT_DOCUMENT, type TokenDocument } from "@ionic-presets/core";
import { encodeShareFragment } from "../apps/playground/src/share.js";
import { openApp } from "./helpers.js";

const SHARE = "[data-testid='share-link']";
const FIELD = "[data-testid='share-link-field']";

async function shareLink(page: Page): Promise<string> {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.locator(SHARE).click();
  await expect(page.locator(FIELD)).not.toHaveValue("");
  return page.locator(FIELD).inputValue();
}

/** Opens the app once with an empty store, without clearing storage on later navigations. */
async function openPersisting(page: Page): Promise<void> {
  await page.goto("/");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.frameLocator("[data-testid='preview']").locator("ion-button").first()).toBeVisible({
    timeout: 20000,
  });
  await page.waitForTimeout(300);
}

/** Loads `url` as a fresh document, so the start-up handler sees the fragment. */
async function loadFresh(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.reload();
  await expect(page.frameLocator("[data-testid='preview']").locator("ion-button").first()).toBeVisible({
    timeout: 20000,
  });
  await page.waitForTimeout(400);
}

test("copies the share link and shows it in the field", async ({ page }) => {
  await openApp(page);
  const link = await shareLink(page);
  expect(link).toContain("#theme=");
  await expect(page.locator("[data-testid='share-link-warning']")).toBeHidden();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toBe(link);
});

test("warns when the share link exceeds 8,000 characters and still copies it", async ({ page }) => {
  await openApp(page);
  const document: TokenDocument = structuredClone(DEFAULT_DOCUMENT);
  document.typography.fontFamily = randomBytes(12000).toString("base64");
  const noise = () => randomBytes(5000).toString("base64");
  document.components = {
    button: { radius: "6px", minHeight: "40px" },
    card: { radius: "12px", elevation: noise() },
    modal: { radius: "16px", elevation: noise() },
    popover: { radius: "16px", elevation: noise() },
  };

  await page.locator("[data-testid='import-file']").setInputFiles({
    name: "large.preset.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ version: 1, name: "Large", document }),
      "utf8",
    ),
  });
  await page.waitForTimeout(600);

  const link = await shareLink(page);
  expect(link.length).toBeGreaterThan(8000);
  await expect(page.locator("[data-testid='share-link-warning']")).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toBe(link);
});

test("clears the share link field when the theme changes", async ({ page }) => {
  await openApp(page);
  await shareLink(page);
  await expect(page.locator(FIELD)).not.toHaveValue("");

  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#123456");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(page.locator(FIELD)).toHaveValue("");
  await expect(page.locator("[data-testid='share-link-warning']")).toBeHidden();

  await shareLink(page);
  await page.getByLabel("Dark strategy").selectOption("class");
  await page.waitForTimeout(400);
  await expect(page.locator(FIELD)).toHaveValue("");
});

test("the share button is disabled for an invalid document", async ({ page }) => {
  await openApp(page);
  await expect(page.locator(SHARE)).toBeEnabled();
  const sm = page.locator("[data-testid='radius-sm']");
  await sm.fill("80px");
  await sm.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(page.locator(SHARE)).toBeDisabled();
});

test("opening a link on a fresh visit loads it and removes the fragment", async ({ page }) => {
  await openApp(page);
  const link = await shareLink(page);

  const recipient = await page.context().newPage();
  await recipient.addInitScript(() => window.localStorage.clear());
  await recipient.goto(link);
  await expect(recipient.frameLocator("[data-testid='preview']").locator("ion-button").first()).toBeVisible({
    timeout: 20000,
  });
  await recipient.waitForTimeout(400);

  expect(new URL(recipient.url()).hash).toBe("");
  // The link was built from the default document, so the primary stays default here.
  await expect(recipient.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
  await recipient.close();
});

test("a share link reproduces the document, options and CSS in a new context", async ({ page }) => {
  await openApp(page);
  const view = page.locator("[data-testid='css-view']");

  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#123456");
  await hex.dispatchEvent("input");
  await page.getByLabel("Dark strategy").selectOption("class");
  const darkClass = page.locator("[data-testid='dark-class']");
  await darkClass.fill("night");
  await darkClass.dispatchEvent("input");
  await page.locator("[data-testid='legacy-aliases']").check();
  await page.waitForTimeout(500);

  const expectedCss = await view.inputValue();
  const link = await shareLink(page);

  const recipient = await page.context().newPage();
  await recipient.addInitScript(() => window.localStorage.clear());
  await recipient.goto(link);
  await expect(recipient.frameLocator("[data-testid='preview']").locator("ion-button").first()).toBeVisible({
    timeout: 20000,
  });
  await recipient.waitForTimeout(500);

  await expect(recipient.locator("[data-testid='css-view']")).toHaveValue(expectedCss);
  await expect(recipient.locator("[data-testid='color-primary']")).toHaveValue("#123456");
  await expect(recipient.getByLabel("Dark strategy")).toHaveValue("class");
  await recipient.close();
});

test("a corrupted fragment leaves the local theme alone and reports it", async ({ page }) => {
  await openApp(page);
  await loadFresh(page, "/#theme=1.not-base64!!");
  await expect(page.locator("[data-testid='import-errors']")).toBeVisible();
  await expect(page.locator("[data-testid='import-errors']")).toContainText("could not be read");
  expect(new URL(page.url()).hash).toBe("");
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

test("a newer-version fragment is reported and not applied", async ({ page }) => {
  await openApp(page);
  await loadFresh(page, "/#theme=2.abc");
  await expect(page.locator("[data-testid='import-errors']")).toContainText("newer version");
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

test("an invalid document inside a link lists its errors and changes nothing", async ({ page }) => {
  await openApp(page);
  // Encode an invalid document with the same codec the playground uses.
  const invalid = { ...DEFAULT_DOCUMENT, colors: { ...DEFAULT_DOCUMENT.colors, primary: "blue" } };
  const fragment = await encodeShareFragment(invalid as never);
  await loadFresh(page, `/#theme=${fragment}`);
  const errors = page.locator("[data-testid='import-errors']");
  await expect(errors).toBeVisible();
  await expect(errors).toContainText("colors.primary");
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
});

test("declining the prompt keeps local work", async ({ page }) => {
  await openPersisting(page);
  const link = await shareLink(page);

  // Make local changes, then open a different share link and decline.
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#abcdef");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(300);

  page.once("dialog", (dialog) => void dialog.dismiss());
  await loadFresh(page, link);
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#abcdef");
});

test("undo after opening a share link restores the previous theme and options", async ({ page }) => {
  await openPersisting(page);
  const sharedHex = page.locator("[data-testid='color-primary']");
  await sharedHex.fill("#d81b60");
  await sharedHex.dispatchEvent("input");
  await page.getByLabel("Dark strategy").selectOption("class");
  await page.waitForTimeout(300);
  const link = await shareLink(page);

  // Reset locally and choose a different strategy, then accept the link when it loads.
  page.once("dialog", (dialog) => void dialog.accept());
  await page.locator("[data-testid='reset-all']").click();
  await page.waitForTimeout(400);
  await page.getByLabel("Dark strategy").selectOption("system");
  await page.waitForTimeout(300);
  page.once("dialog", (dialog) => void dialog.accept());
  await loadFresh(page, link);
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#d81b60");
  await expect(page.getByLabel("Dark strategy")).toHaveValue("class");

  await page.locator("[data-testid='undo']").click();
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
  await expect(page.getByLabel("Dark strategy")).toHaveValue("system");
});
