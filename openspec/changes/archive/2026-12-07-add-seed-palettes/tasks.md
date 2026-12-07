# Tasks

## 1. Dependency

- [x] 1.1 Add `@material/material-color-utilities` at exactly `0.4.0` to `packages/core`; verify `pnpm install` succeeds and a smoke test can build a `SchemeTonalSpot` from `#0054e9`

## 2. Palette generator (core)

- [x] 2.1 Implement `seedPalette` with seed normalization, variant checking and the role mapping from the design; verify unit tests for the complete-palette, shorthand-seed, invalid-seed and unknown-variant scenarios
- [x] 2.2 Verify the `brand` primary equals the seed, and that `tonal-spot` and `vibrant` give different secondaries, with unit tests
- [x] 2.3 Verify the status-color and dark-role requirements with tests over a set of seeds (red, green, blue, purple, gray): success and warning within 15 degrees of Ionic's hues, dark neutrals swapped, dark background darker than dark text
- [x] 2.4 Implement `applySeedPalette`; verify a test that radius, space, modes and components are unchanged and the result passes `validateDocument`
- [x] 2.5 Add golden palettes for two seeds per variant to lock determinism; document the API, the role mapping and the pinned library version in `packages/core/README.md`

## 3. Playground panel

- [x] 3.1 Add the seed panel with picker, hex input, variant select and light and dark swatches that do not change the document; verify with Playwright that picking a seed shows swatches and the CSS view is unchanged
- [x] 3.2 Wire Apply as one undoable step and disable it for an invalid seed; verify the apply, undo and invalid-seed scenarios with Playwright
- [x] 3.3 Show the dark-strategy note when applying with `darkMode: none`; verify with Playwright
- [x] 3.4 Check the playground bundle size before and after and record the difference in the change notes; verify the build still succeeds

## 4. Integration

- [x] 4.1 Run `pnpm -r test`, `pnpm -r build` and `pnpm test:e2e`; verify all pass
