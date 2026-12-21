## ADDED Requirements

### Requirement: Goal field

A task or subtask line MAY contain goal fields, `[goal::[[Ship v2]]]`: an inline field whose value is
a wikilink. The plugin SHALL read each as one goal link and remove it from the title. It SHALL
recognize the configured goal field name and, unless another field is configured under that name, the
built-in names `goal` and `目标`. The wikilink MAY hold a path, an alias and a heading or block part;
the goal is the linked note. A plain-text value, `[goal::Ship v2]`, SHALL be read as a link to the
note of that name. A field MAY hold several wikilinks separated by commas, `[goal::[[Ship v2]], [[Learn Rust]]]`, each read as
one goal link. A field with an empty value SHALL stay part of the title. A second link to the
same note in one line SHALL be dropped. Goal fields SHALL be read before tags, so text inside the
link is never read as a tag.

When writing, the plugin SHALL write the goal fields after the order field and before the completion
date, in the order read, one field per goal under the configured field name, or as emoji shorthands (see
"Goal emoji shorthand"). A link that was read SHALL be written with
the wikilink as it was read; a plain-text value SHALL be written as a wikilink; a link the plugin
adds SHALL use the link text Obsidian generates for the goal note.

#### Scenario: Goal field is read
- **WHEN** the plugin reads `- [ ] Write release notes [goal::[[Ship v2]]] 📅 2026-12-20`
- **THEN** the task has the title `Write release notes`, the date 2026-12-20 and a goal link to `Ship v2`

#### Scenario: Place in the written line
- **GIVEN** the field names are the English defaults and emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] Write notes [goal::[[Ship v2]]] #work 📅 2026-12-20 [important::yes]`
- **THEN** the written line is `- [ ] Write notes #work 📅 2026-12-20 [important::yes] [goal::[[Ship v2]]]`

#### Scenario: Before the completion date and the block id
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [x] a [goal::[[Ship v2]]] ✅ 2026-12-19 ^abc`
- **THEN** the written line is `- [x] a [goal::[[Ship v2]]] ✅ 2026-12-19 ^abc`

#### Scenario: Several goal fields
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Learn Rust]]] [goal::[[Ship v2]]]`
- **THEN** the task has goal links to `Learn Rust` and `Ship v2`, and the line is written unchanged

#### Scenario: Path and alias are kept
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] Finish Dune [goal::[[Shixu/Goals/2027/Read 12 books|Books]]]`
- **THEN** the line is written unchanged

#### Scenario: Chinese field name
- **GIVEN** the goal field name is `goal` and emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [目标::[[Ship v2]]]`
- **THEN** the task has a goal link to `Ship v2` and the written line is `- [ ] a [goal::[[Ship v2]]]`

#### Scenario: Configured field name
- **GIVEN** the goal field name is `aim` and emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [aim::[[Ship v2]]]`
- **THEN** the task has a goal link to `Ship v2` and the line is written unchanged

#### Scenario: Plain-text value
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::Ship v2]`
- **THEN** the task has a goal link to `Ship v2` and the written line is `- [ ] a [goal::[[Ship v2]]]`

#### Scenario: Several links in one field
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Ship v2]], [[Learn Rust]]]`
- **THEN** the task has goal links to `Ship v2` and `Learn Rust`, and the written line is `- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]`

#### Scenario: Empty value
- **WHEN** the plugin reads `- [ ] a [goal::]`
- **THEN** the task has no goal link and the title `a [goal::]`

#### Scenario: Repeated link
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Ship v2]]] [goal::[[Ship v2]]]`
- **THEN** the written line is `- [ ] a [goal::[[Ship v2]]]`

#### Scenario: Text in the link is not a tag
- **WHEN** the plugin reads `- [ ] a [goal::[[Plans/Q1 #urgent fixes]]]`
- **THEN** the task has no tags and a goal link to `Plans/Q1 #urgent fixes`

