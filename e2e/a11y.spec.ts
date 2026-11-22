import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { openApp } from "./helpers.js";

test("the playground shell has no serious accessibility violations", async ({ page }) => {
  await openApp(page);
  const results = await new AxeBuilder({ page })
    .exclude("[data-testid='preview']")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
});

test("every control has an accessible name", async ({ page }) => {
  await openApp(page);
  const unnamed = await page.evaluate(() => {
    const controls = Array.from(
      document.querySelectorAll<HTMLElement>("input, select, button, textarea"),
    );
    return controls
      .filter((control) => control.closest("[data-testid='preview']") === null)
      .filter((control) => {
        const id = control.getAttribute("id");
        const labelled = id ? document.querySelector(`label[for='${id}']`) : null;
        const text = (control.textContent ?? "").trim();
        return !labelled && !text && !control.getAttribute("aria-label");
      })
      .map((control) => control.outerHTML.slice(0, 80));
  });
  expect(unnamed).toEqual([]);
});

test("a keyboard user can change the radius with arrow keys", async ({ page }) => {
  await openApp(page);
  const slider = page.locator("[data-testid='space-md']");
  await slider.focus();
  const before = await slider.inputValue();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(400);
  const after = await slider.inputValue();
  expect(Number(after)).toBeGreaterThan(Number(before));
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(
    new RegExp(`--ip-space-md: ${Number(after) * 4}px`),
  );
});

test("focus outlines remain visible", async ({ page }) => {
  await openApp(page);
  const hex = page.locator("[data-testid='color-primary']");
  await hex.focus();
  const outline = await hex.evaluate((element) => {
    const style = getComputedStyle(element);
    return { width: style.outlineWidth, style: style.outlineStyle };
  });
  expect(outline.style).not.toBe("none");
  expect(parseFloat(outline.width)).toBeGreaterThan(0);
});
