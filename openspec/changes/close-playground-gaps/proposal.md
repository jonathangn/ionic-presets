# Proposal

## Why

Verification of the first playground release left three gaps. The preview iframe acts on messages from any window. The mode editor can only override `radius.md` per mode, although the token model and generator support every group. And typography rules replace Ionic's native text sizes at the defaults, so iOS titles shift from 17px / 600 to 1.25rem / 500 before the user has touched a typography token.

## What Changes

- The preview only acts on messages from the playground window that embeds it, and the playground posts to the preview's own origin instead of `*`.
- The mode editor can set and clear an override for any token in `colors`, `app`, `radius`, `space`, `typography`, `elevation` and `size`, per mode, and lists the overrides each mode has.
- Typography mappings are emitted only for tokens whose value differs from the default, so the defaults keep Ionic's native text in both modes. Once a size or weight changes, it applies globally as before. **BREAKING** for generated CSS: the default output no longer contains title, card-title, card-subtitle or button typography rules.
- The preview showcase gains a toolbar title, a card title and a card subtitle, so typography changes can be seen and tested.

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `playground-editor`: adds the preview message channel and mode override editing requirements, and adds titles to the component showcase.
- `theme-css-generator`: typography output becomes "native until edited".
- `design-tokens`: the defaults requirement states that default typography keeps Ionic's native text.

## Impact

- Code: `packages/core/src/generator.ts` (typography emission), `apps/playground/src/main.ts` (mode editor, post target), `apps/playground/src/preview.ts` (message check, showcase), core and playground tests, golden fixtures, core README.
- Generated CSS: projects that relied on the default title and card typography rules lose them; their titles return to Ionic's native sizes. No token document changes are needed.
- No new dependencies.
