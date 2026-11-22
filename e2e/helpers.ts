import { expect, type Page } from "@playwright/test";

export async function openApp(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.localStorage.clear();
  });
  await page.goto("/");
  const frame = page.frameLocator("[data-testid='preview']");
  await expect(frame.locator("ion-button").first()).toBeVisible({ timeout: 20000 });
  await page.waitForTimeout(300);
}

export function preview(page: Page) {
  return page.frameLocator("[data-testid='preview']");
}

export async function setText(page: Page, testId: string, value: string): Promise<void> {
  const input = page.locator(`[data-testid='${testId}']`);
  await input.fill(value);
  await input.dispatchEvent("input");
}

export async function computedRadius(
  page: Page,
  selector: string,
  pseudo: string | null = null,
): Promise<string> {
  const frame = preview(page);
  const locator = frame.locator(selector).first();
  return locator.evaluate((element, part) => {
    void part;
    return getComputedStyle(element).borderRadius;
  }, pseudo);
}

export async function shadowComputed(
  page: Page,
  hostSelector: string,
  partSelector: string,
  property: string,
): Promise<string> {
  const frame = preview(page);
  return frame.locator(hostSelector).first().evaluate(
    (element, args) => {
      const [part, prop] = args as [string, string];
      const target = element.shadowRoot?.querySelector(part) ?? element;
      return getComputedStyle(target).getPropertyValue(prop);
    },
    [partSelector, property] as [string, string],
  );
}

export async function hostVariable(
  page: Page,
  hostSelector: string,
  variable: string,
): Promise<string> {
  const frame = preview(page);
  return frame.locator(hostSelector).first().evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name as string).trim(),
    variable,
  );
}
