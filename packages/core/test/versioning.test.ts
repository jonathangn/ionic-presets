import { describe, expect, it } from "vitest";
import { CURRENT_VERSION } from "../src/schema.js";
import { MIGRATIONS, parseDocument, validateDocument, type Migration } from "../src/validation.js";

// MIGRATIONS is readonly for callers; tests register a stub migration temporarily.
const registry = MIGRATIONS as Migration[];
import { DEFAULT_DOCUMENT } from "../src/defaults.js";

describe("schema versioning", () => {
  it("rejects a version newer than the supported one and names both", () => {
    const result = parseDocument({ version: 99 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const message = result.errors.map((error) => error.message).join(" ");
      expect(message).toContain("99");
      expect(message).toContain(String(CURRENT_VERSION));
      expect(result.errors[0]?.path).toBe("version");
    }
  });

  it("rejects a missing version", () => {
    const result = parseDocument({});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.path)).toContain("version");
    }
  });

  it("rejects a non-integer version", () => {
    const result = parseDocument({ version: "1" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.path).toBe("version");
    }
  });

  it("accepts the current version", () => {
    const result = parseDocument({ version: CURRENT_VERSION });
    expect(result.ok).toBe(true);
  });

  it("migrates an older supported version without losing values", () => {
    const migration = {
      from: 0,
      migrate: (document: Record<string, unknown>) => {
        const { legacyPrimary, ...rest } = document;
        return {
          ...rest,
          colors: { ...(rest["colors"] as object), primary: legacyPrimary ?? "#3880ff" },
        };
      },
    };
    registry.push(migration);
    try {
      const result = parseDocument({ version: 0, legacyPrimary: "#123456" });
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.migrated).toBe(true);
        expect(result.document.version).toBe(CURRENT_VERSION);
        expect(result.document.colors.primary).toBe("#123456");
      }
    } finally {
      registry.splice(registry.indexOf(migration), 1);
    }
  });

  it("fails when no migration exists for an older version", () => {
    const result = parseDocument({ version: 0 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]?.message.toLowerCase()).toContain("migration");
    }
  });
});

describe("validateDocument", () => {
  it("accepts the defaults", () => {
    expect(validateDocument(DEFAULT_DOCUMENT).ok).toBe(true);
  });

  it("rejects a document mutated into an invalid state", () => {
    const broken = structuredClone(DEFAULT_DOCUMENT);
    broken.colors.primary = "blue";
    const result = validateDocument(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.map((error) => error.path)).toContain("colors.primary");
    }
  });

  it("rejects a scale that became descending after edits", () => {
    const broken = structuredClone(DEFAULT_DOCUMENT);
    broken.radius.sm = "40px";
    const result = validateDocument(broken);
    expect(result.ok).toBe(false);
  });
});
