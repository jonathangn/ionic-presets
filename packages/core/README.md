# @ionic-presets/core

Framework-agnostic core for the Ionic theme playground: the token document model, defaults,
color math, the component registry and the CSS generator. It has no DOM or browser APIs, so a
CLI or a build-time tool can reuse it.

```ts
import { DEFAULT_DOCUMENT, generateCss, parseDocument } from "@ionic-presets/core";

const parsed = parseDocument({ version: 1, colors: { primary: "#0b1f66" } });
if (parsed.ok) {
  const result = generateCss(parsed.document, { darkMode: "class" });
  if (result.ok) {
    console.log(result.css);
  }
}
```

`parseDocument` returns `{ ok: true, document, migrated }` or `{ ok: false, errors }`.
`generateCss` returns `{ ok: true, css }` or `{ ok: false, errors }`; it never emits CSS from an
invalid document.

## Token document

A token document is a JSON object with a `version` and these optional groups. Omitted groups
take their default values, and unknown top-level keys are rejected.

### `colors`

A base hex color for each of the nine Ionic theme colors. 3- and 6-digit hex in any case is
accepted and stored as lowercase 6-digit hex, so `#38F` becomes `#3388ff`.

```json
{ "colors": { "primary": "#0054e9", "warning": "#ffc409" } }
```

The generator derives `-rgb`, `-contrast`, `-contrast-rgb`, `-shade` (12% toward black) and
`-tint` (10% toward white) for each color, matching Ionic's own color generator.

### `app`

`background` and `text` seed `--ion-background-color`, `--ion-text-color` and the 19-step
background and text scales.

```json
{ "app": { "background": "#ffffff", "text": "#000000" } }
```

### `radius`

Named steps `none`, `sm`, `md`, `lg` and `full`. Values are lengths (`px` or `rem`, or unitless
`0`), and `none ≤ sm ≤ md ≤ lg ≤ full` must hold. `full` is the pill step; its default of `999px`
fully rounds any component. Lengths are stored in canonical form, so `8.0px` becomes `8px` and
`.5rem` becomes `0.5rem`.

```json
{ "radius": { "none": "0", "sm": "4px", "md": "8px", "lg": "16px", "full": "999px" } }
```

### `space`

A `unit` base length and ascending positive `steps` multipliers for `xs` through `xl`. Each
step's length is `unit × multiplier`.

```json
{ "space": { "unit": "4px", "steps": { "xs": 1, "sm": 2, "md": 4, "lg": 6, "xl": 8 } } }
```

### `typography`

`fontFamily`, `baseSize`, a `sizes` scale for `xs` to `xl`, and integer `weights` for `regular`,
`medium` and `bold` (100–900, multiples of 100).

`fontFamily` sets `--ion-font-family`. The scale and weights drive these components, but only
for tokens whose value differs from the default document ("native until edited"), so at the
defaults Ionic's own text sizes and weights apply in both modes:

| Component | Size | Weight |
| --- | --- | --- |
| `ion-title` (except iOS large and small collapsible titles) | `sizes.lg` | `weights.medium` |
| `ion-card-title` | `sizes.lg` | `weights.medium` |
| `ion-card-subtitle` | `sizes.sm` | `weights.medium` |
| `ion-button` | (native) | `weights.medium` |

Changing `sizes.lg` to `1.5rem`, for example, emits font-size rules for titles and card titles and
nothing else; setting it back to its default (`1.25rem`) removes them again. Once emitted, a value
applies in both modes, replacing Ionic's per-mode sizes. A change made only under
`modes.ios.typography` or `modes.md.typography` is emitted for that mode only.

Entries with this behavior are marked `emit: "when-changed"` in `src/registry.ts`.

### `elevation`

Shadow values for the levels `0` to `3`. Any CSS box-shadow value is accepted.

### `size`

Positive minimum heights for `toolbar`, `item`, `input` and `button`.

### `modes`

`ios` and `md` sub-documents that override tokens for one platform mode only. Override keys must
exist in the base document.

```json
{ "modes": { "ios": { "radius": { "md": "10px" }, "colors": { "primary": "#007aff" } } } }
```

