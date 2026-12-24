## MODIFIED Requirements

### Requirement: Links in a task line

The plugin SHALL read the links of a task from `[link::…]` fields with one or more links separated by
commas, and from `🔗` followed by a link, in both forms on one line. A link SHALL be a wikilink
(`[[Note]]`, `[[Note#Part|Alias]]`), a Markdown link to a web address (`[Title](https://…)`) or to a mail
(`[Subject](mid:…)`, with the `Message-ID` of the mail), or a web address starting with
`http://` or `https://`. The `Message-ID` SHALL be kept unencoded, also with `%`, `/`, `?`, `#`,
brackets and parentheses in pairs. A `mid:` address outside a Markdown link SHALL be no link. Links SHALL be kept as written, and a link written twice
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

#### Scenario: Mail link
- **GIVEN** the task `- [ ] Answer Bob [link::[Invoice](mid:abc+1@example.com)]`
- **THEN** its title is `Answer Bob` and it has the link `[Invoice](mid:abc+1@example.com)`

#### Scenario: Mail id with brackets
- **GIVEN** the task `- [ ] a [link::[Invoice](mid:a+b=c%d(e)/?#@[192.0.2.1])]`
- **THEN** its title is `a` and it has the link `[Invoice](mid:a+b=c%d(e)/?#@[192.0.2.1])`

#### Scenario: Bare mail address
- **GIVEN** the task `- [ ] a [link::mid:abc@example.com]`
- **THEN** its title is `a [link::mid:abc@example.com]` and it has no links

### Requirement: Links in the drawer

The "Subtasks & Links" section of the detail drawer SHALL list the task's links among its open subtasks,
in the order they are written. Each link's row SHALL show its icon and its label: the alias or title if
it has one, otherwise what it points to. Clicking the label SHALL open the note, the web page in the
browser, or the mail in the program the system uses for `mid:` addresses. While the pointer is over the row, an `x` icon at its right end SHALL remove the link; on touch
devices it SHALL always be visible. Links SHALL be reordered like subtasks, also between them.

If the task has links, a badge with a link icon and their number SHALL be shown before the subtask
count in the heading, with the tooltip "N links". The "New task" dialog SHALL not show links.

#### Scenario: Links and subtasks in order
- **GIVEN** a task with the open subtask `s1`, the link `[[Plan|My plan]]` and the open subtask `s2`
- **WHEN** it is opened in the drawer
- **THEN** the section lists `s1`, `My plan` and `s2`

#### Scenario: Link badge
- **GIVEN** a task with two links and one open subtask
- **WHEN** it is opened in the drawer
- **THEN** the heading shows a badge `2` with the tooltip "2 links", followed by `0/1`

#### Scenario: Open a link
- **WHEN** the user clicks the link `[[Plan#Budget]]`
- **THEN** the part `Budget` of the note `Plan` is opened
- **WHEN** the user clicks the link `https://example.com`
- **THEN** the page is opened in the browser

#### Scenario: Remove a link
- **WHEN** the user clicks the `x` icon of a link
- **THEN** the link is removed from the list file, and undoing brings it back

#### Scenario: Move a link
- **GIVEN** the task `a` with the link `[[Plan]]` followed by the subtask `s`
- **WHEN** the user moves the link below `s`
- **THEN** the link is written on its own line below `s`

#### Scenario: Open a mail
- **GIVEN** Thunderbird is the system's program for `mid:` addresses
- **WHEN** the user clicks the link `[Invoice](mid:abc@example.com)`
- **THEN** Thunderbird is asked to open the mail with this `Message-ID`, after Obsidian's own question about opening links of this kind