#### Scenario: Goal field on a subtask
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes the task `- [ ] Release` with the subtask `  - [ ] Write changelog [goal::[[Ship v2]]]`
- **THEN** the subtask has a goal link to `Ship v2` and both lines are written unchanged

#### Scenario: Other wikilinks stay in the title
- **WHEN** the plugin reads `- [ ] Review [[Ship v2]] with Ana`
- **THEN** the task has no goal link and the title `Review [[Ship v2]] with Ana`

### Requirement: Goal emoji shorthand

A goal link MAY also be written as the emoji `🏁` followed by a wikilink, `🏁[[Ship v2]]`, once per
goal. The plugin SHALL always read this form, with or without a space after the emoji and with or
without the variation selector U+FE0F, and remove it from the title; it SHALL read it before tags
and before a custom repeat rule takes in the rest of the line. A `🏁` that is not followed by a
wikilink SHALL stay part of the title. With the setting "Use emoji shorthands" on, the plugin SHALL
write every goal link as `🏁[[link]]` without a space, in the place and order of the goal fields; with
it off (the default) it SHALL write the goal fields. The two forms MAY be mixed in one line when
reading.

#### Scenario: Shorthand is read
- **WHEN** the plugin reads `- [ ] Port the parser 🏁[[Ship v2]] 🏁[[Learn Rust]] 📅 2026-12-20`
- **THEN** the task has the title `Port the parser`, the date 2026-12-20 and goal links to `Ship v2` and `Learn Rust`

#### Scenario: Written as shorthands
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Ship v2]], [[Learn Rust]]] [important::yes]`
- **THEN** the written line is `- [ ] a ⏫ 🏁[[Ship v2]] 🏁[[Learn Rust]]`

#### Scenario: Written as fields
- **GIVEN** emoji shorthands are off and the goal field name is `goal`
- **WHEN** the plugin reads and writes `- [ ] a 🏁[[Ship v2]] 🏁[[Learn Rust]]`
- **THEN** the written line is `- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]`

#### Scenario: Space and variation selector
- **WHEN** the plugin reads `- [ ] a 🏁 [[Ship v2]] 🏁️[[Learn Rust]]` (with U+FE0F after the second emoji)
- **THEN** the task has goal links to `Ship v2` and `Learn Rust` and the title `a`

#### Scenario: Mixed forms
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] a 🏁[[Ship v2]] [goal::[[Learn Rust]]]`
- **THEN** the written line is `- [ ] a 🏁[[Ship v2]] 🏁[[Learn Rust]]`

#### Scenario: Path and alias are kept
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] Finish Dune 🏁[[Shixu/Goals/2027/Read 12 books|Books]]`
- **THEN** the line is written unchanged

#### Scenario: Before the completion date and the block id
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [x] a 🏁[[Ship v2]] ✅ 2026-12-19 ^abc`
- **THEN** the line is written unchanged

#### Scenario: Flag without a link
- **WHEN** the plugin reads `- [ ] Cross the finish line 🏁 in May`
- **THEN** the task has no goal link and the title `Cross the finish line 🏁 in May`

#### Scenario: After a custom repeat rule
- **WHEN** the plugin reads `- [ ] Long run 🔁 every 2 weeks on Sunday 🏁[[Half marathon]]`
- **THEN** the task has the repeat rule `every 2 weeks on Sunday` and a goal link to `Half marathon`

#### Scenario: Shorthand on a subtask
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes the task `- [ ] Release` with the subtask `  - [ ] Write changelog 🏁[[Ship v2]]`
- **THEN** the subtask has a goal link to `Ship v2` and both lines are written unchanged

#### Scenario: Setting does not rewrite files
- **GIVEN** a list file contains `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user turns "Use emoji shorthands" on
- **THEN** the file is unchanged until the list is saved again, and then contains `- [ ] a 🏁[[Ship v2]]`
