import { z } from "zod";
import { parseHex, toHex } from "./color.js";
import { formatLength, parseLength } from "./length.js";
import { supportedProperties } from "./registry.js";
import {
  COLOR_ROLES,
  ELEVATION_LEVELS,
  FONT_SIZE_STEPS,
  FONT_WEIGHTS,
  OVERRIDABLE_COMPONENTS,
  RADIUS_STEPS,
  SIZE_TOKENS,
  SPACE_STEPS,
  type TokenReference,
} from "./tokens.js";

export const CURRENT_VERSION = 1;

export interface ValidationError {
  path: string;
  message: string;
}

const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const LENGTH_SYNTAX = /^-?(?:0|[0-9]+(?:\.[0-9]+)?(?:px|rem))$/;

/**
 * Accepts 3- or 6-digit hex in any case. Documents are normalized to lowercase
 * 6-digit form before validation (see normalizeInput), so stored values are canonical.
 */
export function hexSchema() {
  return z.string().regex(HEX_PATTERN, {
    error: (issue) => `Expected a 3- or 6-digit hex color, received "${String(issue.input)}"`,
  });
}

export function lengthSchema(options: { positive?: boolean } = {}) {
  return z
    .string()
    .regex(LENGTH_SYNTAX, {
      error: (issue) =>
        `Expected a length in px or rem (unitless zero allowed), received "${String(issue.input)}"`,
      abort: true,
    })
    .superRefine((value, ctx) => {
      const parsed = parseLength(value);
      if (!parsed) {
        return;
      }
      if (parsed.value < 0) {
        ctx.addIssue({ code: "custom", message: `Length must not be negative, received "${value}"` });
        return;
      }
      if (options.positive && parsed.value === 0) {
        ctx.addIssue({ code: "custom", message: `Length must be greater than zero, received "${value}"` });
      }
    });
}

/** Keys whose string values are free text, not colors or lengths. */
const FREE_TEXT_KEYS = new Set(["elevation", "fontFamily", "ref"]);

function normalizeString(value: string): string {
  const trimmed = value.trim();
  if (HEX_PATTERN.test(trimmed)) {
    const rgb = parseHex(trimmed);
    return rgb ? toHex(rgb) : value;
  }
  const length = parseLength(trimmed);
  if (length && length.value >= 0) {
    return formatLength(length);
  }
  return value;
}

/**
 * Rewrites hex colors to lowercase 6-digit form and lengths to their canonical
 * form, so `#38F` and `8.0px` are accepted and stored as `#3388ff` and `8px`.
 */
export function normalizeInput(value: unknown): unknown {
  if (typeof value === "string") {
    return normalizeString(value);
  }
  if (Array.isArray(value) || value === null || typeof value !== "object") {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, child]) => [
      key,
      FREE_TEXT_KEYS.has(key) ? child : normalizeInput(child),
    ]),
  );
}

type Hex = string;
type Len = string;

const optionalColorRoles = (): z.ZodType<Partial<Record<(typeof COLOR_ROLES)[number], Hex>>> =>
  z
    .object(
      Object.fromEntries(COLOR_ROLES.map((role) => [role, hexSchema().optional()])) as Record<
        (typeof COLOR_ROLES)[number],
        z.ZodOptional<z.ZodString>
      >,
    )
    .strict();

export const colorsSchema = z
  .object(
    Object.fromEntries(COLOR_ROLES.map((role) => [role, hexSchema()])) as Record<
      (typeof COLOR_ROLES)[number],
      z.ZodString
    >,
  )
  .strict();

const appSchema = z
  .object({
    background: hexSchema(),
    text: hexSchema(),
  })
  .strict();

const partialAppSchema = z.object({ background: hexSchema().optional(), text: hexSchema().optional() }).strict();

function toPx(length: { value: number; unit: string }): number {
  return length.unit === "rem" ? length.value * 16 : length.value;
}

