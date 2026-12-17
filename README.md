# Ionic Theme Playground

Define an Ionic theme in one place: edit design tokens, preview them live on real Ionic
components, and export a theme stylesheet you drop into your own project.

Ionic's official tooling generates the nine theme colors only. Radius, spacing,
typography, elevation and component-level styling are still tuned by hand, one custom
property at a time, and Ionic exposes no global radius or spacing tokens. This repo adds a
small tokens-to-CSS core plus a playground that shows a theme across real components before
you commit to it.

## Repo layout

| Path | What it is |
| --- | --- |
| `packages/core` | Framework-agnostic core: token document schema, defaults, color math, component registry and the CSS generator. No DOM or browser APIs. |
| `packages/cli` | `ionic-presets` command: build CSS, validate preset files and create starter presets outside the browser. |
| `apps/playground` | Vite + TypeScript playground: token editors, live preview on Ionic components, CSS view, export and import, and share links. |
| `e2e` | Playwright suite for the playground and the Ionic 8 / 9 compatibility matrix. |
| `openspec` | OpenSpec change artifacts and specs. |

## Requirements

- Node.js 20 or newer
- pnpm (this repo is a pnpm workspace)

## Commands

Install dependencies for every workspace package:

```sh
pnpm install
```

Build the core package and the playground static site:

```sh
pnpm -r build
```

Run the unit tests (Vitest, core and playground):

```sh
pnpm -r test
```

Run the playground in development:

```sh
pnpm dev
```

That is shorthand for `pnpm --filter playground dev`, which serves the playground with Vite.

Run the Playwright suite. It builds the playground and serves the build with `vite preview` on
port 4173, which avoids the dev server's slow first load. If something is already serving port
4173 locally it is reused, so stop a stale server after changing code:

```sh
pnpm test:e2e
```

Regenerate the published JSON Schema after changing the token schema:

```sh
pnpm --filter @ionic-presets/core schema:generate
```

If you run in a sandbox where the XDG runtime directory is read-only and pnpm cannot
take its store lock, use the `./pn` wrapper in the repo root; it points pnpm at a writable
runtime directory and forwards every argument and command unchanged.

Check the component registry against the installed `@ionic/core` docs for Ionic 8 and 9:

```sh
pnpm registry:check
```

## Command-line interface

`@ionic-presets/cli` builds, validates and creates preset files outside the browser, so a theme
can be regenerated in CI or a build script. Build it with `pnpm -r build`, then run it through
pnpm:

```sh
pnpm exec ionic-presets build theme.preset.json --out src/theme/theme.css
pnpm exec ionic-presets build theme.preset.json --dark-mode system > theme.css
pnpm exec ionic-presets validate presets/*.json
pnpm exec ionic-presets init --seed "#d81b60"
pnpm exec ionic-presets --version
```

`build` output is byte-identical to the playground's `theme.css` export. See
[`packages/cli/README.md`](packages/cli/README.md) for every subcommand, option and exit code.

## Deploying the playground

The playground is published to GitHub Pages by `.github/workflows/deploy.yml`. On every push
and pull request the `test` job runs the unit tests, the registry check and the Playwright suite;
the `deploy` job then builds and publishes only for pushes to the repository's default branch
(a manual run with `workflow_dispatch` also deploys) and never for pull requests. A failing test
stops the deploy.

To enable it the first time:

1. Add a GitHub remote and push the default branch.
2. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to
   **GitHub Actions**.
3. Push to the default branch, or run the workflow from the **Actions** tab. The site appears at
   `https://<owner>.github.io/<repo>/`; the build uses relative asset paths, so it works from that
   sub-path.

Playwright's HTML report is uploaded as the `playwright-report` artifact when the end-to-end tests
fail, and is available for seven days under the workflow run's **Artifacts**.

The CI settings live in `playwright.config.ts`: when `CI` is set, the run uses Playwright's bundled
Chromium (install it with `pnpm exec playwright install chromium`) and writes the HTML report. To run
the same way locally:

```sh
pnpm exec playwright install chromium
CI=1 pnpm test:e2e
```

## How it fits together

`@ionic-presets/core` exports the token document schema, the defaults, the color math and
`generateCss(document, options)`. The playground depends on it and never reimplements
generation, so the preview and the exported file come from the same code path.

The generated CSS is the public output: it is plain CSS, works unchanged on Ionic 8 and
Ionic 9, and is meant to be added to a project's theme stylesheet.
