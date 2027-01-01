## Context

The header's search box keeps its text in `ctx.query`. `matchesText` (`packages/plugin/src/view/filters.ts`) tests it
as one lowercase substring against a task's title, note, tags and list name, and against its
subtasks. `matchesQuery` combines it with the tag and list filters in `ctx.filters`; the boards add
their quick filters, and four of them (`ListBoard`, `QuadrantBoard`, `QuadFilterBar`,
`UndatedBoard`) show closed tasks while `ctx.query` is not empty. `otherMatches`
(`packages/plugin/src/view/searchMatches.svelte.ts`) runs the same text over all lists. The memo list filters memo
names with the same box.

Relative dates exist only inside the quick-add parser (`parseSmartInput` in
`packages/shared/task-parser/src/quickAdd/quickAdd.ts`), which finds date words anywhere in a title and removes them. Its keyword
tables cover English and Chinese.

The plugin offers nothing to other plugins yet.

Constraints that bind the design:

- [[lat.md/constraints#Constraints#Obsidian tag syntax]] constrains the value of `tag:`.
- [[lat.md/constraints#Constraints#Inline field syntax]] constrains the square-bracket form: a
  field name cannot contain `[`, `]` or `::`, so `[name::value]` can be split without ambiguity.
- [[lat.md/constraints#Constraints#Input method editors]] constrains the box and the operator list:
  no reading of the text and no key handling while a character is composed.
- [[lat.md/constraints#Constraints#Touch devices and small screens]] constrains the operator list
  and the problem line: no hover, and room only below the single-row header.
- Obsidian's search syntax (https://obsidian.md/help/plugins/search) is the model a user's guesses
  come from. This is a new constraint to record: "Obsidian search syntax".

## Goals / Non-Goals

**Goals:**

- A user who knows Obsidian's search can guess a query; a user who types one word sees what they
  see today.
- One module that reads, writes and evaluates queries, without view or Obsidian dependencies, for
  the search box now and saved filters, embedded lists, links and rules later.
- Every text has a tree, every tree a canonical text, and the two round-trip.
- New operators can be added without changing the meaning of stored queries.

**Non-Goals:**

- Suggestions for operator values while typing, chips per term and coloring inside the box.
- Chinese operator names.
- Turning the filter controls into query text, or the other way round.
- Sorting, grouping or limiting results in the query (`sort:`, `limit:`).
- Protection against slow regular expressions.

## Decisions

1. **Obsidian's grammar, task-sized meaning.** Words, phrases, `OR`, `-`, parentheses, regular
   expressions, `name:value` and square brackets are read as Obsidian reads them, with `OR` binding
   weaker than a space. Where Obsidian matches a note, Quiet Tasks matches a task: `file:` and `path:` are
   the list's file, `content:` title and note, `line:` the title or one note line. `section:` and
   `block:` are reported as unsupported instead of being searched as text, so a pasted Obsidian
   query fails visibly.
   - motivated_by: the new constraint "Obsidian search syntax".
   - *Alternative:* a syntax of our own (`@list`, `!important`). Shorter, but nobody can guess it,
     and it would need its own escaping rules. Rejected.
   - *Alternative:* the Tasks plugin's line-based filter language (`due before tomorrow`). Readable,
     but one filter per line does not fit a search box, and it has no free text terms. Rejected.

2. **The query and the filter controls stay separate.** `ctx.query` and `ctx.filters` remain two
   states that are combined; a click never writes into the box, and the query stays one pill.
   Decided by the user.
   - *Alternative:* the controls write the query (`tag:#x` appears in the box). One source of truth,
     but "A click replaces the filters" and "Shift+click replaces the opposite" would have to edit
     free text that may hold `OR` and parentheses, "Matches in other views" and "Hide completed
     tasks" tell the search from the tag filter, and a tag tap would open the collapsed search box
     on phones. Rejected.
   - *Alternative:* separate states with a chip per term. Deferred as `search-query-term-chips`.

3. **Each task and subtask is tested on its own; a parent is shown for a matching subtask.** This
   is what `matchesText` and the tag filters already do, including the detail that `-#x` hides only
   tasks tagged directly, so existing scenarios hold. It gives `call status:open` an unsurprising
   meaning (both on the same task).
   - *Alternative:* test a task together with its subtasks as one unit, as Obsidian tests a note.
     `status:done tag:#x` would then match a task with one done subtask and another tagged one.
     Rejected.

4. **A tree that keeps what was typed, and a canonical text for it.** The tree keeps word versus
   phrase, nesting and order, and drops only spelling (aliases, case, bracket form, punctuation
   variants). `serializeQuery` writes one spelling per tree. This follows
   [[lat.md/decisions#Decisions#Read leniently, write canonically]], the rule the list files obey.
   Requested by the user, including separate `word` and `phrase` nodes.
   - Consequence: the parser must not flatten or simplify (`(a b) c` stays nested), or a tree built
     by another feature would not come back the same.
   - Consequence: a `word` needs an escape for every character that would end or change it. A
     backslash before the character was chosen over quoting, because quoting would turn the node
     into a `phrase`.
   - Consequence: every colon in a word is escaped (`10\:30`), so that adding an operator named
     `10` or `estimate` later cannot change a stored query.

5. **`error` nodes inside the tree.** `parseQuery` never throws and never returns "no tree". A
   term that cannot be read becomes an `error` node in its place, holding the term's text as typed
   and a code; the terms around it are read as usual. Requested by the user, who chose this over one
   `error` node for the whole text.
   - The round trip needs an `error` to mean the same wherever it stands. So its text is always one
     complete term (a quote or parenthesis closed by the end of the text is added to it), and an
     operator that takes no query becomes an `error` as a whole, name and value.
   - A dangling `OR` and a stray `)` cannot be `error` nodes: between two terms `OR` is an operator
     again, and inside a group `)` closes it, so a tree holding one could not be written back. They
     are repaired silently instead, like an open quote: left out, without a node. This also fits
     typing, where `invoice OR ` is a query in the making and not a mistake.
   - The node holds no position and no message. A position differs between a text and its canonical
     form, the engine's message for a regular expression between devices; either would break the
     equality of trees. Positions come from a separate function over the text.
   - *Alternative:* one `error` node for the whole text. Trivial to write back, but one mistake
     hides every readable term from the callers, and the view needs a remembered "last readable
     query" to keep its rows. Rejected by the user.

6. **A query with problems is matched without them in the view, and not at all by the API.** The
   view leaves out the `error` nodes and what they leave empty, and filters by the rest, so the rows
   follow the query while a term is wrong or unfinished; no state besides the text is needed.
   `queryTasks` returns nothing for a query with a problem: a plugin or a rule must not act on more
   tasks than its query meant.
   - *Alternative:* an `error` matches nothing. `invoice date:tom` would empty the board at every
     keystroke of the date. Rejected for the view.
   - *Alternative:* fall back to searching the raw text as one phrase. The board would jump between
     unrelated result sets. Rejected.

7. **Exact tags, with a trailing slash for nested ones; subtasks as in the tag filter.** `tag:` and
   `context:` look at the task and the tasks below it, but under `-` at the task itself, as the tag
   filter does; `tag-any:` / `tag-self:` (and the same for `context`) fix one of the two. Decided by
   the user.
   Exact tags: `tag:#work` matches only `#work`, like a
   click on the tag; `tag:#work/` matches the tags below it. Decided by the user, so that click and
   query agree.
   - -contradicts: the new constraint "Obsidian search syntax", where `tag:#work` includes nested
     tags. Accepted knowingly; the user documentation lists it under the differences.

8. **`date:` for the planned days, `due:` for the deadline.** A task's own date is called "date" in the data
   model ([[lat.md/data-model#Data model#Task dates]]). `date:` matches when the span from start to
   date touches the value, and uses the deadline of a task with neither, which makes `date:today` equal
   to the "Today" quick filter; comparisons use the last day. `due:` was not offered at first, so that
   the deadline could take the name; it now means `deadline:`, and `scheduled:` means `date:`.
   Decided by the user.

9. **Date values from quick add's words, hyphenated.** The date words of quick add (both languages)
   move into a shared function that reads one date value; quick add keeps finding them in running
   text. A value cannot contain a space outside quotes, so multi-word values have a hyphenated form
   (`next-friday`), which is also the canonical one. Periods, offsets, comparisons and ranges are
   added on top. `M/D` means the current year; quick add's "next year if long past" rule suits new
   tasks, not searches that look back.

10. **English operator names; fields in brackets follow the file format.** Operator names and
    their fixed values are English only for now (decided by the user). Inside square brackets the
    field name is looked up as in a task line, per
    [[lat.md/decisions#Decisions#Configurable field names]] and
    [[lat.md/decisions#Decisions#Configured field names shadow built-in names]], because the form
    exists so that a field can be copied from a task line. The tree and the canonical text hold the
    English operator, so stored queries do not depend on the settings.

11. **"Hide completed" follows the kind of query.** A query that looks for text shows closed tasks,
    as today. A query of operators only follows the toggle, so that typing `is:important` and
    clicking "Important" agree, unless it asks for closed tasks itself. The rule is a function of
    the tree, used by the four boards instead of `!ctx.query`.

12. **Compile once, match many.** `compileQuery(tree, now)` resolves dates to `YYYY-MM-DD` bounds,
    lowercases text and compiles regular expressions; `matches` is then a few string searches per
    text node, as before. The view compiles when the text changes and when the day changes.

13. **A small public API.** `plugin.queries` exposes `parseQuery`, `serializeQuery` and `queryTasks`.
    Trees are plain JSON data without class instances, so they can be stored by saved filters and
    by other plugins.

## Risks / Trade-offs

- [Texts typed today change their meaning: `"`, `(`, a leading `-`, `/…/`, `[…]`, `OR`, a known
  `name:`] → A word finds what it found; the operator list and the problem line explain the rest;
  the release notes name the change.
- [Several words now match apart instead of as one text] → Every task found before is still found;
  quotes give the old behavior.
- [Exact `tag:` surprises Obsidian users] → Listed under the differences in the documentation; the
  operator list's description of `tag:` mentions the trailing slash.
- [A regular expression can be slow on long notes] → Accepted, as in Obsidian.
- [Adding an operator later changes hand-typed texts that used the name as a word] → Stored queries
  are safe through the escaped colon; mention new operator names in release notes.
- [Moving the date words out of quick add can change quick add] → The existing quick-add tests must
  pass unchanged.

## Migration Plan

No data changes. `ctx.query` stays a string. The change can be reverted by restoring the old
`matchesText` call sites.

## Open Questions

- How a stored query with a problem behaves (a saved filter, an embedded list): leniently like the
  search box or strictly like `queryTasks`. Left to the changes that add those features.
