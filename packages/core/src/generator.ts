import {
  colorFamily,
  contrastColor,
  contrastRatio,
  parseHex,
  steppedScales,
  toHex,
  toRgbTriplet,
} from "./color.js";
import { formatLength, parseLength } from "./length.js";
import {
  REGISTRY,
  isFallback,
  type ComponentEntry,
  type PartEntry,
  type PropertyEntry,
  type SelectorEntry,
} from "./registry.js";
import { DEFAULT_DOCUMENT } from "./defaults.js";
import { validateDocument } from "./validation.js";
import type { ValidationError } from "./schema.js";
import type { ModeName, TokenDocument } from "./schema.js";
import {
  COLOR_ROLES,
  ELEVATION_LEVELS,
  RADIUS_STEPS,
  SIZE_TOKENS,
  SPACE_STEPS,
  type TokenReference,
} from "./tokens.js";

export type DarkModeStrategy = "none" | "system" | "class" | "always";

export interface ExportOptions {
  darkMode?: DarkModeStrategy;
  darkClass?: string;
  legacyStepAliases?: boolean;
}

export interface ResolvedOptions {
  darkMode: DarkModeStrategy;
  darkClass: string;
  legacyStepAliases: boolean;
}

export const DEFAULT_OPTIONS: ResolvedOptions = {
  darkMode: "none",
  darkClass: ".ion-palette-dark",
  legacyStepAliases: false,
};

export const STEP_NAMES: readonly number[] = [
  50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950,
];

export function resolveOptions(options: ExportOptions = {}): ResolvedOptions {
  return {
    darkMode: options.darkMode ?? DEFAULT_OPTIONS.darkMode,
    darkClass: normalizeDarkClass(options.darkClass ?? DEFAULT_OPTIONS.darkClass),
    legacyStepAliases: options.legacyStepAliases ?? DEFAULT_OPTIONS.legacyStepAliases,
  };
}

function normalizeDarkClass(input: string): string {
  const trimmed = input.trim();
  if (trimmed === "") {
    return DEFAULT_OPTIONS.darkClass;
  }
  return trimmed.startsWith(".") ? trimmed : `.${trimmed}`;
}

export interface ResolvedTokens {
  radius: Record<string, string>;
  space: Record<string, string>;
  size: Record<string, string>;
  elevation: Record<string, string>;
  fontFamily: string;
  fontSizeBase: string;
  fontSizes: Record<string, string>;
  fontWeights: Record<string, number>;
}

export function resolveTokens(document: TokenDocument): ResolvedTokens {
  const unit = parseLength(document.space.unit)!;
  const space = Object.fromEntries(
    SPACE_STEPS.map((step) => [
      step,
      formatLength({ value: unit.value * document.space.steps[step], unit: unit.unit }),
    ]),
  );
  return {
    radius: { ...document.radius },
    space,
    size: { ...document.size },
    elevation: { ...document.elevation },
    fontFamily: document.typography.fontFamily,
    fontSizeBase: document.typography.baseSize,
    fontSizes: { ...document.typography.sizes },
    fontWeights: { ...document.typography.weights },
  };
}

export function resolveReference(reference: TokenReference, document: TokenDocument): string {
  const tokens = resolveTokens(document);
  switch (reference.group) {
    case "radius":
      return tokens.radius[reference.step]!;
    case "space":
      return tokens.space[reference.step]!;
    case "size":
      return tokens.size[reference.step]!;
    case "elevation":
      return tokens.elevation[reference.step]!;
    case "fontSize":
      return tokens.fontSizes[reference.step]!;
    case "fontWeight":
      return String(tokens.fontWeights[reference.step]);
  }
}

export function parseReference(value: string): TokenReference | null {
  const [group, step] = value.split(".");
  if (!group || !step) {
    return null;
  }
  if (group === "radius" && (RADIUS_STEPS as readonly string[]).includes(step)) {
    return { group: "radius", step: step as TokenReference["step"] as never };
  }
  if (group === "space" && (SPACE_STEPS as readonly string[]).includes(step)) {
    return { group: "space", step: step as TokenReference["step"] as never };
  }
  if (group === "size" && (SIZE_TOKENS as readonly string[]).includes(step)) {
    return { group: "size", step: step as TokenReference["step"] as never };
  }
  if (group === "elevation" && (ELEVATION_LEVELS as readonly string[]).includes(step)) {
    return { group: "elevation", step: step as TokenReference["step"] as never };
  }
  return null;
}

