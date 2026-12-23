## MODIFIED Requirements

### Requirement: Row meta information

For an
open task the meta SHALL be: a note icon (tooltip: the note), a link icon (see `task-links`), its tags as chips, on the boards
that mix lists (see main-view "List filter") the name of its list after a small folder icon, the repeat rule
(`↻ Weekly`), its date (relative, e.g. "Today", "Tomorrow", a weekday, `12/9 Wed`) with its time,
a multi-day range, or "From <date>" for a start date only, and "Postponed N days" if it was postponed
or is overdue. Overdue dates SHALL be highlighted.

#### Scenario: Overdue task
- **GIVEN** today is 2026-12-05 and auto-postpone is off
- **WHEN** the row of `- [ ] a 📅 2026-12-03` is shown
- **THEN** its date is highlighted as overdue and it shows "Postponed 2 days"

#### Scenario: Note icon
- **GIVEN** a task with the note lines `first` and `second`
- **THEN** its row shows a note icon with the tooltip `first` / `second`

#### Scenario: Tags and repeat rule
- **GIVEN** the interface is English and the task `- [ ] a #work 🔁 every week`
- **THEN** its row shows the chip `#work` and `↻ Weekly`

#### Scenario: Relative dates
- **GIVEN** the interface is English and today is Saturday 2026-12-05
- **THEN** a task dated 2026-12-05 shows "Today", one dated 2026-12-06 "Tomorrow", one dated 2026-12-09 "Wed" and one dated 2026-12-16 "12/16 Wed"

#### Scenario: Date with time
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 📅 2026-12-06 ⏰ 09:30` is shown
- **THEN** its meta shows "Tomorrow 09:30"

#### Scenario: Multi-day range
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10` is shown in "All"
- **THEN** its meta shows `12/8~12/10 · 3 days`

#### Scenario: Start date only
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 🛫 2026-12-06` is shown
- **THEN** its meta shows "From Tomorrow"

#### Scenario: Postponed task not overdue
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 📅 2026-12-05 [postponed::3]` is shown
- **THEN** it shows "Postponed 3 days" and its date is not highlighted

### Requirement: Tag and list visibility

The header's tags button SHALL hide or show the tag chips of all task rows, and its lists button
the list names in the rows of "My day", "My week", "My month", "Matrix", "Recurring" and "Waiting for". Both are shown by default, apply
to every board and are remembered as settings. Hiding them changes only the rows, not filtering
or search.

#### Scenario: Hide tags
- **GIVEN** the task `- [ ] a #work 📅 2026-12-05` is shown in "My day"
- **WHEN** the user clicks the tags button ("Hide tags")
- **THEN** its row shows no `#work` chip, the button's icon is no longer blue, its tooltip is "Show tags", and every other board shows no tag chips either

#### Scenario: Hide lists
- **GIVEN** the task `a` of the list `Home` is shown in "My day"
- **WHEN** the user clicks the lists button ("Hide lists")
- **THEN** its row no longer names `Home`, the button's icon is no longer blue, and its tooltip is "Show lists"

#### Scenario: Hide lists in Matrix, Recurring and Waiting for
- **GIVEN** "Matrix", "Recurring" or "Waiting for" shows the task `a` of the list `Home`
- **WHEN** the user clicks the lists button ("Hide lists")
- **THEN** its row no longer names `Home`

#### Scenario: Remembered after a restart
- **GIVEN** the user hid tags and lists
- **WHEN** Obsidian restarts
- **THEN** task rows still show no tags and no list names
