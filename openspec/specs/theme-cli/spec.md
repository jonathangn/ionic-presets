# theme-cli Specification

## Purpose

The `ionic-presets` command builds, validates and creates theme preset files outside the browser, so themes can be generated in CI and build scripts from the same documents the playground uses.

## Requirements

### Requirement: Build theme CSS
`ionic-presets build <input>` SHALL read a presets file or a bare token document and write the generated CSS. With `--out <file>` it MUST write to that file, otherwise to standard output. An input of `-` SHALL be read from standard input.

#### Scenario: Build to a file
- **WHEN** the user runs `ionic-presets build brand.preset.json --out src/theme/theme.css`
- **THEN** `src/theme/theme.css` contains the generated CSS and the command exits with code 0

#### Scenario: Build to standard output
- **WHEN** the user runs `ionic-presets build brand.preset.json`
- **THEN** the CSS is written to standard output and nothing else is

#### Scenario: Bare document
- **WHEN** the input file contains a token document instead of a presets file
- **THEN** the CSS is generated from that document

#### Scenario: Standard input
- **WHEN** the user pipes a presets file into `ionic-presets build -`
- **THEN** the CSS is generated from the piped content

### Requirement: Build options
`build` SHALL accept `--dark-mode <none|system|class|always>`, `--dark-class <name>` and `--legacy-step-aliases`, with the same defaults and meaning as the playground's export options.

#### Scenario: System dark mode
- **WHEN** the user runs `build` with `--dark-mode system` on a document with dark overrides
- **THEN** the output contains a `prefers-color-scheme: dark` block

#### Scenario: Unknown dark mode
- **WHEN** the user passes `--dark-mode sometimes`
- **THEN** the command exits with code 2 and lists the allowed values

### Requirement: Same output as the playground
For the same document and options, `build` SHALL produce CSS byte-identical to the playground's `theme.css` export.

#### Scenario: Matching export
- **WHEN** a presets file exported from the playground is built with the options it was exported with
- **THEN** the output equals the `theme.css` the playground produced

### Requirement: Validate preset files
`ionic-presets validate <files...>` SHALL check each file and print, for every invalid file, its name and every error with its path. It MUST exit with code 0 when all files are valid and 1 otherwise.

#### Scenario: All valid
- **WHEN** every file passes validation
- **THEN** the command prints one line per file saying it is valid and exits with code 0

#### Scenario: One invalid
- **WHEN** one of three files has an invalid color and a negative radius
- **THEN** the command lists both errors with their paths for that file and exits with code 1

#### Scenario: Not JSON
- **WHEN** a file is not valid JSON
- **THEN** the command reports a parse error for that file and exits with code 1

### Requirement: Create a starter preset
`ionic-presets init [file]` SHALL write a presets file, by default `theme.preset.json`, in the same format the playground exports. `--preset <id>` SHALL start from a built-in preset, and `--seed <hex>` with optional `--variant` SHALL start from a generated seed palette. `--name` SHALL set the preset name. The command MUST NOT overwrite an existing file unless `--force` is given.

#### Scenario: Default starter
- **WHEN** the user runs `ionic-presets init` in an empty folder
- **THEN** `theme.preset.json` is written with the default document and the command exits with code 0

#### Scenario: From a seed
- **WHEN** the user runs `ionic-presets init --seed "#d81b60"`
- **THEN** the written document's primary color is `#d81b60` and it contains a dark palette

#### Scenario: Existing file
- **WHEN** the target file exists and `--force` is not given
- **THEN** the file is unchanged and the command exits with code 1 with a message suggesting `--force`

#### Scenario: Importable in the playground
- **WHEN** a file written by `init` is imported into the playground
- **THEN** the import succeeds

### Requirement: Exit codes and errors
The command SHALL exit with 0 on success, 1 when input is invalid or a file operation fails, and 2 for usage errors such as an unknown command, an unknown option or a missing argument. Errors MUST be written to standard error, never to standard output.

#### Scenario: Unknown command
- **WHEN** the user runs `ionic-presets compile`
- **THEN** the command exits with code 2 and the usage is printed to standard error

#### Scenario: Invalid document on build
- **WHEN** the user builds a file with a validation error
- **THEN** no CSS is written, the errors are printed to standard error with their paths, and the command exits with code 1

### Requirement: Help and version
`--help` SHALL print usage for the command or for a given subcommand, and `--version` SHALL print the CLI version. Both MUST exit with code 0.

#### Scenario: Subcommand help
- **WHEN** the user runs `ionic-presets build --help`
- **THEN** the options of `build` are printed and the command exits with code 0

### Requirement: Works offline
The command SHALL NOT make network requests.

#### Scenario: No network
- **WHEN** the command runs with networking disabled
- **THEN** every subcommand behaves the same
