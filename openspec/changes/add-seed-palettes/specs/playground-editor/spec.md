# Spec Delta

## ADDED Requirements

### Requirement: Seed palette editor
The playground SHALL let the user pick a seed color and a variant, preview the generated light and dark swatches before applying them, and apply the palette to the working document as one undoable step. An invalid seed MUST disable applying and show the error.

#### Scenario: Preview before applying
- **WHEN** the user picks a seed and a variant
- **THEN** light and dark swatches for the generated colors are shown and the working document is unchanged

#### Scenario: Apply
- **WHEN** the user applies the palette
- **THEN** the color controls, the preview and the CSS view show the generated colors, and the radius, spacing and other tokens are unchanged

#### Scenario: Undo
- **WHEN** the user applies a palette and then undoes
- **THEN** the previous colors are restored

#### Scenario: Invalid seed
- **WHEN** the user types `blue` as the seed
- **THEN** the apply action is disabled and the seed control shows the error

#### Scenario: Dark palette not exported
- **WHEN** the user applies a palette while the export dark strategy is `none`
- **THEN** the playground says that the dark palette will only be exported once a dark strategy is chosen