Every group can be overridden per mode, including `colors` and `app`. A color override emits the
whole color family (`-rgb`, `-contrast`, `-shade`, `-tint`), and an `app` override emits the
stepped scales too.

### `dark`

`colors` and `app` overrides used for the dark palette.

```json
{ "dark": { "app": { "background": "#000000", "text": "#ffffff" } } }
```

### `components`

Overrides for the supported components and their supported properties. A value is a literal
length or color, or a `{ "ref": "group.step" }` reference to a radius, space, size or elevation
step.

```json
{ "components": { "button": { "radius": { "ref": "radius.full" } } } }
```

Supported components and properties come from the component registry in `src/registry.ts`: each
entry names a component, a property, the token it defaults to, and whether it is applied as a
custom property, a selector rule or a `::part()` rule.

## Versioning

Every document carries an integer `version`. A document newer than the supported version is
rejected with a message naming both versions. An older supported version is migrated through the
registered migrations before validation. Bump `CURRENT_VERSION` and add a migration when the
document shape changes.

## Published JSON Schema

`schema/theme-preset.schema.json` is generated from the Zod schema with `pnpm schema:generate` so
editors can autocomplete and validate preset files. It is generated from `src/schema.ts`; do not
edit it by hand.

## Output format

`generateCss` emits plain CSS with no `@import`, in a stable order, so the same document and
options always produce byte-identical output.

```
/**
 * Ionic theme generated by ionic-presets.
 * Token schema version: 1.
 */

/* Theme colors */
:root {
  --ion-color-primary: #0054e9;
  --ion-color-primary-rgb: 0,84,233;
  ...
}

/* App colors and steps */
:root {
  --ion-background-color: #ffffff;
  ...
  --ion-background-color-step-50: #f2f2f2;
  ...
}

/* Tokens */
:root {
  --ip-radius-none: 0;
  --ip-radius-sm: 4px;
  --ip-radius-md: 8px;
  ...
}

/* Component mapping */
ion-button {
  --border-radius: 4px;
}
...

/* Fallbacks */
ion-popover::part(content) {
  border-radius: 8px;
}
```

Sections appear in the order colors, app and steps, tokens, mode overrides, dark, component
mapping, component overrides and fallbacks. Empty sections are omitted.

- **Colors** and **app and steps** are the Ionic color and app variables, including
  `--ion-background-color-step-50` through `-950` and the matching text steps.
- **Tokens** exposes each resolved radius, space, typography, elevation and size token as
  `--ip-*` custom properties so projects can reuse them.
- **Component mapping** applies tokens to each component's own custom properties where Ionic
  exposes them.
- **Mode overrides** appear only for tokens and colors that differ between `ios` and `md`, under
  `:root.ios` and `:root.md`. When nothing differs, the section is omitted.
- **Dark** appears only when the document has dark overrides and `darkMode` is not `none`. When
  mode color overrides exist, the `system` and `always` strategies also list `:root.ios` and
  `:root.md` so the dark palette still wins over them.
- **Component overrides** appears only for explicit `components` overrides and takes precedence
  over the global token.
- **Fallbacks** holds the selector rules and `::part()` rules for components that expose no
  custom property for a token.

### Options

| Option | Values | Default | Effect |
| --- | --- | --- | --- |
| `darkMode` | `none`, `system`, `class`, `always` | `none` | No dark output, a `prefers-color-scheme: dark` block, a class-scoped block, or `:root` values. |
| `darkClass` | any class name | `.ion-palette-dark` | The class used by `darkMode: "class"`. A leading `.` is optional. |
| `legacyStepAliases` | boolean | `false` | Also emit `--ion-color-step-*` with the matching `--ion-background-color-step-*` values. |

## Scripts

```sh
pnpm build            # tsc -p tsconfig.build.json
pnpm test             # vitest run
pnpm schema:generate  # regenerate schema/theme-preset.schema.json
pnpm registry:check   # compare the registry with @ionic/core docs for Ionic 8 and 9
```

`registry:check` reads `dist/docs.json` from the installed `@ionic/core` (Ionic 8) and
`ionic9` (Ionic 9) packages, so a custom property that Ionic added, renamed or removed fails the
check instead of silently shipping.
