# Design

## Context

The project is greenfield: no source code, only OpenSpec scaffolding. Ionic 8 and 9 expose colors through `--ion-color-*` and `--ion-background-color-step-*` variables, and per-component custom properties such as `--border-radius` and `--padding-start`. They expose no global radius or spacing token. Some component shapes are reachable only through `::part()` or hardcoded CSS. Mode-specific overrides belong on `:root.ios` and `:root.md`, because `.ios` / `.md` classes on components win over global variables.

See proposal.md for motivation and the four specs for requirements.

## Goals / Non-Goals

**Goals:**
- One pure, DOM-free core that both the playground and a future CLI can call.
- A data-driven component registry so supporting another component is a data change, not new generator code.
- A preview that is faithful to what the exported CSS will do in a real project.

**Non-Goals:**
- A CLI, Figma sync or Material Design 3 seed palettes (follow-ups that reuse the core).
- Patching a user's Ionic project automatically.
- Switching Ionic versions inside the playground UI. Version coverage is enforced by tests, not by a user control.

## Decisions

### 1. Two packages in a pnpm workspace
`packages/core` holds the token schema, defaults, color math, component registry and generator, with no DOM or browser APIs. `apps/playground` is a Vite + TypeScript app that depends on it.
*Alternatives:* a single app (faster start, but a CLI later means extracting the core anyway); Nx or Turborepo (more tooling than two packages need).

### 2. Schema in Zod, JSON Schema published
Define the token document in Zod, which gives TypeScript types and cross-field rules (ascending scales, references). Publish a generated JSON Schema for editor completion in presets files.
*Alternatives:* hand-written validators (error paths and types drift); Ajv with JSON Schema only (cross-field rules are awkward, no inferred types).

### 3. Color math is our own and small
Shade is the base mixed 12% toward black, tint is 10% toward white, matching Ionic's color generator. The contrast color is black or white by WCAG relative luminance. Stepped scale step *n* is the background mixed toward the text color by *n*/1000, which reproduces Ionic's default grays (`step-50` is `#f2f2f2` on white). Golden tests compare against Ionic's published default values and the `ionic-docs` generator utilities.
*Alternatives:* a color library (a large dependency for four functions); copying the docs generator (license and coupling concerns, and it emits only colors).

### 4. Data-driven component registry
Each entry names a component, a property (`radius`, `padding`, `minHeight`, `background`, ...), the token it defaults to, and how it is applied: as a custom property, a selector rule, or a `::part()` rule. The generator walks the registry for global mapping, component overrides and the fallback section. A check script compares every registry custom property with the installed `@ionic/core` component docs for v8 and v9, and fails on a name that does not exist.
*Alternatives:* hand-written emit code per component (grows linearly, hard to verify); runtime discovery of component variables (the package does not expose them reliably across versions).

### 5. Preview in an iframe
The preview is an iframe that loads `@ionic/core` and a fixed showcase page. The parent sends the generated CSS by `postMessage` and the iframe replaces one `<style>` element. Mode (`ios` / `md`) is set on the iframe's `<html>` and dark is the `.ion-palette-dark` class, regardless of the export strategy.
*Alternatives:* Shadow DOM scoping (Ionic overlays render outside their host, so theme leaks or fails); scoping CSS under a wrapper class (does not catch overlays, and risks the playground UI picking up the theme).

### 6. Vanilla TypeScript with a small store
One store holds `{ document, exportOptions, ui }`. The UI is plain TypeScript with Ionic-independent controls, so there is no framework lock-in and the playground's own look is untouched by the theme. History is a capped stack of document snapshots (documents are small).
*Alternatives:* React, Vue or Lit (reasonable, but add a dependency and tooling for a form-and-preview app); Ionic components for the playground UI (would be themed by the preview if not isolated, and couples the tool to what it edits).

### 7. Render pipeline
Control input → store update → validate → if valid, generate CSS → post to the iframe, scheduled with `requestAnimationFrame` and a 100 ms trailing debounce. If invalid, show errors and keep the last valid CSS in the preview. Generation targets under 5 ms for a default-sized document, so the 300 ms budget in the spec leaves room.

