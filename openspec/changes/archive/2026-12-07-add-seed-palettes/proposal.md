# Proposal

## Why

Picking nine theme colors plus app colors plus a dark palette by hand is the slowest part of building a theme, and it is where contrast mistakes happen. Most teams start from one brand color. Generating a coherent light and dark palette from that color, Material Design 3 style, gives a good starting point in seconds that can still be fine-tuned token by token.

## What Changes

- The core gains a palette generator: from one seed color and a variant it returns the nine theme colors, the app background and text, and a matching dark palette.
- Three variants: `brand` (default; primary is the seed color exactly), `tonal-spot` and `vibrant`.
- Success and warning stay recognizably green and amber: they are Ionic's defaults with their hue nudged toward the seed.
- The playground gets a "Generate from a brand color" panel: pick a seed and a variant, preview the light and dark swatches, and apply them as one undoable step.
- Applying a palette replaces only `colors`, `app` and the dark `colors` and `app`. Radius, spacing, typography, mode overrides and component overrides are kept.
- Out of scope: extracting a seed from an image, contrast-level controls, and Material Design 3 component styling.

## Capabilities

### New Capabilities
- `seed-palettes`: generating theme, app and dark colors from one seed color and a variant, and applying them to a document.

### Modified Capabilities
- `playground-editor`: adds the seed palette editor.

## Impact

- New dependency in `packages/core`: `@material/material-color-utilities` (Apache-2.0), pinned to an exact version.
- New core module and exports; the playground's color section gains a panel.
- Depends on nothing else in flight. The `add-cli` change uses this generator for its `--seed` option, so this change lands first.
