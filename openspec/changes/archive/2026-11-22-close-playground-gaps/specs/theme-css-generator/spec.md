# Spec Delta

## MODIFIED Requirements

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
