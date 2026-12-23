## Decisions

The reasons and rejected alternatives are in `lat.md/decisions.md` (see the proposal's Impact). In short:

- **Name taken before undo.** The deleted list returns under the next free name. Neither the new list
  nor the undo step is given up. Earlier undo steps of the deleted list go on working under that name.
- **Which list a logged change belongs to.** The list the logged renames lead to comes first, a list
  with the logged name second. A new list that took over an old name never gets the old list's changes.
- **Sidebar rows are links.** They hold the pin and `⋯` buttons, which a button may not.

## Limits

- Renames made outside the plugin, while the activity log was off, or whose entries have expired are
  not known and cannot be followed.
- Two identical entries of the same minute cannot be told apart when one is reverted.
