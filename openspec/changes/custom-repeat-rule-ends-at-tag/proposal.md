## Why

A custom repeat rule (any text after `🔁` that is not `every [N] <unit>`) is read up to the next
attribute marker. The spec says it also ends at a tag, but the plugin does not stop there: it reads
`- [ ] a 🔁 每天 #work` as the rule `每天 #work` and the task gets no tag. The tag then does not show
in the sidebar or filters, and the task is shown with the repeat "每天 #work". Tags written by the
plugin come before `🔁`, so this hits lines the user wrote or edited by hand, which is common because
tags are usually typed at the end of a line.

## What Changes

- A custom repeat rule ends before a `#` that starts a tag (by the rules of "Tag recognition"), so
  the tag is read as a tag.
- A `#` that does not start a tag, e.g. inside a word (`C#`) or before a purely numeric text
  (`#3`), stays part of the rule.
- Standard rules (`every 2 weeks`) and rules that end at another marker are read as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`: "Repeat rule syntax" gains scenarios for a tag right after a custom rule, for
  text after that tag and for a `#` that does not start a tag. The requirement text already says
  that a tag ends the rule.

## Impact

- Code: the fallback for custom rules in `parseTaskLine` (`src/store.ts`), which today matches up to
  the next `📅 ⏳ 🛫 ⏰ ✅ ❌ [`. It can reuse the tag pattern from `src/tags.ts` (`TAG_IN_TEXT_RE`).
- Tests: `test/store.test.ts`.
- Users' files: a list whose lines have a tag after a custom rule is written differently the next
  time the plugin saves it: the tag moves before `🔁` (where the plugin writes tags) and is removed
  from the rule. Its text is kept.
