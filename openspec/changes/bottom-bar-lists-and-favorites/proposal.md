---
status: deferred
---

> Recorded on 2026-12-21 from the fleshing out of feature idea 62 ("Swipe actions
> and a bottom bar on phones"). Not scheduled. It builds on `phone-bottom-bar`, which is itself
> deferred and whose slots hold sections only.

## Why

The bottom bar's three slots hold sections. Many users work mostly in one or two lists, or in their
favorites, and those stay behind "More" and the drawer.

## What Changes

- Each of the bar's three pickers in Settings → "Bottom bar" also offers the user's lists and the
  entries of "My favorites", below the sections.
- A slot with a list shows the list's icon and name, cut off with an ellipsis; tapping it shows the
  list. A slot with a favorite behaves like that favorite in the sidebar.
- A slot whose list or favorite was renamed follows the rename. A slot whose list or favorite was
  deleted, also outside the plugin, falls back to its default section.

## Open decisions

- Whether a tag filter can take a slot (favorites may already cover this).
- Whether a slot can be changed from the bar itself, e.g. by a long press, instead of only in the
  settings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mobile`: "Bottom bar" (added by `phone-bottom-bar`) gains list and favorite slots.
- `settings`: the bar's pickers.

## Impact

- Requirements: modifies `mobile#Bottom bar` and [[openspec:settings#View preferences]]; uses
  [[openspec:sidebar#My lists]] and [[openspec:sidebar#My favorites]].
- lat.md: [[view#Phone layout]].
- Constraints: [[constraints#Vault files change outside the plugin]] (a list in a slot can be renamed
  or deleted at any time); [[constraints#Touch devices and small screens]] (long list names in a
  72 pixel slot).
- Code: the bar and its settings from `phone-bottom-bar`; the settings store a list by the same
  reference the favorites use.
