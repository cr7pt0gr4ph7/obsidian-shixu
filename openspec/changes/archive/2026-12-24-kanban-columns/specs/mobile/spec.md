## MODIFIED Requirements

### Requirement: Mobile overflow menu

The `⋯` button SHALL open a menu that starts with "What now?" (see what-now "Opening What now"),
followed by the section's secondary actions: date navigation (previous /
back to today, this week or this month / next), the day span and daily report ("My day"), the weekly report ("My week"), "Board
layout" or "List layout" ("All", see list-boards "Layout switch", "My day" and "My week"; see planning-boards "Planning board layouts"), "Completed
only" and the monthly report ("My month"), "Hide/Show completed", the sort mode, batch mode, "Hide
tags" / "Show tags", "Hide lists" / "Show lists" ("My day", "My week", "My month", "Matrix", "Recurring" and "Waiting for"), "Hide events" / "Show events"
("My day", "My week", "My month" and "Schedule", while a calendar feed exists), "Show
deadline-only tasks" / "Hide deadline-only tasks" ("Unscheduled"), "Show
groups" / "Hide groups" ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"), "Fit my day", "Re-fit" or "Re-fit from now" as on the board's button ("Schedule", see
planning-boards "Fit my day button"), "Paste" where tasks can be pasted (see task-clipboard "Clipboard
controls"), on a list's page the entries of the list's menu from "Icon & color" to "Delete list" (see
task-lists "List menu") and undo; right after "What now?", while a focus session exists, its entries (see "Focus timer on
phones"). In "Activity" the views "Changes" and "Recently deleted" SHALL follow "What now?" under the heading "View mode", which can't be chosen. The chosen day span, the shown view of "Activity" and an active "Completed only" SHALL have the menu's check mark. In the board layout of "My day" and "My week" the menu SHALL offer neither
batch mode nor the groups entry.

#### Scenario: Daily report on a phone
- **WHEN** the user opens `⋯` in "My day" and chooses "Copy daily report"
- **THEN** the report is copied

#### Scenario: Menu in My day
- **WHEN** the user opens `⋯` in "My day" on a phone
- **THEN** the menu offers "Previous day", "Back to today", "Next day", the day spans, "Board layout", "Copy daily report", "Hide completed" or "Show completed", "Change sort (current: …)", "Batch edit", "Hide tags" or "Show tags", "Hide lists" or "Show lists", "Show groups" or "Hide groups" and, while undo is possible, "Undo: …"

#### Scenario: Menu in My week
- **WHEN** the user opens `⋯` in "My week" on a phone
- **THEN** the menu offers "Previous week", "Back to this week", "Next week", "Board layout" and "Copy weekly report"

#### Scenario: Menu in My month
- **WHEN** the user opens `⋯` in "My month" on a phone
- **THEN** the menu offers "Previous month", "Back to this month", "Next month", "Completed only", "Copy monthly report" and "Change sort (current: …)"

#### Scenario: Chosen entry in the menu
- **GIVEN** "My day" shows 3 days on a phone
- **WHEN** the user opens `⋯`
- **THEN** "3 days" has the check mark, and "Today only" and "7 days" have none

#### Scenario: Nothing in the menu
- **GIVEN** "Recently deleted" is empty on a phone and there is nothing to undo
- **THEN** the `⋯` menu holds only "What now?" and the views of "Activity", "Changes" and "Recently deleted", under the heading "View mode"

#### Scenario: Menu on a list's page
- **GIVEN** the list `Work` is shown on a phone
- **WHEN** the user opens `⋯`
- **THEN** the menu also offers "Icon & color", "Edit defaults", "Rename list", "Move up / left", "Move down / right", "Pin to favorites", "Open file" and "Delete list", and there is no second `⋯` beside the title

#### Scenario: Batch mode from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Batch edit" in `⋯`
- **THEN** batch mode starts, and the menu then offers "Exit batch mode"

#### Scenario: Deadline-only tasks from the menu
- **GIVEN** "Unscheduled" is shown on a phone and the list `Home` holds `- [ ] a 🗓️ 2026-12-31`
- **WHEN** the user chooses "Show deadline-only tasks" in `⋯`
- **THEN** `a` is shown, and the menu then offers "Hide deadline-only tasks"

#### Scenario: Board layout of All from the menu
- **GIVEN** "All" is shown in the list layout on a phone
- **THEN** `⋯` offers "List", "Board" and "Matrix", and "By status" and "By list"
- **WHEN** the user chooses "Board" in `⋯`
- **THEN** the kanban layout is shown, and the menu then ticks "Board" and "By list"

#### Scenario: Groups from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Show groups" in `⋯`
- **THEN** group headers are shown, and the menu then offers "Hide groups"

#### Scenario: Fit my day from the menu
- **GIVEN** "Schedule" shows today on a phone, with an open task without a time
- **WHEN** the user chooses "Fit my day" in `⋯`
- **THEN** the timetable preview opens

#### Scenario: Fit my day unavailable
- **GIVEN** "Schedule" shows a day before today on a phone
- **WHEN** the user opens `⋯`
- **THEN** "Fit my day" is disabled

#### Scenario: Board layout from the menu
- **GIVEN** "My week" is shown in the list layout on a phone
- **WHEN** the user chooses "Board layout" in `⋯`
- **THEN** the timeline is shown, and the menu then offers "List layout" and neither "Batch edit" nor "Show groups" or "Hide groups"

#### Scenario: What now from the menu
- **GIVEN** "Matrix" is shown on a phone
- **WHEN** the user opens `⋯`
- **THEN** the first entry is "What now?", and choosing it shows the "What now?" screen

#### Scenario: Events from the menu
- **GIVEN** a calendar feed exists and "Schedule" is shown on a phone with events visible
- **WHEN** the user chooses "Hide events" in `⋯`
- **THEN** the events are hidden, and the menu then offers "Show events"

#### Scenario: No feed
- **GIVEN** no calendar feed exists
- **WHEN** the user opens `⋯` in "My day" on a phone
- **THEN** the menu offers neither "Hide events" nor "Show events"
