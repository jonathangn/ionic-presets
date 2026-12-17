# Tasks

Apply `add-seed-palettes` before this change; `init --seed` uses its generator.

## 1. Package setup

- [x] 1.1 Create `packages/cli` with `package.json` (bin, engines, build and test scripts), `tsconfig.json`, Vitest config and a pinned `esbuild` dev dependency; verify `pnpm install` and `pnpm --filter @ionic-presets/cli build` produce `dist/cli.js` with the shebang
- [x] 1.2 Add the CLI as a workspace dev dependency of the root package; verify `pnpm exec ionic-presets --version` prints the version after `pnpm -r build`

## 2. Command framework

- [x] 2.1 Implement `run(argv, io)` with subcommand dispatch, `parseArgs` strict mode, generated help and `--version`; verify unit tests for unknown command and unknown option (exit 2, usage on standard error) and subcommand help (exit 0)

## 3. Subcommands

- [x] 3.1 Implement `build` with file, bare-document and standard-input input, `--out`, `--dark-mode`, `--dark-class` and `--legacy-step-aliases`; verify unit tests for each build scenario, the unknown dark mode, and invalid input (exit 1, errors on standard error, no CSS written)
- [x] 3.2 Implement `validate` for several files; verify unit tests for all valid, one invalid with two errors, and a non-JSON file
- [x] 3.3 Implement `init` with `--preset`, `--seed`, `--variant`, `--name` and `--force`; verify unit tests for the default starter, the seed scenario, refusing to overwrite, and that the written file passes `parseDocument`
- [x] 3.4 Add a smoke test that spawns the built `dist/cli.js` to run `init` and then `build --out` in a temporary folder; verify the CSS file is written and the exit codes are 0

## 4. Parity and docs

- [x] 4.1 Add a Playwright test that exports `theme.css` and a presets file from the playground with `--dark-mode system` equivalents, runs `build` on the preset, and compares the CSS byte for byte
- [x] 4.2 Write `packages/cli/README.md` with each subcommand, its options and exit codes, and add a CLI section to the root README; verify each documented command runs as written

## 5. Integration

- [x] 5.1 Run `pnpm -r test`, `pnpm -r build` and `pnpm test:e2e`; verify all pass
