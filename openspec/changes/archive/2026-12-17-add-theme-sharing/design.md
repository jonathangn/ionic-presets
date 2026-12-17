# Design

## Context

- The playground already resolves assets and the preview relatively: Vite `base: "./"`, and `main.ts` sets the iframe to `new URL("preview.html", window.location.href)`. So a sub-path deploy should work; this change verifies it.
- `parseDocument` merges a partial document with the defaults and validates it, so a minimal document is enough to reproduce a full one.
- The store restores the autosaved document on start (`store.ts`, `restore`) and has one-step replacement through `importDocument`.
- The repository has no remote. Its local default branch is `master`; on GitHub it may become `main`.
- `playwright.config.ts` uses `channel: "chrome"` and a `line` reporter in CI, so no HTML report is produced there today.

## Goals / Non-Goals

**Goals:**
- Links short enough to paste in chat for typical themes, with no server.
- A deploy that cannot publish untested code.

**Non-Goals:**
- Supporting browsers without `CompressionStream` (Chrome 80+, Firefox 113+, Safari 16.4+ all have it).
- Pull request preview deploys.

## Decisions

### 1. Link format
`#theme=1.<payload>`, where `1` is the link format version and `payload` is base64url of `deflate-raw` compressed JSON `{ "d": <minimal document>, "o": <export options that differ from the defaults> }`. A newer format version is reported as "made with a newer version of the playground". Compression uses the browser's `CompressionStream` / `DecompressionStream`.
*Alternatives:* plain base64 JSON (links around 4–5 times longer); a compression library such as pako or lz-string (a dependency for something the platform provides).

### 2. Minimal documents in core
`minimalDocument(document)` returns `version` plus only the leaves that differ from `DEFAULT_DOCUMENT`; `modes`, `dark` and `components` are kept whole when non-empty, since their default is empty. Because `parseDocument(minimalDocument(d))` merges back with the same defaults, the round trip is exact. This is pure and lives in core with property-style tests over the built-in presets and generated edits.
*Alternatives:* a JSON diff library (more general than needed); always sending the full document (default theme alone is several kilobytes before compression).

### 3. Start-up handling
After the store restores the autosaved document and before the first render, `main.ts` reads `location.hash`. A valid link whose document equals the local one, or a local document equal to the defaults, loads without asking; otherwise `window.confirm` asks (the same pattern as "Reset all"). Loading goes through `importDocument` so it is one undo step, then options are applied. In every case the fragment is removed with `history.replaceState`, keeping path and query, so a reload does not repeat the prompt. Errors appear in the existing import-errors area.

### 4. Share UI
In the Presets section: a "Copy share link" button, a read-only field with the link, and a warning line when it is longer than 8,000 characters. The button is disabled while the document is invalid, like the CSS export.

### 5. Workflow structure
`.github/workflows/deploy.yml`:
- Triggers: `push` on all branches, `pull_request`, and `workflow_dispatch`.
- Job `test`: checkout, `pnpm/action-setup` (reads `packageManager`), `actions/setup-node` with Node 24 and the pnpm cache, `pnpm install --frozen-lockfile`, `pnpm -r test`, `pnpm registry:check`, `pnpm exec playwright install --with-deps chromium`, `pnpm test:e2e`, and on failure upload `playwright-report/`.
- Job `deploy`: `needs: test`, runs only when `github.ref_name == github.event.repository.default_branch` and the event is not a pull request; builds, then `actions/configure-pages`, `actions/upload-pages-artifact` with `apps/playground/dist`, and `actions/deploy-pages`. Permissions `pages: write` and `id-token: write`, environment `github-pages`.
- `concurrency: { group: pages, cancel-in-progress: false }` on the deploy job.
Gating on the default branch name, rather than hard-coding `master` or `main`, works whichever name GitHub ends up with.

### 6. Playwright in CI
When `CI` is set, the config drops `channel: "chrome"` (uses the bundled Chromium installed by the workflow) and adds an HTML reporter with `open: "never"` next to `line`, so a report exists to upload.

### 7. Sub-path check
A Playwright test serves the built `dist` under `/ionic-presets/` (via `vite preview --base /ionic-presets/` or, if that does not serve relative builds correctly, a small static server in the test) and checks that the app loads, the preview renders, an overlay opens and a share link points at `/ionic-presets/`.

## Risks / Trade-offs

- **The workflow cannot be run here** → validate it with `actionlint` if available and by running each step's command locally; the first real run happens after a remote is added and Pages is set to "GitHub Actions".
- **Very large themes give long links** → the 8,000-character warning; preset files remain the way to move large themes.
- **`window.confirm` blocks start-up** → acceptable and consistent with existing confirmation; it only appears when work would be lost.
- **A visitor's autosave is overwritten after accepting a link** → undo restores it within the session, and the prompt says the current theme will be replaced.
