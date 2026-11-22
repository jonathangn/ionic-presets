# theme-css-generator Specification

## Purpose

Turns a valid token document into an Ionic-compatible stylesheet. The generated CSS is the public output other projects consume, so its structure, variable names and behavior across Ionic 8 and 9 are specified here.

## Requirements

### Requirement: Deterministic generation
Generation SHALL be a pure function of the token document and the export options. The same inputs MUST produce byte-identical CSS, with a stable section and property order.

#### Scenario: Repeat generation
- **WHEN** the same document and options are generated twice
- **THEN** both outputs are identical

#### Scenario: Reordered keys
- **WHEN** two documents hold the same values with JSON keys in a different order
- **THEN** both produce identical CSS

### Requirement: Refuse invalid input
Generation MUST NOT produce CSS from an invalid document. It SHALL return the validation errors instead.

#### Scenario: Invalid document
- **WHEN** a document with an invalid color is passed to the generator
- **THEN** no CSS is returned and the validation errors are returned

### Requirement: Theme color families
For each of the nine theme colors the generator SHALL emit `--ion-color-<name>`, `-rgb`, `-contrast`, `-contrast-rgb`, `-shade` and `-tint`. The shade MUST be darker than the base and the tint lighter. The contrast color SHALL be black or white, whichever has the higher contrast ratio with the base.

#### Scenario: Dark base color
- **WHEN** `colors.primary` is `#0b1f66`
- **THEN** `--ion-color-primary-contrast` is `#ffffff` and `--ion-color-primary-rgb` is `11,31,102`

#### Scenario: Light base color
- **WHEN** `colors.warning` is `#ffc409`
- **THEN** `--ion-color-warning-contrast` is `#000000`

#### Scenario: Complete family
- **WHEN** any valid document is generated
- **THEN** the output contains all six variables for each of the nine colors

### Requirement: App colors and stepped scales
The generator SHALL emit `--ion-background-color`, `--ion-background-color-rgb`, `--ion-text-color` and `--ion-text-color-rgb`, plus the stepped scales `--ion-background-color-step-50` through `-950` and `--ion-text-color-step-50` through `-950` in increments of 50.

#### Scenario: Step scale size
- **WHEN** CSS is generated
- **THEN** it contains 19 background steps and 19 text steps

#### Scenario: Step ordering
- **WHEN** the background is light
- **THEN** background steps get progressively darker from 50 to 950

### Requirement: Legacy step aliases
When the `legacyStepAliases` option is on, the generator SHALL also emit `--ion-color-step-*` variables with the same values as the matching `--ion-background-color-step-*` variables. When off, it MUST NOT emit them.

#### Scenario: Aliases on
- **WHEN** `legacyStepAliases` is true
- **THEN** `--ion-color-step-400` equals `--ion-background-color-step-400`

#### Scenario: Aliases off
- **WHEN** `legacyStepAliases` is false or unset
- **THEN** no `--ion-color-step-*` variable appears in the output

### Requirement: Token variables
The generator SHALL expose each resolved radius, space, typography, elevation and size token as a custom property in the `--ip-` namespace, such as `--ip-radius-md` and `--ip-space-lg`, so projects can reuse them in their own CSS.

#### Scenario: Radius variable
- **WHEN** `radius.md` is `8px`
- **THEN** the output contains `--ip-radius-md: 8px`

### Requirement: Global shape and space mapping
Changing a radius or space token SHALL change the rendered shape or spacing of every supported Ionic component that uses that token, without per-component edits. The generator MUST map tokens onto each component's own custom properties where Ionic exposes them.

#### Scenario: Global radius change
- **WHEN** `radius.sm` and `radius.md` change to `0`
- **THEN** buttons and inputs (small radius) and cards, textareas, selects, popovers and modals (medium radius) render with square corners

#### Scenario: Global spacing change
- **WHEN** the `space.unit` doubles
- **THEN** list item and toolbar padding that use space steps double

### Requirement: Fallback selectors
Where a component exposes no custom property for a token, the generator SHALL emit a selector rule or a `::part()` rule that applies the token. Fallback rules MUST be grouped in a labeled section of the output.

#### Scenario: Part-only radius
- **WHEN** a radius token applies to a component whose radius is reachable only through a shadow part
- **THEN** the output includes a `::part()` rule for that component in the fallback section

### Requirement: Typography and elevation output
The generator SHALL set `--ion-font-family` from the font family token. It SHALL apply a size or weight token to toolbar titles, card titles, card subtitles and button text only when that token's value differs from the default document, so Ionic's native text is kept until the user changes it. iOS large and small collapsible titles MUST keep their native sizes. It SHALL apply elevation levels to cards, popovers, modals and action sheets.

