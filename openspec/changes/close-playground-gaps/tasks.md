# Tasks

## 1. Native-until-edited typography (core)

- [x] 1.1 Add the `emit: "when-changed"` flag to the registry entry type and set it on the seven typography entries; verify `registry.test.ts` still passes and a new test asserts every typography entry carries the flag
- [x] 1.2 Skip when-changed entries in the global fallback pass when their resolved value equals the default document's value; verify generator tests for the "native at the defaults", "only the changed token" and "value equal to the default" scenarios
- [x] 1.3 Verify the mode-only scenario with a generator test: only `modes.ios.typography.sizes.lg` changed gives title and card-title font sizes under `:root.ios` only
- [x] 1.4 Regenerate the golden fixtures and confirm the diff only removes the typography fallback rules; update the typography section of `packages/core/README.md` and verify the README golden test passes

## 2. Mode override helpers (core)

- [x] 2.1 Add `TOKEN_PATHS` covering every overridable token in colors, app, radius, space, typography, elevation and size, with its value kind; verify a test that every path resolves on the default document
- [x] 2.2 Add `getModeOverride` and `setModeOverride`, pruning empty groups and empty modes on clear; verify unit tests for set, replace, clear and pruning, and that results pass `validateDocument`

## 3. Playground mode editor

- [x] 3.1 Replace the radius-only mode editor with the mode, group and token selectors, the kind-specific value control and Set / Clear; verify with Playwright that an ios-only primary color changes the preview in ios mode only
- [x] 3.2 Add the per-mode override list with per-item Clear; verify with Playwright that two overrides are listed and clearing one removes it from the document and the preview
- [x] 3.3 Show validation errors for the selected mode path next to the value control while keeping the typed text; verify with a Playwright test using an out-of-order radius
- [x] 3.4 Update the existing "iOS-only radius override" end-to-end test to the new controls and verify the md-only `space.unit` scenario

## 4. Preview message channel and showcase

- [x] 4.1 Ignore messages whose source is not the parent window in `preview.ts` and `fixture.ts`, and post to the iframe's origin in `main.ts`; verify with a Playwright test that a theme message from a second window leaves the preview unchanged
- [x] 4.2 Add `ion-title` to the toolbar and `ion-card-header` with title and subtitle to the card; verify the showcase test lists them and the compat matrix still passes on Ionic 8 and 9
- [x] 4.3 Verify with Playwright that the default theme leaves the title's computed font size equal to Ionic's native value in ios and md, and that setting `sizes.lg` to `1.5rem` changes it in both

## 5. Integration

- [x] 5.1 Run `pnpm -r test`, `pnpm registry:check`, `pnpm -r build` and `pnpm test:e2e`; verify all pass
