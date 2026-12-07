# playground-editor Specification

## Purpose

The in-browser playground where users edit design tokens and see the result live on real Ionic components, in ios and md modes and in light and dark. This is the main user-facing surface of the tool.

## Requirements

### Requirement: Controls for every token group
The playground SHALL provide an editor control for each token group: colors, app colors, radius, space, typography, elevation, size, mode overrides, dark overrides and component overrides. Each control MUST match its value type, such as a color picker with hex input for colors and a numeric input with unit for lengths.

#### Scenario: Edit a radius step
- **WHEN** the user sets the medium radius to `12px`
- **THEN** the token document updates to `radius.md = 12px`

#### Scenario: Edit a color
- **WHEN** the user picks a new primary color
- **THEN** the token document updates `colors.primary` to that hex value

### Requirement: Live preview
The preview SHALL reflect token changes without a page reload. A change MUST appear in the preview within 300 ms of the user's last input for a document of typical size.

#### Scenario: Slider drag
- **WHEN** the user drags the global radius slider
- **THEN** the previewed components change shape continuously during the drag

#### Scenario: Invalid intermediate value
- **WHEN** the user types a value that fails validation
- **THEN** the preview keeps showing the last valid theme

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

### Requirement: Preview isolation
The theme SHALL apply only inside the preview. The playground's own controls and layout MUST NOT change appearance when tokens change.

#### Scenario: Edit primary color
- **WHEN** the user changes the primary color
- **THEN** the preview updates and the playground's own buttons and panels keep their appearance

### Requirement: Mode and color scheme switching
The playground SHALL let the user switch the preview between ios and md modes, and between light and dark, independently. The dark view MUST use the document's dark overrides.

#### Scenario: Switch to md
- **WHEN** the user selects md mode
- **THEN** the preview renders md-style components with the md-resolved tokens

#### Scenario: Edit while in dark
- **WHEN** the user edits a dark color while the dark view is active
- **THEN** the preview updates and the light view is unchanged

### Requirement: Viewport sizes
The playground SHALL offer preview widths for phone, tablet and desktop, and MUST keep the selected width while tokens change.

#### Scenario: Tablet width
- **WHEN** the user selects the tablet width
- **THEN** the preview resizes to the tablet width and keeps its content and theme

### Requirement: Generated CSS view
The playground SHALL show the generated CSS for the current document and options, updated live, with a copy action. When the document is invalid it MUST show the validation errors in place of CSS.

#### Scenario: CSS follows edits
- **WHEN** the user changes `radius.md`
- **THEN** the CSS view shows the new `--ip-radius-md` value

#### Scenario: Copy
- **WHEN** the user activates the copy action
- **THEN** the shown CSS is placed on the clipboard

### Requirement: Inline validation feedback
When a value fails validation the control MUST show the error message next to it and mark the control invalid. The playground MUST NOT discard the user's typed text.

#### Scenario: Non-ascending radius
- **WHEN** the user sets the small radius above the medium radius
- **THEN** both controls show an error and keep the typed values

### Requirement: Contrast warnings
The playground SHALL warn when a theme color and its contrast color, or the app text and background colors, have a contrast ratio below 4.5:1. Warnings MUST NOT block editing or export.

#### Scenario: Low contrast text
- **WHEN** app text and background colors have a contrast ratio of 2.1:1
- **THEN** a warning shows the ratio and the user can still export

### Requirement: Undo, redo and reset
The playground SHALL support undo and redo of token edits, reset of a single token to its default, and reset of the whole document to the defaults. Reset of the whole document MUST ask for confirmation.

#### Scenario: Undo
- **WHEN** the user changes a color and then undoes
- **THEN** the previous color is restored in the controls and the preview

#### Scenario: Reset all
- **WHEN** the user chooses reset all and confirms
- **THEN** the document returns to the defaults

### Requirement: Component overrides editing
The user SHALL be able to select a supported component, set its supported properties, and clear a property. A component that has any override MUST be marked in the component list.

#### Scenario: Override a button radius
- **WHEN** the user sets the button radius to the `full` step
- **THEN** only buttons change and the document gains `components.button.radius`

#### Scenario: Clear an override
- **WHEN** the user clears the button radius override
- **THEN** buttons follow the global radius again

### Requirement: Accessible controls
Every playground control SHALL have an accessible name and be operable by keyboard alone. The playground MUST preserve visible focus indicators.

#### Scenario: Keyboard edit
- **WHEN** a keyboard-only user tabs to the radius slider and presses arrow keys
- **THEN** the radius value changes and the preview updates

### Requirement: Runs fully client-side
The playground SHALL run entirely in the browser. It MUST NOT send token documents or generated CSS to any server.

#### Scenario: Offline use
- **WHEN** the playground has loaded and the network is disconnected
- **THEN** editing, preview and export keep working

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
