## MODIFIED Requirements

### Requirement: Waiting fields in a task line

The plugin SHALL read and remove from the title the field `[waiting::…]`, whose value names one or
more people separated by commas, each as a wikilink to the person's note (`[[Alice]]`) or as a
plain name, and the field `[since::YYYY-MM-DD]`, the day since when the task waits (one-digit months
and days accepted). An open task with at least one person SHALL be waiting. The plugin SHALL write
both fields after the blockers and before the completion date, `waiting` first, the people
separated by `, ` and each as it was written. A `since` field on a line without a waiting field
that names a person, and a waiting field without a value, SHALL stay part of the title, so a field
of the user's own with that name is not lost. Both are always written as fields; they have
no emoji.

#### Scenario: One person as a link
- **WHEN** the plugin reads `- [ ] Budget figures [waiting::[[Alice]]] [since::2026-12-10]`
- **THEN** the title is `Budget figures`, the task waits for `[[Alice]]` since 2026-12-10

#### Scenario: Several people, links and plain names
- **WHEN** the plugin reads `- [ ] a [waiting::[[People/Alice|Al]],Bob Smith]`
- **THEN** the task waits for `[[People/Alice|Al]]` and `Bob Smith`, and has no since date

#### Scenario: Round trip
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-20 [order::1] [waiting::[[Alice]], Bob] [since::2026-12-10]`
- **THEN** the written line is identical

#### Scenario: Canonical form
- **WHEN** the plugin reads and writes `- [ ] a [since::2026-12-3] [waiting:: [[Alice]],Bob ] 📅 2026-12-20`
- **THEN** the written line is `- [ ] a 📅 2026-12-20 [waiting::[[Alice]], Bob] [since::2026-12-03]`

#### Scenario: Since without waiting stays in the title
- **WHEN** the plugin reads and writes `- [ ] Job [since::2020-01-01]` and `- [ ] a [waiting::] [since::2026-12-10]`
- **THEN** neither task is waiting, the titles are `Job [since::2020-01-01]` and `a [waiting::] [since::2026-12-10]`, and the written lines are identical

#### Scenario: Completed task is not waiting
- **WHEN** the plugin reads `- [x] a [waiting::[[Alice]]] ✅ 2026-12-12`
- **THEN** the task is not waiting, and the field is kept when the list is saved
