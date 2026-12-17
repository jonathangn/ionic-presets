import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = join(here, "..");
const cliPath = join(packageRoot, "dist", "cli.js");

function runCli(args: string[], cwd: string): { status: number; stdout: string; stderr: string } {
  try {
    const stdout = execFileSync(process.execPath, [cliPath, ...args], {
      cwd,
      encoding: "utf8",
    });
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    const failure = error as { status?: number | null; stdout?: string; stderr?: string };
    return {
      status: failure.status ?? 1,
      stdout: failure.stdout ?? "",
      stderr: failure.stderr ?? "",
    };
  }
}

describe("built cli smoke test", () => {
  let workDir: string;

  beforeAll(() => {
    if (!existsSync(cliPath)) {
      throw new Error(`Build the CLI first: ${cliPath} is missing (run pnpm --filter @ionic-presets/cli build).`);
    }
    workDir = mkdtempSync(join(tmpdir(), "ionic-presets-cli-"));
  });

  afterAll(() => {
    if (workDir) {
      rmSync(workDir, { recursive: true, force: true });
    }
  });

  it("runs init then build --out in a temporary folder", () => {
    const init = runCli(["init", "theme.preset.json"], workDir);
    expect(init.status).toBe(0);
    expect(existsSync(join(workDir, "theme.preset.json"))).toBe(true);

    const build = runCli(["build", "theme.preset.json", "--out", "theme.css"], workDir);
    expect(build.status).toBe(0);
    const css = readFileSync(join(workDir, "theme.css"), "utf8");
    expect(css).toContain("--ion-color-primary: #0054e9;");
    expect(css.endsWith("\n")).toBe(true);
  });

  it("prints the version and exits 0", () => {
    const result = runCli(["--version"], workDir);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
