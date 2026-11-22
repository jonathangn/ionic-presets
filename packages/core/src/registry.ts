import type { TokenReference } from "./tokens.js";

export type ApplicationKind = "property" | "selector" | "part";

export type IonicVersion = "8" | "9";

interface EntryBase {
  component: string;
  property: string;
  token: TokenReference;
  versions?: Partial<Record<IonicVersion, boolean>>;
  /** false for global mappings that component overrides cannot target. */
  overridable?: false;
  /**
   * "when-changed": emit the global rule only when the token differs from the default
   * document, so Ionic's native value is kept until the user changes it.
   */
  emit?: "when-changed";
}

export interface PropertyEntry extends EntryBase {
  apply: "property";
  targets: string[];
}

export interface SelectorEntry extends EntryBase {
  apply: "selector";
  selector: string;
  cssProperty: string;
}

export interface PartEntry extends EntryBase {
  apply: "part";
  selector: string;
  part: string;
  cssProperty: string;
}

export type ComponentEntry = PropertyEntry | SelectorEntry | PartEntry;

export function componentTag(component: string): string {
  return component.startsWith("ion-") ? component : `ion-${component}`;
}

export const REGISTRY: readonly ComponentEntry[] = [
  {
    component: "button",
    property: "radius",
    token: { group: "radius", step: "sm" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "button",
    property: "minHeight",
    token: { group: "size", step: "button" },
    apply: "selector",
    selector: "ion-button",
    cssProperty: "min-height",
  },
  {
    component: "card",
    property: "radius",
    token: { group: "radius", step: "md" },
    apply: "selector",
    selector: "ion-card",
    cssProperty: "border-radius",
  },
  {
    component: "card",
    property: "elevation",
    token: { group: "elevation", step: "1" },
    apply: "selector",
    selector: "ion-card",
    cssProperty: "box-shadow",
  },
  {
    component: "item",
    property: "radius",
    token: { group: "radius", step: "none" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "item",
    property: "minHeight",
    token: { group: "size", step: "item" },
    apply: "property",
    targets: ["--min-height"],
  },
  {
    component: "item",
    property: "padding",
    token: { group: "space", step: "md" },
    apply: "property",
    targets: ["--padding-start", "--inner-padding-end"],
  },
  {
    component: "input",
    property: "radius",
    token: { group: "radius", step: "sm" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "input",
    property: "padding",
    token: { group: "space", step: "md" },
    apply: "property",
    targets: ["--padding-start", "--padding-end"],
  },
  {
    component: "input",
    property: "minHeight",
    token: { group: "size", step: "input" },
    apply: "selector",
    selector: "ion-input",
    cssProperty: "min-height",
  },
  {
    component: "textarea",
    property: "radius",
    token: { group: "radius", step: "md" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "select",
    property: "radius",
    token: { group: "radius", step: "md" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "searchbar",
    property: "radius",
    token: { group: "radius", step: "full" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "segment-button",
    property: "radius",
    token: { group: "radius", step: "sm" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "toggle",
    property: "radius",
    token: { group: "radius", step: "full" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "checkbox",
    property: "radius",
    token: { group: "radius", step: "sm" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "radio",
    property: "radius",
    token: { group: "radius", step: "full" },
    apply: "property",
    targets: ["--border-radius", "--inner-border-radius"],
  },
  {
    component: "chip",
    property: "radius",
    token: { group: "radius", step: "full" },
    apply: "selector",
    selector: "ion-chip",
    cssProperty: "border-radius",
  },
  {
    component: "toolbar",
    property: "minHeight",
    token: { group: "size", step: "toolbar" },
    apply: "property",
    targets: ["--min-height"],
  },
  {
    component: "toolbar",
    property: "padding",
    token: { group: "space", step: "md" },
    apply: "property",
    targets: ["--padding-start", "--padding-end"],
  },
  {
    component: "avatar",
    property: "radius",
    token: { group: "radius", step: "full" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "modal",
    property: "radius",
    token: { group: "radius", step: "md" },
    apply: "property",
    targets: ["--border-radius"],
  },
  {
    component: "modal",
    property: "elevation",
    token: { group: "elevation", step: "3" },
    apply: "selector",
    selector: "ion-modal",
    cssProperty: "box-shadow",
  },
  {
    component: "popover",
    property: "radius",
    token: { group: "radius", step: "md" },
    apply: "part",
    selector: "ion-popover",
    part: "content",
    cssProperty: "border-radius",
  },
  {
    component: "popover",
    property: "elevation",
    token: { group: "elevation", step: "2" },
    apply: "property",
    targets: ["--box-shadow"],
  },
  {
    component: "action-sheet",
    property: "elevation",
    token: { group: "elevation", step: "2" },
    apply: "selector",
    selector: "ion-action-sheet",
    cssProperty: "box-shadow",
  },
  // Typography. Defaults match Ionic's md values (title and card title 1.25rem / 500,
  // card subtitle 0.875rem / 500, button weight 500). iOS large and small collapsible
  // titles keep their native sizes.
  {
    component: "title",
    property: "fontSize",
    token: { group: "fontSize", step: "lg" },
    apply: "selector",
    selector: "ion-title:not(.title-large):not(.title-small)",
    cssProperty: "font-size",
    overridable: false,
    emit: "when-changed",
  },
  {
    component: "title",
    property: "fontWeight",
    token: { group: "fontWeight", step: "medium" },
    apply: "selector",
    selector: "ion-title:not(.title-large):not(.title-small)",
    cssProperty: "font-weight",
    overridable: false,
    emit: "when-changed",
  },
  {
    component: "card-title",
    property: "fontSize",
    token: { group: "fontSize", step: "lg" },
    apply: "selector",
    selector: "ion-card-title",
    cssProperty: "font-size",
    overridable: false,
    emit: "when-changed",
  },
  {
    component: "card-title",
    property: "fontWeight",
    token: { group: "fontWeight", step: "medium" },
    apply: "selector",
    selector: "ion-card-title",
    cssProperty: "font-weight",
    overridable: false,
    emit: "when-changed",
  },
  {
    component: "card-subtitle",
    property: "fontSize",
    token: { group: "fontSize", step: "sm" },
    apply: "selector",
    selector: "ion-card-subtitle",
    cssProperty: "font-size",
    overridable: false,
    emit: "when-changed",
  },
  {
    component: "card-subtitle",
    property: "fontWeight",
    token: { group: "fontWeight", step: "medium" },
    apply: "selector",
    selector: "ion-card-subtitle",
    cssProperty: "font-weight",
    overridable: false,
    emit: "when-changed",
  },
  {
    component: "button",
    property: "fontWeight",
    token: { group: "fontWeight", step: "medium" },
    apply: "selector",
    selector: "ion-button",
    cssProperty: "font-weight",
    overridable: false,
    emit: "when-changed",
  },
];

export function registryComponents(): string[] {
  return [...new Set(REGISTRY.map((entry) => entry.component))];
}

export function entriesForComponent(component: string): ComponentEntry[] {
  return REGISTRY.filter((entry) => entry.component === component);
}

export function findEntry(component: string, property: string): ComponentEntry | undefined {
  return REGISTRY.find((entry) => entry.component === component && entry.property === property);
}

export function supportedProperties(component: string): string[] {
  return entriesForComponent(component)
    .filter((entry) => entry.overridable !== false)
    .map((entry) => entry.property);
}

export function isSupportedIn(entry: ComponentEntry, version: IonicVersion): boolean {
  return entry.versions?.[version] ?? true;
}

export function isFallback(entry: ComponentEntry): boolean {
  return entry.apply !== "property";
}
