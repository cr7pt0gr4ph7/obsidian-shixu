## MODIFIED Requirements

### Requirement: Link types

Every link SHALL have a type, which decides its icon and the tooltip of that icon. There SHALL be two
types: `link`, with the icon `link` and the tooltip "Link", and `source`, the note a task was captured
from (see task-capture "Source link"), with Lucide's `redo-2` icon flipped vertically and the tooltip
"Source". Links of both types SHALL be listed, opened, removed and reordered alike.

#### Scenario: Type of a link
- **GIVEN** a task with the link `[[Plan]]`
- **WHEN** it is opened in the drawer
- **THEN** the link's row starts with the icon `link`, whose tooltip is "Link"

#### Scenario: Source link in the drawer
- **GIVEN** the task `- [ ] Send the slides ↪️[[Meeting notes#Agenda]]`
- **WHEN** it is opened in the drawer
- **THEN** the section lists `Meeting notes#Agenda` with the flipped `redo-2` icon, whose tooltip is "Source"
- **WHEN** the user clicks it
- **THEN** the heading `Agenda` of the note `Meeting notes` is opened

#### Scenario: Row icons per type
- **GIVEN** a task with a source link and a link
- **THEN** its row shows the link icon and the source icon

### Requirement: Links in a task line

The plugin SHALL read the links of a task from `[link::…]` fields with one or more links separated by
commas, and from `🔗` followed by a link, in both forms on one line. A link SHALL be a wikilink
(`[[Note]]`, `[[Note#Part|Alias]]`), a Markdown link to a web address (`[Title](https://…)`) or a web
address starting with `http://` or `https://`. Links SHALL be kept as written, and a link written twice
SHALL count once. A field with any other value SHALL stay in the title. If nothing would be left as
the title, the links SHALL stay in the title instead. Source links SHALL be read the same way from
`[source::…]` fields and from `↪️` (also without the variation selector, `↪`) followed by a link.

The plugin SHALL write the links after the waiting fields and before the completion date, the source
links first, each type as one field or, with "Use emoji shorthands" on, as one `↪️` or `🔗` per link.
The field names SHALL be configurable like the others ("Link field", "Source field"); the built-in
names `link` and `链接`, and `source` and `来源`, SHALL always be read, unless another field has that
name.

#### Scenario: Field form
- **GIVEN** the task `- [ ] a [link::[[Plan#Budget|Budget]], https://example.com/x#y, [Site](https://example.com)]`
- **THEN** its title is `a` and it has these three links

#### Scenario: Emoji form
- **GIVEN** the task `- [ ] a 🔗[[Plan]] 🔗https://example.com 📅 2026-12-07`
- **THEN** its title is `a` and it has the links `[[Plan]]` and `https://example.com`

#### Scenario: Written as a field
- **GIVEN** "Use emoji shorthands" is off
- **WHEN** a list with the task `- [ ] a 🔗[[Plan]] 🔗[[Plan#Budget|Budget]] 📅 2026-12-07` is saved
- **THEN** the task is written as `- [ ] a 📅 2026-12-07 [link::[[Plan]], [[Plan#Budget|Budget]]]`

#### Scenario: Written as emojis
- **GIVEN** "Use emoji shorthands" is on
- **WHEN** a list with the task `- [ ] a [link::[[Plan]], [[Plan#Budget|Budget]]]` is saved
- **THEN** the task is written as `- [ ] a 🔗[[Plan]] 🔗[[Plan#Budget|Budget]]`

#### Scenario: Other values stay in the title
- **GIVEN** the task `- [ ] a [link::see below]`
- **THEN** its title is `a [link::see below]` and it has no links

#### Scenario: Task with nothing but links
- **GIVEN** the task `- [ ] [link::[[Plan]]]`
- **THEN** its title is `[link::[[Plan]]]` and it has no links

#### Scenario: Configured field name
- **GIVEN** the link field is named `ref`
- **WHEN** a list with the task `- [ ] a [link::[[Plan]]]` is saved
- **THEN** the task is written as `- [ ] a [ref::[[Plan]]]`

#### Scenario: Source link forms
- **GIVEN** the tasks `- [ ] a ↪️[[Meeting notes]]`, `- [ ] b ↪[[Meeting notes]]` and `- [ ] c [来源::[[Meeting notes]]]`
- **THEN** their titles are `a`, `b` and `c`, and each has the source link `[[Meeting notes]]`

#### Scenario: Source links first
- **GIVEN** "Use emoji shorthands" is off
- **WHEN** a list with the task `- [ ] a 🔗https://example.com ↪️[[Meeting notes]] 📅 2026-12-07` is saved
- **THEN** the task is written as `- [ ] a 📅 2026-12-07 [source::[[Meeting notes]]] [link::https://example.com]`
