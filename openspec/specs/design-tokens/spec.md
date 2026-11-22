# design-tokens Specification

## Purpose

Defines the token document that describes an Ionic theme: its groups, scales, defaults, validation rules and versioning. Every other capability reads or writes this document, so it is the shared contract.

## Requirements

### Requirement: Token document groups
A token document SHALL be a JSON object with a `version` field and these optional groups: `colors`, `app`, `radius`, `space`, `typography`, `elevation`, `size`, `modes`, `dark` and `components`. Unknown top-level keys MUST be rejected.

#### Scenario: Valid document with a subset of groups
- **WHEN** a document contains `version` and only the `colors` and `radius` groups
- **THEN** the document is valid and the omitted groups take their default values

#### Scenario: Unknown top-level key
- **WHEN** a document contains a top-level key that is not a defined group
- **THEN** validation fails and the error names that key

### Requirement: Theme colors
The `colors` group SHALL accept a base hex color for each of the nine Ionic theme colors: `primary`, `secondary`, `tertiary`, `success`, `warning`, `danger`, `light`, `medium` and `dark`. Each value MUST be a 3- or 6-digit hex color in any case, and SHALL be stored as lowercase 6-digit hex. The same rule applies to every color in the document.

#### Scenario: Valid color
- **WHEN** `colors.primary` is `#3880ff`
- **THEN** the value is accepted

#### Scenario: Shorthand and uppercase color
- **WHEN** `colors.primary` is `#38F`
- **THEN** the value is accepted and stored as `#3388ff`

#### Scenario: Invalid color
- **WHEN** `colors.primary` is `blue`
- **THEN** validation fails with an error at path `colors.primary`

### Requirement: App colors
The `app` group SHALL accept `background` and `text` base colors, which seed the stepped background and text scales.

#### Scenario: Custom background
- **WHEN** `app.background` is `#f2f2f6`
- **THEN** the value is accepted and used as the base of the background scale

### Requirement: Radius scale
The `radius` group SHALL define the named steps `none`, `sm`, `md`, `lg` and `full`. Each step MUST be a non-negative length, and `none` ≤ `sm` ≤ `md` ≤ `lg` ≤ `full` MUST hold. `full` is the pill step, and its default SHALL be large enough to fully round any supported component.

#### Scenario: Ascending scale
- **WHEN** radius steps are `none: 0`, `sm: 4px`, `md: 8px`, `lg: 16px`
- **THEN** the scale is valid

#### Scenario: Full below lg rejected
- **WHEN** `radius.lg` is `16px` and `radius.full` is `8px`
- **THEN** validation fails and the error names `radius.lg` and `radius.full`

#### Scenario: Descending scale rejected
- **WHEN** `radius.sm` is `12px` and `radius.md` is `8px`
- **THEN** validation fails and the error names `radius.sm` and `radius.md`

#### Scenario: Negative radius
- **WHEN** any radius step is negative
- **THEN** validation fails with an error at that step's path

### Requirement: Spacing scale
The `space` group SHALL define a `unit` base length and a list of multipliers for the named steps `xs`, `sm`, `md`, `lg` and `xl`. Each step's length SHALL equal `unit` times its multiplier. Multipliers MUST be positive numbers in ascending order.

#### Scenario: Derived step
- **WHEN** `unit` is `4px` and the `md` multiplier is `4`
- **THEN** the `md` step resolves to `16px`

#### Scenario: Non-ascending multipliers
- **WHEN** the `sm` multiplier is larger than the `md` multiplier
- **THEN** validation fails and the error names the offending steps

### Requirement: Typography
The `typography` group SHALL accept a font family stack, a base font size, a size scale, and weights for `regular`, `medium` and `bold`. The base font size MUST be positive and weights MUST be multiples of 100 from 100 to 900.

#### Scenario: Valid typography
- **WHEN** `fontFamily` is `Inter, system-ui, sans-serif`, the base size is `16px` and `bold` is `700`
- **THEN** the group is valid

#### Scenario: Weight out of range
- **WHEN** `bold` is `1000`
- **THEN** validation fails with an error at `typography.weights.bold`

### Requirement: Elevation and size
The `elevation` group SHALL define shadow values for the levels `0` to `3`. The `size` group SHALL define minimum heights for `toolbar`, `item`, `input` and `button`, each a positive length.

#### Scenario: Elevation levels
- **WHEN** `elevation` defines levels `0` to `3`
- **THEN** the group is valid

#### Scenario: Zero height
- **WHEN** `size.button` is `0`
- **THEN** validation fails with an error at `size.button`

