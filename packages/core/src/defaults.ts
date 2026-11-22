import type { TokenDocument } from "./schema.js";

export const DEFAULT_DOCUMENT: TokenDocument = {
  version: 1,
  colors: {
    primary: "#0054e9",
    secondary: "#0163aa",
    tertiary: "#6030ff",
    success: "#2dd55b",
    warning: "#ffc409",
    danger: "#c5000f",
    light: "#f4f5f8",
    medium: "#636469",
    dark: "#222428",
  },
  app: {
    background: "#ffffff",
    text: "#000000",
  },
  radius: {
    none: "0",
    sm: "4px",
    md: "8px",
    lg: "16px",
    full: "999px",
  },
  space: {
    unit: "4px",
    steps: {
      xs: 1,
      sm: 2,
      md: 4,
      lg: 6,
      xl: 8,
    },
  },
  typography: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Roboto", sans-serif',
    baseSize: "16px",
    sizes: {
      xs: "0.75rem",
      sm: "0.875rem",
      md: "1rem",
      lg: "1.25rem",
      xl: "1.375rem",
    },
    weights: {
      regular: 400,
      medium: 500,
      bold: 700,
    },
  },
  elevation: {
    "0": "none",
    "1": "0 4px 16px rgba(0, 0, 0, 0.12)",
    "2": "0 8px 24px rgba(0, 0, 0, 0.16)",
    "3": "0 16px 40px rgba(0, 0, 0, 0.2)",
  },
  size: {
    toolbar: "56px",
    item: "48px",
    input: "44px",
    button: "36px",
  },
  modes: {},
  dark: {},
  components: {},
};

export function cloneDocument(document: TokenDocument): TokenDocument {
  return structuredClone(document);
}