const radiusShape = {
  none: lengthSchema(),
  sm: lengthSchema(),
  md: lengthSchema(),
  lg: lengthSchema(),
  full: lengthSchema(),
};

function ascendingRadiusCheck(
  radius: Partial<Record<(typeof RADIUS_STEPS)[number], Len>>,
  ctx: z.RefinementCtx,
): void {
  const order = ["none", "sm", "md", "lg", "full"] as const;
  for (let index = 1; index < order.length; index += 1) {
    const previous = order[index - 1]!;
    const current = order[index]!;
    const leftRaw = radius[previous];
    const rightRaw = radius[current];
    if (leftRaw === undefined || rightRaw === undefined) {
      continue;
    }
    const left = parseLength(leftRaw);
    const right = parseLength(rightRaw);
    if (!left || !right) {
      continue;
    }
    if (toPx(left) > toPx(right)) {
      ctx.addIssue({
        code: "custom",
        path: [previous],
        message: `radius.${previous} (${leftRaw}) must not be greater than radius.${current} (${rightRaw})`,
      });
      ctx.addIssue({
        code: "custom",
        path: [current],
        message: `radius.${current} (${rightRaw}) must not be less than radius.${previous} (${leftRaw})`,
      });
    }
  }
}

export type RadiusGroup = Record<(typeof RADIUS_STEPS)[number], Len>;

const radiusSchema: z.ZodType<RadiusGroup> = z.object(radiusShape).strict().superRefine(ascendingRadiusCheck);

const partialRadiusSchema = z
  .object({
    none: lengthSchema().optional(),
    sm: lengthSchema().optional(),
    md: lengthSchema().optional(),
    lg: lengthSchema().optional(),
    full: lengthSchema().optional(),
  })
  .strict()
  .superRefine(ascendingRadiusCheck);

type SpaceMultipliers = Record<(typeof SPACE_STEPS)[number], number>;

function ascendingSpaceCheck(
  multipliers: Partial<Record<(typeof SPACE_STEPS)[number], number>>,
  ctx: z.RefinementCtx,
): void {
  for (let index = 1; index < SPACE_STEPS.length; index += 1) {
    const previous = SPACE_STEPS[index - 1]!;
    const current = SPACE_STEPS[index]!;
    const left = multipliers[previous];
    const right = multipliers[current];
    if (left === undefined || right === undefined) {
      continue;
    }
    if (left >= right) {
      ctx.addIssue({
        code: "custom",
        path: [previous],
        message: `space.steps.${previous} (${left}) must be smaller than space.steps.${current} (${right})`,
      });
      ctx.addIssue({
        code: "custom",
        path: [current],
        message: `space.steps.${current} (${right}) must be larger than space.steps.${previous} (${left})`,
      });
    }
  }
}

const spaceMultipliersSchema: z.ZodType<SpaceMultipliers> = z
  .object(
    Object.fromEntries(SPACE_STEPS.map((step) => [step, z.number().positive()])) as Record<
      (typeof SPACE_STEPS)[number],
      z.ZodNumber
    >,
  )
  .strict()
  .superRefine(ascendingSpaceCheck);

const partialSpaceMultipliersSchema = z
  .object(
    Object.fromEntries(SPACE_STEPS.map((step) => [step, z.number().positive().optional()])) as Record<
      (typeof SPACE_STEPS)[number],
      z.ZodOptional<z.ZodNumber>
    >,
  )
  .strict()
  .superRefine(ascendingSpaceCheck);

export type SpaceGroup = {
  unit: Len;
  steps: SpaceMultipliers;
};

const spaceSchema: z.ZodType<SpaceGroup> = z
  .object({
    unit: lengthSchema({ positive: true }),
    steps: spaceMultipliersSchema,
  })
  .strict();

const partialSpaceSchema = z
  .object({
    unit: lengthSchema({ positive: true }).optional(),
    steps: partialSpaceMultipliersSchema.optional(),
  })
  .strict();

const weightSchema = z
  .number()
  .int()
  .min(100)
  .max(900)
  .refine((value) => value % 100 === 0, "Weight must be a multiple of 100 from 100 to 900");

