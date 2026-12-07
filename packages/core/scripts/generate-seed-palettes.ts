/**
 * Writes test/fixtures/seed-palettes.json: the golden palettes for two seeds per variant.
 * Run it only for a deliberate change, such as upgrading @material/material-color-utilities,
 * and review the diff.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SEED_VARIANTS, seedPalette, type SeedPalette } from "../src/palettes.js";

export const GOLDEN_SEEDS = ["#0054e9", "#d81b60"];

const here = dirname(fileURLToPath(import.meta.url));
const output: Record<string, Record<string, SeedPalette>> = {};
for (const variant of SEED_VARIANTS) {
  output[variant] = {};
  for (const seed of GOLDEN_SEEDS) {
    const result = seedPalette(seed, { variant });
    if (!result.ok) {
      throw new Error(result.error);
    }
    output[variant][seed] = result.palette;
  }
}
const target = join(here, "..", "test", "fixtures", "seed-palettes.json");
writeFileSync(target, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${target}`);