#### Scenario: Font family
- **WHEN** `typography.fontFamily` is `Inter, system-ui, sans-serif`
- **THEN** the output sets `--ion-font-family` to that stack

#### Scenario: Size scale change
- **WHEN** `typography.sizes.lg` changes to `1.5rem`
- **THEN** toolbar titles and card titles render at `1.5rem`, and iOS large titles keep their native size

#### Scenario: Weight change
- **WHEN** `typography.weights.medium` changes to `600`
- **THEN** toolbar titles, card titles, card subtitles and button text render at weight 600

#### Scenario: Native at the defaults
- **WHEN** CSS is generated from the default document
- **THEN** the output contains no font-size or font-weight rules for titles, card titles, card subtitles or buttons, and those components render at Ionic's native sizes in both modes

#### Scenario: Only the changed token
- **WHEN** only `typography.sizes.lg` differs from the default
- **THEN** the output sets font sizes for titles and card titles and contains no font-weight rules

#### Scenario: Value equal to the default
- **WHEN** `typography.sizes.lg` is set to its default value
- **THEN** the output is the same as for the default document

#### Scenario: Mode-only typography change
- **WHEN** only `modes.ios.typography.sizes.lg` differs from the default
- **THEN** title and card-title font sizes are emitted under `:root.ios` only, and md titles keep their native size

### Requirement: Mode-specific output
Tokens and colors that differ between ios and md SHALL be emitted under `:root.ios` and `:root.md`. Values that do not differ MUST be emitted once under `:root`. The generator MUST NOT target `.ios` or `.md` classes on components for global tokens.

#### Scenario: iOS-only override
- **WHEN** `modes.ios.radius.md` is `10px`
- **THEN** the output has `--ip-radius-md: 10px` under `:root.ios` and the base value under `:root`

#### Scenario: iOS-only color
- **WHEN** `modes.ios.colors.primary` is `#ff0000`
- **THEN** the output has the full primary color family (`-rgb`, `-contrast`, `-contrast-rgb`, `-shade`, `-tint`) under `:root.ios`, and no other color there

#### Scenario: Mode-specific app colors
- **WHEN** `modes.md.app.background` is `#f9f9f9`
- **THEN** the output has the background color and both stepped scales under `:root.md`

#### Scenario: Dark wins over mode colors
- **WHEN** a mode overrides app colors and the dark palette is active through any strategy
- **THEN** the dark values take precedence over the mode values

#### Scenario: No mode differences
- **WHEN** the document has no `modes` overrides
- **THEN** the output contains no `:root.ios` or `:root.md` block

### Requirement: Dark palette strategies
The generator SHALL support a `darkMode` option with the values `none`, `system`, `class` and `always`. `system` MUST use a `prefers-color-scheme: dark` media query, `class` MUST scope the dark values to a configurable class that defaults to `.ion-palette-dark`, and `always` MUST apply them under `:root`.

#### Scenario: System strategy
- **WHEN** `darkMode` is `system`
- **THEN** the dark values appear inside a `@media (prefers-color-scheme: dark)` block

#### Scenario: Class strategy with default class
- **WHEN** `darkMode` is `class` and no class is configured
- **THEN** the dark values are scoped to `.ion-palette-dark`

#### Scenario: None
- **WHEN** `darkMode` is `none`
- **THEN** the output contains no dark values

### Requirement: Component overrides output
The generator SHALL apply each valid component override to that component's custom properties. A component override MUST take precedence over the global token it would otherwise inherit.

#### Scenario: Button radius override
- **WHEN** `components.button.radius` is `{ "ref": "radius.full" }` and `radius.md` is `8px`
- **THEN** buttons render fully rounded and other components still use `8px`

### Requirement: Output structure
The output SHALL start with a banner comment naming the schema version, then use labeled sections in the order colors, app and steps, tokens, mode overrides, dark, component mapping, component overrides and fallbacks. Empty sections MUST be omitted.

#### Scenario: Banner
- **WHEN** CSS is generated
- **THEN** the first lines are a comment naming the token schema version

#### Scenario: Omitted section
- **WHEN** the document has no component overrides
- **THEN** the output has no component overrides section

### Requirement: Ionic 8 and 9 compatibility
The generated CSS SHALL work unchanged in Ionic 8 and Ionic 9 projects. It MUST NOT use `~`-prefixed imports or syntax that either major version's build pipeline rejects.

#### Scenario: Plain CSS output
- **WHEN** CSS is generated
- **THEN** it is plain CSS with no `@import` statements