export type TypographyGroup = {
  fontFamily: string;
  baseSize: Len;
  sizes: Record<(typeof FONT_SIZE_STEPS)[number], Len>;
  weights: Record<(typeof FONT_WEIGHTS)[number], number>;
};

const typographySchema: z.ZodType<TypographyGroup> = z
  .object({
    fontFamily: z.string().min(1),
    baseSize: lengthSchema({ positive: true }),
    sizes: z
      .object(
        Object.fromEntries(
          FONT_SIZE_STEPS.map((step) => [step, lengthSchema({ positive: true })]),
        ) as Record<(typeof FONT_SIZE_STEPS)[number], z.ZodString>,
      )
      .strict(),
    weights: z
      .object(
        Object.fromEntries(FONT_WEIGHTS.map((weight) => [weight, weightSchema])) as Record<
          (typeof FONT_WEIGHTS)[number],
          typeof weightSchema
        >,
      )
      .strict(),
  })
  .strict();

const partialTypographySchema = z
  .object({
    fontFamily: z.string().min(1).optional(),
    baseSize: lengthSchema({ positive: true }).optional(),
    sizes: z
      .object(
        Object.fromEntries(
          FONT_SIZE_STEPS.map((step) => [step, lengthSchema({ positive: true }).optional()]),
        ) as Record<(typeof FONT_SIZE_STEPS)[number], z.ZodOptional<z.ZodString>>,
      )
      .strict()
      .optional(),
    weights: z
      .object(
        Object.fromEntries(
          FONT_WEIGHTS.map((weight) => [weight, weightSchema.optional()]),
        ) as Record<(typeof FONT_WEIGHTS)[number], z.ZodOptional<typeof weightSchema>>,
      )
      .strict()
      .optional(),
  })
  .strict();

export type ElevationGroup = Record<(typeof ELEVATION_LEVELS)[number], string>;

const elevationShape = Object.fromEntries(
  ELEVATION_LEVELS.map((level) => [level, z.string().min(1)]),
) as Record<(typeof ELEVATION_LEVELS)[number], z.ZodString>;

const elevationSchema: z.ZodType<ElevationGroup> = z.object(elevationShape).strict();

const partialElevationSchema = z
  .object(
    Object.fromEntries(
      ELEVATION_LEVELS.map((level) => [level, z.string().min(1).optional()]),
    ) as Record<(typeof ELEVATION_LEVELS)[number], z.ZodOptional<z.ZodString>>,
  )
  .strict();

export type SizeGroup = Record<(typeof SIZE_TOKENS)[number], Len>;

const sizeSchema: z.ZodType<SizeGroup> = z
  .object(
    Object.fromEntries(
      SIZE_TOKENS.map((token) => [token, lengthSchema({ positive: true })]),
    ) as Record<(typeof SIZE_TOKENS)[number], z.ZodString>,
  )
  .strict();

const partialSizeSchema = z
  .object(
    Object.fromEntries(
      SIZE_TOKENS.map((token) => [token, lengthSchema({ positive: true }).optional()]),
    ) as Record<(typeof SIZE_TOKENS)[number], z.ZodOptional<z.ZodString>>,
  )
  .strict();

const fullTypographySizes = z
  .object(
    Object.fromEntries(
      FONT_SIZE_STEPS.map((step) => [step, lengthSchema({ positive: true })]),
    ) as Record<(typeof FONT_SIZE_STEPS)[number], z.ZodString>,
  )
  .strict();

const inputTypographySchema = z
  .object({
    fontFamily: z.string().min(1).optional(),
    baseSize: lengthSchema({ positive: true }).optional(),
    sizes: fullTypographySizes.partial().optional(),
    weights: z
      .object(
        Object.fromEntries(
          FONT_WEIGHTS.map((weight) => [weight, weightSchema.optional()]),
        ) as Record<(typeof FONT_WEIGHTS)[number], z.ZodOptional<typeof weightSchema>>,
      )
      .strict()
      .optional(),
  })
  .strict();

