export type LengthUnit = "px" | "rem" | "unitless";

export interface Length {
  value: number;
  unit: LengthUnit;
}

const LENGTH_PATTERN = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|rem)?$/;

export function parseLength(input: string): Length | null {
  const text = input.trim();
  if (text === "") {
    return null;
  }
  const match = LENGTH_PATTERN.exec(text);
  if (!match) {
    return null;
  }
  const rawValue = match[1];
  const rawUnit = match[2];
  if (rawValue === undefined) {
    return null;
  }
  const value = Number(rawValue);
  if (!Number.isFinite(value)) {
    return null;
  }
  if (rawUnit === undefined) {
    return value === 0 ? { value: 0, unit: "unitless" } : null;
  }
  return { value, unit: rawUnit as LengthUnit };
}

export function formatLength(length: Length): string {
  if (length.unit === "unitless") {
    return "0";
  }
  const rounded = roundTo(length.value, 4);
  return `${rounded}${length.unit}`;
}

export function normalizeLength(input: string): string | null {
  const parsed = parseLength(input);
  return parsed ? formatLength(parsed) : null;
}

export function isZeroLength(length: Length): boolean {
  return length.value === 0;
}

export function compareLengths(left: Length, right: Length): number {
  return toPixels(left) - toPixels(right);
}

export function toPixels(length: Length, rootFontSizePx = 16): number {
  if (length.unit === "rem") {
    return length.value * rootFontSizePx;
  }
  return length.value;
}

export function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function addLengths(left: Length, right: Length, rootFontSizePx = 16): Length {
  if (left.unit === "unitless" || right.unit === "unitless") {
    const total = toPixels(left, rootFontSizePx) + toPixels(right, rootFontSizePx);
    const unit = left.unit === "unitless" ? right.unit : left.unit;
    if (unit === "unitless") {
      return { value: total, unit: "unitless" };
    }
    return { value: unit === "rem" ? total / rootFontSizePx : total, unit };
  }
  if (left.unit === right.unit) {
    return { value: roundTo(left.value + right.value, 4), unit: left.unit };
  }
  const base = left.unit === "rem" ? left : right;
  const other = left.unit === "rem" ? right : left;
  const otherInBase = base.unit === "rem" ? other.value / rootFontSizePx : other.value * rootFontSizePx;
  return { value: roundTo(base.value + otherInBase, 4), unit: base.unit };
}

export function scaleLength(length: Length, factor: number): Length {
  return { value: roundTo(length.value * factor, 4), unit: length.unit };
}
