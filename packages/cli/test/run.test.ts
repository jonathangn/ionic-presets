import { describe, expect, it } from "vitest";
import { run } from "../src/run.js";
import { CLI_VERSION } from "../src/version.js";
import { createIo } from "./harness.js";

describe("run: command framework", () => {
  it("prints the version with --version and exits 0", () => {
    const harness = createIo();
    expect(run(["--version"], harness.io)).toBe(0);
    expect(harness.stdout()).toBe(`${CLI_VERSION}\n`);
    expect(harness.stderr()).toBe("");
  });

  it("rejects an unknown command with exit 2 and usage on standard error", () => {
    const harness = createIo();
    expect(run(["compile"], harness.io)).toBe(2);
    expect(harness.stdout()).toBe("");
    expect(harness.stderr()).toContain('unknown command "compile"');
    expect(harness.stderr()).toContain("Usage: ionic-presets");
  });

  it("rejects an unknown option with exit 2 and usage on standard error", () => {
    const harness = createIo();
    expect(run(["build", "in.json", "--nope"], harness.io)).toBe(2);
    expect(harness.stdout()).toBe("");
    expect(harness.stderr()).toContain("Usage: ionic-presets build");
  });

  it("rejects an unknown global option with exit 2", () => {
    const harness = createIo();
    expect(run(["--nope"], harness.io)).toBe(2);
    expect(harness.stderr()).toContain('unknown option "--nope"');
  });

  it("prints subcommand help on standard output and exits 0", () => {
    const harness = createIo();
    expect(run(["build", "--help"], harness.io)).toBe(0);
    expect(harness.stdout()).toContain("Usage: ionic-presets build");
    expect(harness.stdout()).toContain("--dark-mode");
    expect(harness.stderr()).toBe("");
  });

  it("prints global help with --help and exits 0", () => {
    const harness = createIo();
    expect(run(["--help"], harness.io)).toBe(0);
    expect(harness.stdout()).toContain("Commands:");
    expect(harness.stdout()).toContain("validate");
  });

  it("prints usage and exits 2 when no arguments are given", () => {
    const harness = createIo();
    expect(run([], harness.io)).toBe(2);
    expect(harness.stderr()).toContain("Usage: ionic-presets");
  });
});
