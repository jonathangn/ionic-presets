# Spec Delta

## ADDED Requirements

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