export function colorContrast(document: TokenDocument, role: string): { contrast: string; ratio: number } {
  const base = parseHex(document.colors[role as (typeof COLOR_ROLES)[number]])!;
  const chosen = contrastColor(base);
  return { contrast: toHex(chosen), ratio: contrastRatio(base, chosen) };
}

export interface GenerateSuccess {
  ok: true;
  css: string;
}

export interface GenerateFailure {
  ok: false;
  errors: ValidationError[];
}

export type GenerateResult = GenerateSuccess | GenerateFailure;

function declaration(property: string, value: string): string {
  return `  ${property}: ${value};`;
}

function rule(selector: string, declarations: string[]): string[] {
  if (declarations.length === 0) {
    return [];
  }
  return [`${selector} {`, ...declarations, "}"];
}

function colorDeclarations(
  document: TokenDocument,
  roles: readonly (typeof COLOR_ROLES)[number][] = COLOR_ROLES,
): string[] {
  const lines: string[] = [];
  for (const role of roles) {
    const family = colorFamily(parseHex(document.colors[role])!);
    lines.push(
      declaration(`--ion-color-${role}`, family.base),
      declaration(`--ion-color-${role}-rgb`, family.rgb),
      declaration(`--ion-color-${role}-contrast`, family.contrast),
      declaration(`--ion-color-${role}-contrast-rgb`, family.contrastRgb),
      declaration(`--ion-color-${role}-shade`, family.shade),
      declaration(`--ion-color-${role}-tint`, family.tint),
    );
  }
  return lines;
}

function appDeclarations(
  app: TokenDocument["app"],
  legacyStepAliases: boolean,
): string[] {
  const background = parseHex(app.background)!;
  const text = parseHex(app.text)!;
  const scales = steppedScales(background, text);
  const lines: string[] = [
    declaration("--ion-background-color", toHex(background)),
    declaration("--ion-background-color-rgb", toRgbTriplet(background)),
    declaration("--ion-text-color", toHex(text)),
    declaration("--ion-text-color-rgb", toRgbTriplet(text)),
  ];
  STEP_NAMES.forEach((step, index) => {
    lines.push(declaration(`--ion-background-color-step-${step}`, scales.background[index]!));
  });
  STEP_NAMES.forEach((step, index) => {
    lines.push(declaration(`--ion-text-color-step-${step}`, scales.text[index]!));
  });
  if (legacyStepAliases) {
    STEP_NAMES.forEach((step, index) => {
      lines.push(declaration(`--ion-color-step-${step}`, scales.background[index]!));
    });
  }
  return lines;
}

function tokenDeclarations(tokens: ResolvedTokens, only?: Set<string>): string[] {
  const lines: string[] = [];
  const want = (name: string): boolean => !only || only.has(name);
  for (const step of RADIUS_STEPS) {
    if (want(`radius.${step}`)) {
      lines.push(declaration(`--ip-radius-${step}`, tokens.radius[step]!));
    }
  }
  for (const step of SPACE_STEPS) {
    if (want(`space.${step}`)) {
      lines.push(declaration(`--ip-space-${step}`, tokens.space[step]!));
    }
  }
  for (const token of SIZE_TOKENS) {
    if (want(`size.${token}`)) {
      lines.push(declaration(`--ip-size-${token}`, tokens.size[token]!));
    }
  }
  for (const level of ELEVATION_LEVELS) {
    if (want(`elevation.${level}`)) {
      lines.push(declaration(`--ip-elevation-${level}`, tokens.elevation[level]!));
    }
  }
  if (want("typography.fontFamily")) {
    lines.push(
      declaration("--ip-font-family", tokens.fontFamily),
      declaration("--ion-font-family", tokens.fontFamily),
    );
  }
  if (want("typography.baseSize")) {
    lines.push(declaration("--ip-font-size-base", tokens.fontSizeBase));
  }
  for (const [step, value] of Object.entries(tokens.fontSizes)) {
    if (want(`typography.sizes.${step}`)) {
      lines.push(declaration(`--ip-font-size-${step}`, value));
    }
  }
  for (const [name, value] of Object.entries(tokens.fontWeights)) {
    if (want(`typography.weights.${name}`)) {
      lines.push(declaration(`--ip-font-weight-${name}`, String(value)));
    }
  }
  return lines;
}