const inputSpaceSchema = z
  .object({
    unit: lengthSchema({ positive: true }).optional(),
    steps: partialSpaceMultipliersSchema.optional(),
  })
  .strict();

const inputColorsSchema = z
  .object(
    Object.fromEntries(COLOR_ROLES.map((role) => [role, hexSchema().optional()])) as Record<
      (typeof COLOR_ROLES)[number],
      z.ZodOptional<z.ZodString>
    >,
  )
  .strict();

const inputElevationSchema = z
  .object(
    Object.fromEntries(
      ELEVATION_LEVELS.map((level) => [level, z.string().min(1).optional()]),
    ) as Record<(typeof ELEVATION_LEVELS)[number], z.ZodOptional<z.ZodString>>,
  )
  .strict();

const inputSizeSchema = z
  .object(
    Object.fromEntries(
      SIZE_TOKENS.map((token) => [token, lengthSchema({ positive: true }).optional()]),
    ) as Record<(typeof SIZE_TOKENS)[number], z.ZodOptional<z.ZodString>>,
  )
  .strict();

const inputRadiusSchema = partialRadiusSchema;

export type ModeOverride = {
  colors?: Partial<Record<(typeof COLOR_ROLES)[number], Hex>>;
  app?: Partial<{ background: Hex; text: Hex }>;
  radius?: Partial<RadiusGroup>;
  space?: { unit?: Len; steps?: Partial<SpaceMultipliers> };
  typography?: {
    fontFamily?: string;
    baseSize?: Len;
    sizes?: Partial<Record<(typeof FONT_SIZE_STEPS)[number], Len>>;
    weights?: Partial<Record<(typeof FONT_WEIGHTS)[number], number>>;
  };
  elevation?: Partial<ElevationGroup>;
  size?: Partial<SizeGroup>;
};

const modeOverrideSchema: z.ZodType<ModeOverride> = z
  .object({
    colors: optionalColorRoles().optional(),
    app: partialAppSchema.optional(),
    radius: partialRadiusSchema.optional(),
    space: partialSpaceSchema.optional(),
    typography: partialTypographySchema.optional(),
    elevation: partialElevationSchema.optional(),
    size: partialSizeSchema.optional(),
  })
  .strict();

export type ModesGroup = { ios?: ModeOverride; md?: ModeOverride };

const modesSchema: z.ZodType<ModesGroup> = z
  .object({
    ios: modeOverrideSchema.optional(),
    md: modeOverrideSchema.optional(),
  })
  .strict();

export type DarkGroup = {
  colors?: Partial<Record<(typeof COLOR_ROLES)[number], Hex>>;
  app?: Partial<{ background: Hex; text: Hex }>;
};

const darkSchema: z.ZodType<DarkGroup> = z
  .object({
    colors: optionalColorRoles().optional(),
    app: partialAppSchema.optional(),
  })
  .strict();

const propertyValueSchema = (property: string): z.ZodType<string | { ref: string }> => {
  const refs = z.object({ ref: z.string().min(1) }).strict();
  if (property === "elevation") {
    return z.union([z.string().min(1), refs]);
  }
  return z.union([lengthSchema(), refs]);
};

export type ComponentsGroup = Partial<
  Record<(typeof OVERRIDABLE_COMPONENTS)[number], Record<string, string | { ref: string }>>
>;

const componentsSchema = z
  .object(
    Object.fromEntries(
      OVERRIDABLE_COMPONENTS.map((component) => {
        const shape = Object.fromEntries(
          supportedProperties(component).map((property) => [
            property,
            propertyValueSchema(property).optional(),
          ]),
        );
        return [component, z.object(shape).strict().optional()];
      }),
    ) as Record<(typeof OVERRIDABLE_COMPONENTS)[number], z.ZodOptional<z.ZodObject>>,
  )
  .strict() as unknown as z.ZodType<ComponentsGroup>;

