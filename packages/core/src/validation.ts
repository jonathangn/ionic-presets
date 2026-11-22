import { DEFAULT_DOCUMENT } from "./defaults.js";
import {
  CURRENT_VERSION,
  parseIntoDocument,
  type TokenDocument,
  type ValidationError,
} from "./schema.js";

export type ParseResult =
  | { ok: true; document: TokenDocument; migrated: boolean }
  | { ok: false; errors: ValidationError[] };

export interface Migration {
  from: number;
  migrate: (document: Record<string, unknown>) => Record<string, unknown>;
}

export const MIGRATIONS: readonly Migration[] = [];

function applyMigrations(input: Record<string, unknown>): {
  document: Record<string, unknown>;
  migrated: boolean;
} {
  let current = input;
  let migrated = false;
  let version = typeof current["version"] === "number" ? (current["version"] as number) : CURRENT_VERSION;
  while (version < CURRENT_VERSION) {
    const step = MIGRATIONS.find((migration) => migration.from === version);
    if (!step) {
      throw new Error(`No migration registered from version ${version}`);
    }
    current = step.migrate(current);
    version += 1;
    current = { ...current, version };
    migrated = true;
  }
  return { document: current, migrated };
}

export function parseDocument(input: unknown, defaults: TokenDocument = DEFAULT_DOCUMENT): ParseResult {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return {
      ok: false,
      errors: [{ path: "(root)", message: "Document must be a JSON object" }],
    };
  }
  const raw = input as Record<string, unknown>;
  if (!("version" in raw)) {
    return {
      ok: false,
      errors: [{ path: "version", message: "Document must have an integer version" }],
    };
  }
  if (typeof raw["version"] !== "number" || !Number.isInteger(raw["version"])) {
    return {
      ok: false,
      errors: [{ path: "version", message: "Document version must be an integer" }],
    };
  }
  if ((raw["version"] as number) > CURRENT_VERSION) {
    return {
      ok: false,
      errors: [
        {
          path: "version",
          message: `Document version ${raw["version"]} is newer than the supported version ${CURRENT_VERSION}`,
        },
      ],
    };
  }

  let migrated = false;
  let candidate = raw;
  if ((raw["version"] as number) < CURRENT_VERSION) {
    try {
      const result = applyMigrations(raw);
      candidate = result.document;
      migrated = result.migrated;
    } catch (error) {
      return {
        ok: false,
        errors: [
          {
            path: "version",
            message: error instanceof Error ? error.message : "Migration failed",
          },
        ],
      };
    }
  }

  const parsed = parseIntoDocument(candidate, defaults);
  if (!parsed.ok || parsed.document === null) {
    return { ok: false, errors: parsed.errors };
  }
  return { ok: true, document: parsed.document, migrated };
}

/**
 * Validates a document. On success, `document` is the normalized form
 * (canonical hex colors and lengths) that generation should use.
 */
export function validateDocument(
  document: TokenDocument,
): { ok: true; document: TokenDocument } | { ok: false; errors: ValidationError[] } {
  const parsed = parseIntoDocument(document, DEFAULT_DOCUMENT);
  if (!parsed.ok || parsed.document === null) {
    return { ok: false, errors: parsed.errors };
  }
  return { ok: true, document: parsed.document };
}