export function applyMode(document: TokenDocument, mode: ModeName): TokenDocument {
  const override = document.modes[mode];
  if (!override) {
    return document;
  }
  return {
    ...document,
    colors: { ...document.colors, ...override.colors },
    app: { ...document.app, ...override.app },
    radius: { ...document.radius, ...override.radius },
    space: {
      unit: override.space?.unit ?? document.space.unit,
      steps: { ...document.space.steps, ...override.space?.steps },
    },
    typography: {
      fontFamily: override.typography?.fontFamily ?? document.typography.fontFamily,
      baseSize: override.typography?.baseSize ?? document.typography.baseSize,
      sizes: { ...document.typography.sizes, ...override.typography?.sizes },
      weights: { ...document.typography.weights, ...override.typography?.weights },
    },
    elevation: { ...document.elevation, ...override.elevation },
    size: { ...document.size, ...override.size },
  };
}

function changedPaths(base: ResolvedTokens, mode: ResolvedTokens): Set<string> {
  const changed = new Set<string>();
  for (const step of RADIUS_STEPS) {
    if (base.radius[step] !== mode.radius[step]) {
      changed.add(`radius.${step}`);
    }
  }
  for (const step of SPACE_STEPS) {
    if (base.space[step] !== mode.space[step]) {
      changed.add(`space.${step}`);
    }
  }
  for (const token of SIZE_TOKENS) {
    if (base.size[token] !== mode.size[token]) {
      changed.add(`size.${token}`);
    }
  }
  for (const level of ELEVATION_LEVELS) {
    if (base.elevation[level] !== mode.elevation[level]) {
      changed.add(`elevation.${level}`);
    }
  }
  if (base.fontFamily !== mode.fontFamily) {
    changed.add("typography.fontFamily");
  }
  if (base.fontSizeBase !== mode.fontSizeBase) {
    changed.add("typography.baseSize");
  }
  for (const step of Object.keys(base.fontSizes)) {
    if (base.fontSizes[step] !== mode.fontSizes[step]) {
      changed.add(`typography.sizes.${step}`);
    }
  }
  for (const name of Object.keys(base.fontWeights)) {
    if (base.fontWeights[name] !== mode.fontWeights[name]) {
      changed.add(`typography.weights.${name}`);
    }
  }
  return changed;
}

interface OverrideMap {
  values: Map<string, string>;
}

function componentOverrides(document: TokenDocument): OverrideMap {
  const values = new Map<string, string>();
  for (const [component, properties] of Object.entries(document.components)) {
    if (!properties) {
      continue;
    }
    for (const [property, value] of Object.entries(properties)) {
      if (value === undefined) {
        continue;
      }
      if (typeof value === "string") {
        values.set(`${component}.${property}`, value);
        continue;
      }
      const reference = parseReference(value.ref);
      if (reference) {
        values.set(`${component}.${property}`, resolveReference(reference, document));
      }
    }
  }
  return { values };
}

function entryValue(entry: ComponentEntry, document: TokenDocument, overrides: OverrideMap): string {
  return overrides.values.get(`${entry.component}.${entry.property}`) ?? resolveReference(entry.token, document);
}

