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

### Requirement: Create a share link
The playground SHALL create a link to itself whose URL fragment encodes the current token document and export options, and let the user copy it. The link MUST be shown in a read-only field as well, for browsers that block clipboard access. Creating a link MUST be unavailable while the document is invalid.

#### Scenario: Copy a link
- **WHEN** the user chooses to copy a share link
- **THEN** a link starting with the playground's own address and containing a `#theme=` fragment is placed on the clipboard and shown in the field

#### Scenario: Invalid document
- **WHEN** the document has a validation error
- **THEN** the share action is disabled

### Requirement: Compact share links
A share link SHALL encode only the values that differ from the default document, compressed, so the default document gives a fragment under 100 characters. When a link exceeds 8,000 characters the playground MUST warn that some apps may truncate it, and still create it.

#### Scenario: Default theme
- **WHEN** the user creates a link for the default document
- **THEN** the fragment after `#theme=` is under 100 characters

#### Scenario: Long link
- **WHEN** a link would exceed 8,000 characters
- **THEN** the playground shows the warning and still copies the link

### Requirement: Open a share link
When the playground starts with a valid `#theme=` fragment it SHALL load the encoded document and export options as one undoable step and remove the fragment from the address bar. If the local document differs from both the defaults and the shared document, the playground MUST ask before replacing it; declining keeps the local document.

#### Scenario: Fresh visit
- **WHEN** a visitor with no saved theme opens a share link
- **THEN** the shared theme is shown in the controls, preview and CSS view, and the address bar no longer contains the fragment

#### Scenario: Local work exists
- **WHEN** a visitor with a different saved theme opens a share link and declines the prompt
- **THEN** the saved theme stays loaded

#### Scenario: Undo after opening
- **WHEN** a visitor opens a share link and then undoes
- **THEN** the theme they had before is restored

### Requirement: Invalid share links
An invalid, corrupted or newer-version `#theme=` fragment MUST NOT change the local document. The playground SHALL say that the link could not be opened and why, and remove the fragment.

#### Scenario: Corrupted fragment
- **WHEN** the playground starts with `#theme=` followed by text that does not decode
- **THEN** the local document is unchanged and a message says the link could not be read

#### Scenario: Invalid document in a link
- **WHEN** the fragment decodes to a document with a validation error
- **THEN** the local document is unchanged and the message lists the errors

### Requirement: Share link round trip
Opening a share link SHALL reproduce the shared document and export options exactly, so the generated CSS is identical.

#### Scenario: Round trip
- **WHEN** a link is created and opened in a fresh browser
- **THEN** the generated CSS equals the CSS at the time the link was created

### Requirement: Share links stay client-side
Creating and opening a share link MUST NOT send the theme to any server. The theme SHALL travel only in the URL fragment.

#### Scenario: No requests
- **WHEN** a share link is created and opened
- **THEN** no network request carries the encoded theme
