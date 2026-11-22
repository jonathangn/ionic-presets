import type { ModeName, ModeOverride, TokenDocument } from "./schema.js";
import {
  COLOR_ROLES,
  ELEVATION_LEVELS,
  FONT_SIZE_STEPS,
  FONT_WEIGHTS,
  RADIUS_STEPS,
  SIZE_TOKENS,
  SPACE_STEPS,
} from "./tokens.js";

/** Groups a mode override can contain. */
export const MODE_GROUPS = ["colors", "app", "radius", "space", "typography", "elevation", "size"] as const;
export type ModeGroup = (typeof MODE_GROUPS)[number];

/** How a token's value is entered and stored. Multipliers and weights are numbers. */
export type TokenKind = "color" | "length" | "multiplier" | "weight" | "shadow" | "text";

export interface TokenPath {
  /** Dot path inside a document or mode override, such as `space.steps.md`. */
  path: string;
  group: ModeGroup;
  kind: TokenKind;
}

export type TokenValue = string | number;

const paths = (group: ModeGroup, prefix: string, keys: readonly string[], kind: TokenKind): TokenPath[] =>
  keys.map((key) => ({ path: `${prefix}.${key}`, group, kind }));

/** Every token that can be overridden per mode, in display order. */
export const TOKEN_PATHS: readonly TokenPath[] = [
  ...paths("colors", "colors", COLOR_ROLES, "color"),
  ...paths("app", "app", ["background", "text"], "color"),
  ...paths("radius", "radius", RADIUS_STEPS, "length"),
  { path: "space.unit", group: "space", kind: "length" },
  ...paths("space", "space.steps", SPACE_STEPS, "multiplier"),
  { path: "typography.fontFamily", group: "typography", kind: "text" },
  { path: "typography.baseSize", group: "typography", kind: "length" },
  ...paths("typography", "typography.sizes", FONT_SIZE_STEPS, "length"),
  ...paths("typography", "typography.weights", FONT_WEIGHTS, "weight"),
  ...paths("elevation", "elevation", ELEVATION_LEVELS, "shadow"),
  ...paths("size", "size", SIZE_TOKENS, "length"),
];

export function findTokenPath(path: string): TokenPath | undefined {
  return TOKEN_PATHS.find((entry) => entry.path === path);
}

type Tree = Record<string, unknown>;

function readPath(tree: unknown, path: string): unknown {
  let current: unknown = tree;
  for (const key of path.split(".")) {
    if (current === null || typeof current !== "object") {
      return undefined;
    }
    current = (current as Tree)[key];
  }
  return current;
}

/** Reads a token's value from a full document, e.g. `getTokenValue(doc, "space.steps.md")`. */
export function getTokenValue(document: TokenDocument, path: string): TokenValue | undefined {
  const value = readPath(document, path);
  return typeof value === "string" || typeof value === "number" ? value : undefined;
}

/** Reads a mode override value, or `undefined` when the mode does not override that token. */
export function getModeOverride(document: TokenDocument, mode: ModeName, path: string): TokenValue | undefined {
  const value = readPath(document.modes[mode], path);
  return typeof value === "string" || typeof value === "number" ? value : undefined;
}

function withValue(tree: Tree, keys: string[], value: TokenValue): Tree {
  const [head, ...rest] = keys;
  if (head === undefined) {
    return tree;
  }
  if (rest.length === 0) {
    return { ...tree, [head]: value };
  }
  const child = tree[head];
  const childTree = child !== null && typeof child === "object" ? (child as Tree) : {};
  return { ...tree, [head]: withValue(childTree, rest, value) };
}

/** Removes a leaf and any objects left empty above it. */
function withoutValue(tree: Tree, keys: string[]): Tree {
  const [head, ...rest] = keys;
  if (head === undefined || !(head in tree)) {
    return tree;
  }
  const next = { ...tree };
  if (rest.length === 0) {
    delete next[head];
    return next;
  }
  const child = tree[head];
  if (child === null || typeof child !== "object") {
    return tree;
  }
  const pruned = withoutValue(child as Tree, rest);
  if (Object.keys(pruned).length === 0) {
    delete next[head];
  } else {
    next[head] = pruned;
  }
  return next;
}

/**
 * Sets (or with `null`, clears) a mode override and returns a new document. Clearing prunes
 * empty groups and removes the mode when nothing is left. Unknown paths throw.
 */
export function setModeOverride(
  document: TokenDocument,
  mode: ModeName,
  path: string,
  value: TokenValue | null,
): TokenDocument {
  if (!findTokenPath(path)) {
    throw new Error(`"${path}" is not a token that can be overridden per mode`);
  }
  const keys = path.split(".");
  const current = (document.modes[mode] ?? {}) as Tree;
  const next = value === null ? withoutValue(current, keys) : withValue(current, keys, value);
  const modes = { ...document.modes };
  if (Object.keys(next).length === 0) {
    delete modes[mode];
  } else {
    modes[mode] = next as ModeOverride;
  }
  return { ...document, modes };
}

/** Lists a mode's overrides in `TOKEN_PATHS` order. */
export function listModeOverrides(
  document: TokenDocument,
  mode: ModeName,
): { path: string; value: TokenValue }[] {
  return TOKEN_PATHS.flatMap(({ path }) => {
    const value = getModeOverride(document, mode, path);
    return value === undefined ? [] : [{ path, value }];
  });
}
