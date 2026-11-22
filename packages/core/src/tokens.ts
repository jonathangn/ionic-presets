export type ColorRole =
  | "primary"
  | "secondary"
  | "tertiary"
  | "success"
  | "warning"
  | "danger"
  | "light"
  | "medium"
  | "dark";

export const COLOR_ROLES: readonly ColorRole[] = [
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "danger",
  "light",
  "medium",
  "dark",
];

export const RADIUS_STEPS = ["none", "sm", "md", "lg", "full"] as const;
export type RadiusStep = (typeof RADIUS_STEPS)[number];

export const SPACE_STEPS = ["xs", "sm", "md", "lg", "xl"] as const;
export type SpaceStep = (typeof SPACE_STEPS)[number];

export const ELEVATION_LEVELS = ["0", "1", "2", "3"] as const;
export type ElevationLevel = (typeof ELEVATION_LEVELS)[number];

export const SIZE_TOKENS = ["toolbar", "item", "input", "button"] as const;
export type SizeToken = (typeof SIZE_TOKENS)[number];

export const FONT_SIZE_STEPS = ["xs", "sm", "md", "lg", "xl"] as const;
export type FontSizeStep = (typeof FONT_SIZE_STEPS)[number];

export const FONT_WEIGHTS = ["regular", "medium", "bold"] as const;
export type FontWeightName = (typeof FONT_WEIGHTS)[number];

export const REFERENCE_GROUPS = ["radius", "space", "size", "elevation"] as const;
export type ReferenceGroup = (typeof REFERENCE_GROUPS)[number];

export interface RadiusReference {
  group: "radius";
  step: RadiusStep;
}

export interface SpaceReference {
  group: "space";
  step: SpaceStep;
}

export interface SizeReference {
  group: "size";
  step: SizeToken;
}

export interface ElevationReference {
  group: "elevation";
  step: ElevationLevel;
}

export interface FontSizeReference {
  group: "fontSize";
  step: FontSizeStep;
}

export interface FontWeightReference {
  group: "fontWeight";
  step: FontWeightName;
}

/**
 * fontSize and fontWeight are used by registry entries only; component overrides
 * can reference radius, space, size and elevation steps.
 */
export type TokenReference =
  | RadiusReference
  | SpaceReference
  | SizeReference
  | ElevationReference
  | FontSizeReference
  | FontWeightReference;

export const OVERRIDABLE_COMPONENTS = [
  "button",
  "card",
  "item",
  "input",
  "textarea",
  "select",
  "searchbar",
  "segment-button",
  "toggle",
  "checkbox",
  "radio",
  "chip",
  "toolbar",
  "avatar",
  "modal",
  "popover",
] as const;
export type OverridableComponent = (typeof OVERRIDABLE_COMPONENTS)[number];

export const COMPONENT_PROPERTIES = ["radius", "padding", "minHeight", "elevation"] as const;
export type ComponentProperty = (typeof COMPONENT_PROPERTIES)[number];
