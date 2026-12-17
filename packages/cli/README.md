# @ionic-presets/cli

`ionic-presets` builds, validates and creates theme preset files from the command line, so a
theme can be regenerated in CI or a build script from the same documents the playground uses.

## Install

The package is a workspace in this repository. Build it once, then run it through pnpm:

```sh
pnpm -r build
pnpm exec ionic-presets --version
```

## Commands

```
ionic-presets <command> [options]
```

| Command | What it does |
| --- | --- |
| `build <input>` | Build CSS from a presets file, a bare token document, or `-` for standard input. |
| `validate <file...>` | Validate preset files and list every error with its path. |
| `init [file]` | Write a starter presets file. |

Global options: `--help` / `-h`, `--version`.

### `build <input>`

Reads a presets file (`{ version, name, document }`) or a bare token document and writes the
generated CSS. The input `-` reads standard input. By default the CSS goes to standard output.

| Option | Meaning |
| --- | --- |
| `--out <file>` | Write the CSS to a file instead of standard output. |
| `--dark-mode <none\|system\|class\|always>` | Dark mode strategy. Default `none`. |
| `--dark-class <name>` | Class selector for the `class` strategy. Default `.ion-palette-dark`; a leading `.` is added if missing. |
| `--legacy-step-aliases` | Also emit the legacy `--ion-color-step-*` aliases. |

The output is byte-identical to the playground's `theme.css` export for the same document and
options.

```sh
ionic-presets build brand.preset.json --out src/theme/theme.css
ionic-presets build brand.preset.json --dark-mode system > theme.css
cat brand.preset.json | ionic-presets build -
```

### `validate <file...>`

Checks each file and prints one line per valid file, or lists every error with its path for an
invalid one. Exits `0` when every file is valid and `1` otherwise.

```sh
ionic-presets validate presets/*.json
```

### `init [file]`

Writes a presets file in the same format the playground exports. The default file is
`theme.preset.json`.

| Option | Meaning |
| --- | --- |
| `--preset <id>` | Start from a built-in preset. Ids: `default`, `large-radii`, `square-corners`, `tight-spacing`. |
| `--seed <hex>` | Start from a generated seed palette (3- or 6-digit hex). |
| `--variant <brand\|tonal-spot\|vibrant>` | Seed palette variant. Default `brand`. |
| `--name <name>` | Preset name. Defaults to the file name without `.preset.json`. |
| `--force` | Overwrite the target file if it exists. |

Passing both `--preset` and `--seed` applies the palette on top of the preset.

```sh
ionic-presets init
ionic-presets init acme.preset.json --name "Acme"
ionic-presets init --seed "#d81b60"
ionic-presets init --preset large-radii --seed "#d81b60" --variant vibrant --force
```

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success. |
| `1` | Invalid input, an invalid document, or a file operation failed. |
| `2` | Usage error: unknown command, unknown option, a missing argument, or an option value that is not allowed (`--dark-mode`, `--preset`, `--variant`). |

Errors are written to standard error; standard output carries only the requested CSS, the
validation report, or the confirmation from `init`.
