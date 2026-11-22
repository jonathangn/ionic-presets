# Spec Delta

## ADDED Requirements

### Requirement: Preview message channel
The preview SHALL act only on messages sent by the playground window that embeds it, and MUST ignore messages from any other window. The playground SHALL address its messages to the preview's origin rather than to any origin.

#### Scenario: Message from the playground
- **WHEN** the playground sends a theme to the preview
- **THEN** the preview applies it

#### Scenario: Message from another window
- **WHEN** a window other than the embedding playground posts a theme message to the preview
- **THEN** the preview ignores it and keeps the current theme

### Requirement: Mode override editing
The playground SHALL let the user set and clear an override, for the ios or md mode, of any token in the colors, app, radius, space, typography, elevation and size groups. The controls MUST match the token's value type, and the playground MUST list the overrides each mode currently has.

#### Scenario: iOS-only primary color
- **WHEN** the user sets an ios override for `colors.primary`
- **THEN** the document gains `modes.ios.colors.primary`, and the preview shows the new primary in ios mode and the base primary in md mode

#### Scenario: md-only spacing unit
- **WHEN** the user sets an md override for `space.unit`
- **THEN** the document gains `modes.md.space.unit` and only the md preview changes spacing

#### Scenario: Clear an override
- **WHEN** the user clears a mode override
- **THEN** that token is removed from the mode, an empty mode is removed from `modes`, and the preview follows the base value again

#### Scenario: List overrides
- **WHEN** a mode has overrides for two tokens
- **THEN** the mode editor lists both tokens with their values

#### Scenario: Invalid override
- **WHEN** the user enters a value that fails validation, such as a radius below the next smaller step
- **THEN** the control shows the error and keeps the typed text

## MODIFIED Requirements

### Requirement: Component showcase
The preview SHALL render real Ionic components covering at least: buttons in every theme color and fill, cards with a card title and subtitle, list and items, inputs in each fill style, textarea, select, searchbar, segment, toggle, checkbox, radio, chip, toolbar with a title, tab bar, and avatar. The user MUST be able to open a modal, popover, alert and action sheet from the preview.

#### Scenario: Open an overlay
- **WHEN** the user opens the modal from the preview
- **THEN** a real Ionic modal appears and uses the current theme

#### Scenario: Color coverage
- **WHEN** the preview loads
- **THEN** a button is shown for each of the nine theme colors

#### Scenario: Titles shown
- **WHEN** the preview loads
- **THEN** a toolbar title, a card title and a card subtitle are shown
