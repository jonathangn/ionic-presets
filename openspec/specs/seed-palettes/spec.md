# seed-palettes Specification

## Purpose

Generates a complete light and dark color set for an Ionic theme from a single seed color, so a team can start from its brand color and refine individual tokens afterwards.

## Requirements

### Requirement: Palette from a seed
Given a seed color and a variant, the generator SHALL return a value for each of the nine theme colors, the app background and text, and dark overrides for all nine theme colors and both app colors. Every returned color MUST be a lowercase 6-digit hex color.

#### Scenario: Complete palette
- **WHEN** a palette is generated from `#0054e9` with the default variant
- **THEN** it contains all nine theme colors, `background` and `text`, and dark values for all eleven

#### Scenario: Valid document
- **WHEN** a generated palette is applied to the default document
- **THEN** the result passes validation

### Requirement: Seed input
The seed SHALL accept a 3- or 6-digit hex color in any case. An invalid seed MUST be rejected with an error that names the received value.

#### Scenario: Shorthand seed
- **WHEN** the seed is `#38F`
- **THEN** a palette is generated as for `#3388ff`

#### Scenario: Invalid seed
- **WHEN** the seed is `blue`
- **THEN** generation fails with an error naming `blue`

### Requirement: Variants
The generator SHALL support the variants `brand`, `tonal-spot` and `vibrant`, with `brand` as the default. With `brand`, the light primary color MUST equal the seed. With `tonal-spot` and `vibrant`, every color except `success` and `warning` SHALL come from the corresponding Material Design 3 scheme.

#### Scenario: Brand keeps the seed
- **WHEN** a palette is generated from `#d81b60` with the `brand` variant
- **THEN** `colors.primary` is `#d81b60`

#### Scenario: Different variants differ
- **WHEN** palettes are generated from the same seed with `tonal-spot` and with `vibrant`
- **THEN** their secondary colors differ

#### Scenario: Unknown variant
- **WHEN** the variant is `neon`
- **THEN** generation fails with an error listing the supported variants

### Requirement: Recognizable status colors
Success and warning SHALL be derived from Ionic's default success and warning colors, with their hue moved toward the seed by at most 15 degrees, so they stay recognizably green and amber for any seed. Danger SHALL come from the scheme's error color.

#### Scenario: Purple seed
- **WHEN** a palette is generated from `#6a1b9a`
- **THEN** the success hue is within 15 degrees of Ionic's default success hue and the warning hue within 15 degrees of Ionic's default warning hue

### Requirement: Ionic roles in the dark palette
The dark palette SHALL follow Ionic's dark convention: `light` is a dark neutral and `dark` is a light neutral, the app background is dark and the app text is light.

#### Scenario: Swapped neutrals
- **WHEN** a palette is generated from any valid seed
- **THEN** the dark `light` color is darker than the dark `dark` color, and the dark app background is darker than the dark app text

### Requirement: Deterministic palettes
The same seed and variant SHALL always produce the same palette.

#### Scenario: Repeat
- **WHEN** a palette is generated twice from the same seed and variant
- **THEN** both palettes are identical

### Requirement: Applying a palette
Applying a palette to a document SHALL replace `colors`, `app`, `dark.colors` and `dark.app`, and MUST leave every other group unchanged, including `modes` and `components`.

#### Scenario: Other tokens kept
- **WHEN** a palette is applied to a document with a custom radius scale and an iOS color override
- **THEN** the radius scale and the iOS override are unchanged and the theme, app and dark colors come from the palette