### Requirement: Mode and dark overrides
The `modes` group SHALL accept `ios` and `md` sub-documents that override any token group except `modes`, `dark` and `components`, including `colors` and `app`, for one platform mode only. The `dark` group SHALL accept overrides for `colors` and `app` that apply in the dark palette. Override keys MUST name tokens that exist in the base document. The radius and spacing scales a mode resolves to, the base scale with the mode's overrides on top, MUST keep the same order rules as the base scales.

#### Scenario: iOS-only radius
- **WHEN** `modes.ios.radius.md` is `10px` and `modes.md` is absent
- **THEN** the ios mode resolves `radius.md` as `10px` and the md mode resolves the base value

#### Scenario: iOS-only color
- **WHEN** `modes.ios.colors.primary` is `#007aff`
- **THEN** the ios mode resolves `colors.primary` as `#007aff` and the md mode resolves the base value

#### Scenario: Unknown override key
- **WHEN** `modes.ios` contains a token that is not defined in the base document
- **THEN** validation fails and the error names that key

#### Scenario: Mode override out of order
- **WHEN** `modes.ios.radius.sm` is `20px` and the base `radius.md` is `8px`
- **THEN** validation fails with an error at `modes.ios.radius.sm` that names `radius.md`

### Requirement: Component overrides
The `components` group SHALL accept overrides only for a fixed list of supported components and, for each, a fixed list of supported properties. Values MAY be a literal length or shadow, or a reference to a named radius, space, size or elevation step that matches the property.

#### Scenario: Reference to a scale step
- **WHEN** `components.button.radius` is `{ "ref": "radius.full" }`
- **THEN** the override is valid and resolves to the current `radius.full`

#### Scenario: Unsupported component
- **WHEN** `components` contains a component that is not in the supported list
- **THEN** validation fails and the error names that component

#### Scenario: Dangling reference
- **WHEN** a reference points to a step that does not exist
- **THEN** validation fails and the error names the reference

### Requirement: Defaults follow Ionic
The default token document SHALL use Ionic's default theme colors, app colors, stepped scales and font family, and Ionic's md values for component radii, size and elevation where one global scale can express them. Default typography sizes and weights SHALL leave Ionic's native text in place in both modes. Where Ionic's native values differ by component or by mode, the default MAY differ from Ionic, and each such difference MUST be documented.

#### Scenario: Empty document
- **WHEN** a document contains only `version`
- **THEN** it resolves to the full default document

#### Scenario: Default colors
- **WHEN** CSS is generated from the default document
- **THEN** every `--ion-color-*`, `--ion-background-color*` and `--ion-text-color*` value equals Ionic's default

#### Scenario: Documented differences
- **WHEN** a default token replaces a native Ionic value that differs by component or mode
- **THEN** that difference is listed in the core package documentation

#### Scenario: Native typography at the defaults
- **WHEN** the default document is applied to an Ionic app in ios and in md mode
- **THEN** toolbar titles, card titles, card subtitles and buttons keep Ionic's native font sizes and weights

### Requirement: Validation reports
Validation SHALL return all errors found, not just the first. Each error MUST include the path of the failing value and a human-readable message.

#### Scenario: Multiple errors
- **WHEN** a document has an invalid color and a negative radius
- **THEN** validation returns two errors, each with its own path

#### Scenario: Value and reference errors together
- **WHEN** a document has an invalid color and a component reference to a step that does not exist
- **THEN** validation returns both errors

#### Scenario: One error per problem
- **WHEN** a single value is invalid
- **THEN** validation returns one error for it, not several

### Requirement: Schema versioning
Every document SHALL carry an integer `version`. A document with a version newer than the supported one MUST be rejected with a message naming both versions. A document with an older supported version SHALL be migrated to the current version without losing values.

#### Scenario: Future version
- **WHEN** a document has `version` 99 and the supported version is 1
- **THEN** validation fails with a message naming versions 99 and 1

#### Scenario: Missing version
- **WHEN** a document has no `version`
- **THEN** validation fails with an error at `version`

### Requirement: Length units
Length tokens SHALL accept `px` and `rem` values and be normalized to a single canonical string form. Unitless zero MUST be accepted. Other units MUST be rejected.

#### Scenario: Rem value
- **WHEN** a radius step is `0.5rem`
- **THEN** it is accepted and preserved as `0.5rem`

#### Scenario: Non-canonical value
- **WHEN** a radius step is `8.0px` or a space unit is `.5rem`
- **THEN** it is accepted and stored as `8px` or `0.5rem`

#### Scenario: Unsupported unit
- **WHEN** a radius step is `5vw`
- **THEN** validation fails with an error at that step's path
