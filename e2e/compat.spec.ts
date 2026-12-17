import { test, expect } from "@playwright/test";
import { generateCss, resolveOptions, BUILT_IN_PRESETS } from "@ionic-presets/core";
import { openApp } from "./helpers.js";

const PRESET_IDS = BUILT_IN_PRESETS.map((preset) => preset.id);

function cssForPreset(id: string): string {
  const preset = BUILT_IN_PRESETS.find((entry) => entry.id === id)!;
  const document = preset.apply();
  const result = generateCss(document, resolveOptions({}));
  if (!result.ok) {
    throw new Error(JSON.stringify(result.errors));
  }
  return result.css;
}

const MEASUREMENTS = [
  { name: "buttonRadius", selector: "#solid", part: ".button-native", property: "border-radius" },
  { name: "buttonColor", selector: "#solid", part: ".button-native", property: "color" },
  { name: "cardRadius", selector: "#card", part: null, property: "border-radius" },
  { name: "chipRadius", selector: "#chip", part: null, property: "border-radius" },
  { name: "avatarRadius", selector: "#avatar", part: null, property: "border-radius" },
  { name: "inputRadius", selector: "#input", part: null, property: "border-radius" },
] as const;

async function measure(
  page: import("@playwright/test").Page,
  selector: string,
  part: string | null,
  property: string,
): Promise<string> {
  return page.evaluate(
    (args) => {
      const [sel, partSel, prop] = args as [string, string | null, string];
      const host = document.querySelector(sel) as HTMLElement | null;
      if (!host) return "missing";
      const target = partSel ? (host.shadowRoot?.querySelector(partSel) as HTMLElement | null) ?? host : host;
      return getComputedStyle(target).getPropertyValue(prop);
    },
    [selector, part, property] as [string, string | null, string],
  );
}

for (const presetId of PRESET_IDS) {
  test(`preset ${presetId} renders identically on Ionic 8 and Ionic 9`, async ({ page }) => {
    const css = cssForPreset(presetId);
    const results: Record<string, Record<string, string>> = {};

    for (const version of ["8", "9"] as const) {
      await page.goto(`/fixtures.html?version=${version}`);
      await page.waitForFunction(() => customElements.get("ion-button") !== undefined);
      await page.evaluate((themeCss) => {
        const theme = document.getElementById("theme");
        if (theme) {
          theme.textContent = themeCss as string;
        }
      }, css);
      await page.waitForTimeout(300);
      results[version] = {};
      for (const measurement of MEASUREMENTS) {
        results[version]![measurement.name] = await measure(
          page,
          measurement.selector,
          measurement.part,
          measurement.property,
        );
      }
    }

    for (const measurement of MEASUREMENTS) {
      expect(
        results["8"]![measurement.name],
        `${measurement.name} should match across versions for ${presetId}`,
      ).toBe(results["9"]![measurement.name]);
    }
    expect(results["8"]!["buttonColor"]).toBe("rgb(255, 255, 255)");
    expect(results["9"]!["cardRadius"]).toMatch(/px$|^0px$/);
  });
}

test("preview and export agree for every dark strategy", async ({ page }) => {
  for (const strategy of ["none", "system", "class", "always"] as const) {
    await openApp(page);
    const darkBackground = page.locator("[data-testid='dark-background']");
    await darkBackground.fill("#000000");
    await darkBackground.dispatchEvent("input");
    await page.waitForTimeout(300);

    const select = page.locator(".export-options select").first();
    await select.selectOption(strategy);
    await page.waitForTimeout(400);
    const view = await page.locator("[data-testid='css-view']").inputValue();

    if (strategy === "none") {
      expect(view).not.toContain("prefers-color-scheme");
    } else if (strategy === "system") {
      expect(view).toContain("@media (prefers-color-scheme: dark)");
    } else if (strategy === "class") {
      expect(view).toContain(".ion-palette-dark {");
    } else {
      expect(view).toContain("/* Dark palette */");
    }
  }
});

test("sends no network requests while editing and exporting", async ({ page, context }) => {
  await openApp(page);
  const requests: string[] = [];
  const bodies: string[] = [];
  const observer = (request: { url(): string; postData(): string | null }) => {
    requests.push(request.url());
    const body = request.postData();
    if (body) bodies.push(body);
  };
  page.on("request", observer);

  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#0b1f66");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-testid='download-css']").click(),
  ]);
  await download.path();
  await page.locator("[data-testid='copy-css']").click().catch(() => undefined);
  await page.waitForTimeout(300);

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.locator("[data-testid='share-link']").click();
  const shareField = page.locator("[data-testid='share-link-field']");
  await expect(shareField).not.toHaveValue("");
  const shareLink = await shareField.inputValue();
  expect(shareLink).toContain("#theme=");
  const recipient = await page.context().newPage();
  const recipientRequests: string[] = [];
  const recipientBodies: string[] = [];
  recipient.on("request", (request: { url(): string; postData(): string | null }) => {
    recipientRequests.push(request.url());
    const body = request.postData();
    if (body) recipientBodies.push(body);
  });
  await recipient.goto(shareLink);
  await expect(recipient.locator("[data-testid='preview']")).toBeVisible();
  await recipient.waitForTimeout(400);
  await recipient.close();

  page.off("request", observer);
  const external = requests.filter((url) => !url.startsWith("blob:") && !url.startsWith("data:"));
  expect(external).toEqual([]);
  // Opening the link may load the page, but the encoded theme must never leave the fragment.
  const fragment = new URL(shareLink).hash.slice("#theme=".length);
  const payload = fragment.slice(fragment.indexOf(".") + 1);
  expect(payload.length).toBeGreaterThan(0);
  const leaked = [...requests, ...recipientRequests, ...bodies, ...recipientBodies].filter((value) =>
    value.includes(payload),
  );
  expect(leaked).toEqual([]);
  void context;
});

test("keeps working when the network is offline after load", async ({ page, context }) => {
  await openApp(page);
  await context.setOffline(true);
  const hex = page.locator("[data-testid='color-primary']");
  await hex.fill("#0b1f66");
  await hex.dispatchEvent("input");
  await page.waitForTimeout(400);
  await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0b1f66/);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("[data-testid='download-css']").click(),
  ]);
  expect(download.suggestedFilename()).toBe("theme.css");
  await context.setOffline(false);
});
