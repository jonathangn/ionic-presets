import {
  Blend,
  Hct,
  SchemeFidelity,
  SchemeTonalSpot,
  SchemeVibrant,
  argbFromHex,
  differenceDegrees,
  hexFromArgb,
  rotationDirection,
  sanitizeDegreesDouble,
  type DynamicScheme,
} from "@material/material-color-utilities";
import { normalizeHex } from "./color.js";
import { DEFAULT_DOCUMENT } from "./defaults.js";
import type { TokenDocument } from "./schema.js";
import type { ColorRole } from "./tokens.js";

/**
 * Seed palettes are built with @material/material-color-utilities, pinned to 0.4.0 so the
 * same seed and variant always give the same colors. Upgrading it is a deliberate change
 * that updates the golden palettes in test/fixtures/seed-palettes.json.
 */
export const SEED_VARIANTS = ["brand", "tonal-spot", "vibrant"] as const;
export type SeedVariant = (typeof SEED_VARIANTS)[number];
export const DEFAULT_SEED_VARIANT: SeedVariant = "brand";

export interface PaletteColors {
  colors: Record<ColorRole, string>;
  app: { background: string; text: string };
}

export interface SeedPalette extends PaletteColors {
  dark: PaletteColors;
}

export type SeedPaletteResult = { ok: true; palette: SeedPalette } | { ok: false; error: string };

export interface SeedPaletteOptions {
  variant?: string;
}

/** Material Design 3 contrast level: 0 is the standard contrast. */
const CONTRAST_LEVEL = 0;

const SCHEMES: Record<SeedVariant, new (source: Hct, isDark: boolean, contrastLevel: number) => DynamicScheme> = {
  brand: SchemeFidelity,
  "tonal-spot": SchemeTonalSpot,
  vibrant: SchemeVibrant,
};

/** Normalizes a 3- or 6-digit hex seed to lowercase 6-digit form, or returns null. */
export function normalizeSeed(seed: string): string | null {
  return normalizeHex(seed);
}

function isSeedVariant(value: string): value is SeedVariant {
  return (SEED_VARIANTS as readonly string[]).includes(value);
}

const hex = (argb: number): string => hexFromArgb(argb).toLowerCase();

/** Status colors keep their hue within this many degrees of Ionic's default. */
export const MAX_STATUS_HUE_SHIFT = 15;

/**
 * `Blend.harmonize`, with one guard: when gamut mapping a high-chroma color (Ionic's amber
 * warning) moves the final hue past the limit, the rotation is reduced until it is within it.
 */
function harmonizeWithin(design: number, source: number): number {
  const harmonized = Blend.harmonize(design, source);
  const designHct = Hct.fromInt(design);
  if (differenceDegrees(Hct.fromInt(harmonized).hue, designHct.hue) <= MAX_STATUS_HUE_SHIFT) {
    return harmonized;
  }
  const sourceHue = Hct.fromInt(source).hue;
  const direction = rotationDirection(designHct.hue, sourceHue);
  let rotation = Math.min(differenceDegrees(designHct.hue, sourceHue) * 0.5, MAX_STATUS_HUE_SHIFT);
  for (;;) {
    rotation = Math.max(0, rotation - 0.25);
    const hue = sanitizeDegreesDouble(designHct.hue + rotation * direction);
    const candidate = Hct.from(hue, designHct.chroma, designHct.tone).toInt();
    if (rotation === 0 || differenceDegrees(Hct.fromInt(candidate).hue, designHct.hue) <= MAX_STATUS_HUE_SHIFT) {
      return candidate;
    }
  }
}

/** The harmonized status color at tone 80, keeping its hue and chroma. */
function darkStatus(lightArgb: number): number {
  const hct = Hct.fromInt(lightArgb);
  return Hct.from(hct.hue, hct.chroma, 80).toInt();
}

function rolesFor(
  scheme: DynamicScheme,
  primary: number,
  success: number,
  warning: number,
  dark: boolean,
): PaletteColors {
  const neutral = scheme.neutralPalette;
  const neutralVariant = scheme.neutralVariantPalette;
  return {
    colors: {
      primary: hex(primary),
      secondary: hex(scheme.secondary),
      tertiary: hex(scheme.tertiary),
      success: hex(success),
      warning: hex(warning),
      danger: hex(scheme.error),
      light: hex(neutral.tone(dark ? 15 : 96)),
      medium: hex(neutralVariant.tone(dark ? 65 : 45)),
      dark: hex(neutral.tone(dark ? 96 : 15)),
    },
    app: {
      background: hex(scheme.surface),
      text: hex(scheme.onSurface),
    },
  };
}

/**
 * Generates the nine theme colors, the app colors and a matching dark palette from one
 * seed color. `brand` (the default) keeps the seed as the light primary color; `tonal-spot`
 * and `vibrant` take every color from the Material Design 3 scheme of the same name.
 */
export function seedPalette(seed: string, options: SeedPaletteOptions = {}): SeedPaletteResult {
  const normalized = normalizeSeed(seed);
  if (!normalized) {
    return { ok: false, error: `Expected a 3- or 6-digit hex color for the seed, received "${seed}"` };
  }
  const variant = options.variant ?? DEFAULT_SEED_VARIANT;
  if (!isSeedVariant(variant)) {
    return {
      ok: false,
      error: `Unknown variant "${variant}"; supported variants are ${SEED_VARIANTS.join(", ")}`,
    };
  }

  const source = argbFromHex(normalized);
  const sourceHct = Hct.fromInt(source);
  const Scheme = SCHEMES[variant];
  const light = new Scheme(sourceHct, false, CONTRAST_LEVEL);
  const dark = new Scheme(sourceHct, true, CONTRAST_LEVEL);

  const success = harmonizeWithin(argbFromHex(DEFAULT_DOCUMENT.colors.success), source);
  const warning = harmonizeWithin(argbFromHex(DEFAULT_DOCUMENT.colors.warning), source);
  const lightPrimary = variant === "brand" ? source : light.primary;

  return {
    ok: true,
    palette: {
      ...rolesFor(light, lightPrimary, success, warning, false),
      dark: rolesFor(dark, dark.primary, darkStatus(success), darkStatus(warning), true),
    },
  };
}

/**
 * Returns a new document whose `colors`, `app`, `dark.colors` and `dark.app` come from the
 * palette. Every other group, including `modes` and `components`, is kept as it was.
 */
export function applySeedPalette(document: TokenDocument, palette: SeedPalette): TokenDocument {
  const next = structuredClone(document);
  next.colors = { ...palette.colors };
  next.app = { ...palette.app };
  next.dark = { ...next.dark, colors: { ...palette.dark.colors }, app: { ...palette.dark.app } };
  return next;
}
