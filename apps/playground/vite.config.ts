import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(here, "index.html"),
        preview: resolve(here, "preview.html"),
        fixtures: resolve(here, "fixtures.html"),
      },
    },
  },
  server: {
    port: 5173,
  },
});