export type TokenDocument = {
  version: number;
  colors: Record<(typeof COLOR_ROLES)[number], Hex>;
  app: { background: Hex; text: Hex };
  radius: RadiusGroup;
  space: SpaceGroup;
  typography: TypographyGroup;
  elevation: ElevationGroup;
  size: SizeGroup;
  modes: ModesGroup;
  dark: DarkGroup;
  components: ComponentsGroup;
};

export type ModeName = "ios" | "md";

export function referenceFromString(value: string): TokenReference | null {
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

function referenceGroupFor(property: string): string {
  switch (property) {
    case "radius":
      return "radius";
    case "padding":
      return "space";
    case "minHeight":
      return "size";
    default:
      return "elevation";
  }
}

interface DocumentInput {
  version: number;
  colors?: Partial<Record<(typeof COLOR_ROLES)[number], Hex>>;
  app?: Partial<{ background: Hex; text: Hex }>;
  radius?: Partial<RadiusGroup>;
  space?: { unit?: Len; steps?: Partial<SpaceMultipliers> };
  typography?: {
    fontFamily?: string;
    baseSize?: Len;
    sizes?: Partial<Record<(typeof FONT_SIZE_STEPS)[number], Len>>;
    weights?: Partial<Record<(typeof FONT_WEIGHTS)[number], number>>;
  };
  elevation?: Partial<ElevationGroup>;
  size?: Partial<SizeGroup>;
  modes?: ModesGroup;
  dark?: DarkGroup;
  components?: ComponentsGroup;
}

const inputDocumentSchema = z
  .object({
    version: z.number().int().min(1),
    colors: inputColorsSchema.optional(),
    app: partialAppSchema.optional(),
    radius: inputRadiusSchema.optional(),
    space: inputSpaceSchema.optional(),
    typography: inputTypographySchema.optional(),
    elevation: inputElevationSchema.optional(),
    size: inputSizeSchema.optional(),
    modes: modesSchema.optional(),
    dark: darkSchema.optional(),
    components: componentsSchema.optional(),
  })
  .strict();

const mergedDocumentSchema = z
  .object({
    version: z.number().int(),
    colors: colorsSchema,
    app: appSchema,
    radius: radiusSchema,
    space: spaceSchema,
    typography: typographySchema,
    elevation: elevationSchema,
    size: sizeSchema,
    modes: modesSchema,
    dark: darkSchema,
    components: componentsSchema,
  })
  .strict()
  .superRefine((document, ctx) => modeScaleIssues(document as TokenDocument, ctx));

/**
 * A mode override is checked on its own by the mode schema, but the scale a mode actually uses
 * is the base scale with the override on top. This reports overridden steps that break the
 * order of that resolved scale, e.g. `modes.ios.radius.sm: 20px` above a base `radius.md: 8px`.
 */
function modeScaleIssues(document: TokenDocument, ctx: z.RefinementCtx): void {
  for (const mode of ["ios", "md"] as const) {
    const override = document.modes[mode];
    if (!override) {
      continue;
    }
    if (override.radius) {
      const resolved = { ...document.radius, ...override.radius };
      orderIssues({
        ctx,
        order: RADIUS_STEPS,
        values: (step) => {
          const length = parseLength(resolved[step]);
          return length ? toPx(length) : undefined;
        },
        display: (step) => resolved[step],
        overridden: new Set(Object.keys(override.radius)),
        strict: false,
        path: ["modes", mode, "radius"],
        label: (step) => `radius.${step}`,
        mode,
      });
    }
    if (override.space?.steps) {
      const resolved = { ...document.space.steps, ...override.space.steps };
      orderIssues({
        ctx,
        order: SPACE_STEPS,
        values: (step) => resolved[step],
        display: (step) => String(resolved[step]),
        overridden: new Set(Object.keys(override.space.steps)),
        strict: true,
        path: ["modes", mode, "space", "steps"],
        label: (step) => `space.steps.${step}`,
        mode,
      });
    }
  }
}

function orderIssues<Step extends string>(options: {
  ctx: z.RefinementCtx;
  order: readonly Step[];
  values: (step: Step) => number | undefined;
  display: (step: Step) => string;
  overridden: Set<string>;
  strict: boolean;
  path: string[];
  label: (step: Step) => string;
  mode: string;
}): void {
  const { ctx, order, values, display, overridden, strict, path, label, mode } = options;
  for (let index = 1; index < order.length; index += 1) {
    const previous = order[index - 1]!;
    const current = order[index]!;
    const left = values(previous);
    const right = values(current);
    if (left === undefined || right === undefined) {
      continue;
    }
    const broken = strict ? left >= right : left > right;
    if (!broken) {
      continue;
    }
    for (const [step, other] of [
      [previous, current],
      [current, previous],
    ] as const) {
      if (!overridden.has(step)) {
        continue;
      }
      const relation = step === previous ? (strict ? "smaller than" : "at most") : strict ? "larger than" : "at least";
      ctx.addIssue({
        code: "custom",
        path: [...path, step],
        message: `In ${mode} mode ${label(step)} (${display(step)}) must be ${relation} ${label(other)} (${display(other)})`,
      });
    }
  }
}

function componentReferenceIssues(
  components: ComponentsGroup,
  ctx: z.RefinementCtx,
): void {
  for (const [component, overrides] of Object.entries(components)) {
    if (!overrides) {
      continue;
    }
    const allowed = supportedProperties(component);
    for (const [property, value] of Object.entries(overrides)) {
      if (value === undefined) {
        continue;
      }
      if (!allowed.includes(property)) {
        ctx.addIssue({
          code: "custom",
          path: ["components", component, property],
          message: `Component "${component}" does not support the "${property}" override`,
        });
        continue;
      }
      if (typeof value === "string") {
        continue;
      }
      if (value === null || typeof value !== "object" || typeof value.ref !== "string") {
        ctx.addIssue({
          code: "custom",
          path: ["components", component, property],
          message: "Override must be a literal value or a { ref } reference",
        });
        continue;
      }
      const reference = referenceFromString(value.ref);
      if (!reference) {
        ctx.addIssue({
          code: "custom",
          path: ["components", component, property, "ref"],
          message: `Reference "${value.ref}" does not name an existing step`,
        });
        continue;
      }
      const expected = referenceGroupFor(property);
      if (reference.group !== expected) {
        ctx.addIssue({
          code: "custom",
          path: ["components", component, property, "ref"],
          message: `Reference "${value.ref}" must point to a ${expected} step, not ${reference.group}`,
        });
      }
    }
  }
}

function versionIssue(version: number, ctx: z.RefinementCtx): boolean {
  if (version > CURRENT_VERSION) {
    ctx.addIssue({
      code: "custom",
      path: ["version"],
      message: `Document version ${version} is newer than the supported version ${CURRENT_VERSION}`,
    });
    return false;
  }
  return true;
}

export interface DocumentParseOutcome {
  ok: boolean;
  errors: ValidationError[];
  document: TokenDocument | null;
}

export function parseIntoDocument(input: unknown, defaults: TokenDocument): DocumentParseOutcome {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, errors: [{ path: "(root)", message: "Document must be a JSON object" }], document: null };
  }
  const raw = input as Record<string, unknown>;
  if (!("version" in raw)) {
    return {
      ok: false,
      errors: [{ path: "version", message: "Document must have an integer version" }],
      document: null,
    };
  }
  if (typeof raw["version"] !== "number" || !Number.isInteger(raw["version"])) {
    return {
      ok: false,
      errors: [{ path: "version", message: "Document version must be an integer" }],
      document: null,
    };
  }
  const version = raw["version"];
  if (version > CURRENT_VERSION) {
    return {
      ok: false,
      errors: [
        {
          path: "version",
          message: `Document version ${version} is newer than the supported version ${CURRENT_VERSION}`,
        },
      ],
      document: null,
    };
  }
  const normalized = normalizeInput(raw) as Record<string, unknown>;
  const inputParse = inputDocumentSchema.safeParse(normalized);
  const rawComponents = normalized["components"];
  const referenceErrors =
    rawComponents && typeof rawComponents === "object" && !Array.isArray(rawComponents)
      ? collectReferenceErrors(rawComponents as ComponentsGroup)
      : [];
  if (!inputParse.success || referenceErrors.length > 0) {
    // Report every problem found in both passes, not just the first stage that failed.
    const errors = dedupeErrors([
      ...(inputParse.success ? [] : issuesToErrors(inputParse.error.issues)),
      ...referenceErrors,
    ]);
    return { ok: false, errors, document: null };
  }
  const merged = mergeWithDefaults(inputParse.data as DocumentInput, defaults);
  const mergedParse = mergedDocumentSchema.safeParse(merged);
  if (!mergedParse.success) {
    return { ok: false, errors: issuesToErrors(mergedParse.error.issues), document: null };
  }
  return { ok: true, errors: [], document: mergedParse.data as TokenDocument };
}

