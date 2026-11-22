# Proposal

## Why

The playground runs only on a developer's machine, and the only way to hand a theme to someone else is to export a JSON file and send it. A hosted playground plus a link that carries the theme lets a designer send "this is the theme" in one message, and the receiver sees it immediately, with no server and no account.

## What Changes

- **Share link:** the playground can copy a link whose URL fragment encodes the current theme and export options. Opening the link loads that theme as one undoable step, asking first if it would replace unsaved local work. Invalid links leave the local theme alone and say why.
- The link only stores what differs from the defaults and is compressed, so typical themes give short links. The fragment is never sent to a server, which keeps the playground fully client-side.
- **GitHub Pages deploy:** a GitHub Actions workflow runs the unit and end-to-end tests, builds the playground and publishes it to GitHub Pages on every push to the default branch and on manual runs. A failing test stops the deploy.
- The playground build is checked to work when served from a sub-path, as GitHub Pages project sites are.
- Out of scope: short-link services, accounts, storing themes on a server, and preview deploys for pull requests.

## Capabilities

### New Capabilities
- `playground-deploy`: building, testing and publishing the playground to GitHub Pages.

### Modified Capabilities
- `preset-import-export`: adds creating and opening share links.

## Impact

- Core: a helper that reduces a document to its differences from the defaults and expands it back.
- Playground: share-link creation in the Presets section, and link handling on start-up.
- New files: `.github/workflows/deploy.yml`; `package.json` gains a `packageManager` field so CI uses the same pnpm version.
- `playwright.config.ts`: CI uses Playwright's bundled Chromium instead of the local Chrome channel.
- The repository has no GitHub remote yet; the workflow can only be run for real after one is added and Pages is set to "GitHub Actions" in the repository settings.
