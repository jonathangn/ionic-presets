# Proposal

## Why

Today a theme only leaves the playground through a manual download. Teams that keep a presets JSON in their repository need to regenerate `theme.css` in CI or a build script, check preset files in pull requests, and start new presets without opening a browser. The core package already does the work; it needs a command-line front end.

## What Changes

- A new `@ionic-presets/cli` workspace package with an `ionic-presets` command.
- `ionic-presets build <input>` turns a presets file (or a bare token document, or standard input) into CSS, with the same dark-mode, dark-class and legacy-alias options as the playground's export. Output is identical to the playground's for the same document and options.
- `ionic-presets validate <files...>` checks preset files and lists every error with its path, for CI.
- `ionic-presets init [file]` writes a starter presets file from a built-in preset or from a seed color (using the `add-seed-palettes` generator), refusing to overwrite without `--force`.
- Consistent exit codes (0 success, 1 invalid input, 2 usage error), `--help` and `--version`.
- Out of scope: publishing to npm, a watch mode, and editing an existing Ionic project's files in place.

## Capabilities

### New Capabilities
- `theme-cli`: the `ionic-presets` command, its subcommands, options, output and exit codes.

### Modified Capabilities

None.

## Impact

- New package `packages/cli`, bundled into one Node script with esbuild (new pinned dev dependency).
- The root `package.json` gains the CLI as a workspace dev dependency so `pnpm exec ionic-presets` works in the repository.
- Depends on `add-seed-palettes` for `init --seed`; apply that change first.
