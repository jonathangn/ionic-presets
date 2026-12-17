import { DEFAULT_DOCUMENT } from "./defaults.js";
import type { TokenDocument } from "./schema.js";

/**
 * Recursively makes every property optional. Used by {@link MinimalDocument}, whose
 * groups hold only the leaves that differ from the defaults.
 */
export type DeepPartial<T> = T extends object
  ? { [K in keyof T]?: DeepPartial<T[K]> }
  : T;

/** The version plus the parts of a document that differ from {@link DEFAULT_DOCUMENT}. */
export type MinimalDocument = { version: number } & DeepPartial<Omit<TokenDocument, "version">>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reduces `actual` to the parts that differ from `fallback`. Returns `undefined` when nothing
 * differs, so empty groups drop out. A group with no matching fallback (such as a non-empty
 * `modes`, `dark` or `components`) is kept whole.
 */
function shrink(actual: unknown, fallback: unknown): unknown {
  if (isRecord(actual)) {
    if (!isRecord(fallback)) {
      return Object.keys(actual).length === 0 ? undefined : actual;
    }
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(actual)) {
      const child = shrink(actual[key], fallback[key]);
      if (child !== undefined) {
        out[key] = child;
      }
    }
    return Object.keys(out).length === 0 ? undefined : out;
  }
  return Object.is(actual, fallback) ? undefined : actual;
}

/**
 * Returns the smallest document that, merged with the defaults by `parseDocument`, reproduces
 * `document` exactly. Only values that differ from the defaults are kept; groups that are empty
 * in the defaults (`modes`, `dark`, `components`) are kept whole when present. The default
 * document reduces to `{ version }`.
 */
export function minimalDocument(document: TokenDocument): MinimalDocument {
  const out: Record<string, unknown> = { version: document.version };
  for (const key of Object.keys(document) as (keyof TokenDocument)[]) {
    if (key === "version") {
      continue;
    }
    const child = shrink(document[key], DEFAULT_DOCUMENT[key]);
    if (child !== undefined) {
      out[key] = child;
    }
  }
  return out as MinimalDocument;
}
