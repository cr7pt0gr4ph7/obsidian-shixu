# task-links Specification

## Purpose

Defines the links of a task: notes and web pages it refers to. A task keeps them on its task line or
among its subtasks, the detail drawer lists them together with the subtasks, and a row with links
shows a link icon.

## Requirements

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

### Requirement: Links among subtasks

The links of a task SHALL have a place among its subtasks. Links on the task line stand before all
subtasks. While a link stands after a subtask, the plugin SHALL write every link of the task as an
indented line of its own at its place, `- [link::[[Note]]]` or `- 🔗[[Note]]`, and none on the task line.

When reading, a list item under a task that has no checkbox and holds nothing but links in one of these
forms SHALL be links of that task, not a subtask. A link SHALL stay behind the subtask it follows when
subtasks are added, moved or deleted. The next occurrence of a repeating task and copies of a task
SHALL have the same links at the same places.

#### Scenario: Links before the subtasks
- **GIVEN** the task `a` with the link `[[Plan]]` followed by the subtask `s`
- **THEN** it is written as `- [ ] a [link::[[Plan]]]` with the line `- [ ] s` below it

#### Scenario: Links between subtasks
- **GIVEN** the task `a` with the subtasks `s1` and `s2`, and links before, between and after them
- **WHEN** its list is saved
- **THEN** each link is written on its own line at its place, and the task line has no link

#### Scenario: Subtask before a link deleted
- **GIVEN** the task `a` with the subtasks `s1` and `s2`, the link `[[Plan]]` and the subtask `s3`
- **WHEN** `s2` is deleted
- **THEN** the link stands between `s1` and `s3`

#### Scenario: Next occurrence
- **GIVEN** a repeating task with a link between its two subtasks
- **WHEN** it is completed
- **THEN** its next occurrence has the link between its two subtasks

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

### Requirement: Adding links in the drawer

The icon of the input at the end of the section SHALL be a button that switches between adding subtasks
(`plus` icon) and adding links (`link-interlocked` icon), keeping the typed text and moving the focus to
the input. While it adds links, the notes of the vault that contain the typed words SHALL be suggested,
followed by the typed text as a note that doesn't exist yet; for a web address or a complete link it
SHALL be the only suggestion. Picking a suggestion or pressing Enter SHALL add the link after the
subtasks and links of the task. A link the task already has SHALL not be added again, and a notice SHALL
tell so.

#### Scenario: Switch to adding links
- **WHEN** the user clicks the `plus` icon of the input
- **THEN** the icon is `link-interlocked` and the input suggests notes
- **WHEN** the user clicks it again
- **THEN** the icon is `plus` and Enter adds a subtask

#### Scenario: Add a note
- **GIVEN** the note `Meeting notes` and a task without subtasks
- **WHEN** the user types `meet` in the input for links and picks `Meeting notes`
- **THEN** the task has the link `[[Meeting notes]]` and the input is empty

#### Scenario: Add a web address
- **WHEN** the user types `https://example.com/a,b` in the input for links and presses Enter
- **THEN** the task has the link `https://example.com/a%2Cb`

#### Scenario: Link already there
- **GIVEN** a task with the link `[[Plan]]`
- **WHEN** the user adds `[[Plan]]` again
- **THEN** the task has the link once and a notice tells that it already has it

### Requirement: Converting between subtasks and links

The menu of a subtask SHALL offer "Convert to link", which replaces the subtask by a link at its place:
the link its title consists of; a title with one link in it becomes that link with the title as its
label; any other title becomes a link to the note of that name. The subtask's status, dates and other
attributes are dropped. The item SHALL be disabled for a title with several links and for a subtask with
a note, links or subtasks of its own. The menu of a link SHALL offer "Convert to subtask", which replaces
the link by an open subtask at its place, titled with the link. Each conversion SHALL be one undo step.

#### Scenario: Convert a subtask to a link
- **GIVEN** the task `a` with the subtasks `[[Plan]]`, `Read [[Book]]` and `Ideas`
- **WHEN** the user converts each to a link
- **THEN** the task has the links `[[Plan]]`, `[[Book|Read Book]]` and `[[Ideas]]`

#### Scenario: Convert a link to a subtask
- **GIVEN** the task `a` with the link `[[Plan]]` between two subtasks
- **WHEN** the user chooses "Convert to subtask" in the link's menu
- **THEN** the open subtask `[[Plan]]` stands between the two subtasks

#### Scenario: Subtask that can't be converted
- **GIVEN** a subtask with a note
- **WHEN** the user opens its menu
- **THEN** "Convert to link" is disabled

### Requirement: Link icon on rows

The row of a task with links SHALL show a small link icon right after the note icon, one for each type of
link the task has. Its tooltip SHALL list the labels of the links, one per line.

#### Scenario: Link icon
- **GIVEN** a task with a note and the links `[[Plan|My plan]]` and `https://example.com`
- **THEN** its row shows a link icon right after the note icon, with the tooltip `My plan` / `https://example.com`

#### Scenario: No links
- **GIVEN** a task without links
- **THEN** its row shows no link icon
