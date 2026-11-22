# preset-import-export Specification

## Purpose

Moves themes in and out of the playground: exporting the generated CSS and a presets JSON, importing presets, offering built-in starting points, and keeping the user's work between visits.

## Requirements

### Requirement: Export theme CSS
The playground SHALL let the user download the generated CSS as a file named `theme.css` and copy it to the clipboard. The exported CSS MUST be identical to the CSS shown in the CSS view for the same options.

#### Scenario: Download
- **WHEN** the user chooses to download the CSS
- **THEN** a file named `theme.css` containing the generated CSS is saved

#### Scenario: Matches the view
- **WHEN** the user exports with the options currently selected
- **THEN** the exported file equals the CSS view's content

### Requirement: Export options
The export dialog SHALL expose `darkMode` (`none`, `system`, `class`, `always`), the dark class name, and `legacyStepAliases`. The chosen options MUST be applied to the CSS view and to the export.

#### Scenario: Change dark strategy
- **WHEN** the user selects `system` as the dark strategy
- **THEN** the CSS view and the exported file use a `prefers-color-scheme` block

### Requirement: Export blocked when invalid
Exporting CSS SHALL be unavailable while the document is invalid. The playground MUST say why and point to the invalid values.

#### Scenario: Invalid document
- **WHEN** the document has a validation error
- **THEN** the CSS export actions are disabled and an explanation lists the errors

### Requirement: Export presets JSON
The playground SHALL let the user download the current token document as a presets JSON file with a user-given name. The file MUST contain the schema version, the preset name and the full token document.

#### Scenario: Download preset
- **WHEN** the user names the preset `Brand A` and exports it
- **THEN** a JSON file is saved containing `version`, `name: "Brand A"` and the token document

### Requirement: Import presets JSON
The playground SHALL let the user import a presets JSON file by file selection or drag and drop. The file MUST be validated before it replaces the working document. An invalid file MUST leave the current document unchanged and show the errors.

#### Scenario: Valid import
- **WHEN** the user imports a valid preset file
- **THEN** the controls, preview and CSS view show the imported theme

#### Scenario: Invalid import
- **WHEN** the user imports a file that fails validation
- **THEN** the current document is unchanged and the errors are shown

#### Scenario: Not JSON
- **WHEN** the user imports a file that is not valid JSON
- **THEN** the playground shows a parse error and changes nothing

#### Scenario: Older version
- **WHEN** the user imports a preset with an older supported version
- **THEN** it is migrated and imported without losing values

### Requirement: Undoable import
Importing or applying a preset SHALL be one undoable step.

#### Scenario: Undo import
- **WHEN** the user imports a preset and then undoes
- **THEN** the document before the import is restored

### Requirement: Built-in presets
The playground SHALL include at least four built-in presets: one that reproduces the default Ionic look, one with large radii, one with square corners, and one with tight spacing. Applying one MUST replace the working document.

#### Scenario: Apply square preset
- **WHEN** the user applies the square-corner preset
- **THEN** every radius step except `full` resolves to `0`

#### Scenario: Default preset
- **WHEN** the user applies the default Ionic preset
- **THEN** the document equals the default token document

### Requirement: Autosave and restore
The playground SHALL save the working document locally in the browser after each valid change and restore it on the next visit. If local storage is unavailable, the playground MUST still work without saving and say so.

#### Scenario: Reload
- **WHEN** the user edits tokens and reloads the page
- **THEN** the edited document is restored

#### Scenario: Storage blocked
- **WHEN** the browser blocks local storage
- **THEN** the playground works normally and shows that changes will not be saved

#### Scenario: Corrupt saved data
- **WHEN** the saved document fails validation on load
- **THEN** the playground starts from the defaults and does not crash

### Requirement: Round-trip fidelity
Exporting a presets JSON and importing it again SHALL produce a document equal to the original and identical generated CSS for the same options.

#### Scenario: Round trip
- **WHEN** a document is exported and re-imported
- **THEN** the re-imported document equals the original and generates the same CSS
