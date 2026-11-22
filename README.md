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
| `apps/playground` | Vite + TypeScript playground: token editors, live preview on Ionic components, CSS view, export and import. |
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

## How it fits together

`@ionic-presets/core` exports the token document schema, the defaults, the color math and
`generateCss(document, options)`. The playground depends on it and never reimplements
generation, so the preview and the exported file come from the same code path.

The generated CSS is the public output: it is plain CSS, works unchanged on Ionic 8 and
Ionic 9, and is meant to be added to a project's theme stylesheet.
