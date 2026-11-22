# Design

## Context

- Colors in a token document are `colors` (nine roles), `app` (`background`, `text`) and `dark.colors` / `dark.app` overrides (`packages/core/src/schema.ts`). The generator derives shade, tint and contrast itself, so the palette only has to supply base colors.
- Ionic's dark convention swaps the `light` and `dark` neutrals and uses a dark background.
- `@material/material-color-utilities` 0.4.0 (Apache-2.0) exposes `Hct`, `SchemeFidelity`, `SchemeTonalSpot`, `SchemeVibrant` (constructor `(sourceColorHct, isDark, contrastLevel)`), `MaterialDynamicColors`, `TonalPalette`, `Blend.harmonize`, `argbFromHex` and `hexFromArgb`.
- The playground's color section is `buildColorEditor` in `apps/playground/src/main.ts`; history and one-step document replacement already exist (`store.setDocument`, `store.applyPreset`).

## Goals / Non-Goals

**Goals:**
- A pure, deterministic core function, usable from the playground and the CLI.
- Colors that read as Ionic roles, not raw Material Design 3 roles.

**Non-Goals:**
- Exposing Material Design 3 contrast levels, spec versions or image-based seeds.
- Changing how the generator derives shade, tint and contrast.

## Decisions

### 1. Use material-color-utilities, pinned exactly
The HCT color space and scheme logic are substantial and well tested upstream; reimplementing them is not worth it. Pin `0.4.0` exactly so palettes stay deterministic across installs, and record the version in the core README.
*Alternatives:* our own HSL-based generator (simple, but poor perceptual results and no tonal consistency); a general color library such as culori (still needs the scheme logic).

### 2. Role mapping
For a light scheme `L` and a dark scheme `D`, both built with contrast level 0:

| Ionic role | Light | Dark |
| --- | --- | --- |
| primary | seed (`brand`), else `L.primary` | `D.primary` |
| secondary | `L.secondary` | `D.secondary` |
| tertiary | `L.tertiary` | `D.tertiary` |
| danger | `L.error` | `D.error` |
| success, warning | Ionic default, `Blend.harmonize`d toward the seed | harmonized hue at tone 80 |
| light | neutral tone 96 | neutral tone 15 |
| medium | neutral-variant tone 45 | neutral-variant tone 65 |
| dark | neutral tone 15 | neutral tone 96 |
| app background | `L.surface` | `D.surface` |
| app text | `L.onSurface` | `D.onSurface` |

`brand` uses `SchemeFidelity` for every role except the light primary, which is the seed itself. `tonal-spot` and `vibrant` use their schemes for every role. `Blend.harmonize` rotates hue by at most 15 degrees, which is what the "recognizable status colors" requirement relies on.

### 3. API shape
`seedPalette(seed, { variant })` returns `{ ok: true, palette }` or `{ ok: false, error }`, where `palette` is `{ colors, app, dark: { colors, app } }`. `applySeedPalette(document, palette)` returns a new document with those four parts replaced. The seed goes through the same hex normalization as documents (`#38F` → `#3388ff`).

### 4. Playground panel
A panel at the top of the Colors section: seed picker plus hex input, a variant select, two rows of swatches (light and dark) that update as the seed changes without touching the document, and an Apply button that calls `store.setDocument(applySeedPalette(...), "apply seed palette")`, which is one history entry. When the export dark strategy is `none`, a note after applying says the dark palette needs a dark strategy to be exported.

## Risks / Trade-offs

- **Bundle size** → the library is ESM and tree-shakes; import only the schemes and helpers used, and check the playground bundle growth during implementation (expect tens of kilobytes).
- **Upstream changes alter palettes** → exact pin plus golden tests for two seeds per variant; an upgrade is a deliberate change that updates those goldens.
- **Generated status colors can have low contrast with white text** → the generator already picks black or white contrast per color, and the playground's contrast warnings flag the rest.
