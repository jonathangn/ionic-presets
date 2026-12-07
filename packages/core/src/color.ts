export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const HEX6 = /^#?([0-9a-fA-F]{6})$/;
const HEX3 = /^#?([0-9a-fA-F]{3})$/;

/** A 3- or 6-digit hex color with a leading `#`, in any case. */
export const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Normalizes a 3- or 6-digit hex color to lowercase 6-digit form, or returns null. */
export function normalizeHex(input: string): string | null {
  const trimmed = input.trim();
  if (!HEX_PATTERN.test(trimmed)) {
    return null;
  }
  const rgb = parseHex(trimmed);
  return rgb ? toHex(rgb) : null;
}

export function parseHex(input: string): Rgb | null {
  const text = input.trim();
  const six = HEX6.exec(text);
  if (six && six[1]) {
    const hex = six[1];
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    };
  }
  const three = HEX3.exec(text);
  if (three && three[1]) {
    const hex = three[1];
    const r = hex[0];
    const g = hex[1];
    const b = hex[2];
    if (r === undefined || g === undefined || b === undefined) {
      return null;
    }
    return {
      r: parseInt(r + r, 16),
      g: parseInt(g + g, 16),
      b: parseInt(b + b, 16),
    };
  }
  return null;
}

export function toHex(rgb: Rgb): string {
  const channel = (value: number): string =>
    clampChannel(Math.round(value)).toString(16).padStart(2, "0");
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`;
}

export function toRgbTriplet(rgb: Rgb): string {
  return `${clampChannel(Math.round(rgb.r))},${clampChannel(Math.round(rgb.g))},${clampChannel(Math.round(rgb.b))}`;
}

function clampChannel(value: number): number {
  return Math.min(255, Math.max(0, value));
}

export function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  const t = Math.min(1, Math.max(0, amount));
  return {
    r: from.r + (to.r - from.r) * t,
    g: from.g + (to.g - from.g) * t,
    b: from.b + (to.b - from.b) * t,
  };
}

const BLACK: Rgb = { r: 0, g: 0, b: 0 };
const WHITE: Rgb = { r: 255, g: 255, b: 255 };

export const SHADE_AMOUNT = 0.12;
export const TINT_AMOUNT = 0.1;

export function shade(base: Rgb): Rgb {
  return roundRgb(mix(base, BLACK, SHADE_AMOUNT));
}

export function tint(base: Rgb): Rgb {
  return roundRgb(mix(base, WHITE, TINT_AMOUNT));
}

function roundRgb(rgb: Rgb): Rgb {
  return {
    r: clampChannel(Math.round(rgb.r)),
    g: clampChannel(Math.round(rgb.g)),
    b: clampChannel(Math.round(rgb.b)),
  };
}

function channelToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(rgb: Rgb): number {
  const r = channelToLinear(rgb.r);
  const g = channelToLinear(rgb.g);
  const b = channelToLinear(rgb.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(left: Rgb, right: Rgb): number {
  const l1 = relativeLuminance(left);
  const l2 = relativeLuminance(right);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function contrastColor(base: Rgb): Rgb {
  return contrastRatio(base, BLACK) >= contrastRatio(base, WHITE) ? BLACK : WHITE;
}

export interface ColorFamily {
  base: string;
  rgb: string;
  contrast: string;
  contrastRgb: string;
  shade: string;
  tint: string;
}

export function colorFamily(base: Rgb): ColorFamily {
  const contrast = contrastColor(base);
  return {
    base: toHex(base),
    rgb: toRgbTriplet(base),
    contrast: toHex(contrast),
    contrastRgb: toRgbTriplet(contrast),
    shade: toHex(shade(base)),
    tint: toHex(tint(base)),
  };
}

export const STEP_VALUES: readonly number[] = Array.from(
  { length: 19 },
  (_, index) => (index + 1) * 50,
);

export function stepColor(from: Rgb, to: Rgb, step: number): string {
  return toHex(roundRgb(mix(from, to, step / 1000)));
}

export interface SteppedScale {
  background: string[];
  text: string[];
}

export function steppedScales(background: Rgb, text: Rgb): SteppedScale {
  return {
    background: STEP_VALUES.map((step) => stepColor(background, text, step)),
    text: STEP_VALUES.map((step) => stepColor(text, background, step)),
  };
}
