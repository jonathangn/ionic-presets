# Tasks

## 1. Workspace setup

- [x] 1.1 Create the pnpm workspace with `packages/core` and `apps/playground`, TypeScript config and Vitest; verify `pnpm install` and `pnpm -r build` succeed on an empty skeleton
- [x] 1.2 Add Vite to `apps/playground` with `@ionic/core` 9 and a hello-world page; verify `pnpm --filter playground dev` serves a page that renders an `ion-button`
- [x] 1.3 Add a root README with the repo layout and the commands to build, test and run; verify each documented command runs as written

## 2. Token model (`design-tokens`)

- [x] 2.1 Define the Zod schema for all token groups, length normalization (`px`, `rem`, unitless zero) and `version`; verify unit tests accept valid documents and reject unknown top-level keys, bad hex and unsupported units
- [x] 2.2 Add cross-field rules for ascending radius and space scales, mode and dark override keys, and component references; verify tests for each scenario in the spec, including that all errors are returned with paths
- [x] 2.3 Write the defaults document derived from Ionic's current default values and fill the open design questions (space multipliers, elevation shadows); verify a test that an empty document resolves to the defaults
- [x] 2.4 Add the migration hook and the future-version rejection; verify tests for a newer version, a missing version and a stub older-version migration
- [x] 2.5 Generate the published JSON Schema from the Zod schema and document the token groups in `packages/core/README.md`; verify the generated schema validates the defaults document

## 3. Color math

- [x] 3.1 Implement hex parsing, rgb, mixing, WCAG luminance and contrast ratio; verify unit tests against known values
- [x] 3.2 Implement shade, tint and contrast generation for a color family; verify golden tests for a dark base (`#0b1f66`) and a light base (`#ffc409`) match the spec scenarios
- [x] 3.3 Implement the 19-step background and text scales; verify tests that the default document reproduces Ionic's default step values and that steps are ordered for light and dark backgrounds

## 4. Component registry

- [x] 4.1 Define the registry format (component, property, default token, application kind) and the initial entries for the showcase components; verify a test that each entry has a valid token source
- [x] 4.2 Write the registry check script that compares custom property names with the installed `@ionic/core` docs for v8 and v9; verify it passes on the registry and fails on a deliberately wrong property name
- [x] 4.3 Record, per entry, whether a property is a custom property, a selector rule or a `::part()` rule, with an Ionic-version marker where they differ; verify the check script covers both versions

## 5. CSS generator (`theme-css-generator`)

- [x] 5.1 Implement color-family and app-color output including the `legacyStepAliases` option; verify golden-file tests for the default document with aliases on and off
- [x] 5.2 Implement `--ip-*` token variables and the global radius, space, typography, elevation and size mapping from the registry; verify golden tests and a test that changing `radius.md` changes every mapped rule
- [x] 5.3 Implement mode-specific output on `:root.ios` and `:root.md`, and omission when there are no differences; verify the iOS-only override and no-override scenarios
- [x] 5.4 Implement the four dark strategies and the configurable dark class; verify a test for each strategy
- [x] 5.5 Implement component overrides with precedence and the labeled fallback section; verify the button radius override and part-only radius scenarios
- [x] 5.6 Implement output structure, the banner and omitted empty sections, and refusal on an invalid document; verify determinism and key-reordering tests plus a test that invalid input returns errors and no CSS
- [x] 5.7 Document the output format and options in `packages/core/README.md`; verify the documented example output matches a generated snapshot

## 6. Playground shell and preview (`playground-editor`)

- [x] 6.1 Build the store (document, export options, UI state), validation wiring and the render pipeline with rAF scheduling and debounce; verify a unit test that invalid edits keep the last valid CSS
- [x] 6.2 Build the preview iframe with the showcase page covering the components named in the spec and the overlay triggers; verify with Playwright that each listed component and all nine color buttons render
- [x] 6.3 Wire the CSS message channel, the ios / md switch, the light / dark switch and the viewport widths; verify Playwright tests for each switch and for the width staying across edits
- [x] 6.4 Verify preview isolation with a Playwright test that changing primary color leaves the playground's own control styles unchanged
- [x] 6.5 Add a lightweight accessibility pass on the playground UI; verify an axe check on the shell has no serious violations and a keyboard test changes the radius slider

## 7. Token editors

- [x] 7.1 Build the color, app color and dark override editors with picker and hex input; verify Playwright updates `colors.primary` and the preview
- [x] 7.2 Build the radius, space and size editors with sliders and unit inputs; verify the global radius and spacing computed-style tests on preview components
- [x] 7.3 Build the typography and elevation editors; verify the font family and a shadow change appear in the preview
- [x] 7.4 Build the mode override editor and the component override editor with the marked-component list and clear action; verify the button radius override scenario and the iOS-only radius scenario
- [x] 7.5 Add inline validation messages that keep the typed text; verify the non-ascending radius scenario
- [x] 7.6 Add contrast warnings; verify a low-contrast pair shows the ratio and does not block export
- [x] 7.7 Add undo, redo, per-token reset and confirmed reset all; verify the undo and reset-all scenarios

## 8. CSS view, export and presets (`preset-import-export`)

- [x] 8.1 Add the live CSS view with copy and the error state; verify the copy places the shown CSS on the clipboard and an invalid document shows errors instead of CSS
- [x] 8.2 Add the export dialog with the dark strategy, dark class and legacy alias options, and the `theme.css` download; verify the downloaded file equals the CSS view and is disabled for an invalid document
- [x] 8.3 Implement presets JSON export and import by file picker and drag and drop, with validation, migration and parse-error handling; verify valid, invalid, non-JSON and older-version scenarios
- [x] 8.4 Make import and preset application a single undoable step; verify the undo-import scenario
- [x] 8.5 Add the four built-in presets (default Ionic, large radii, square corners, tight spacing); verify the default preset equals the default document and the square preset resolves every non-`full` radius to `0`
- [x] 8.6 Add autosave and restore with the storage-blocked and corrupt-data fallbacks; verify the reload, blocked-storage and corrupt-data scenarios
- [x] 8.7 Verify export then import produces an equal document and identical CSS

## 9. Integration checks

- [x] 9.1 Add a Playwright matrix that applies exported CSS from each preset to an Ionic 8 and an Ionic 9 fixture page; verify computed values match across both versions
- [x] 9.2 Verify preview and export agree for each dark strategy using emulated color scheme and the dark class
- [x] 9.3 Verify the playground works offline after load and sends no network requests when editing and exporting
- [x] 9.4 Run `pnpm -r test` and the Playwright suite from a clean checkout; verify all pass and the playground builds to a static site

## Workflow follow-up

- Review the registry's initial component list against real usage before archive.
- Archive the change once the review requirements are satisfied, then verify the main specs under `openspec/specs/`.
