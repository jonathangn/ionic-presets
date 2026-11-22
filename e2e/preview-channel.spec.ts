import { test, expect, type Page } from "@playwright/test";
import { openApp, preview, setText } from "./helpers.js";

const primary = (page: Page) =>
  preview(page)
    .locator("html")
    .evaluate((element) => getComputedStyle(element).getPropertyValue("--ion-color-primary").trim());

const HOSTILE_THEME = { type: "theme", css: ":root { --ion-color-primary: #ff00ff; }" };

test.describe("preview message channel", () => {
  test("ignores a theme message sent by another window", async ({ page }) => {
    await openApp(page);
    expect(await primary(page)).toBe("#0054e9");

    // A second same-origin frame posts to the preview. Its realm is the sender, not the playground.
    await page.evaluate((message) => {
      const other = document.createElement("iframe");
      document.body.appendChild(other);
      const target = document.querySelector<HTMLIFrameElement>("[data-testid='preview']")!.contentWindow!;
      const send = new (other.contentWindow as unknown as { Function: FunctionConstructor }).Function(
        "target",
        "message",
        "target.postMessage(message, '*');",
      );
      send(target, message);
    }, HOSTILE_THEME);
    await page.waitForTimeout(400);
    expect(await primary(page)).toBe("#0054e9");

    // Control: the identical message from the embedding playground window is applied, so the
    // check above failed because of the sender, not because the message was malformed.
    await page.evaluate((message) => {
      const target = document.querySelector<HTMLIFrameElement>("[data-testid='preview']")!.contentWindow!;
      target.postMessage(message, window.location.origin);
    }, HOSTILE_THEME);
    await page.waitForTimeout(400);
    expect(await primary(page)).toBe("#ff00ff");
  });

  test("ignores a theme message the preview posts to itself", async ({ page }) => {
    await openApp(page);
    await preview(page)
      .locator("html")
      .evaluate((_, message) => window.postMessage(message, "*"), HOSTILE_THEME);
    await page.waitForTimeout(400);
    expect(await primary(page)).toBe("#0054e9");
  });

  test("still applies themes sent by the playground", async ({ page }) => {
    await openApp(page);
    await setText(page, "color-primary", "#123456");
    await page.waitForTimeout(400);
    expect(await primary(page)).toBe("#123456");
  });
});

test.describe("native-until-edited typography", () => {
  /** Font size and weight of a showcase element with the current theme, then with no theme at all. */
  async function withAndWithoutTheme(page: Page, testId: string) {
    return preview(page)
      .locator(`[data-testid='${testId}']`)
      .evaluate(async (element) => {
        const read = () => {
          const style = getComputedStyle(element);
          return `${style.fontSize} ${style.fontWeight}`;
        };
        const themed = read();
        const theme = document.getElementById("theme")!;
        const saved = theme.textContent;
        theme.textContent = "";
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const native = read();
        theme.textContent = saved;
        return { themed, native };
      });
  }

  for (const mode of ["ios", "md"] as const) {
    test(`keeps Ionic's native title and card text at the defaults in ${mode}`, async ({ page }) => {
      await openApp(page);
      await page.locator(`[data-testid='mode-${mode}']`).click();
      await page.waitForTimeout(400);
      for (const testId of ["title", "card-title", "card-subtitle"]) {
        const { themed, native } = await withAndWithoutTheme(page, testId);
        expect(themed, testId).toBe(native);
      }
    });

    test(`applies a changed size scale to titles in ${mode}`, async ({ page }) => {
      await openApp(page);
      await page.locator(`[data-testid='mode-${mode}']`).click();
      await setText(page, "font-size-lg", "1.5rem");
      await page.waitForTimeout(400);
      for (const testId of ["title", "card-title"]) {
        const { themed } = await withAndWithoutTheme(page, testId);
        expect(themed.split(" ")[0], testId).toBe("24px");
      }
    });
  }
});
