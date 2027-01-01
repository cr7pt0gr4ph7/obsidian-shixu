---
status: deferred
---
## Why

The view's tooltips are set with the `tooltip(text, options)` attachment (`packages/shared/ui-controls/src/attach.ts`),
which writes `aria-label` and Obsidian's `data-tooltip-*` attributes at runtime. The Svelte compiler
can't see an `aria-label` set by an attachment, so every icon-only button warns with
`a11y_consider_explicit_label`, and `pnpm build` fails on warnings. Each of those buttons carries a
`<!-- svelte-ignore a11y_consider_explicit_label -->` comment instead. The comments also hide the
case the warning exists for: a button that really has no label.

## What Changes

- Write the tooltip in the markup again: `aria-label={text}` plus `data-tooltip-position`,
  `data-tooltip-gap`, `data-tooltip-delay` and `data-tooltip-classes` as plain attributes, with the
  same values the attachment writes today (no `data-tooltip-position` for `bottom`, the classes joined
  by spaces).
- Possibly a small helper that returns these attributes as an object for a spread
  (`{...tooltipAttrs(text, options)}`), if the compiler still checks the labels through it;
  otherwise the attributes are written out by hand.
- Remove every `svelte-ignore a11y_consider_explicit_label` comment, and the `tooltip()` attachment
  once nothing uses it.
- The tooltip placements stay as they are; users see no change.

## Impact

- Svelte components under `packages/plugin/src/view/**` that use `{@attach tooltip(...)}`.
- `lat.md/view.md` (Tooltips) and the decisions "Tooltip placement by position" and
  "Explicit-label warning ignored on tooltip buttons" in `lat.md/decisions.md`.
- No spec requirement changes.
