import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { REGISTRY, componentTag, type IonicVersion } from "../src/registry.js";

interface DocsStyle {
  name: string;
  annotation?: string;
  mode?: string;
}

interface DocsComponent {
  tag: string;
  encapsulation?: string;
  styles?: DocsStyle[];
  parts?: { name: string }[];
}

interface DocsFile {
  components: DocsComponent[];
}

const require = createRequire(import.meta.url);

export interface VersionReport {
  version: IonicVersion;
  failures: string[];
  checked: number;
}

function resolveDocsPath(packageName: string): string {
  const packageJson = require.resolve(`${packageName}/package.json`);
  return join(dirname(packageJson), "dist/docs.json");
}

function loadDocs(packageName: string): DocsFile {
  return JSON.parse(readFileSync(resolveDocsPath(packageName), "utf8")) as DocsFile;
}

export function checkVersion(version: IonicVersion, packageName: string): VersionReport {
  const docs = loadDocs(packageName);
  const byTag = new Map(docs.components.map((component) => [component.tag, component]));
  const failures: string[] = [];
  let checked = 0;

  for (const entry of REGISTRY) {
    if (entry.versions?.[version] === false) {
      continue;
    }
    const tag = componentTag(entry.component);
    const component = byTag.get(tag);
    if (!component) {
      failures.push(`${tag} is not present in ionic ${version}`);
      continue;
    }
    const properties = new Set(
      (component.styles ?? [])
        .filter((style) => style.annotation === "prop")
        .map((style) => style.name),
    );
    const parts = new Set((component.parts ?? []).map((part) => part.name));

    if (entry.apply === "property") {
      for (const target of entry.targets) {
        checked += 1;
        if (!properties.has(target)) {
          failures.push(`${tag} does not document the custom property ${target} in ionic ${version}`);
        }
      }
      continue;
    }

    if (entry.apply === "part") {
      checked += 1;
      if (!parts.has(entry.part)) {
        failures.push(`${tag} does not expose the part "${entry.part}" in ionic ${version}`);
      }
      continue;
    }

    checked += 1;
  }

  return { version, failures, checked };
}

export function checkRegistry(): VersionReport[] {
  return [
    checkVersion("8", "@ionic/core"),
    checkVersion("9", "ionic9"),
  ];
}

const isMain = process.argv[1] !== undefined && import.meta.url.endsWith(process.argv[1].split("/").pop() ?? "");

if (isMain) {
  const reports = checkRegistry();
  let failed = false;
  for (const report of reports) {
    if (report.failures.length === 0) {
      console.log(`ionic ${report.version}: OK (${report.checked} properties checked)`);
      continue;
    }
    failed = true;
    console.error(`ionic ${report.version}: ${report.failures.length} problem(s)`);
    for (const failure of report.failures) {
      console.error(`  - ${failure}`);
    }
  }
  process.exit(failed ? 1 : 0);
}
