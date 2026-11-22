# Design

## Context

- `packages/core/src/registry.ts` holds seven typography entries (title, card title, card subtitle and button weight). They are `selector` entries, so the generator emits them in the fallback section on every run (`generator.ts`, `fallbackRules` via `registryFilter`).
- Mode sections already emit a component rule only when the mode value differs from the base value (the `componentChanged` loop in `generateCss`).
- The mode editor in `apps/playground/src/main.ts` (`buildModeEditor`, `updateModeOverride`) edits one field per mode, `modes.<mode>.radius.md`. The end-to-end test `editors.spec.ts` ("an iOS-only radius override...") drives it through `data-testid="mode-override-ios"`.
- `preview.ts` and `fixture.ts` accept any message, and `main.ts` posts with target origin `*`. The preview is same-origin (`preview.html` from the same Vite build).
- The showcase has no `ion-title`, `ion-card-title` or `ion-card-subtitle`, so typography mappings have nothing visible to act on.

## Goals / Non-Goals

**Goals:**
- Typography that is native at the defaults, using the same comparison rule in base and mode output.
- A mode editor that covers every token group without one hand-written grid per group.

**Non-Goals:**
- Applying "native until edited" to radius, space or size. Those keep the current global mapping; the user asked about typography only.
- Per-mode component overrides (`modes.ios.components`). The schema does not allow them and this change does not add them.

## Decisions

### 1. Emit-when-changed is a registry flag
Typography entries get `emit: "when-changed"`. For those entries the global fallback pass skips any entry whose resolved value equals `resolveReference(entry.token, DEFAULT_DOCUMENT)`. Mode sections need no change: they already emit only when the mode value differs from the base value, which covers "only the ios size changed".
*Alternatives:* hard-code a typography check in the generator (works, but hides the rule outside the data-driven registry); compare against Ionic's native values (they differ per mode, so there is no single value to compare with).

### 2. Token paths and override helpers live in core
A `TOKEN_PATHS` table in core lists every overridable token path with its value kind (`color`, `length`, `multiplier`, `weight`, `shadow`, `text`). Pure helpers `getModeOverride(document, mode, path)` and `setModeOverride(document, mode, path, value | null)` set a value or remove it, pruning empty groups and an empty mode. The playground builds its controls from the table.
*Alternatives:* keep the paths in the playground (the CLI and future features could not reuse them, and the logic would only be tested end to end).

### 3. Mode editor layout
One mode selector (ios / md), a group selector, a token selector filtered by group, a value control chosen by kind (color picker plus hex for colors, text for lengths, shadows and font stacks, number for multipliers and weights), and Set / Clear buttons. Below it, a list of the selected mode's overrides, each with its own Clear button. Errors whose path starts with `modes.<mode>.<path>` show next to the value control, keeping the typed text.
*Alternatives:* a full grid of every token per mode (about 40 fields per mode and hard to scan); a JSON text area (no per-field validation feedback).

### 4. Message channel checks the source
The preview and fixture pages ignore a message unless `event.source === window.parent`. The playground posts to the preview iframe's origin, derived from its `src` with `new URL(src, location.href).origin`. Same-origin is the only supported setup, so a source check is enough; an origin check would add nothing.

### 5. Showcase titles
The toolbar gets an `ion-title`, and the card gets an `ion-card-header` with `ion-card-title` and `ion-card-subtitle`. Existing measurements in `compat.spec.ts` keep their selectors, so they stay valid.

## Risks / Trade-offs

- **Existing users lose default typography rules** → called out as BREAKING in the proposal; titles return to Ionic's own sizes, which is the intent.
- **"Changed" means "differs from the default", not "the user edited it"** → setting a token back to its default value removes its rules. This is deterministic and keeps generation a pure function of the document.
- **The golden fixtures and README example change** → regenerate them and review the diff, which should only remove the typography fallback rules.

## Migration Plan

No document migration. Regenerated CSS drops the default typography rules; anyone who wants the previous md-valued titles sets `typography.sizes.lg` or `weights.medium` explicitly.
