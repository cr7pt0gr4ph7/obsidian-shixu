## MODIFIED Requirements

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Completed only" toggle in "My month",
up to four icon buttons and the `+` button that opens the "New task" dialog. The icon buttons are
"Hide completed" (not in "My month"), which shows a checked box (`square-check-big`) while
completed tasks are shown and an empty box (`square`) while they are hidden; the tags button (`tag`);
the lists button (`list`, only in "My day", "My week" and "My month", whose rows name their
list; see task-rows "Tag and list visibility"); and the events button (`calendar`, only in "My day",
"My week", "My month" and "Schedule" and only while a calendar feed exists; see calendar-events
"Events button"). Each button's icon is blue while what it controls is
shown (completed tasks, tags, list names or calendar events) and gray otherwise; the border stays the same, and
hovering changes only the background, not the icon's color. Each button's tooltip names what a click does: "Hide completed" / "Show
completed", "Hide tags" / "Show tags", "Hide lists" / "Show lists", "Hide events" / "Show events". "Memos" SHALL only show its own
search box and "Statistics" none of these controls.

#### Scenario: Statistics header
- **WHEN** "Statistics" is shown
- **THEN** the header shows only its title

#### Scenario: Plus opens New task
- **WHEN** the user clicks `+` in the header of "All"
- **THEN** the "New task" dialog opens

#### Scenario: Completed only in My month
- **WHEN** "My month" is shown
- **THEN** the header shows "Completed only" instead of "Hide completed"

#### Scenario: Hide completed button
- **GIVEN** completed tasks are shown
- **THEN** the "Hide completed" button shows a blue checked box with the tooltip "Hide completed"
- **WHEN** the user clicks it
- **THEN** completed tasks are hidden and it shows a gray empty box with the tooltip "Show completed"

#### Scenario: No lists button where rows name no list
- **WHEN** "All" is shown
- **THEN** the header shows the "Hide completed" and tags buttons, but no lists button

#### Scenario: Memos header
- **WHEN** "Memos" is shown
- **THEN** the header shows the memos' own search box, but no "Hide completed", tags or lists button and no `+` button for tasks

#### Scenario: Events button with a feed
- **GIVEN** one calendar feed exists
- **WHEN** "My week" is shown
- **THEN** the header shows the events button after the lists button, blue with the tooltip "Hide events"

### Requirement: Header stays on one line

Outside the phone layout the header SHALL stay on one line by collapsing controls, in this order,
as far as needed: first the "Report", sort, "Groups", "Undo" and "Batch" buttons show only their icon, then
the day span buttons read "1", "3" and "7", then the `⋯` button appears with the full menu of
mobile "Mobile overflow menu" while "Report", sort, "Batch", "Groups", the "Hide completed", tags,
lists and events buttons, "Completed only" and "Undo" leave the header and only the
search box, the date navigation, the day span buttons, the layout switch and `+` stay, and last the
header becomes the phone header (see mobile "Phone layout"). Each step keeps the earlier ones, and
the steps are undone as soon as the header fits without them. Collapsed buttons keep their label as
their tooltip.

#### Scenario: Narrow pane
- **GIVEN** "My day" is shown in a pane too narrow for the header's full labels
- **THEN** "Report", the sort button, "Groups", "Undo" and "Batch" show only their icons, before the day span buttons change

#### Scenario: Very narrow pane
- **GIVEN** "My day" is shown in a pane too narrow for the header even with icon-only "Report", sort, "Groups", "Undo" and "Batch" buttons
- **THEN** the day span buttons read "1", "3" and "7"

#### Scenario: Menu button before the phone header
- **GIVEN** "My day" is shown in a pane too narrow for the header even with the first two steps, but wide enough for its search box, date navigation and day spans
- **THEN** the header shows ‹, "Today", ›, the day span buttons, the search box, `⋯` and `+`, and no "Report", sort, "Batch", "Groups", "Hide completed", tags, lists, events or "Undo"
- **WHEN** the user opens `⋯`
- **THEN** it offers the same entries as on a phone, including the date navigation and the day spans

#### Scenario: Phone header when nothing else helps
- **GIVEN** "My day" is shown in a pane too narrow for the header even with all other steps
- **THEN** the header becomes the single-row phone header with search and `⋯` buttons

#### Scenario: Wider pane
- **GIVEN** the header is collapsed
- **WHEN** the pane becomes wide enough for the full labels
- **THEN** the header shows them again

#### Scenario: Sidebar resized
- **GIVEN** "My day" is shown with the sidebar beside the header
- **WHEN** the user drags the sidebar's border, narrowing or widening the header
- **THEN** the header takes or drops collapse steps for the width it has with the sidebar's new width while the border is dragged and after it is released, never wrapping onto a second line