function mappingRules(
  document: TokenDocument,
  overrides: OverrideMap,
  scope = ":root ",
  only?: Set<string>,
): string[] {
  const lines: string[] = [];
  const byComponent = new Map<string, PropertyEntry[]>();
  for (const entry of REGISTRY) {
    if (entry.apply !== "property") {
      continue;
    }
    if (only && !only.has(`${entry.component}.${entry.property}`)) {
      continue;
    }
    const list = byComponent.get(entry.component) ?? [];
    list.push(entry);
    byComponent.set(entry.component, list);
  }
  for (const [component, entries] of byComponent) {
    const selector = `${scope}ion-${component}`;
    const declarations = entries.flatMap((entry) =>
      entry.targets.map((target) => declaration(target, entryValue(entry, document, overrides))),
    );
    lines.push(...rule(selector, declarations));
  }
  return lines;
}

function fallbackRules(
  document: TokenDocument,
  overrides: OverrideMap,
  scope = ":root ",
  only?: Set<string>,
): string[] {
  const bySelector = new Map<string, string[]>();
  for (const entry of REGISTRY) {
    if (!isFallback(entry)) {
      continue;
    }
    if (only && !only.has(`${entry.component}.${entry.property}`)) {
      continue;
    }
    const value = entryValue(entry, document, overrides);
    const selector =
      entry.apply === "part"
        ? `${scope}${(entry as PartEntry).selector}::part(${(entry as PartEntry).part})`
        : `${scope}${(entry as SelectorEntry).selector}`;
    const declarations = bySelector.get(selector) ?? [];
    declarations.push(declaration((entry as SelectorEntry).cssProperty, value));
    bySelector.set(selector, declarations);
  }
  return [...bySelector].flatMap(([selector, declarations]) => rule(selector, declarations));
}

function darkSelectors(
  strategy: DarkModeStrategy,
  darkClass: string,
  modeColorOverrides: boolean,
): {
  wrap: (lines: string[]) => string[];
} {
  const classSelector = `:root${darkClass}`;
  // `:root.ios` / `:root.md` color overrides outrank a bare `:root`, so when they exist the
  // dark palette repeats those selectors to keep winning (it is emitted after them).
  const rootSelector = modeColorOverrides ? ":root,\n:root.ios,\n:root.md" : ":root";
  switch (strategy) {
    case "always":
      return { wrap: (lines) => rule(rootSelector, lines) };
    case "class":
      return { wrap: (lines) => rule(classSelector, lines) };
    case "system":
      return {
        wrap: (lines) => [
          "@media (prefers-color-scheme: dark) {",
          ...rule(rootSelector, lines).flatMap((line) => line.split("\n")).map((line) => `  ${line}`),
          "}",
        ],
      };
    default:
      return { wrap: (lines) => lines };
  }
}

function darkConfig(document: TokenDocument): { colors: Record<string, string>; app: { background?: string; text?: string } } {
  return {
    colors: document.dark.colors ?? {},
    app: document.dark.app ?? {},
  };
}

/** True for an emit-when-changed entry whose token still has its default value. */
function keepsNativeValue(entry: ComponentEntry, document: TokenDocument): boolean {
  return (
    entry.emit === "when-changed" &&
    resolveReference(entry.token, document) === resolveReference(entry.token, DEFAULT_DOCUMENT)
  );
}

function registryFilter(
  overridden: Set<string>,
  kind: "property" | "fallback",
  document: TokenDocument,
): Set<string> {
  const keys = new Set<string>();
  for (const entry of REGISTRY) {
    const key = `${entry.component}.${entry.property}`;
    if (overridden.has(key) || keepsNativeValue(entry, document)) {
      continue;
    }
    if (kind === "property" ? entry.apply === "property" : isFallback(entry)) {
      keys.add(key);
    }
  }
  return keys;
}

