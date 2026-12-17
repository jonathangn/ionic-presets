# Tasks

## 1. Minimal documents (core)

- [x] 1.1 Implement `minimalDocument`; verify unit tests that the default document reduces to `{ version }`, that every built-in preset and a set of edited documents round-trip exactly through `parseDocument`, and that `modes`, `dark` and `components` are kept whole
- [x] 1.2 Document `minimalDocument` in `packages/core/README.md`

## 2. Link encoding (playground)

- [x] 2.1 Implement encode and decode for `#theme=1.<payload>` with `deflate-raw` and base64url, including the export options; verify unit tests (jsdom or Node streams) for round trip, a corrupted payload, an unknown format version, and the default document fitting in under 100 characters

## 3. Share UI and start-up

- [x] 3.1 Add the Copy share link button, read-only link field and long-link warning to the Presets section, disabled for invalid documents; verify with Playwright that the link is copied and shown, and that the button is disabled for an invalid document
- [x] 3.2 Handle `#theme=` on start-up: load as one undo step, ask only when local work would be replaced, remove the fragment, and report invalid links in the import-errors area; verify Playwright tests for the fresh visit, declined prompt, undo, corrupted fragment and invalid-document scenarios
- [x] 3.3 Verify the round trip with Playwright: create a link, open it in a new browser context, and compare the CSS view
- [x] 3.4 Extend the existing no-network test to cover creating and opening a share link

## 4. Deploy

- [x] 4.1 Add `"packageManager": "pnpm@<local version>"` to the root `package.json`; verify `pnpm install --frozen-lockfile` still succeeds
- [x] 4.2 Update `playwright.config.ts` so CI uses the bundled Chromium and writes an HTML report; verify `CI=1 pnpm test:e2e` passes locally after `pnpm exec playwright install chromium` and produces `playwright-report/`
- [x] 4.3 Add the sub-path Playwright test serving the build under `/ionic-presets/`; verify it passes
- [x] 4.4 Write `.github/workflows/deploy.yml` with the test and deploy jobs, default-branch gating, permissions and concurrency from the design; verify with `actionlint` if available, otherwise by parsing the YAML and running each step's command locally
- [x] 4.5 Document the deploy in the root README: enabling Pages with "GitHub Actions", the default-branch rule, and where the test report appears; verify the documented local commands run as written

## 5. Integration

- [x] 5.1 Run `pnpm -r test`, `pnpm registry:check`, `pnpm -r build` and `pnpm test:e2e`; verify all pass
