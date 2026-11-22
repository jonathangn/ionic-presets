import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { DEFAULT_DOCUMENT } from "../src/defaults.js";
import { CURRENT_VERSION, documentSchemaForJsonSchema } from "../src/schema.js";

const here = dirname(fileURLToPath(import.meta.url));
const outputPath = join(here, "..", "schema", "theme-preset.schema.json");

const schema = z.toJSONSchema(documentSchemaForJsonSchema(), {
  target: "draft-2020-12",
  io: "input",
  unrepresentable: "any",
});

const document = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://ionic-presets.local/schema/theme-preset.schema.json",
  title: "Ionic theme preset",
  description: `A theme preset for the Ionic theme playground. Schema version ${CURRENT_VERSION}.`,
  ...schema,
};

writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, "utf8");
console.log(`wrote ${outputPath}`);
console.log(`defaults version ${DEFAULT_DOCUMENT.version}`);
