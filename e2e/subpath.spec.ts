import { test, expect } from "@playwright/test";
import { createServer, type Server } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const distDir = join(here, "..", "apps", "playground", "dist");
const BASE = "/ionic-presets/";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

/** Serves the built playground under BASE, as a GitHub Pages project site would. */
function startServer(): Promise<{ server: Server; port: number }> {
  return new Promise((resolve) => {
    const server = createServer((request, response) => {
      const url = new URL(request.url ?? "/", "http://localhost");
      let path = decodeURIComponent(url.pathname);
      if (!path.startsWith(BASE)) {
        response.writeHead(404).end();
        return;
      }
      path = path.slice(BASE.length);
      if (path === "" || path.endsWith("/")) {
        path += "index.html";
      }
      const filePath = join(distDir, normalize(path).replace(/^(\.\.[/\\])+/, ""));
      readFile(filePath)
        .then((data) => {
          response.writeHead(200, { "content-type": MIME[extname(filePath)] ?? "application/octet-stream" });
          response.end(data);
        })
        .catch(() => {
          response.writeHead(404).end();
        });
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({ server, port });
    });
  });
}

test("the built playground works from the /ionic-presets/ sub-path", async ({ page }) => {
  const { server, port } = await startServer();
  try {
    await page.goto(`http://127.0.0.1:${port}${BASE}`);

    const frame = page.frameLocator("[data-testid='preview']");
    await expect(frame.locator("ion-button").first()).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(400);

    await expect(page.locator("[data-testid='color-primary']")).toHaveValue("#0054e9");
    await expect(page.locator("[data-testid='css-view']")).toHaveValue(/--ion-color-primary: #0054e9;/);

    // An overlay opens, which exercises Ionic's assets under the sub-path.
    await frame.locator("[data-testid='open-modal']").click();
    await expect(frame.locator("ion-modal")).toBeVisible({ timeout: 10000 });

    // A share link points at the sub-path.
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.locator("[data-testid='share-link']").click();
    const link = page.locator("[data-testid='share-link-field']");
    await expect(link).not.toHaveValue("");
    const href = await link.inputValue();
    expect(new URL(href).pathname).toBe(BASE);
    expect(href).toContain("#theme=");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
