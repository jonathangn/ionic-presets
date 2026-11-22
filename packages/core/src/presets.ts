import { DEFAULT_DOCUMENT } from "./defaults.js";
import type { TokenDocument } from "./schema.js";

export interface Preset {
  id: string;
  name: string;
  /** Returns a complete document. Applying a preset replaces the working document. */
  apply: () => TokenDocument;
}

function defaults(): TokenDocument {
  return structuredClone(DEFAULT_DOCUMENT);
}

function withRadius(radius: Partial<TokenDocument["radius"]>): TokenDocument {
  const base = defaults();
  return { ...base, radius: { ...base.radius, ...radius } };
}

export const BUILT_IN_PRESETS: readonly Preset[] = [
  {
    id: "default",
    name: "Default Ionic",
    apply: defaults,
  },
  {
    id: "large-radii",
    name: "Large radii",
    apply: () =>
      withRadius({
        none: "0",
        sm: "8px",
        md: "16px",
        lg: "24px",
        full: "999px",
      }),
  },
  {
    id: "square-corners",
    name: "Square corners",
    apply: () => withRadius({ none: "0", sm: "0", md: "0", lg: "0" }),
  },
  {
    id: "tight-spacing",
    name: "Tight spacing",
    apply: () => {
      const base = defaults();
      return { ...base, space: { unit: "2px", steps: { ...base.space.steps } } };
    },
  },
];

export function presetById(id: string): Preset | undefined {
  return BUILT_IN_PRESETS.find((preset) => preset.id === id);
}

export interface PresetFile {
  version: number;
  name: string;
  document: TokenDocument;
}

export function toPresetFile(document: TokenDocument, name: string): PresetFile {
  return { version: document.version, name, document };
}
