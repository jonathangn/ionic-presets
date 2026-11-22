import { describe, expect, it } from "vitest";
import { checkRegistry, checkVersion } from "../scripts/check-registry.js";
import { REGISTRY } from "../src/registry.js";

describe("registry check script", () => {
  it("passes on the registry for both Ionic versions", () => {
    const reports = checkRegistry();
    expect(reports.map((report) => report.version)).toEqual(["8", "9"]);
    for (const report of reports) {
      expect(report.checked).toBeGreaterThan(0);
      expect(report.failures).toEqual([]);
    }
  });

  it("covers both versions", () => {
    const nine = checkVersion("9", "ionic9");
    const eight = checkVersion("8", "@ionic/core");
    expect(nine.checked).toBeGreaterThan(0);
    expect(eight.checked).toBeGreaterThan(0);
  });

  it("fails on a deliberately wrong property name", () => {
    const original = REGISTRY[0]!;
    const mutated = {
      ...original,
      targets: ["--not-a-real-property"],
    } as unknown as (typeof REGISTRY)[number];
    const registry = REGISTRY as unknown as (typeof REGISTRY)[number][];
    registry[0] = mutated;
    try {
      const report = checkVersion("9", "ionic9");
      expect(report.failures.length).toBeGreaterThan(0);
      expect(report.failures.join(" ")).toContain("--not-a-real-property");
    } finally {
      registry[0] = original;
    }
  });
});
