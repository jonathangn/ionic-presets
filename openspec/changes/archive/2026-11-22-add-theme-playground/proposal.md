# Proposal

## Why

Ionic's official tooling only generates the nine theme colors. Radius, spacing, typography, elevation and component-level styling are tuned by hand, one component variable at a time, and Ionic exposes no global radius or spacing tokens. There is no way to see a theme change across real Ionic components before copying CSS into a project. A playground built on a small tokens-to-CSS core gives teams one place to define a theme, preview it live, and export it.

## What Changes

- Add a framework-agnostic **core generator** that turns a design-token document (colors, shape, space, typography, elevation, size, component overrides, ios/md and dark variants) into a theme stylesheet for Ionic.
- Add a **web playground** (Vite + Ionic web components) with controls for every token group and a live preview of real Ionic components, switchable between ios and md modes and between light and dark.
- Add **export and import** of the generated theme CSS and of a presets JSON, plus a few built-in starter presets.
- Target **Ionic 9**; the output stays compatible with Ionic 8 (`--ion-background-color-step-*` names, `:root.ios` / `:root.md` mode overrides).
- Out of scope for this change: a CLI wrapper, Figma or design-tool sync, Material Design 3 seed-color palettes, a hosted backend or accounts, and automatic patching of an existing Ionic project.

## Capabilities

### New Capabilities
- `design-tokens`: the token document model, token groups and scales, defaults, validation, and the presets JSON schema.
- `theme-css-generator`: deterministic generation of Ionic-compatible CSS from a token document, including color shade/tint/contrast generation, mode and dark-mode output, and component override mapping.
- `playground-editor`: the playground UI for editing tokens and previewing the result live on real Ionic components.
- `preset-import-export`: exporting the generated CSS and presets JSON, importing presets, built-in starter presets, and persisting the working theme locally.

### Modified Capabilities

None. The project has no existing specs.

## Impact

- New code: a core package for the token model and generator, and a Vite playground app that depends on it. Both are greenfield.
- New dependencies: `@ionic/core` (v9, with v8 for compatibility checks), Vite, TypeScript, and a test runner.
- Output contract: the generated CSS is the public interface other projects consume, so its structure and variable names are specified and tested.
- No existing code, APIs or systems are affected.