function collectReferenceErrors(components: ComponentsGroup): ValidationError[] {
  const errors: ValidationError[] = [];
  const addIssue = (issue: { message: string; path?: PropertyKey[] }) => {
    const path = issue.path ?? [];
    errors.push({
      path: path.length === 0 ? "(root)" : path.map(String).join("."),
      message: issue.message,
    });
  };
  componentReferenceIssues(components, { addIssue } as unknown as z.RefinementCtx);
  return errors;
}

function mergeWithDefaults(input: DocumentInput, defaults: TokenDocument): DocumentInput & {
  colors: TokenDocument["colors"];
  app: TokenDocument["app"];
  radius: RadiusGroup;
  space: SpaceGroup;
  typography: TypographyGroup;
  elevation: ElevationGroup;
  size: SizeGroup;
  modes: ModesGroup;
  dark: DarkGroup;
  components: ComponentsGroup;
} {
  return {
    version: input.version,
    colors: { ...defaults.colors, ...input.colors },
    app: { ...defaults.app, ...input.app },
    radius: { ...defaults.radius, ...input.radius } as RadiusGroup,
    space: {
      unit: input.space?.unit ?? defaults.space.unit,
      steps: { ...defaults.space.steps, ...input.space?.steps } as SpaceMultipliers,
    },
    typography: {
      fontFamily: input.typography?.fontFamily ?? defaults.typography.fontFamily,
      baseSize: input.typography?.baseSize ?? defaults.typography.baseSize,
      sizes: { ...defaults.typography.sizes, ...input.typography?.sizes } as TypographyGroup["sizes"],
      weights: {
        ...defaults.typography.weights,
        ...input.typography?.weights,
      } as TypographyGroup["weights"],
    },
    elevation: { ...defaults.elevation, ...input.elevation } as ElevationGroup,
    size: { ...defaults.size, ...input.size } as SizeGroup,
    modes: {
      ...(input.modes?.ios ? { ios: input.modes.ios } : {}),
      ...(input.modes?.md ? { md: input.modes.md } : {}),
    },
    dark: {
      ...(input.dark?.colors ? { colors: input.dark.colors } : {}),
      ...(input.dark?.app ? { app: input.dark.app } : {}),
    },
    components: input.components ?? {},
  };
}

export function issuesToErrors(issues: readonly z.core.$ZodIssue[]): ValidationError[] {
  return dedupeErrors(
    issues.map((issue) => ({
      path: issue.path.length === 0 ? "(root)" : issue.path.map(String).join("."),
      message: issue.message,
    })),
  );
}

function dedupeErrors(errors: ValidationError[]): ValidationError[] {
  const seen = new Set<string>();
  return errors.filter((error) => {
    const key = `${error.path}\u0000${error.message}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function documentSchemaForJsonSchema(): z.ZodType {
  return inputDocumentSchema;
}
