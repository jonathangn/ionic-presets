# Design

## Context

- `packages/core` exports from TypeScript source (`"exports": { ".": "./src/index.ts" }`), which Vite and Vitest read directly but plain Node cannot run.
- The playground's export is `generateCss(document, options)` from the store, and preset files are `toPresetFile(document, name)` → `{ version, name, document }`. Playground import accepts either that wrapper or a bare document (`main.ts`, `importFile`).
- `parseDocument` returns every validation error with its path; `BUILT_IN_PRESETS` and, after `add-seed-palettes`, `seedPalette` / `applySeedPalette` provide starter documents.
- Node 24 and pnpm 12 are used locally.

## Goals / Non-Goals

**Goals:**
- One runnable script with no runtime dependencies to install.
- Command logic testable in-process, without spawning Node for every case.

**Non-Goals:**
- Publishing to npm, a watch mode, colored output, or a config file.

## Decisions

### 1. Bundle with esbuild into one ESM file
`packages/cli/src/cli.ts` is bundled with `esbuild --bundle --platform=node --format=esm --target=node20` into `dist/cli.js` with a `#!/usr/bin/env node` banner. The core's TypeScript source and Zod are inlined, so the core's TS-only `exports` need no change.
*Alternatives:* compile the core to `dist` and switch its exports with conditions (touches the playground and test resolution for no gain here); run through `tsx` (slow start and a runtime dependency).

### 2. Argument parsing with `node:util` `parseArgs`
Strict mode rejects unknown options, which maps to exit code 2. Each subcommand declares its own options; help text is generated from the same declarations so it cannot drift.
*Alternatives:* commander or yargs (a dependency for three subcommands).

### 3. `run(argv, io)` as the testable core
`run` takes the arguments and an `io` object (`stdout`, `stderr`, `readFile`, `writeFile`, `exists`, `readStdin`, `cwd`) and returns the exit code. `cli.ts` only wires real `process` streams and `node:fs`. Vitest covers every scenario through `run` with an in-memory `io`; one smoke test spawns the built `dist/cli.js` to check the shebang, bundling and a real file write.

### 4. Input handling
Input is parsed as JSON; if it has a `document` key it is treated as a presets file and its `document` is used, matching playground import. Validation and normalization go through `parseDocument`, so the CLI accepts exactly what the playground accepts.

### 5. `init` output
`init` writes `toPresetFile(document, name)` with two-space JSON and a trailing newline. `--preset` takes a built-in preset id; `--seed` builds a palette with `seedPalette` and applies it to the default document; passing both applies the palette on top of the preset. The default name is the file name without `.preset.json`.

### 6. Package wiring
`packages/cli/package.json` has `"bin": { "ionic-presets": "./dist/cli.js" }`, `"engines": { "node": ">=20" }`, `build` and `test` scripts. The root `package.json` adds it as a workspace dev dependency so `pnpm exec ionic-presets` works after `pnpm -r build`.

## Risks / Trade-offs

- **The bundle duplicates core code** → acceptable for a CLI; the core stays the single source and the bundle is rebuilt by `pnpm -r build`.
- **Parity with the playground could drift** → a Playwright test exports `theme.css` and a presets file from the playground and compares them with `build` output for the same options.
- **`init --seed` depends on `add-seed-palettes`** → apply that change first; the tasks note the order.