### 8. Preset persistence
The working document is saved to `localStorage` under a versioned key, debounced at 500 ms, and loaded through the normal validation and migration path. Presets files use the same document type plus `name`.

### 9. Testing layers
Vitest for the core: schema, color math, golden CSS snapshots, determinism, and registry checks. Playwright for the playground: assert computed styles on real Ionic components in the preview for global radius and spacing changes, ios / md and dark switching, and overlays. A Playwright matrix applies the same exported CSS to an Ionic 8 and an Ionic 9 fixture page to cover compatibility.

### 10. One global scale per token group, Ionic's md values as defaults
Ionic's native radii and text sizes differ per component and per mode (button 14px iOS / 4px md,
card 8px / 4px, item 0, popover 10px; title 17px / 600 on iOS and 1.25rem / 500 on md). A single
global scale cannot equal every native value at once.
The default document uses Ionic's dominant md values (`none: 0`, `sm: 4px`, `md: 8px`, `lg: 16px`,
`full: 999px`; `sizes.lg: 1.25rem`, `weights.medium: 500`), and every registry entry records which
token drives it:

- `radius.sm`: buttons, inputs, checkboxes, segment buttons.
- `radius.md`: cards, textareas, selects, popovers, modals.
- `radius.full`: searchbars, toggles, radios, chips, avatars.
- `sizes.lg` / `weights.medium`: toolbar titles (except iOS large and small collapsible titles),
  card titles; `sizes.sm`: card subtitles; `weights.medium`: button text.

The consequence is explicit: at the default document some native values shift, mostly on iOS (the
iOS button goes from 14px to 4px, the md card from 4px to 8px, the iOS title from 17px / 600 to
1.25rem / 500). The *Defaults follow Ionic* requirement allows these differences and requires them
to be documented, which the core README does.

### 11. Normalize before validating
Hex colors and lengths are rewritten to canonical form (`#38F` → `#3388ff`, `8.0px` → `8px`)
before the schema runs, so preset files and hand-typed values are accepted rather than rejected for
formatting. Free-text values (shadows, font stacks, references) are left untouched. The generator
works from the normalized document, so output is canonical whatever the input spelling.
*Alternatives:* reject non-canonical input (strict, but punishes valid CSS spellings); Zod
`preprocess` per field (spreads the rule across every schema and complicates JSON Schema output).

### 12. Dark palette precedence over mode colors
Mode color overrides live on `:root.ios` / `:root.md`, which outrank a bare `:root`. When any exist,
the `system` and `always` dark strategies use `:root, :root.ios, :root.md`; the dark section is
emitted after the mode section, so it wins at equal specificity. The `class` strategy
(`:root.ion-palette-dark`) already has equal specificity and needs no change. Without mode color
overrides the plain `:root` selector is kept, so existing output does not change.

## Risks / Trade-offs

- **Component variable names differ or vanish between Ionic versions** → the registry check script runs against v8 and v9 in CI; unsupported entries are marked per version.
- **Preview and export diverge** (the preview always uses the class strategy) → a Playwright test applies each export strategy to a fixture and compares computed values to the preview's.
- **Part-only or hardcoded styles are brittle** → they are isolated in a labeled fallback section and covered by computed-style tests, so a regression in a new Ionic release fails a test rather than silently shipping.
- **Stepped scale math differs from Ionic's generator** → golden tests on Ionic's default values; any deviation is documented in the spec rather than hidden.
- **Scope creep in the component list** → the initial registry is limited to the components in the playground-editor showcase; others are added later as data.
- **Users may expect an Ionic-project patcher** → export is explicitly a file the user adds to their own `variables.css` or imports.

## Migration Plan

None for deployment; the playground is a static site. Token schema changes bump `version` and add a migration function, which the import path and autosave restore both use.

## Open Questions

- Package names, license and the hosting target for the static site.
- Exact default multipliers for the `space` scale and exact default `elevation` shadows. They will be derived from Ionic's current defaults during implementation and recorded in the defaults file.