export function generateCss(input: TokenDocument, options: ExportOptions = {}): GenerateResult {
  const validation = validateDocument(input);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }
  const document = validation.document;
  const resolved = resolveOptions(options);
  const tokens = resolveTokens(document);
  const overrides = componentOverrides(document);

  const sections: { title: string; body: string[] }[] = [];

  sections.push({ title: "Theme colors", body: rule(":root", colorDeclarations(document)) });

  const appBody = rule(":root", appDeclarations(document.app, resolved.legacyStepAliases));
  sections.push({ title: "App colors and steps", body: appBody });

  sections.push({ title: "Tokens", body: rule(":root", tokenDeclarations(tokens)) });

  const modeSections: string[] = [];
  let modeColorOverrides = false;
  for (const mode of ["ios", "md"] as ModeName[]) {
    const modeDocument = applyMode(document, mode);
    const modeTokens = resolveTokens(modeDocument);
    const changed = changedPaths(tokens, modeTokens);
    const changedRoles = COLOR_ROLES.filter((role) => modeDocument.colors[role] !== document.colors[role]);
    const appChanged =
      modeDocument.app.background !== document.app.background || modeDocument.app.text !== document.app.text;
    if (changed.size === 0 && changedRoles.length === 0 && !appChanged) {
      continue;
    }
    if (changedRoles.length > 0 || appChanged) {
      modeColorOverrides = true;
    }
    const declarations = [
      ...colorDeclarations(modeDocument, changedRoles),
      ...(appChanged ? appDeclarations(modeDocument.app, resolved.legacyStepAliases) : []),
      ...tokenDeclarations(modeTokens, changed),
    ];
    modeSections.push(...rule(`:root.${mode}`, declarations));
    const componentChanged = new Set<string>();
    for (const entry of REGISTRY) {
      const baseValue = resolveReference(entry.token, document);
      const modeValue = resolveReference(entry.token, modeDocument);
      if (baseValue !== modeValue && !overrides.values.has(`${entry.component}.${entry.property}`)) {
        componentChanged.add(`${entry.component}.${entry.property}`);
      }
    }
    if (componentChanged.size > 0) {
      modeSections.push(
        ...mappingRules(modeDocument, overrides, `:root.${mode} `, componentChanged),
        ...fallbackRules(modeDocument, overrides, `:root.${mode} `, componentChanged),
      );
    }
  }
  if (modeSections.length > 0) {
    sections.push({ title: "Mode overrides", body: modeSections });
  }

  if (resolved.darkMode !== "none") {
    const dark = darkConfig(document);
    const darkDocument: TokenDocument = {
      ...document,
      colors: { ...document.colors, ...dark.colors },
      app: { ...document.app, ...dark.app },
    };
    const darkHasColors = Object.keys(dark.colors).length > 0;
    const darkHasApp = Object.keys(dark.app).length > 0;
    if (darkHasColors || darkHasApp) {
      const { wrap } = darkSelectors(resolved.darkMode, resolved.darkClass, modeColorOverrides);
      const declarations: string[] = [];
      if (darkHasColors) {
        const darkRoles = COLOR_ROLES.filter((role) => dark.colors[role] !== undefined);
        declarations.push(...colorDeclarations(darkDocument, darkRoles));
      }
      if (darkHasApp) {
        declarations.push(...appDeclarations(darkDocument.app, resolved.legacyStepAliases));
      }
      sections.push({ title: "Dark palette", body: wrap(declarations) });
    }
  }

  const overridden = new Set(overrides.values.keys());
  const globalMapping = mappingRules(
    document,
    overrides,
    ":root ",
    registryFilter(overridden, "property", document),
  );
  const overrideRules = [
    ...mappingRules(document, overrides, ":root ", overridden),
    ...fallbackRules(document, overrides, ":root ", overridden),
  ];
  const globalFallbacks = fallbackRules(
    document,
    overrides,
    ":root ",
    registryFilter(overridden, "fallback", document),
  );

  if (globalMapping.length > 0) {
    sections.push({ title: "Component mapping", body: globalMapping });
  }
  if (overrideRules.length > 0) {
    sections.push({ title: "Component overrides", body: overrideRules });
  }
  if (globalFallbacks.length > 0) {
    sections.push({ title: "Fallbacks", body: globalFallbacks });
  }

  const parts: string[] = [
    "/**",
    " * Ionic theme generated by ionic-presets.",
    ` * Token schema version: ${document.version}.`,
    " */",
  ];
  for (const section of sections) {
    parts.push("", `/* ${section.title} */`, ...section.body);
  }
  return { ok: true, css: `${parts.join("\n")}\n` };
}
