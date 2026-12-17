import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env["CI"]);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? [["line"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: process.env["BASE_URL"] ?? "http://127.0.0.1:4173",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // CI installs Playwright's bundled Chromium; locally we use the installed Chrome.
        ...(isCI ? {} : { channel: "chrome" }),
        viewport: { width: 1600, height: 1200 },
      },
    },
  ],
  webServer: process.env["BASE_URL"]
    ? undefined
    : {
        // Serve the production build: the dev server's first-run dependency optimization
        // made the earliest tests time out while the preview iframe loaded.
        command:
          "pnpm --filter playground build && pnpm --filter playground preview --port 4173 --strictPort --host 127.0.0.1",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: !process.env["CI"],
        timeout: 120_000,
      },
});
